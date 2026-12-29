import React, { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { api } from "../api/client";
import { EligibilityBadge, formatCurrency } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, ApplicantStage } from "../types";

const PIPELINE_STAGES: ApplicantStage[] = [
  "Applied",
  "Screened",
  "Interview",
  "Finalist",
  "Awarded",
  "Waitlisted",
  "Rejected",
];

const NEXT_STAGE: Partial<Record<ApplicantStage, ApplicantStage>> = {
  Applied: "Screened",
  Screened: "Interview",
  Interview: "Finalist",
  Finalist: "Awarded",
};

export const PipelinePage: React.FC = () => {
  const {
    user,
    scholarships,
    selectedScholarshipId,
    setSelectedScholarshipId,
    blindMode,
    dataVersion,
    bumpDataVersion,
    refreshScholarships,
    openApplicantDrawer,
    toast,
  } = useApp();

  const isAdmin = user?.role === "admin";
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [allocating, setAllocating] = useState(false);

  const activeScholarship =
    scholarships.find((s) => s.id === selectedScholarshipId) || scholarships[0] || null;

  useEffect(() => {
    setLoading(true);
    api
      .listApplicants({
        scholarship_id: activeScholarship?.id,
        blind_mode: blindMode,
      })
      .then(setApplicants)
      .catch(() => setApplicants([]))
      .finally(() => setLoading(false));
  }, [activeScholarship?.id, blindMode, dataVersion]);

  const handleAutoAllocate = async () => {
    if (!activeScholarship) return;
    setAllocating(true);
    try {
      const res = await api.autoAllocate(activeScholarship.id);
      bumpDataVersion();
      await refreshScholarships();
      toast(
        `Auto-allocated: ${res.awarded_count}/${res.effective_slots} awarded, ${res.waitlisted_count} waitlisted.`,
        "success"
      );
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Auto-allocate failed", "error");
    } finally {
      setAllocating(false);
    }
  };

  const handleAdvance = async (e: React.MouseEvent, applicant: Applicant, target: ApplicantStage) => {
    e.stopPropagation();
    try {
      await api.updateStage(applicant.id, target, blindMode);
      bumpDataVersion();
      await refreshScholarships();
      toast(`Moved ${applicant.blind_code} to ${target}.`, "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Stage update failed", "error");
    }
  };

  const budgetPct =
    activeScholarship && activeScholarship.total_budget > 0
      ? Math.min(100, Math.round((activeScholarship.budget_used / activeScholarship.total_budget) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">
            Pipeline & Budget Allocation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Advance candidates across screening stages and run semi-automated slot & budget
            allocation.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!selectedScholarshipId && scholarships.length > 0 && (
            <select
              value={activeScholarship?.id ?? ""}
              onChange={(e) => setSelectedScholarshipId(Number(e.target.value))}
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              {scholarships.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          {isAdmin && activeScholarship && (
            <button
              onClick={handleAutoAllocate}
              disabled={allocating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {allocating ? "Allocating..." : "Auto-Allocate Qualified Scholars"}
            </button>
          )}
        </div>
      </div>

      {/* Live Budget & Slot Strip */}
      {activeScholarship && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                Active Program Allocation
              </div>
              <div className="text-base font-semibold mt-0.5">{activeScholarship.name}</div>
            </div>
            <div className="flex flex-wrap gap-6 text-xs">
              <div>
                <div className="text-slate-500">Awarded Slots</div>
                <div className="text-base font-bold text-teal-700 dark:text-teal-400">
                  {activeScholarship.awarded_count} / {activeScholarship.effective_slots}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Budget Utilized</div>
                <div className="text-base font-bold">
                  {formatCurrency(activeScholarship.budget_used, activeScholarship.currency)}{" "}
                  <span className="text-xs font-normal text-slate-500">
                    / {formatCurrency(activeScholarship.total_budget, activeScholarship.currency)}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-slate-500">Grant / Scholar</div>
                <div className="text-base font-bold">
                  {formatCurrency(activeScholarship.award_amount, activeScholarship.currency)}
                </div>
              </div>
            </div>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                activeScholarship.awarded_count > activeScholarship.effective_slots
                  ? "bg-rose-600"
                  : "bg-teal-600"
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Kanban Columns */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading pipeline...</div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => {
            const col = applicants.filter((a) => a.stage === stage);
            return (
              <div
                key={stage}
                className="w-64 shrink-0 bg-slate-100/80 dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {stage}
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {col.length}
                  </span>
                </div>

                <div className="space-y-2.5 min-h-[120px]">
                  {col.map((a) => {
                    const next = NEXT_STAGE[stage];
                    const canAdvance = next && (isAdmin || next !== "Awarded");
                    return (
                      <div
                        key={a.id}
                        onClick={() => openApplicantDrawer(a.id)}
                        className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm hover:border-teal-600 cursor-pointer transition-all space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{a.full_name}</div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {a.student_id}
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400">
                            {a.weighted_score}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <EligibilityBadge status={a.eligibility_status} />
                          <span className="text-[11px] text-slate-500">
                            Docs {a.docs_completed}/{a.docs_required}
                          </span>
                        </div>

                        {canAdvance && next && (
                          <button
                            onClick={(e) => handleAdvance(e, a, next)}
                            className="w-full mt-1 py-1 px-2 rounded-md text-[11px] font-medium bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 hover:text-teal-800 dark:hover:bg-teal-950/60 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1 transition-colors"
                          >
                            Move to {next} <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
