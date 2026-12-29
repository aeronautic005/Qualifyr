from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_admin
from app.database import get_db
from app.models import Applicant, ApplicantScore, Scholarship, User
from app.schemas import (
    ApplicantCreate,
    ApplicantDocumentOut,
    ApplicantOut,
    ApplicantScoreOut,
    ApplicantUpdate,
    AutoAllocateRequest,
    AutoAllocateResponse,
    ScoresBulkUpdate,
    StageUpdate,
)
from app.services.allocation import auto_allocate_scholarship
from app.services.audit import log_audit
from app.services.scoring import (
    normalize_gpa,
    recalculate_applicant,
    validate_gpa_for_scale,
)

router = APIRouter(prefix="/api/applicants", tags=["Applicants"])

ADMIN_ONLY_STAGES = {"Awarded", "Waitlisted", "Rejected"}


def _generate_blind_code(db: Session) -> str:
    last = db.query(Applicant).order_by(Applicant.id.desc()).first()
    next_num = (last.id + 1) if last else 1
    while True:
        code = f"BLIND-{next_num:03d}"
        if not db.query(Applicant).filter(Applicant.blind_code == code).first():
            return code
        next_num += 1


def serialize_applicant(applicant: Applicant, mask_identity: bool) -> ApplicantOut:
    scholarship = applicant.scholarship
    score_map = {s.criterion_id: s for s in applicant.scores}
    scores_out: List[ApplicantScoreOut] = []

    for crit in scholarship.criteria:
        s_row = score_map.get(crit.id)
        if crit.is_gpa_linked:
            raw = normalize_gpa(applicant.gpa, scholarship.grade_scale)
            norm = raw
        else:
            raw = s_row.raw_score if s_row else 0.0
            norm = round((raw / crit.max_score) * 100.0, 2) if crit.max_score > 0 else 0.0
        scores_out.append(
            ApplicantScoreOut(
                id=s_row.id if s_row else 0,
                criterion_id=crit.id,
                criterion_name=crit.name,
                weight_percent=crit.weight_percent,
                max_score=crit.max_score,
                is_gpa_linked=crit.is_gpa_linked,
                raw_score=round(raw, 2),
                normalized_score=norm,
            )
        )

    doc_map = {d.required_document_id: d for d in applicant.documents}
    docs_out: List[ApplicantDocumentOut] = []
    docs_required = 0
    docs_completed = 0

    for req in scholarship.required_documents:
        d_row = doc_map.get(req.id)
        doc_status = d_row.status if d_row else "Missing"
        if req.is_mandatory:
            docs_required += 1
            if doc_status == "Verified":
                docs_completed += 1
        docs_out.append(
            ApplicantDocumentOut(
                id=d_row.id if d_row else 0,
                required_document_id=req.id,
                document_name=req.name,
                is_mandatory=req.is_mandatory,
                status=doc_status,
                file_name=d_row.file_name if d_row else None,
                file_url=f"/api/uploads/{d_row.file_path}" if (d_row and d_row.file_path) else None,
            )
        )

    return ApplicantOut(
        id=applicant.id,
        scholarship_id=applicant.scholarship_id,
        scholarship_name=scholarship.name,
        grade_scale=scholarship.grade_scale,
        student_id=applicant.blind_code if mask_identity else applicant.student_id,
        blind_code=applicant.blind_code,
        full_name=f"Candidate {applicant.blind_code}" if mask_identity else applicant.full_name,
        email="hidden@blind-mode" if mask_identity else applicant.email,
        is_masked=mask_identity,
        gpa=applicant.gpa,
        normalized_gpa=normalize_gpa(applicant.gpa, scholarship.grade_scale),
        weighted_score=applicant.weighted_score,
        eligibility_status=applicant.eligibility_status,
        eligibility_notes=applicant.eligibility_notes,
        stage=applicant.stage,
        notes=applicant.notes,
        is_archived=applicant.is_archived,
        docs_completed=docs_completed,
        docs_required=docs_required,
        created_at=applicant.created_at,
        updated_at=applicant.updated_at,
        scores=scores_out,
        documents=docs_out,
    )


def _should_mask(user: User, blind_mode: bool) -> bool:
    # Reviewers are always in Blind Mode to prevent bias
    if user.role != "admin":
        return True
    return blind_mode


