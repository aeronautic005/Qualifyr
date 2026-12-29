import React, { useEffect, useState } from "react";
import { Check, Copy, Download, Mail, Printer } from "lucide-react";
import { api } from "../api/client";
import { formatCurrency, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary, DecisionNotice } from "../types";

export const ReportsPage: React.FC = () => {
  const { user, selectedScholarshipId, blindMode, dataVersion, toast } = useApp();
  const isAdmin = user?.role === "admin";

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [selectedNotice, setSelectedNotice] = useState<DecisionNotice | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .getDashboard(selectedScholarshipId, blindMode)
      .then(setSummary)
      .catch(() => setSummary(null));
    api
      .listApplicants({ scholarship_id: selectedScholarshipId, blind_mode: blindMode })
      .then(setApplicants)
      .catch(() => setApplicants([]));
  }, [selectedScholarshipId, blindMode, dataVersion]);

  const handleExportCsv = async () => {
    try {
      await api.downloadCsv(selectedScholarshipId);
      toast("CSV report downloaded.", "success");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Export failed", "error");
    }
  };

  const handlePreviewNotice = async (applicantId: number) => {
    try {
      const notice = await api.getDecisionNotice(applicantId);
      setSelectedNotice(notice);
      setCopied(false);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Failed to load notice", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#18181B] dark:text-white">
            Reports & Notices
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
            Export screening summaries to CSV or PDF and preview candidate decision notices.
          </p>
        </div>

        <div className="flex gap-2">
          {isAdmin && (
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-medium"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          )}
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] hover:bg-[#FAFAFB] text-xs font-medium"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Print-Ready Executive Summary */}
      {summary && (
        <div className="bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-serif text-xl font-semibold">
                Qualifyr Executive Screening Summary
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Generated on {new Date().toLocaleDateString()} · Qualification Rate:{" "}
                <strong>{summary.kpis.qualification_rate}%</strong>
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div>Total Applicants: {summary.kpis.total_applicants}</div>
              <div>Awarded: {summary.kpis.awarded} · Waitlisted: {summary.kpis.waitlisted}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Scholarship Program</th>
                  <th className="py-2.5 px-3 text-right">Applicants</th>
                  <th className="py-2.5 px-3 text-right">Qualified</th>
                  <th className="py-2.5 px-3 text-right">Awarded / Slots</th>
                  <th className="py-2.5 px-3 text-right">Budget Used</th>
                  <th className="py-2.5 px-3 text-right">Total Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary.program_utilization.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-3 font-medium">{p.name}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{p.applicant_count}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-700 dark:text-emerald-400">
                      {p.qualified_count}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {p.awarded_count} / {p.effective_slots}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {formatCurrency(p.budget_used, p.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {formatCurrency(p.total_budget, p.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Decision Notice Templates (Admin only) */}
      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 no-print">
          <div className="lg:col-span-2 bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Mail className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2 className="text-sm font-semibold">Decision Notice Queue</h2>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Select an applicant to preview their tailored Award, Waitlist, or Rejection letter.
            </p>
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {applicants.map((a) => (
                <button
                  key={a.id}
                  onClick={() => handlePreviewNotice(a.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-lg text-left border transition-colors ${
                    selectedNotice?.applicant_id === a.id
                      ? "border-teal-600 bg-teal-50/50 dark:bg-teal-950/40"
                      : "border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{a.full_name}</div>
                    <div className="text-[11px] text-slate-500 truncate">{a.scholarship_name}</div>
                  </div>
                  <StageBadge stage={a.stage} />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] p-5 flex flex-col">
            {!selectedNotice ? (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-500 py-16">
                Choose an applicant from the queue to generate their decision notice.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500">
                      To: <span className="font-mono">{selectedNotice.recipient_email}</span>
                    </div>
                    <div className="text-sm font-semibold mt-1">{selectedNotice.subject}</div>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(
                        `Subject: ${selectedNotice.subject}\n\n${selectedNotice.body}`
                      );
                      setCopied(true);
                      toast("Copied notice to clipboard.", "success");
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-medium shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied" : "Copy Email"}
                  </button>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {selectedNotice.body}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
