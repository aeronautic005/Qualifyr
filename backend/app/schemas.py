from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# ---------------- AUTH ----------------
class UserRegister(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="reviewer", pattern="^(admin|reviewer)$")


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    full_name: str
    role: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------------- SCHOLARSHIPS & RUBRICS ----------------
class RubricCriterionIn(BaseModel):
    id: Optional[int] = None
    name: str = Field(..., min_length=1, max_length=120)
    weight_percent: float = Field(..., gt=0, le=100)
    max_score: float = Field(default=100.0, gt=0)
    is_gpa_linked: bool = False


class RubricCriterionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    scholarship_id: int
    name: str
    weight_percent: float
    max_score: float
    is_gpa_linked: bool


class RequiredDocumentIn(BaseModel):
    id: Optional[int] = None
    name: str = Field(..., min_length=1, max_length=150)
    is_mandatory: bool = True


class RequiredDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    scholarship_id: int
    name: str
    is_mandatory: bool


class ScholarshipCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    description: str = ""
    currency: str = Field(default="PHP", min_length=1, max_length=16)
    total_budget: float = Field(default=0.0, ge=0)
    award_amount: float = Field(default=0.0, ge=0)
    max_slots: int = Field(default=10, ge=1)
    grade_scale: str = Field(default="0-100", pattern="^(0-100|1\\.0-4\\.0|1\\.0-5\\.0)$")
    min_gpa: float = Field(default=90.0, ge=0)
    is_active: bool = True
    criteria: List[RubricCriterionIn] = Field(default_factory=list)
    required_documents: List[RequiredDocumentIn] = Field(default_factory=list)


class ScholarshipUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    description: Optional[str] = None
    currency: Optional[str] = Field(default=None, min_length=1, max_length=16)
    total_budget: Optional[float] = Field(default=None, ge=0)
    award_amount: Optional[float] = Field(default=None, ge=0)
    max_slots: Optional[int] = Field(default=None, ge=1)
    grade_scale: Optional[str] = Field(default=None, pattern="^(0-100|1\\.0-4\\.0|1\\.0-5\\.0)$")
    min_gpa: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None
    criteria: Optional[List[RubricCriterionIn]] = None
    required_documents: Optional[List[RequiredDocumentIn]] = None


class ScholarshipOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    description: str
    currency: str
    total_budget: float
    award_amount: float
    max_slots: int
    grade_scale: str
    min_gpa: float
    is_active: bool
    created_at: datetime
    criteria: List[RubricCriterionOut] = []
    required_documents: List[RequiredDocumentOut] = []
    applicant_count: int = 0
    qualified_count: int = 0
    awarded_count: int = 0
    budget_used: float = 0.0
    effective_slots: int = 0


# ---------------- APPLICANTS, SCORES & DOCS ----------------
class ScoreInput(BaseModel):
    criterion_id: int
    raw_score: float = Field(..., ge=0)


class ApplicantScoreOut(BaseModel):
    id: int
    criterion_id: int
    criterion_name: str
    weight_percent: float
    max_score: float
    is_gpa_linked: bool
    raw_score: float
    normalized_score: float


class ApplicantDocumentOut(BaseModel):
    id: int
    required_document_id: int
    document_name: str
    is_mandatory: bool
    status: str
    file_name: Optional[str] = None
    file_url: Optional[str] = None


class ApplicantCreate(BaseModel):
    scholarship_id: int
    student_id: str = Field(..., min_length=1, max_length=64)
    full_name: str = Field(..., min_length=2, max_length=255)
    email: str = ""
    gpa: float = Field(..., ge=0)
    stage: str = Field(default="Applied")
    notes: str = ""
    scores: List[ScoreInput] = Field(default_factory=list)


class ApplicantUpdate(BaseModel):
    student_id: Optional[str] = Field(default=None, min_length=1, max_length=64)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    email: Optional[str] = None
    gpa: Optional[float] = Field(default=None, ge=0)
    stage: Optional[str] = None
    notes: Optional[str] = None


class ScoresBulkUpdate(BaseModel):
    scores: List[ScoreInput]


class StageUpdate(BaseModel):
    stage: str = Field(..., pattern="^(Applied|Screened|Interview|Finalist|Awarded|Waitlisted|Rejected)$")


class DocumentStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(Missing|Submitted|Verified)$")


class ApplicantOut(BaseModel):
    id: int
    scholarship_id: int
    scholarship_name: str
    grade_scale: str
    student_id: str
    blind_code: str
    full_name: str
    email: str
    is_masked: bool = False
    gpa: float
    normalized_gpa: float
    weighted_score: float
    eligibility_status: str
    eligibility_notes: str
    stage: str
    notes: str
    is_archived: bool
    docs_completed: int
    docs_required: int
    created_at: datetime
    updated_at: datetime
    scores: List[ApplicantScoreOut] = []
    documents: List[ApplicantDocumentOut] = []


# ---------------- ALLOCATION & REPORTS ----------------
class AutoAllocateRequest(BaseModel):
    scholarship_id: int
    include_stages: List[str] = Field(default_factory=lambda: ["Finalist", "Interview", "Screened", "Applied", "Waitlisted"])


class AutoAllocateResponse(BaseModel):
    scholarship_id: int
    effective_slots: int
    awarded_count: int
    waitlisted_count: int
    budget_used: float
    total_budget: float
    currency: str
    awarded_ids: List[int]
    waitlisted_ids: List[int]


class AuditLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: Optional[int]
    user_name: str
    user_role: str
    action: str
    entity_type: str
    entity_id: Optional[int]
    details: str
    created_at: datetime


class DecisionNoticeOut(BaseModel):
    applicant_id: int
    recipient_name: str
    recipient_email: str
    scholarship_name: str
    stage: str
    subject: str
    body: str
