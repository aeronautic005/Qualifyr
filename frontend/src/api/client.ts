import type {
  Applicant,
  ApplicantStage,
  AuditLogEntry,
  AuthResponse,
  AutoAllocateResult,
  DashboardSummary,
  DecisionNotice,
  DocumentStatus,
  RankingEntry,
  RequiredDocument,
  RubricCriterion,
  Scholarship,
  User,
} from "../types";

const TOKEN_KEY = "qualifyr_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) {
        message = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
      }
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, full_name: string, password: string, role: "admin" | "reviewer") =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, full_name, password, role }),
    }),
  me: () => request<User>("/api/auth/me"),

  // Scholarships
  listScholarships: () => request<Scholarship[]>("/api/scholarships"),
  createScholarship: (payload: {
    name: string;
    description: string;
    currency: string;
    total_budget: number;
    award_amount: number;
    max_slots: number;
    grade_scale: string;
    min_gpa: number;
    is_active: boolean;
    criteria: RubricCriterion[];
    required_documents: RequiredDocument[];
  }) =>
    request<Scholarship>("/api/scholarships", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateScholarship: (id: number, payload: Partial<Scholarship>) =>
    request<Scholarship>(`/api/scholarships/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteScholarship: (id: number) =>
    request<void>(`/api/scholarships/${id}`, { method: "DELETE" }),

  // Applicants
  listApplicants: (params: {
    scholarship_id?: number | null;
    search?: string;
    stage?: string;
    eligibility?: string;
    include_archived?: boolean;
    blind_mode?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params.scholarship_id) qs.set("scholarship_id", String(params.scholarship_id));
    if (params.search) qs.set("search", params.search);
    if (params.stage) qs.set("stage", params.stage);
    if (params.eligibility) qs.set("eligibility", params.eligibility);
    if (params.include_archived) qs.set("include_archived", "true");
    if (params.blind_mode) qs.set("blind_mode", "true");
    return request<Applicant[]>(`/api/applicants?${qs.toString()}`);
  },
  getApplicant: (id: number, blind_mode = false) =>
    request<Applicant>(`/api/applicants/${id}?blind_mode=${blind_mode}`),
  createApplicant: (payload: {
    scholarship_id: number;
    student_id: string;
    full_name: string;
    email: string;
    gpa: number;
    stage?: ApplicantStage;
    notes?: string;
  }) =>
    request<Applicant>("/api/applicants", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateApplicant: (id: number, payload: Partial<Applicant>, blind_mode = false) =>
    request<Applicant>(`/api/applicants/${id}?blind_mode=${blind_mode}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  updateScores: (
    id: number,
    scores: { criterion_id: number; raw_score: number }[],
    blind_mode = false
  ) =>
    request<Applicant>(`/api/applicants/${id}/scores?blind_mode=${blind_mode}`, {
      method: "PUT",
      body: JSON.stringify({ scores }),
    }),
  updateStage: (id: number, stage: ApplicantStage, blind_mode = false) =>
    request<Applicant>(`/api/applicants/${id}/stage?blind_mode=${blind_mode}`, {
      method: "PATCH",
      body: JSON.stringify({ stage }),
    }),
  archiveApplicant: (id: number) =>
    request<Applicant>(`/api/applicants/${id}/archive`, { method: "POST" }),
  restoreApplicant: (id: number) =>
    request<Applicant>(`/api/applicants/${id}/restore`, { method: "POST" }),
  deleteApplicant: (id: number) =>
    request<void>(`/api/applicants/${id}`, { method: "DELETE" }),
  autoAllocate: (scholarship_id: number) =>
    request<AutoAllocateResult>("/api/applicants/auto-allocate", {
      method: "POST",
      body: JSON.stringify({ scholarship_id }),
    }),

  // Documents
  updateDocumentStatus: (
    applicantId: number,
    docId: number,
    status: DocumentStatus,
    blind_mode = false
  ) =>
    request<Applicant>(
      `/api/applicants/${applicantId}/documents/${docId}?blind_mode=${blind_mode}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    ),
  uploadDocumentFile: (
    applicantId: number,
    docId: number,
    file: File,
    blind_mode = false
  ) => {
    const formData = new FormData();
    formData.append("file", file);
    return request<Applicant>(
      `/api/applicants/${applicantId}/documents/${docId}/upload?blind_mode=${blind_mode}`,
      {
        method: "POST",
        body: formData,
      }
    );
  },

  // Reports & Audit
  getDashboard: (scholarship_id?: number | null, blind_mode = false) => {
    const qs = new URLSearchParams();
    if (scholarship_id) qs.set("scholarship_id", String(scholarship_id));
    if (blind_mode) qs.set("blind_mode", "true");
    return request<DashboardSummary>(`/api/reports/dashboard?${qs.toString()}`);
  },
  getRankings: (scholarship_id?: number | null, qualified_only = false, blind_mode = false) => {
    const qs = new URLSearchParams();
    if (scholarship_id) qs.set("scholarship_id", String(scholarship_id));
    if (qualified_only) qs.set("qualified_only", "true");
    if (blind_mode) qs.set("blind_mode", "true");
    return request<RankingEntry[]>(`/api/reports/rankings?${qs.toString()}`);
  },
  getDecisionNotice: (applicantId: number) =>
    request<DecisionNotice>(`/api/reports/decision-notice/${applicantId}`),
  downloadCsv: async (scholarship_id?: number | null) => {
    const token = getStoredToken();
    const qs = scholarship_id ? `?scholarship_id=${scholarship_id}` : "";
    const res = await fetch(`/api/reports/export/csv${qs}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error("Failed to export CSV.");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `qualifyr_report_${scholarship_id || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
  listAuditLogs: (action?: string) => {
    const qs = action ? `?action=${encodeURIComponent(action)}` : "";
    return request<AuditLogEntry[]>(`/api/audit${qs}`);
  },
  logBlindToggle: (enabled: boolean) =>
    request<AuditLogEntry>("/api/audit/blind-toggle", {
      method: "POST",
      body: JSON.stringify({ enabled }),
    }),
};
