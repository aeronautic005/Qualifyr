export type UserRole = "admin" | "reviewer";
export type GradeScale = "0-100" | "1.0-4.0" | "1.0-5.0";
export type EligibilityStatus = "Qualified" | "Pending Docs" | "Not Qualified";
export type ApplicantStage =
  | "Applied"
  | "Screened"
  | "Interview"
  | "Finalist"
  | "Awarded"
  | "Waitlisted"
  | "Rejected";
export type DocumentStatus = "Missing" | "Submitted" | "Verified";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface RubricCriterion {
  id?: number;
  scholarship_id?: number;
  name: string;
  weight_percent: number;
  max_score: number;
  is_gpa_linked: boolean;
}

export interface RequiredDocument {
  id?: number;
  scholarship_id?: number;
  name: string;
  is_mandatory: boolean;
}

export interface Scholarship {
  id: number;
  name: string;
  description: string;
  currency: string;
  total_budget: number;
  award_amount: number;
  max_slots: number;
  grade_scale: GradeScale;
  min_gpa: number;
  is_active: boolean;
  created_at: string;
  criteria: RubricCriterion[];
  required_documents: RequiredDocument[];
  applicant_count: number;
  qualified_count: number;
  awarded_count: number;
  budget_used: number;
  effective_slots: number;
}

export interface ApplicantScore {
  id: number;
  criterion_id: number;
  criterion_name: string;
  weight_percent: number;
  max_score: number;
  is_gpa_linked: boolean;
  raw_score: number;
  normalized_score: number;
}

export interface ApplicantDocument {
  id: number;
  required_document_id: number;
  document_name: string;
  is_mandatory: boolean;
  status: DocumentStatus;
  file_name?: string | null;
  file_url?: string | null;
}

export interface Applicant {
  id: number;
  scholarship_id: number;
  scholarship_name: string;
  grade_scale: GradeScale;
  student_id: string;
  blind_code: string;
  full_name: string;
  email: string;
  is_masked: boolean;
  gpa: number;
  normalized_gpa: number;
  weighted_score: number;
  eligibility_status: EligibilityStatus;
  eligibility_notes: string;
  stage: ApplicantStage;
  notes: string;
  is_archived: boolean;
  docs_completed: number;
  docs_required: number;
  created_at: string;
  updated_at: string;
  scores: ApplicantScore[];
  documents: ApplicantDocument[];
}

export interface DashboardSummary {
  kpis: {
    total_applicants: number;
    qualified: number;
    pending_docs: number;
    not_qualified: number;
    awarded: number;
    waitlisted: number;
    average_score: number;
    qualification_rate: number;
    active_scholarships: number;
  };
  eligibility_breakdown: { name: string; value: number }[];
  stage_breakdown: { stage: string; count: number }[];
  program_utilization: {
    id: number;
    name: string;
    currency: string;
    total_budget: number;
    budget_used: number;
    awarded_count: number;
    effective_slots: number;
    applicant_count: number;
    qualified_count: number;
  }[];
  top_performers: Applicant[];
  is_masked: boolean;
}

export interface RankingEntry {
  rank: number;
  applicant: Applicant;
}

export interface AutoAllocateResult {
  scholarship_id: number;
  effective_slots: number;
  awarded_count: number;
  waitlisted_count: number;
  budget_used: number;
  total_budget: number;
  currency: string;
  awarded_ids: number[];
  waitlisted_ids: number[];
}

export interface AuditLogEntry {
  id: number;
  user_id: number | null;
  user_name: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id: number | null;
  details: string;
  created_at: string;
}

export interface DecisionNotice {
  applicant_id: number;
  recipient_name: string;
  recipient_email: string;
  scholarship_name: string;
  stage: string;
  subject: string;
  body: string;
}
