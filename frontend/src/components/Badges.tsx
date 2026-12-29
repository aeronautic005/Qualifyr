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
      "bg-[#F4F4F5] text-[#18181B] border-[#E4E4E7] dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-700",
    "Pending Docs":
      "bg-[#FAFAFA] text-[#52525B] border-[#E4E4E7] dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700",
    "Not Qualified":
      "bg-[#FAFAFA] text-[#71717A] border-[#E4E4E7] line-through decoration-zinc-400 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium border ${styles[status]}`}>
      {status}
    </span>
  );
};

export const StageBadge: React.FC<{ stage: ApplicantStage }> = ({ stage }) => {
  const styles: Record<ApplicantStage, string> = {
    Applied: "bg-[#F4F4F5] text-[#52525B] dark:bg-zinc-800 dark:text-zinc-300",
    Screened: "bg-[#F4F4F5] text-[#3F3F46] dark:bg-zinc-800 dark:text-zinc-200",
    Interview: "bg-[#E4E4E7] text-[#27272A] dark:bg-zinc-700 dark:text-zinc-100",
    Finalist: "bg-[#27272A]/10 text-[#18181B] font-medium dark:bg-zinc-700 dark:text-white",
    Awarded: "bg-[#18181B] text-white font-medium dark:bg-white dark:text-[#09090B]",
    Waitlisted: "bg-[#F4F4F5] text-[#52525B] border border-dashed border-[#A1A1AA] dark:bg-zinc-900 dark:text-zinc-300",
    Rejected: "bg-[#FAFAFA] text-[#A1A1AA] border border-[#E4E4E7] dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium ${styles[stage]}`}>
      {stage}
    </span>
  );
};

export const DocStatusBadge: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const styles: Record<DocumentStatus, string> = {
    Verified: "bg-[#18181B] text-white dark:bg-zinc-100 dark:text-zinc-900",
    Submitted: "bg-[#F4F4F5] text-[#3F3F46] border border-[#D4D4D8] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
    Missing: "bg-[#FAFAFA] text-[#71717A] border border-[#E4E4E7] dark:bg-zinc-900 dark:text-zinc-400 dark:border-zinc-800",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${styles[status]}`}>
      {status}
    </span>
  );
};
