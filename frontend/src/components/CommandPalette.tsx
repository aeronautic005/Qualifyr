import React, { useEffect, useState } from "react";
import { Search, User as UserIcon, X } from "lucide-react";
import { api } from "../api/client";
import { useApp, type NavPage } from "../context/AppContext";
import type { Applicant } from "../types";
import { EligibilityBadge, StageBadge } from "./Badges";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ open, onClose }) => {
  const { blindMode, setActivePage, openApplicantDrawer, user } = useApp();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const list = await api.listApplicants({
          search: query.trim() || undefined,
          blind_mode: blindMode,
        });
        setResults(list.slice(0, 6));
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [open, query, blindMode]);

  if (!open) return null;

  const quickNav: { id: NavPage; label: string }[] = [
    { id: "dashboard", label: "Go to Dashboard" },
    { id: "scholarships", label: "Go to Scholarships & Rubrics" },
    { id: "applicants", label: "Go to Applicants Directory" },
    { id: "pipeline", label: "Go to Pipeline & Budget Allocation" },
    { id: "rankings", label: "Go to Rankings Leaderboard" },
    { id: "reports", label: "Go to Reports & Decision Notices" },
    ...(user?.role === "admin" ? [{ id: "audit" as NavPage, label: "Go to Audit Log" }] : []),
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl shadow-2xl border border-[#E5E5DF] dark:border-[#26352C] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E5E5DF] dark:border-[#26352C]">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              blindMode
                ? "Search by blind code (e.g. BLIND-001) or stage..."
                : "Search applicant name, Student ID, or blind code..."
            }
            className="flex-1 bg-transparent text-sm focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          <div>
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Applicants {loading ? "..." : `(${results.length})`}
            </div>
            {results.length === 0 ? (
              <div className="px-3 py-4 text-xs text-slate-500 text-center">
                No matching applicants found.
              </div>
            ) : (
              results.map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    openApplicantDrawer(a.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <UserIcon className="w-4 h-4 text-[#2E945B] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{a.full_name}</div>
                      <div className="text-xs text-slate-500 truncate">
                        {a.student_id} · {a.scholarship_name} · Score {a.weighted_score}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <EligibilityBadge status={a.eligibility_status} />
                    <StageBadge stage={a.stage} />
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800 pt-2">
            <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Navigation
            </div>
            <div className="grid grid-cols-2 gap-1">
              {quickNav.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs text-left text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
