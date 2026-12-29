from typing import Tuple
from sqlalchemy.orm import Session

from app.models import Applicant, ApplicantDocument, ApplicantScore, Scholarship


def validate_gpa_for_scale(gpa: float, grade_scale: str) -> None:
    if grade_scale == "0-100":
        if not (0.0 <= gpa <= 100.0):
            raise ValueError("GPA must be between 0 and 100 for the 0-100 scale.")
    elif grade_scale == "1.0-4.0":
        if not (0.0 <= gpa <= 4.0):
            raise ValueError("GPA must be between 0.0 and 4.0 for the 1.0-4.0 scale.")
    elif grade_scale == "1.0-5.0":
        if not (1.0 <= gpa <= 5.0):
            raise ValueError("GWA must be between 1.0 and 5.0 for the 1.0-5.0 scale.")


def normalize_gpa(gpa: float, grade_scale: str) -> float:
    """Normalize any supported grading scale to 0-100 where higher is always better."""
    if grade_scale == "0-100":
        return round(max(0.0, min(100.0, gpa)), 2)
    if grade_scale == "1.0-4.0":
        return round(max(0.0, min(100.0, (gpa / 4.0) * 100.0)), 2)
    if grade_scale == "1.0-5.0":
        # Philippine GWA: 1.0 is highest (100%), 5.0 is lowest (0%)
        return round(max(0.0, min(100.0, ((5.0 - gpa) / 4.0) * 100.0)), 2)
    return round(gpa, 2)


def meets_gpa_cutoff(gpa: float, min_gpa: float, grade_scale: str) -> bool:
    if grade_scale == "1.0-5.0":
        return gpa <= min_gpa
    return gpa >= min_gpa


def compute_effective_slots(scholarship: Scholarship) -> int:
    if scholarship.award_amount and scholarship.award_amount > 0 and scholarship.total_budget > 0:
        budget_slots = int(scholarship.total_budget // scholarship.award_amount)
        return min(scholarship.max_slots, budget_slots)
    return scholarship.max_slots


def sync_applicant_records(db: Session, applicant: Applicant, scholarship: Scholarship) -> None:
    """Ensure every scholarship criterion and required document has a row on the applicant."""
    existing_score_map = {s.criterion_id: s for s in applicant.scores}
    for crit in scholarship.criteria:
        if crit.id not in existing_score_map:
            initial_raw = normalize_gpa(applicant.gpa, scholarship.grade_scale) if crit.is_gpa_linked else 0.0
            score_row = ApplicantScore(
                applicant_id=applicant.id,
                criterion_id=crit.id,
                raw_score=initial_raw,
            )
            db.add(score_row)
            applicant.scores.append(score_row)
        elif crit.is_gpa_linked:
            existing_score_map[crit.id].raw_score = normalize_gpa(applicant.gpa, scholarship.grade_scale)

    existing_doc_map = {d.required_document_id: d for d in applicant.documents}
    for req_doc in scholarship.required_documents:
        if req_doc.id not in existing_doc_map:
            doc_row = ApplicantDocument(
                applicant_id=applicant.id,
                required_document_id=req_doc.id,
                status="Missing",
            )
            db.add(doc_row)
            applicant.documents.append(doc_row)


def recalculate_applicant(db: Session, applicant: Applicant) -> Tuple[float, str, str]:
    """Recalculate weighted score and eligibility status for an applicant."""
    scholarship = applicant.scholarship
    if not scholarship:
        scholarship = db.query(Scholarship).filter(Scholarship.id == applicant.scholarship_id).first()

    sync_applicant_records(db, applicant, scholarship)

    # 1. Weighted score across rubric criteria
    score_by_crit = {s.criterion_id: s for s in applicant.scores}
    total_weighted = 0.0
    total_weight = sum(c.weight_percent for c in scholarship.criteria) or 100.0

    for crit in scholarship.criteria:
        s_row = score_by_crit.get(crit.id)
        if crit.is_gpa_linked:
            norm = normalize_gpa(applicant.gpa, scholarship.grade_scale)
            if s_row:
                s_row.raw_score = norm
        else:
            raw = s_row.raw_score if s_row else 0.0
            norm = (raw / crit.max_score) * 100.0 if crit.max_score > 0 else 0.0
            norm = max(0.0, min(100.0, norm))
        total_weighted += norm * (crit.weight_percent / total_weight)

    weighted_score = round(total_weighted, 2)

    # 2. Eligibility check: GPA cutoff + mandatory documents
    gpa_ok = meets_gpa_cutoff(applicant.gpa, scholarship.min_gpa, scholarship.grade_scale)

    mandatory_ids = {d.id for d in scholarship.required_documents if d.is_mandatory}
    doc_by_req = {d.required_document_id: d for d in applicant.documents}

    missing_docs = []
    unverified_docs = []
    for req in scholarship.required_documents:
        if req.id not in mandatory_ids:
            continue
        doc_row = doc_by_req.get(req.id)
        if not doc_row or doc_row.status == "Missing":
            missing_docs.append(req.name)
        elif doc_row.status == "Submitted":
            unverified_docs.append(req.name)

    reasons = []
    if not gpa_ok:
        comparator = "<=" if scholarship.grade_scale == "1.0-5.0" else ">="
        reasons.append(f"GPA {applicant.gpa} does not meet cutoff ({comparator} {scholarship.min_gpa})")

    if missing_docs:
        reasons.append(f"Missing required docs: {', '.join(missing_docs)}")
    elif unverified_docs:
        reasons.append(f"Awaiting verification: {', '.join(unverified_docs)}")

    if not gpa_ok:
        status = "Not Qualified"
    elif missing_docs or unverified_docs:
        status = "Pending Docs"
    else:
        status = "Qualified"

    notes = "; ".join(reasons) if reasons else "Meets GPA cutoff and all mandatory documents are verified."

    applicant.weighted_score = weighted_score
    applicant.eligibility_status = status
    applicant.eligibility_notes = notes
    return weighted_score, status, notes
