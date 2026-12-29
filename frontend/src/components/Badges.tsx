import React from "react";
import type { ApplicantStage, DocumentStatus, EligibilityStatus } from "../types";

export function formatCurrency(amount: number, currency = "PHP"): string {
  const symbol = currency === "PHP" ? "₱" : currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export const EligibilityBadge: React.FC<{ status: EligibilityStatus }> = ({ status }) => {
  const styles: Record<EligibilityStatus, string> = {
    Qualified:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    "Pending Docs":
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    "Not Qualified":
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const StageBadge: React.FC<{ stage: ApplicantStage }> = ({ stage }) => {
  const styles: Record<ApplicantStage, string> = {
    Applied: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    Screened: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    Interview: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    Finalist: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
    Awarded: "bg-emerald-600 text-white dark:bg-emerald-600 dark:text-white",
    Waitlisted: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200",
    Rejected: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium ${styles[stage]}`}>
      {stage}
    </span>
  );
};

export const DocStatusBadge: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const styles: Record<DocumentStatus, string> = {
    Verified: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    Submitted: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    Missing: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${styles[status]}`}>
      {status}
    </span>
  );
};
