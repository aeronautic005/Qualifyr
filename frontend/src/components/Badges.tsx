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
      "bg-[#E4F4EB] text-[#1F7A47] dark:bg-emerald-950/70 dark:text-emerald-300",
    "Pending Docs":
      "bg-[#FCEEE4] text-[#C85A1D] dark:bg-orange-950/70 dark:text-orange-300",
    "Not Qualified":
      "bg-[#FCEAEA] text-[#B8323D] dark:bg-rose-950/70 dark:text-rose-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  );
};

export const StageBadge: React.FC<{ stage: ApplicantStage }> = ({ stage }) => {
  const styles: Record<ApplicantStage, string> = {
    Applied: "bg-[#EAEAE4] text-[#4E5A52] dark:bg-[#223027] dark:text-[#A9B8AE]",
    Screened: "bg-[#E8F1F8] text-[#2B638E] dark:bg-sky-950/70 dark:text-sky-300",
    Interview: "bg-[#FCEEE4] text-[#C85A1D] dark:bg-orange-950/70 dark:text-orange-300",
    Finalist: "bg-[#E6F2EC] text-[#23533A] dark:bg-emerald-950/60 dark:text-emerald-300",
    Awarded: "bg-[#E4F4EB] text-[#1D7A46] font-semibold dark:bg-emerald-900/70 dark:text-emerald-200",
    Waitlisted: "bg-[#FEF3DC] text-[#A16207] dark:bg-amber-950/70 dark:text-amber-300",
    Rejected: "bg-[#FCEAEA] text-[#B8323D] dark:bg-rose-950/70 dark:text-rose-300",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium ${styles[stage]}`}>
      {stage}
    </span>
  );
};

export const DocStatusBadge: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const styles: Record<DocumentStatus, string> = {
    Verified: "bg-[#E4F4EB] text-[#1F7A47] dark:bg-emerald-950/70 dark:text-emerald-300",
    Submitted: "bg-[#FCEEE4] text-[#C85A1D] dark:bg-orange-950/70 dark:text-orange-300",
    Missing: "bg-[#EAEAE4] text-[#636E67] dark:bg-[#223027] dark:text-[#9AA89F]",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  );
};