@router.get("", response_model=List[ApplicantOut])
def list_applicants(
    scholarship_id: Optional[int] = Query(default=None),
    search: Optional[str] = Query(default=None),
    stage: Optional[str] = Query(default=None),
    eligibility: Optional[str] = Query(default=None),
    include_archived: bool = Query(default=False),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mask = _should_mask(current_user, blind_mode)
    query = db.query(Applicant)

    if not include_archived:
        query = query.filter(Applicant.is_archived == False)
    if scholarship_id is not None:
        query = query.filter(Applicant.scholarship_id == scholarship_id)
    if stage:
        query = query.filter(Applicant.stage == stage)
    if eligibility:
        query = query.filter(Applicant.eligibility_status == eligibility)

    applicants = query.order_by(Applicant.weighted_score.desc(), Applicant.id.asc()).all()

    if search:
        q = search.strip().lower()
        filtered = []
        for a in applicants:
            if mask:
                if q in a.blind_code.lower() or q in a.stage.lower():
                    filtered.append(a)
            else:
                if (
                    q in a.student_id.lower()
                    or q in a.full_name.lower()
                    or q in a.blind_code.lower()
                    or q in a.email.lower()
                ):
                    filtered.append(a)
        applicants = filtered

    return [serialize_applicant(a, mask) for a in applicants]


@router.get("/{applicant_id}", response_model=ApplicantOut)
def get_applicant(
    applicant_id: int,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")
    return serialize_applicant(applicant, _should_mask(current_user, blind_mode))


@router.post("", response_model=ApplicantOut, status_code=status.HTTP_201_CREATED)
def create_applicant(
    payload: ApplicantCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    scholarship = db.query(Scholarship).filter(Scholarship.id == payload.scholarship_id).first()
    if not scholarship:
        raise HTTPException(status_code=404, detail="Scholarship not found.")

    try:
        validate_gpa_for_scale(payload.gpa, scholarship.grade_scale)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    dup = (
        db.query(Applicant)
        .filter(
            Applicant.scholarship_id == payload.scholarship_id,
            Applicant.student_id == payload.student_id.strip(),
        )
        .first()
    )
    if dup:
        raise HTTPException(status_code=400, detail="Student ID already exists in this scholarship.")

    applicant = Applicant(
        scholarship_id=scholarship.id,
        student_id=payload.student_id.strip(),
        blind_code=_generate_blind_code(db),
        full_name=payload.full_name.strip(),
        email=payload.email.strip(),
        gpa=payload.gpa,
        stage=payload.stage,
        notes=payload.notes.strip(),
    )
    db.add(applicant)
    db.flush()

    recalculate_applicant(db, applicant)

    if payload.scores:
        score_map = {s.criterion_id: s for s in applicant.scores}
        crit_map = {c.id: c for c in scholarship.criteria}
        for s_in in payload.scores:
            crit = crit_map.get(s_in.criterion_id)
            if not crit or crit.is_gpa_linked:
                continue
            if s_in.raw_score > crit.max_score:
                raise HTTPException(
                    status_code=400,
                    detail=f"Score for '{crit.name}' cannot exceed {crit.max_score}.",
                )
            if s_in.criterion_id in score_map:
                score_map[s_in.criterion_id].raw_score = s_in.raw_score
                score_map[s_in.criterion_id].scored_by_id = admin.id
        recalculate_applicant(db, applicant)

    log_audit(
        db,
        admin,
        "APPLICANT_CREATED",
        "Applicant",
        applicant.id,
        f"Added applicant {applicant.student_id} ({applicant.blind_code}) to '{scholarship.name}'.",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, mask_identity=False)


@router.put("/{applicant_id}", response_model=ApplicantOut)
def update_applicant(
    applicant_id: int,
    payload: ApplicantUpdate,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    if payload.gpa is not None:
        try:
            validate_gpa_for_scale(payload.gpa, applicant.scholarship.grade_scale)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=str(e))
        applicant.gpa = payload.gpa

    if payload.student_id is not None:
        sid = payload.student_id.strip()
        dup = (
            db.query(Applicant)
            .filter(
                Applicant.scholarship_id == applicant.scholarship_id,
                Applicant.student_id == sid,
                Applicant.id != applicant.id,
            )
            .first()
        )
        if dup:
            raise HTTPException(status_code=400, detail="Student ID already exists in this scholarship.")
        applicant.student_id = sid

    if payload.full_name is not None:
        applicant.full_name = payload.full_name.strip()
    if payload.email is not None:
        applicant.email = payload.email.strip()
    if payload.stage is not None:
        applicant.stage = payload.stage
    if payload.notes is not None:
        applicant.notes = payload.notes.strip()

    recalculate_applicant(db, applicant)
    log_audit(
        db,
        admin,
        "APPLICANT_UPDATED",
        "Applicant",
        applicant.id,
        f"Updated applicant profile ({applicant.blind_code}).",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, _should_mask(admin, blind_mode))


@router.put("/{applicant_id}/scores", response_model=ApplicantOut)
def update_applicant_scores(
    applicant_id: int,
    payload: ScoresBulkUpdate,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    recalculate_applicant(db, applicant)
    score_map = {s.criterion_id: s for s in applicant.scores}
    crit_map = {c.id: c for c in applicant.scholarship.criteria}

    updated_summary = []
    for s_in in payload.scores:
        crit = crit_map.get(s_in.criterion_id)
        if not crit or crit.is_gpa_linked:
            continue
        if s_in.raw_score > crit.max_score:
            raise HTTPException(
                status_code=400,
                detail=f"Score for '{crit.name}' cannot exceed {crit.max_score}.",
            )
        row = score_map.get(s_in.criterion_id)
        if not row:
            row = ApplicantScore(
                applicant_id=applicant.id,
                criterion_id=crit.id,
                raw_score=s_in.raw_score,
                scored_by_id=current_user.id,
            )
            db.add(row)
            applicant.scores.append(row)
        else:
            row.raw_score = s_in.raw_score
            row.scored_by_id = current_user.id
        updated_summary.append(f"{crit.name}={s_in.raw_score}/{crit.max_score}")

    recalculate_applicant(db, applicant)
    log_audit(
        db,
        current_user,
        "SCORES_UPDATED",
        "Applicant",
        applicant.id,
        f"Scored {applicant.blind_code}: {', '.join(updated_summary)} -> weighted {applicant.weighted_score}.",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, _should_mask(current_user, blind_mode))


@router.patch("/{applicant_id}/stage", response_model=ApplicantOut)
def update_applicant_stage(
    applicant_id: int,
    payload: StageUpdate,
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    if payload.stage in ADMIN_ONLY_STAGES and current_user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only Administrators can Award, Waitlist, or Reject applicants.",
        )

    old_stage = applicant.stage
    applicant.stage = payload.stage

    log_audit(
        db,
        current_user,
        "STAGE_CHANGED",
        "Applicant",
        applicant.id,
        f"Moved {applicant.blind_code} from '{old_stage}' to '{payload.stage}'.",
    )
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, _should_mask(current_user, blind_mode))


@router.post("/{applicant_id}/archive", response_model=ApplicantOut)
def archive_applicant(
    applicant_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")
    applicant.is_archived = True
    log_audit(db, admin, "APPLICANT_ARCHIVED", "Applicant", applicant.id, f"Archived {applicant.blind_code}.")
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, mask_identity=False)


@router.post("/{applicant_id}/restore", response_model=ApplicantOut)
def restore_applicant(
    applicant_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")
    applicant.is_archived = False
    log_audit(db, admin, "APPLICANT_RESTORED", "Applicant", applicant.id, f"Restored {applicant.blind_code}.")
    db.commit()
    db.refresh(applicant)
    return serialize_applicant(applicant, mask_identity=False)


@router.delete("/{applicant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_applicant(
    applicant_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")
    code = applicant.blind_code
    db.delete(applicant)
    log_audit(db, admin, "APPLICANT_DELETED", "Applicant", applicant_id, f"Permanently deleted {code}.")
    db.commit()
    return None


@router.post("/auto-allocate", response_model=AutoAllocateResponse)
def run_auto_allocate(
    payload: AutoAllocateRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    scholarship = db.query(Scholarship).filter(Scholarship.id == payload.scholarship_id).first()
    if not scholarship:
        raise HTTPException(status_code=404, detail="Scholarship not found.")

    awarded_ids, waitlisted_ids, effective_slots, budget_used = auto_allocate_scholarship(
        db=db,
        scholarship=scholarship,
        include_stages=payload.include_stages,
        actor=admin,
    )
    db.commit()

    return AutoAllocateResponse(
        scholarship_id=scholarship.id,
        effective_slots=effective_slots,
        awarded_count=len(awarded_ids),
        waitlisted_count=len(waitlisted_ids),
        budget_used=budget_used,
        total_budget=scholarship.total_budget,
        currency=scholarship.currency,
        awarded_ids=awarded_ids,
        waitlisted_ids=waitlisted_ids,
    )
