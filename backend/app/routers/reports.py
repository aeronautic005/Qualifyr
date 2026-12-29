import csv
import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.auth import get_current_user, require_admin
from app.database import get_db
from app.models import Applicant, Scholarship, User
from app.routers.applicants import _should_mask, serialize_applicant
from app.schemas import DecisionNoticeOut
from app.services.scoring import compute_effective_slots, normalize_gpa

router = APIRouter(prefix="/api/reports", tags=["Reports"])

STAGES_ORDER = ["Applied", "Screened", "Interview", "Finalist", "Awarded", "Waitlisted", "Rejected"]


@router.get("/dashboard")
def get_dashboard_summary(
    scholarship_id: Optional[int] = Query(default=None),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mask = _should_mask(current_user, blind_mode)

    s_query = db.query(Scholarship)
    if scholarship_id is not None:
        s_query = s_query.filter(Scholarship.id == scholarship_id)
    scholarships = s_query.all()

    a_query = db.query(Applicant).filter(Applicant.is_archived == False)
    if scholarship_id is not None:
        a_query = a_query.filter(Applicant.scholarship_id == scholarship_id)
    applicants = a_query.all()

    total = len(applicants)
    qualified = sum(1 for a in applicants if a.eligibility_status == "Qualified")
    pending_docs = sum(1 for a in applicants if a.eligibility_status == "Pending Docs")
    not_qualified = sum(1 for a in applicants if a.eligibility_status == "Not Qualified")
    awarded = sum(1 for a in applicants if a.stage == "Awarded")
    waitlisted = sum(1 for a in applicants if a.stage == "Waitlisted")
    avg_score = round(sum(a.weighted_score for a in applicants) / total, 2) if total > 0 else 0.0
    qualification_rate = round((qualified / total) * 100.0, 1) if total > 0 else 0.0

    stage_counts = {stage: 0 for stage in STAGES_ORDER}
    for a in applicants:
        stage_counts[a.stage] = stage_counts.get(a.stage, 0) + 1

    ranked = sorted(
        applicants,
        key=lambda a: (a.weighted_score, normalize_gpa(a.gpa, a.scholarship.grade_scale)),
        reverse=True,
    )
    top_performers = [serialize_applicant(a, mask) for a in ranked[:5]]

    program_utilization = []
    for s in scholarships:
        s_apps = [a for a in applicants if a.scholarship_id == s.id]
        s_awarded = sum(1 for a in s_apps if a.stage == "Awarded")
        eff_slots = compute_effective_slots(s)
        used = round(s_awarded * (s.award_amount or 0.0), 2)
        program_utilization.append(
            {
                "id": s.id,
                "name": s.name,
                "currency": s.currency,
                "total_budget": s.total_budget,
                "budget_used": used,
                "awarded_count": s_awarded,
                "effective_slots": eff_slots,
                "applicant_count": len(s_apps),
                "qualified_count": sum(1 for a in s_apps if a.eligibility_status == "Qualified"),
            }
        )

    return {
        "kpis": {
            "total_applicants": total,
            "qualified": qualified,
            "pending_docs": pending_docs,
            "not_qualified": not_qualified,
            "awarded": awarded,
            "waitlisted": waitlisted,
            "average_score": avg_score,
            "qualification_rate": qualification_rate,
            "active_scholarships": sum(1 for s in scholarships if s.is_active),
        },
        "eligibility_breakdown": [
            {"name": "Qualified", "value": qualified},
            {"name": "Pending Docs", "value": pending_docs},
            {"name": "Not Qualified", "value": not_qualified},
        ],
        "stage_breakdown": [{"stage": st, "count": stage_counts[st]} for st in STAGES_ORDER],
        "program_utilization": program_utilization,
        "top_performers": top_performers,
        "is_masked": mask,
    }


@router.get("/rankings")
def get_rankings(
    scholarship_id: Optional[int] = Query(default=None),
    qualified_only: bool = Query(default=False),
    blind_mode: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    mask = _should_mask(current_user, blind_mode)
    query = db.query(Applicant).filter(Applicant.is_archived == False)
    if scholarship_id is not None:
        query = query.filter(Applicant.scholarship_id == scholarship_id)
    if qualified_only:
        query = query.filter(Applicant.eligibility_status == "Qualified")

    applicants = query.all()
    applicants.sort(
        key=lambda a: (a.weighted_score, normalize_gpa(a.gpa, a.scholarship.grade_scale), -a.id),
        reverse=True,
    )

    return [
        {
            "rank": idx,
            "applicant": serialize_applicant(a, mask),
        }
        for idx, a in enumerate(applicants, start=1)
    ]


@router.get("/export/csv")
def export_csv(
    scholarship_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    query = db.query(Applicant).filter(Applicant.is_archived == False)
    if scholarship_id is not None:
        query = query.filter(Applicant.scholarship_id == scholarship_id)

    applicants = query.all()
    applicants.sort(
        key=lambda a: (a.weighted_score, normalize_gpa(a.gpa, a.scholarship.grade_scale)),
        reverse=True,
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Rank",
            "Blind Code",
            "Student ID",
            "Full Name",
            "Email",
            "Scholarship",
            "GPA",
            "Scale",
            "Weighted Score",
            "Eligibility",
            "Stage",
            "Eligibility Notes",
        ]
    )

    for idx, a in enumerate(applicants, start=1):
        writer.writerow(
            [
                idx,
                a.blind_code,
                a.student_id,
                a.full_name,
                a.email,
                a.scholarship.name,
                a.gpa,
                a.scholarship.grade_scale,
                a.weighted_score,
                a.eligibility_status,
                a.stage,
                a.eligibility_notes,
            ]
        )

    output.seek(0)
    filename = f"qualifyr_report_{scholarship_id or 'all'}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/decision-notice/{applicant_id}", response_model=DecisionNoticeOut)
def get_decision_notice(
    applicant_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
):
    applicant = db.query(Applicant).filter(Applicant.id == applicant_id).first()
    if not applicant:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    s = applicant.scholarship
    amount_str = f"{s.currency} {s.award_amount:,.2f}"

    if applicant.stage == "Awarded":
        subject = f"Congratulations! You Have Been Awarded the {s.name}"
        body = (
            f"Dear {applicant.full_name},\n\n"
            f"We are pleased to inform you that after a thorough and blind merit review by the Scholarship Committee, "
            f"you have been selected as an official recipient of the {s.name}.\n\n"
            f"Award Summary:\n"
            f"- Program: {s.name}\n"
            f"- Grant Value: {amount_str}\n"
            f"- Weighted Evaluation Score: {applicant.weighted_score} / 100\n\n"
            f"Please reply within 7 business days to confirm your acceptance and complete scholar onboarding.\n\n"
            f"Warm regards,\n"
            f"Scholarship Selection Committee — Qualifyr"
        )
    elif applicant.stage == "Waitlisted":
        subject = f"Scholarship Application Update: Waitlisted for {s.name}"
        body = (
            f"Dear {applicant.full_name},\n\n"
            f"Thank you for applying to the {s.name}. Your application met all academic and documentation requirements "
            f"(Weighted Score: {applicant.weighted_score} / 100).\n\n"
            f"Due to limited funded slots for this cycle, your application has been placed on our priority Waitlist. "
            f"Should an award slot become available, we will contact you immediately.\n\n"
            f"Warm regards,\n"
            f"Scholarship Selection Committee — Qualifyr"
        )
    elif applicant.stage == "Rejected":
        subject = f"Scholarship Application Decision — {s.name}"
        body = (
            f"Dear {applicant.full_name},\n\n"
            f"Thank you for your interest in the {s.name}. After careful review of all submissions for this cycle, "
            f"we regret to inform you that we are unable to offer you a scholarship award at this time.\n\n"
            f"Evaluation Note: {applicant.eligibility_notes}\n\n"
            f"We encourage you to apply again in future cycles and wish you continued success in your studies.\n\n"
            f"Sincerely,\n"
            f"Scholarship Selection Committee — Qualifyr"
        )
    else:
        subject = f"Application Status Update ({applicant.stage}) — {s.name}"
        body = (
            f"Dear {applicant.full_name},\n\n"
            f"This is an update regarding your application for the {s.name}.\n\n"
            f"Current Stage: {applicant.stage}\n"
            f"Eligibility Status: {applicant.eligibility_status}\n"
            f"Notes: {applicant.eligibility_notes}\n\n"
            f"We will notify you once the committee completes the next phase of screening.\n\n"
            f"Best regards,\n"
            f"Scholarship Selection Committee — Qualifyr"
        )

    return DecisionNoticeOut(
        applicant_id=applicant.id,
        recipient_name=applicant.full_name,
        recipient_email=applicant.email or f"{applicant.student_id.lower()}@student.edu",
        scholarship_name=s.name,
        stage=applicant.stage,
        subject=subject,
        body=body,
    )
