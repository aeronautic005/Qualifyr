from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, default="reviewer")  # admin | reviewer
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


class Scholarship(Base):
    __tablename__ = "scholarships"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, default="", nullable=False)
    currency = Column(String(16), default="PHP", nullable=False)
    total_budget = Column(Float, default=0.0, nullable=False)
    award_amount = Column(Float, default=0.0, nullable=False)
    max_slots = Column(Integer, default=10, nullable=False)
    grade_scale = Column(String(16), default="0-100", nullable=False)  # 0-100 | 1.0-4.0 | 1.0-5.0
    min_gpa = Column(Float, default=90.0, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    criteria = relationship(
        "RubricCriterion",
        back_populates="scholarship",
        cascade="all, delete-orphan",
        order_by="RubricCriterion.id",
    )
    required_documents = relationship(
        "RequiredDocument",
        back_populates="scholarship",
        cascade="all, delete-orphan",
        order_by="RequiredDocument.id",
    )
    applicants = relationship(
        "Applicant",
        back_populates="scholarship",
        cascade="all, delete-orphan",
    )


class RubricCriterion(Base):
    __tablename__ = "rubric_criteria"

    id = Column(Integer, primary_key=True, index=True)
    scholarship_id = Column(Integer, ForeignKey("scholarships.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    weight_percent = Column(Float, nullable=False)  # All criteria for a scholarship sum to 100
    max_score = Column(Float, default=100.0, nullable=False)
    is_gpa_linked = Column(Boolean, default=False, nullable=False)

    scholarship = relationship("Scholarship", back_populates="criteria")


class RequiredDocument(Base):
    __tablename__ = "required_documents"

    id = Column(Integer, primary_key=True, index=True)
    scholarship_id = Column(Integer, ForeignKey("scholarships.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(150), nullable=False)
    is_mandatory = Column(Boolean, default=True, nullable=False)

    scholarship = relationship("Scholarship", back_populates="required_documents")


class Applicant(Base):
    __tablename__ = "applicants"
    __table_args__ = (
        UniqueConstraint("scholarship_id", "student_id", name="uq_scholarship_student_id"),
    )

    id = Column(Integer, primary_key=True, index=True)
    scholarship_id = Column(Integer, ForeignKey("scholarships.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(String(64), nullable=False, index=True)
    blind_code = Column(String(32), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), default="", nullable=False)
    gpa = Column(Float, nullable=False)
    weighted_score = Column(Float, default=0.0, nullable=False)
    eligibility_status = Column(String(32), default="Not Qualified", nullable=False)  # Qualified | Pending Docs | Not Qualified
    eligibility_notes = Column(Text, default="", nullable=False)
    stage = Column(String(32), default="Applied", nullable=False)  # Applied | Screened | Interview | Finalist | Awarded | Waitlisted | Rejected
    notes = Column(Text, default="", nullable=False)
    is_archived = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    scholarship = relationship("Scholarship", back_populates="applicants")
    scores = relationship(
        "ApplicantScore",
        back_populates="applicant",
        cascade="all, delete-orphan",
    )
    documents = relationship(
        "ApplicantDocument",
        back_populates="applicant",
        cascade="all, delete-orphan",
    )


class ApplicantScore(Base):
    __tablename__ = "applicant_scores"
    __table_args__ = (
        UniqueConstraint("applicant_id", "criterion_id", name="uq_applicant_criterion"),
    )

    id = Column(Integer, primary_key=True, index=True)
    applicant_id = Column(Integer, ForeignKey("applicants.id", ondelete="CASCADE"), nullable=False, index=True)
    criterion_id = Column(Integer, ForeignKey("rubric_criteria.id", ondelete="CASCADE"), nullable=False, index=True)
    raw_score = Column(Float, default=0.0, nullable=False)
    scored_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    applicant = relationship("Applicant", back_populates="scores")
    criterion = relationship("RubricCriterion")


class ApplicantDocument(Base):
    __tablename__ = "applicant_documents"
    __table_args__ = (
        UniqueConstraint("applicant_id", "required_document_id", name="uq_applicant_req_doc"),
    )

    id = Column(Integer, primary_key=True, index=True)
    applicant_id = Column(Integer, ForeignKey("applicants.id", ondelete="CASCADE"), nullable=False, index=True)
    required_document_id = Column(Integer, ForeignKey("required_documents.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(32), default="Missing", nullable=False)  # Missing | Submitted | Verified
    file_path = Column(String(500), nullable=True)
    file_name = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    applicant = relationship("Applicant", back_populates="documents")
    required_document = relationship("RequiredDocument")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    user_name = Column(String(255), nullable=False)
    user_role = Column(String(32), nullable=False)
    action = Column(String(64), nullable=False, index=True)
    entity_type = Column(String(64), nullable=False)
    entity_id = Column(Integer, nullable=True)
    details = Column(Text, default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)
