import React, { useEffect, useState } from "react";
import {
  Archive,
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  FileUp,
  Mail,
  RotateCcw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { useApp } from "../context/AppContext";
import type { Applicant, ApplicantStage, DecisionNotice, DocumentStatus } from "../types";
import { DocStatusBadge, EligibilityBadge, StageBadge } from "./Badges";

const ALL_STAGES: ApplicantStage[] = [
  "Applied",
  "Screened",
  "Interview",
  "Finalist",
  "Awarded",
  "Waitlisted",
  "Rejected",
];

const REVIEWER_STAGES: ApplicantStage[] = ["Applied", "Screened", "Interview", "Finalist"];

export const ApplicantDrawer: React.FC = () => {
  const {
    user,
    blindMode,
    drawerApplicantId,
    closeApplicantDrawer,
    bumpDataVersion,
    refreshScholarships,
    toast,
  } = useApp();

  const [applicant, setApplicant] = useState<Applicant | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"overview" | "scoring" | "documents" | "notice">("overview");

  // Edit profile state (Admin)
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [gpa, setGpa] = useState("");
  const [notes, setNotes] = useState("");

  // Rubric score state
  const [scoreInputs, setScoreInputs] = useState<Record<number, string>>({});

  // Decision notice state
  const [notice, setNotice] = useState<DecisionNotice | null>(null);
  const [copied, setCopied] = useState(false);

  // Preview modal URL
  const [previewUrl, setPreviewUrl] = useState<{ url: string; name: string } | null>(null);

  const isAdmin = user?.role === "admin";

  const loadApplicant = async (id: number) => {
    setLoading(true);
    try {
      const data = await api.getApplicant(id, blindMode);
      setApplicant(data);
      setFullName(data.full_name);
      setStudentId(data.student_id);
      setEmail(data.email);
      setGpa(String(data.gpa));
      setNotes(data.notes || "");
      const map: Record<number, string> = {};
      data.scores.forEach((s) => {
        map[s.criterion_id] = String(s.raw_score);
      });
      setScoreInputs(map);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Failed to load applicant", "error");
      closeApplicantDrawer();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (drawerApplicantId) {
      setTab("overview");
      setNotice(null);
      setPreviewUrl(null);
      loadApplicant(drawerApplicantId);
    } else {
      setApplicant(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerApplicantId, blindMode]);

  useEffect(() => {
    if (tab === "notice" && applicant && isAdmin) {
      api
        .getDecisionNotice(applicant.id)
        .then(setNotice)
        .catch(() => setNotice(null));
    }
  }, [tab, applicant, isAdmin]);

  if (!drawerApplicantId) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicant) return;
    try {
      const updated = await api.updateApplicant(
        applicant.id,
        {
          ...(applicant.is_masked ? {} : { full_name: fullName, student_id: studentId, email }),
          gpa: Number(gpa),
          notes,
        },
        blindMode
      );
      setApplicant(updated);
      bumpDataVersion();
      refreshScholarships();
      toast("Applicant profile updated.", "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Failed to update", "error");
    }
  };

  const handleSaveScores = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicant) return;
    try {
      const payload = applicant.scores
        .filter((s) => !s.is_gpa_linked)
        .map((s) => ({
          criterion_id: s.criterion_id,
          raw_score: Number(scoreInputs[s.criterion_id] || 0),
        }));
      const updated = await api.updateScores(applicant.id, payload, blindMode);
      setApplicant(updated);
      bumpDataVersion();
      refreshScholarships();
      toast(`Rubric scores saved (Weighted: ${updated.weighted_score}).`, "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Failed to save scores", "error");
    }
  };

  const handleStageChange = async (nextStage: ApplicantStage) => {
    if (!applicant) return;
    try {
      const updated = await api.updateStage(applicant.id, nextStage, blindMode);
      setApplicant(updated);
      bumpDataVersion();
      refreshScholarships();
      toast(`Moved to ${nextStage}.`, "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Stage update failed", "error");
    }
  };

  const handleDocStatus = async (docId: number, status: DocumentStatus) => {
    if (!applicant) return;
    try {
      const updated = await api.updateDocumentStatus(applicant.id, docId, status, blindMode);
      setApplicant(updated);
      bumpDataVersion();
      refreshScholarships();
      toast("Document status updated.", "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  const handleFileUpload = async (docId: number, file: File) => {
    if (!applicant) return;
    try {
      const updated = await api.uploadDocumentFile(applicant.id, docId, file, blindMode);
      setApplicant(updated);
      bumpDataVersion();
      toast(`Uploaded ${file.name}.`, "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Upload failed", "error");
    }
  };

  const handleArchiveToggle = async () => {
    if (!applicant) return;
    try {
      const updated = applicant.is_archived
        ? await api.restoreApplicant(applicant.id)
        : await api.archiveApplicant(applicant.id);
      setApplicant(updated);
      bumpDataVersion();
      refreshScholarships();
      toast(updated.is_archived ? "Applicant archived." : "Applicant restored.", "info");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Action failed", "error");
    }
  };

  const handlePermanentDelete = async () => {
    if (!applicant) return;
    if (!window.confirm(`Permanently delete ${applicant.blind_code}? This cannot be undone.`)) return;
    try {
      await api.deleteApplicant(applicant.id);
      bumpDataVersion();
      refreshScholarships();
      toast("Applicant permanently deleted.", "info");
      closeApplicantDrawer();
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  const allowedStages = isAdmin ? ALL_STAGES : REVIEWER_STAGES;

  return (
    <div
      className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] flex justify-end no-print"
      onClick={closeApplicantDrawer}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-[#111113] h-full shadow-2xl border-l border-[#ECECEF] dark:border-[#242428] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#ECECEF] dark:border-[#242428] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold tracking-tight truncate">
                {loading || !applicant ? "Loading..." : applicant.full_name}
              </h3>
              {applicant?.is_masked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#18181B] text-white dark:bg-white dark:text-[#09090B]">
                  <EyeOff className="w-3 h-3" /> Blind
                </span>
              )}
            </div>
            {applicant && (
              <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-slate-500">
                <span className="font-mono">{applicant.student_id}</span>
                <span>·</span>
                <span>{applicant.scholarship_name}</span>
                <EligibilityBadge status={applicant.eligibility_status} />
                <StageBadge stage={applicant.stage} />
              </div>
            )}
          </div>
          <button
            onClick={closeApplicantDrawer}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 border-b border-slate-200 dark:border-slate-800 flex gap-5 text-sm">
          {(
            [
              { id: "overview" as const, label: "Overview" },
              { id: "scoring" as const, label: "Rubric Scoring" },
              { id: "documents" as const, label: "Documents" },
              ...(isAdmin ? [{ id: "notice" as const, label: "Decision Notice" }] : []),
            ]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3 font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? "border-[#18181B] text-[#18181B] dark:border-white dark:text-white"
                  : "border-transparent text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading || !applicant ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading applicant record...</div>
          ) : (
            <>
              {/* Summary Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 uppercase">Weighted Score</div>
                  <div className="text-xl font-bold text-[#18181B] dark:text-white mt-0.5">
                    {applicant.weighted_score}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 uppercase">
                    GPA ({applicant.grade_scale})
                  </div>
                  <div className="text-xl font-bold mt-0.5">{applicant.gpa}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div className="text-[11px] text-slate-500 uppercase">Verified Docs</div>
                  <div className="text-xl font-bold mt-0.5">
                    {applicant.docs_completed}/{applicant.docs_required}
                  </div>
                </div>
              </div>

              {/* Eligibility Note Banner */}
              <div className="p-3 rounded-lg text-xs bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                <span className="font-semibold">Screening Evaluation: </span>
                {applicant.eligibility_notes}
              </div>

              {/* OVERVIEW TAB */}
              {tab === "overview" && (
                <div className="space-y-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Pipeline Stage
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_STAGES.map((st) => {
                        const disabled = !allowedStages.includes(st);
                        const active = applicant.stage === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleStageChange(st)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              active
                                ? "bg-[#18181B] text-white border-[#18181B] dark:bg-white dark:text-[#09090B] dark:border-white"
                                : disabled
                                ? "opacity-40 cursor-not-allowed bg-[#F4F4F5] dark:bg-zinc-900 border-[#ECECEF] dark:border-zinc-800"
                                : "bg-white dark:bg-[#111113] border-[#E4E4E7] dark:border-zinc-700 hover:border-[#18181B]"
                            }`}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <form onSubmit={handleSaveProfile} className="space-y-3.5">
                    {!applicant.is_masked && (
                      <>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              Student ID
                            </label>
                            <input
                              disabled={!isAdmin}
                              value={studentId}
                              onChange={(e) => setStudentId(e.target.value)}
                              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                              Full Name
                            </label>
                            <input
                              disabled={!isAdmin}
                              value={fullName}
                              onChange={(e) => setFullName(e.target.value)}
                              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                            Email
                          </label>
                          <input
                            disabled={!isAdmin}
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                          />
                        </div>
                      </>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        GPA / GWA ({applicant.grade_scale})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!isAdmin}
                        value={gpa}
                        onChange={(e) => setGpa(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Committee Notes
                      </label>
                      <textarea
                        rows={3}
                        disabled={!isAdmin}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add screening remarks or interview notes..."
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                      />
                    </div>

                    {isAdmin && (
                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleArchiveToggle}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {applicant.is_archived ? (
                              <>
                                <RotateCcw className="w-3.5 h-3.5" /> Restore
                              </>
                            ) : (
                              <>
                                <Archive className="w-3.5 h-3.5" /> Archive
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handlePermanentDelete}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>

                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-semibold"
                        >
                          <Save className="w-3.5 h-3.5" /> Save Changes
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* RUBRIC SCORING TAB */}
              {tab === "scoring" && (
                <form onSubmit={handleSaveScores} className="space-y-4">
                  <p className="text-xs text-slate-500">
                    Enter raw scores for each rubric criterion. GPA-linked criteria automatically
                    normalize from the applicant&apos;s GPA ({applicant.grade_scale}).
                  </p>
                  <div className="space-y-3">
                    {applicant.scores.map((s) => (
                      <div
                        key={s.criterion_id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="text-sm font-semibold">{s.criterion_name}</div>
                            <div className="text-xs text-slate-500">
                              Weight: {s.weight_percent}% · Max: {s.max_score}
                              {s.is_gpa_linked && " · Auto-synced from GPA"}
                            </div>
                          </div>
                          <span className="text-xs font-mono font-semibold text-teal-700 dark:text-teal-400">
                            {s.normalized_score}%
                          </span>
                        </div>
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={s.max_score}
                          disabled={s.is_gpa_linked}
                          value={scoreInputs[s.criterion_id] ?? String(s.raw_score)}
                          onChange={(e) =>
                            setScoreInputs((prev) => ({
                              ...prev,
                              [s.criterion_id]: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 disabled:opacity-60"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-semibold"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Rubric Scores
                    </button>
                  </div>
                </form>
              )}

              {/* DOCUMENTS TAB */}
              {tab === "documents" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500">
                    Mark each required document as Missing, Submitted, or Verified. Optionally attach
                    a PDF or image file for inline review.
                  </p>
                  {applicant.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium">
                            {doc.document_name}
                            {doc.is_mandatory && (
                              <span className="ml-1.5 text-[10px] uppercase text-rose-600 font-semibold">
                                Required
                              </span>
                            )}
                          </div>
                          {doc.file_name && doc.file_url && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewUrl({ url: doc.file_url!, name: doc.file_name! })
                              }
                              className="inline-flex items-center gap-1 text-xs text-teal-700 dark:text-teal-400 hover:underline mt-1"
                            >
                              <ExternalLink className="w-3 h-3" /> Preview {doc.file_name}
                            </button>
                          )}
                        </div>
                        <DocStatusBadge status={doc.status} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex gap-1.5">
                          {(["Missing", "Submitted", "Verified"] as DocumentStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => handleDocStatus(doc.id, st)}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                                doc.status === st
                                  ? "bg-[#18181B] text-white border-[#18181B] dark:bg-white dark:text-[#09090B] dark:border-white"
                                  : "bg-white dark:bg-[#111113] border-[#E4E4E7] dark:border-zinc-700 hover:border-[#18181B]"
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>

                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                          <FileUp className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                          <span>{doc.file_name ? "Replace File" : "Attach PDF/Image"}</span>
                          <input
                            type="file"
                            accept=".pdf,.png,.jpg,.jpeg,.webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleFileUpload(doc.id, f);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ))}

                  {previewUrl && (
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>Preview: {previewUrl.name}</span>
                        <button
                          type="button"
                          onClick={() => setPreviewUrl(null)}
                          className="text-slate-500 hover:text-slate-800"
                        >
                          Close
                        </button>
                      </div>
                      {previewUrl.name.toLowerCase().endsWith(".pdf") ? (
                        <iframe
                          src={previewUrl.url}
                          title={previewUrl.name}
                          className="w-full h-64 rounded border border-slate-200 dark:border-slate-700 bg-white"
                        />
                      ) : (
                        <img
                          src={previewUrl.url}
                          alt={previewUrl.name}
                          className="max-h-64 rounded border border-slate-200 dark:border-slate-700 mx-auto"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* DECISION NOTICE TAB */}
              {tab === "notice" && isAdmin && (
                <div className="space-y-3">
                  {!notice ? (
                    <div className="text-xs text-slate-500">Generating decision notice preview...</div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                          <span>To: {notice.recipient_email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`Subject: ${notice.subject}\n\n${notice.body}`);
                            setCopied(true);
                            toast("Decision notice copied to clipboard.", "success");
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-medium"
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? "Copied" : "Copy Notice"}
                        </button>
                      </div>
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                        <div className="text-xs font-semibold text-slate-500 uppercase">Subject</div>
                        <div className="text-sm font-semibold">{notice.subject}</div>
                        <div className="border-t border-slate-200 dark:border-slate-700 my-2" />
                        <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {notice.body}
                        </pre>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
