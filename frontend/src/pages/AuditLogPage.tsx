import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "../api/client";
import { useApp } from "../context/AppContext";
import type { AuditLogEntry } from "../types";

const ACTION_FILTERS = [
  "",
  "SCORES_UPDATED",
  "STAGE_CHANGED",
  "DOCUMENT_STATUS_UPDATED",
  "DOCUMENT_UPLOADED",
  "AUTO_ALLOCATE",
  "BLIND_MODE_UNMASKED",
  "BLIND_MODE_ENABLED",
  "APPLICANT_CREATED",
  "SCHOLARSHIP_UPDATED",
];

export const AuditLogPage: React.FC = () => {
  const { dataVersion } = useApp();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .listAuditLogs(actionFilter || undefined)
      .then(setLogs)
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [actionFilter, dataVersion]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111113] dark:text-white">
            Audit Trail
          </h1>
          <p className="text-[13px] text-[#71717A] mt-0.5">
            Immutable log of score evaluations, stage changes, document checks, and Blind Mode events.
          </p>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113]"
        >
          <option value="">All Actions</option>
          {ACTION_FILTERS.filter(Boolean).map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#F4F4F5] dark:border-[#1E1E22] bg-[#FAFAFB] dark:bg-zinc-900/50 text-[11px] uppercase tracking-wider text-[#71717A]">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-slate-500">
                    Loading audit log...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-slate-500">
                    No audit entries found.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {new Date(entry.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-xs font-semibold">{entry.user_name}</div>
                      <div className="text-[10px] uppercase text-slate-400">{entry.user_role}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                          entry.action === "BLIND_MODE_UNMASKED"
                            ? "bg-[#FDF2F4] text-[#8B1528] border border-[#F5CFD6] dark:bg-[#3A1119] dark:text-[#F8A5B3]"
                            : entry.action === "AUTO_ALLOCATE"
                            ? "bg-[#ECFDF5] text-[#166534] border border-[#BBF7D0] dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {entry.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300">
                      {entry.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
