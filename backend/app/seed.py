from sqlalchemy.orm import Session

from app.auth import hash_password
from app.models import (
    Applicant,
    ApplicantDocument,
    ApplicantScore,
    RequiredDocument,
    RubricCriterion,
    Scholarship,
    User,
)
from app.services.audit import log_audit
from app.services.scoring import recalculate_applicant


def seed_database(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    # 1. Seed Demo Accounts
    admin = User(
        email="admin@qualifyr.edu",
        full_name="Dr. Elena Reyes",
        password_hash=hash_password("admin123"),
        role="admin",
    )
    reviewer = User(
        email="reviewer@qualifyr.edu",
        full_name="Prof. Marco Santos",
        password_hash=hash_password("review123"),
        role="reviewer",
    )
    db.add_all([admin, reviewer])
    db.flush()

    # 2. Seed 3 Scholarship Programs (PHP default)
    s1 = Scholarship(
        name="Academic Excellence Merit Grant",
        description="Full tuition and stipend support for top-performing honors students across all colleges.",
        currency="PHP",
        total_budget=250000.0,
        award_amount=50000.0,
        max_slots=5,
        grade_scale="0-100",
        min_gpa=90.0,
        is_active=True,
    )
    s2 = Scholarship(
        name="STEM Innovation Scholarship",
        description="Supports engineering, computer science, and natural science students with strong research potential.",
        currency="PHP",
        total_budget=160000.0,
        award_amount=40000.0,
        max_slots=4,
        grade_scale="1.0-5.0",
        min_gpa=1.75,
        is_active=True,
    )
    s3 = Scholarship(
        name="Community & Financial Aid Grant",
        description="Need-and-merit scholarship empowering community leaders with financial assistance.",
        currency="PHP",
        total_budget=150000.0,
        award_amount=30000.0,
        max_slots=5,
        grade_scale="1.0-4.0",
        min_gpa=3.0,
        is_active=True,
    )
    db.add_all([s1, s2, s3])
    db.flush()

    # Criteria per scholarship (sum = 100%)
    s1_criteria = [
        RubricCriterion(scholarship_id=s1.id, name="Academic GPA", weight_percent=40, max_score=100, is_gpa_linked=True),
        RubricCriterion(scholarship_id=s1.id, name="Qualifying Exam", weight_percent=35, max_score=100, is_gpa_linked=False),
        RubricCriterion(scholarship_id=s1.id, name="Panel Interview", weight_percent=25, max_score=100, is_gpa_linked=False),
    ]
    s2_criteria = [
        RubricCriterion(scholarship_id=s2.id, name="General Weighted Average", weight_percent=35, max_score=100, is_gpa_linked=True),
        RubricCriterion(scholarship_id=s2.id, name="Technical Assessment", weight_percent=40, max_score=100, is_gpa_linked=False),
        RubricCriterion(scholarship_id=s2.id, name="Research Proposal", weight_percent=25, max_score=100, is_gpa_linked=False),
    ]
    s3_criteria = [
        RubricCriterion(scholarship_id=s3.id, name="Cumulative GPA", weight_percent=30, max_score=100, is_gpa_linked=True),
        RubricCriterion(scholarship_id=s3.id, name="Financial Need Index", weight_percent=40, max_score=100, is_gpa_linked=False),
        RubricCriterion(scholarship_id=s3.id, name="Community Impact Essay", weight_percent=30, max_score=100, is_gpa_linked=False),
    ]
    db.add_all(s1_criteria + s2_criteria + s3_criteria)

    # Required Documents per scholarship
    s1_docs = [
        RequiredDocument(scholarship_id=s1.id, name="Official Transcript of Records", is_mandatory=True),
        RequiredDocument(scholarship_id=s1.id, name="Valid Student ID", is_mandatory=True),
        RequiredDocument(scholarship_id=s1.id, name="Faculty Recommendation Letter", is_mandatory=True),
    ]
    s2_docs = [
        RequiredDocument(scholarship_id=s2.id, name="Certified Grade Report (GWA)", is_mandatory=True),
        RequiredDocument(scholarship_id=s2.id, name="STEM Project Portfolio", is_mandatory=True),
        RequiredDocument(scholarship_id=s2.id, name="Valid Student ID", is_mandatory=True),
    ]
    s3_docs = [
        RequiredDocument(scholarship_id=s3.id, name="Transcript / Grade Summary", is_mandatory=True),
        RequiredDocument(scholarship_id=s3.id, name="Certificate of Indigency / Income", is_mandatory=True),
        RequiredDocument(scholarship_id=s3.id, name="Community Service Endorsement", is_mandatory=True),
    ]
    db.add_all(s1_docs + s2_docs + s3_docs)
    db.flush()

    # 3. Seed 15 Realistic Applicants
    sample_applicants = [
        # Scholarship 1 (0-100 scale, min_gpa 90)
        (s1, "2026-001", "BLIND-001", "Sofia Mendoza", "sofia.mendoza@student.edu", 96.5, "Awarded", [95, 92], ["Verified", "Verified", "Verified"]),
        (s1, "2026-002", "BLIND-002", "Liam Villanueva", "liam.villanueva@student.edu", 94.2, "Awarded", [91, 89], ["Verified", "Verified", "Verified"]),
        (s1, "2026-003", "BLIND-003", "Chloe Bautista", "chloe.bautista@student.edu", 93.0, "Finalist", [90, 94], ["Verified", "Verified", "Verified"]),
        (s1, "2026-004", "BLIND-004", "Noah Soriano", "noah.soriano@student.edu", 91.5, "Finalist", [88, 86], ["Verified", "Verified", "Verified"]),
        (s1, "2026-005", "BLIND-005", "Amara Dizon", "amara.dizon@student.edu", 92.4, "Interview", [84, 82], ["Verified", "Submitted", "Verified"]),
        (s1, "2026-006", "BLIND-006", "Ethan Pascual", "ethan.pascual@student.edu", 86.0, "Rejected", [79, 75], ["Verified", "Verified", "Verified"]),
        # Scholarship 2 (1.0-5.0 GWA, min_gpa 1.75)
        (s2, "2026-101", "BLIND-007", "Gabriel Navarro", "gabriel.navarro@student.edu", 1.25, "Awarded", [94, 91], ["Verified", "Verified", "Verified"]),
        (s2, "2026-102", "BLIND-008", "Hannah Ocampo", "hannah.ocampo@student.edu", 1.40, "Finalist", [90, 88], ["Verified", "Verified", "Verified"]),
        (s2, "2026-103", "BLIND-009", "Lucas Mercado", "lucas.mercado@student.edu", 1.60, "Interview", [85, 87], ["Verified", "Verified", "Verified"]),
        (s2, "2026-104", "BLIND-010", "Maya Aquino", "maya.aquino@student.edu", 1.50, "Screened", [82, 80], ["Verified", "Missing", "Verified"]),
        (s2, "2026-105", "BLIND-011", "Daniel Ramos", "daniel.ramos@student.edu", 2.25, "Rejected", [76, 72], ["Verified", "Verified", "Verified"]),
        # Scholarship 3 (1.0-4.0 GPA, min_gpa 3.0)
        (s3, "2026-201", "BLIND-012", "Isabella Cruz", "isabella.cruz@student.edu", 3.85, "Awarded", [96, 93], ["Verified", "Verified", "Verified"]),
        (s3, "2026-202", "BLIND-013", "Miguel Torres", "miguel.torres@student.edu", 3.60, "Finalist", [92, 89], ["Verified", "Verified", "Verified"]),
        (s3, "2026-203", "BLIND-014", "Zoe Fernandez", "zoe.fernandez@student.edu", 3.45, "Waitlisted", [88, 85], ["Verified", "Verified", "Verified"]),
        (s3, "2026-204", "BLIND-015", "Rafael Castillo", "rafael.castillo@student.edu", 3.20, "Applied", [80, 78], ["Submitted", "Missing", "Verified"]),
    ]

    criteria_by_s = {s1.id: s1_criteria, s2.id: s2_criteria, s3.id: s3_criteria}
    docs_by_s = {s1.id: s1_docs, s2.id: s2_docs, s3.id: s3_docs}

    for sch, sid, bcode, name, email, gpa, stage, non_gpa_scores, doc_statuses in sample_applicants:
        app = Applicant(
            scholarship_id=sch.id,
            student_id=sid,
            blind_code=bcode,
            full_name=name,
            email=email,
            gpa=gpa,
            stage=stage,
        )
        db.add(app)
        db.flush()

        non_gpa_idx = 0
        for crit in criteria_by_s[sch.id]:
            raw = 0.0 if crit.is_gpa_linked else non_gpa_scores[non_gpa_idx]
            if not crit.is_gpa_linked:
                non_gpa_idx += 1
            db.add(
                ApplicantScore(
                    applicant_id=app.id,
                    criterion_id=crit.id,
                    raw_score=raw,
                    scored_by_id=reviewer.id,
                )
            )

        for req_doc, d_status in zip(docs_by_s[sch.id], doc_statuses):
            db.add(
                ApplicantDocument(
                    applicant_id=app.id,
                    required_document_id=req_doc.id,
                    status=d_status,
                )
            )

        db.flush()
        db.refresh(app)
        recalculate_applicant(db, app)

    log_audit(db, admin, "SYSTEM_SEEDED", "System", None, "Initialized Qualifyr demo workspace with 3 programs and 15 applicants.")
    log_audit(db, reviewer, "SCORES_UPDATED", "Applicant", 1, "Completed blind rubric evaluation for BLIND-001.")
    log_audit(db, admin, "STAGE_CHANGED", "Applicant", 1, "Moved BLIND-001 from 'Finalist' to 'Awarded'.")
    db.commit()
