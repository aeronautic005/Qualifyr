import React from "react";
import type { ApplicantStage, DocumentStatus, EligibilityStatus } from "../types";

export function formatCurrency(amount: number, currency = "PHP"): string {
  const symbol = currency === "PHP" ? "₱" : currency === "USD" ? "$" : `${currency} `;
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export const AVATAR_STYLES = [
  "bg-[#FDF2F4] text-[#8B1528] border border-[#F5D0D7] dark:bg-[#3A1119] dark:text-[#F8A5B3] dark:border-[#5C1C29]",
  "bg-[#FEF7E6] text-[#9A670B] border border-[#F6DFAA] dark:bg-[#35260A] dark:text-[#F6C86E] dark:border-[#543D12]",
  "bg-[#ECFDF5] text-[#166534] border border-[#BBF7D0] dark:bg-[#0E2E1F] dark:text-[#6EE7B7] dark:border-[#194D35]",
  "bg-[#F4F4F5] text-[#27272A] border border-[#E4E4E7] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
  "bg-[#F5F3FF] text-[#5B21B6] border border-[#DDD6FE] dark:bg-[#231942] dark:text-[#C4B5FD] dark:border-[#3A2B68]",
];

export function getAvatarStyle(seed: number): string {
  return AVATAR_STYLES[Math.abs(seed) % AVATAR_STYLES.length];
}

export const EligibilityBadge: React.FC<{ status: EligibilityStatus }> = ({ status }) => {
  const styles: Record<EligibilityStatus, { pill: string; dot: string }> = {
    Qualified: {
      pill: "bg-[#ECFDF5] text-[#166534] border-[#BBF7D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
      dot: "bg-[#1F7A4D]",
    },
    "Pending Docs": {
      pill: "bg-[#FEF7E6] text-[#9A670B] border-[#F6DFAA] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
      dot: "bg-[#D99B26]",
    },
    "Not Qualified": {
      pill: "bg-[#FDF2F4] text-[#9F1239] border-[#F5CFD6] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/70",
      dot: "bg-[#B4233C]",
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${cfg.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {status}
    </span>
  );
};

export const StageBadge: React.FC<{ stage: ApplicantStage }> = ({ stage }) => {
  const styles: Record<ApplicantStage, string> = {
    Applied: "bg-[#F4F4F5] text-[#52525B] dark:bg-zinc-800 dark:text-zinc-300",
    Screened: "bg-[#EFF6FF] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300",
    Interview: "bg-[#FEF7E6] text-[#9A670B] dark:bg-amber-950/60 dark:text-amber-300",
    Finalist: "bg-[#FDF2F4] text-[#8B1528] border border-[#F5CFD6] dark:bg-[#3A1119] dark:text-[#F8A5B3] dark:border-[#5C1C29]",
    Awarded: "bg-[#8B1528] text-white font-semibold dark:bg-[#B4233C] dark:text-white",
    Waitlisted: "bg-[#FEF7E6] text-[#9A670B] border border-dashed border-[#D99B26] dark:bg-amber-950/50 dark:text-amber-300",
    Rejected: "bg-[#F4F4F5] text-[#71717A] line-through dark:bg-zinc-900 dark:text-zinc-500",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium ${styles[stage]}`}>
      {stage}
    </span>
  );
};

export const DocStatusBadge: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const styles: Record<DocumentStatus, string> = {
    Verified: "bg-[#ECFDF5] text-[#166534] border border-[#BBF7D0] dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    Submitted: "bg-[#FEF7E6] text-[#9A670B] border border-[#F6DFAA] dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    Missing: "bg-[#FDF2F4] text-[#9F1239] border border-[#F5CFD6] dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${styles[status]}`}>
      {status}
    </span>
  );
};
