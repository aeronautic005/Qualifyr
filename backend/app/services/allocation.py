from typing import List, Tuple
from sqlalchemy.orm import Session

from app.models import Applicant, Scholarship, User
from app.services.audit import log_audit
from app.services.scoring import compute_effective_slots, normalize_gpa


def auto_allocate_scholarship(
    db: Session,
    scholarship: Scholarship,
    include_stages: List[str],
    actor: User,
) -> Tuple[List[int], List[int], int, float]:
    """
    Semi-automated allocation:
    Ranks Qualified applicants (currently in include_stages or already Awarded),
    awards up to effective_slots (bounded by max_slots and total_budget / award_amount),
    and waitlists the remaining qualified candidates.
    """
    effective_slots = compute_effective_slots(scholarship)
    eligible_stages = set(include_stages) | {"Awarded"}

    candidates = (
        db.query(Applicant)
        .filter(
            Applicant.scholarship_id == scholarship.id,
            Applicant.is_archived == False,
            Applicant.eligibility_status == "Qualified",
            Applicant.stage.in_(list(eligible_stages)),
        )
        .all()
    )

    candidates.sort(
        key=lambda a: (
            a.weighted_score,
            normalize_gpa(a.gpa, scholarship.grade_scale),
            -a.id,
        ),
        reverse=True,
    )

    awarded_ids: List[int] = []
    waitlisted_ids: List[int] = []

    for idx, applicant in enumerate(candidates):
        if idx < effective_slots:
            applicant.stage = "Awarded"
            awarded_ids.append(applicant.id)
        else:
            applicant.stage = "Waitlisted"
            waitlisted_ids.append(applicant.id)

    budget_used = round(len(awarded_ids) * (scholarship.award_amount or 0.0), 2)

    log_audit(
        db=db,
        user=actor,
        action="AUTO_ALLOCATE",
        entity_type="Scholarship",
        entity_id=scholarship.id,
        details=(
            f"Auto-allocated '{scholarship.name}': {len(awarded_ids)} awarded, "
            f"{len(waitlisted_ids)} waitlisted (effective slots: {effective_slots}, "
            f"budget used: {scholarship.currency} {budget_used:,.2f})."
        ),
    )

    return awarded_ids, waitlisted_ids, effective_slots, budget_used
