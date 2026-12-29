from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_admin
from app.database import get_db
from app.models import Applicant, RequiredDocument, RubricCriterion, Scholarship, User
from app.schemas import ScholarshipCreate, ScholarshipOut, ScholarshipUpdate
from app.services.audit import log_audit
from app.services.scoring import compute_effective_slots, recalculate_applicant, validate_gpa_for_scale

router = APIRouter(prefix="/api/scholarships", tags=["Scholarships"])


def serialize_scholarship(db: Session, s: Scholarship) -> ScholarshipOut:
    active_applicants = [a for a in s.applicants if not a.is_archived]
    qualified_count = sum(1 for a in active_applicants if a.eligibility_status == "Qualified")
    awarded_count = sum(1 for a in active_applicants if a.stage == "Awarded")
    budget_used = round(awarded_count * (s.award_amount or 0.0), 2)
    effective_slots = compute_effective_slots(s)

    return ScholarshipOut(
        id=s.id,
        name=s.name,
        description=s.description,
        currency=s.currency,
        total_budget=s.total_budget,
        award_amount=s.award_amount,
        max_slots=s.max_slots,
        grade_scale=s.grade_scale,
        min_gpa=s.min_gpa,
        is_active=s.is_active,
        created_at=s.created_at,
        criteria=s.criteria,
        required_documents=s.required_documents,
        applicant_count=len(active_applicants),
        qualified_count=qualified_count,
        awarded_count=awarded_count,
        budget_used=budget_used,
        effective_slots=effective_slots,
    )


def _validate_criteria_weights(criteria_list):
    if not criteria_list:
        raise HTTPException(status_code=400, detail="At least one rubric criterion is required.")
    total = round(sum(c.weight_percent for c in criteria_list), 2)
    if abs(total - 100.0) > 0.01:
        raise HTTPException(
            status_code=400,
            detail=f"Rubric criteria weights must sum to 100% (currently {total}%).",
        )


@router.get("", response_model=List[ScholarshipOut])
def list_scholarships(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    scholarships = db.query(Scholarship).order_by(Scholarship.id.asc()).all()
    return [serialize_scholarship(db, s) for s in scholarships]


@router.get("/{scholarship_id}", response_model=ScholarshipOut)
def get_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    s = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Scholarship not found.")
    return serialize_scholarship(db, s)


@router.post("", response_model=ScholarshipOut, status_code=status.HTTP_201_CREATED)
def create_scholarship(
    payload: ScholarshipCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    try:
        validate_gpa_for_scale(payload.min_gpa, payload.grade_scale)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    criteria_in = payload.criteria or [
        type("C", (), {"name": "Academic GPA", "weight_percent": 50.0, "max_score": 100.0, "is_gpa_linked": True})(),
        type("C", (), {"name": "Entrance Exam", "weight_percent": 30.0, "max_score": 100.0, "is_gpa_linked": False})(),
        type("C", (), {"name": "Interview", "weight_percent": 20.0, "max_score": 100.0, "is_gpa_linked": False})(),
    ]
    _validate_criteria_weights(criteria_in)

    s = Scholarship(
        name=payload.name.strip(),
        description=payload.description.strip(),
        currency=payload.currency.strip().upper(),
        total_budget=payload.total_budget,
        award_amount=payload.award_amount,
        max_slots=payload.max_slots,
        grade_scale=payload.grade_scale,
        min_gpa=payload.min_gpa,
        is_active=payload.is_active,
    )
    db.add(s)
    db.flush()

    for c in criteria_in:
        db.add(
            RubricCriterion(
                scholarship_id=s.id,
                name=c.name.strip(),
                weight_percent=c.weight_percent,
                max_score=c.max_score,
                is_gpa_linked=c.is_gpa_linked,
            )
        )

    docs_in = payload.required_documents
    if not docs_in:
        for default_doc in ["Transcript of Records", "Valid Student ID", "Recommendation Letter"]:
            db.add(RequiredDocument(scholarship_id=s.id, name=default_doc, is_mandatory=True))
    else:
        for d in docs_in:
            db.add(RequiredDocument(scholarship_id=s.id, name=d.name.strip(), is_mandatory=d.is_mandatory))

    log_audit(db, admin, "SCHOLARSHIP_CREATED", "Scholarship", s.id, f"Created scholarship '{s.name}'.")
    db.commit()
    db.refresh(s)
    return serialize_scholarship(db, s)


@router.put("/{scholarship_id}", response_model=ScholarshipOut)
def update_scholarship(
    scholarship_id: int,
    payload: ScholarshipUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    s = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Scholarship not found.")

    new_scale = payload.grade_scale if payload.grade_scale is not None else s.grade_scale
    new_min_gpa = payload.min_gpa if payload.min_gpa is not None else s.min_gpa
    try:
        validate_gpa_for_scale(new_min_gpa, new_scale)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    for field in ["name", "description", "currency", "total_budget", "award_amount", "max_slots", "grade_scale", "min_gpa", "is_active"]:
        val = getattr(payload, field)
        if val is not None:
            if field == "currency":
                val = val.strip().upper()
            elif isinstance(val, str):
                val = val.strip()
            setattr(s, field, val)

    if payload.criteria is not None:
        _validate_criteria_weights(payload.criteria)
        existing_map = {c.id: c for c in s.criteria}
        keep_ids = set()
        for c_in in payload.criteria:
            if c_in.id and c_in.id in existing_map:
                crit = existing_map[c_in.id]
                crit.name = c_in.name.strip()
                crit.weight_percent = c_in.weight_percent
                crit.max_score = c_in.max_score
                crit.is_gpa_linked = c_in.is_gpa_linked
                keep_ids.add(crit.id)
            else:
                new_crit = RubricCriterion(
                    scholarship_id=s.id,
                    name=c_in.name.strip(),
                    weight_percent=c_in.weight_percent,
                    max_score=c_in.max_score,
                    is_gpa_linked=c_in.is_gpa_linked,
                )
                db.add(new_crit)
                db.flush()
                keep_ids.add(new_crit.id)
        for cid, crit in existing_map.items():
            if cid not in keep_ids:
                db.delete(crit)

    if payload.required_documents is not None:
        existing_doc_map = {d.id: d for d in s.required_documents}
        keep_doc_ids = set()
        for d_in in payload.required_documents:
            if d_in.id and d_in.id in existing_doc_map:
                doc = existing_doc_map[d_in.id]
                doc.name = d_in.name.strip()
                doc.is_mandatory = d_in.is_mandatory
                keep_doc_ids.add(doc.id)
            else:
                new_doc = RequiredDocument(
                    scholarship_id=s.id,
                    name=d_in.name.strip(),
                    is_mandatory=d_in.is_mandatory,
                )
                db.add(new_doc)
                db.flush()
                keep_doc_ids.add(new_doc.id)
        for did, doc in existing_doc_map.items():
            if did not in keep_doc_ids:
                db.delete(doc)

    db.flush()
    db.refresh(s)

    # Recalculate all applicants under this scholarship
    applicants = db.query(Applicant).filter(Applicant.scholarship_id == s.id).all()
    for a in applicants:
        recalculate_applicant(db, a)

    log_audit(db, admin, "SCHOLARSHIP_UPDATED", "Scholarship", s.id, f"Updated scholarship '{s.name}' settings/rubric.")
    db.commit()
    db.refresh(s)
    return serialize_scholarship(db, s)


@router.delete("/{scholarship_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scholarship(
    scholarship_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    s = db.query(Scholarship).filter(Scholarship.id == scholarship_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Scholarship not found.")
    name = s.name
    db.delete(s)
    log_audit(db, admin, "SCHOLARSHIP_DELETED", "Scholarship", scholarship_id, f"Deleted scholarship '{name}'.")
    db.commit()
    return None
