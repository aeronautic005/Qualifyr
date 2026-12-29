import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  Download,
  Sparkles,
} from "lucide-react";
import { api } from "../api/client";
import {
  EligibilityBadge,
  formatCurrency,
  getAvatarStyle,
  StageBadge,
} from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

export const DashboardPage: React.FC = () => {
  const {
    user,
    scholarships,
    selectedScholarshipId,
    setSelectedScholarshipId,
    blindMode,
    dataVersion,
    openApplicantDrawer,
    setActivePage,
    toast,
  } = useApp();

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedFilter, setFeedFilter] = useState<"all" | "qualified" | "pending" | "awarded">("all");
  const [chartView, setChartView] = useState<"bands" | "candidates">("bands");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getDashboard(selectedScholarshipId, blindMode),
      api.listApplicants({ scholarship_id: selectedScholarshipId, blind_mode: blindMode }),
    ])
      .then(([summary, apps]) => {
        setData(summary);
        setApplicants(apps);
      })
      .catch(() => {
        setData(null);
        setApplicants([]);
      })
      .finally(() => setLoading(false));
  }, [selectedScholarshipId, blindMode, dataVersion]);

  const handleExport = async () => {
    if (user?.role === "admin") {
      try {
        await api.downloadCsv(selectedScholarshipId);
        toast("CSV report exported.", "success");
      } catch (err: unknown) {
        toast(err instanceof Error ? err.message : "Export failed", "error");
      }
    } else {
      window.print();
    }
  };

  if (loading || !data) {
    return (
      <div className="py-20 text-center text-sm text-[#71717A]">Loading workspace...</div>
    );
  }

  const { kpis, program_utilization, top_performers } = data;
  const totalBudget = program_utilization.reduce((s, p) => s + p.total_budget, 0);
  const budgetUsed = program_utilization.reduce((s, p) => s + p.budget_used, 0);
  const totalSlots = program_utilization.reduce((s, p) => s + p.effective_slots, 0);
  const budgetPct = totalBudget > 0 ? Math.round((budgetUsed / totalBudget) * 100) : 0;
  const primaryCurrency = program_utilization[0]?.currency || "PHP";

  // Clean Score Bands histogram + Descending Ranked Candidate bars
  const scoresOnly = applicants.map((a) => a.weighted_score);
  const highestScore = scoresOnly.length ? Math.max(...scoresOnly) : 0;
  const lowestScore = scoresOnly.length ? Math.min(...scoresOnly) : 0;

  const bandDefs = [
    { label: "< 80", tier: "Below Cutoff", min: 0, max: 79.99, color: "#D4D4D8" },
    { label: "80–84", tier: "Moderate", min: 80, max: 84.99, color: "#DFB8BF" },
    { label: "85–89", tier: "Strong", min: 85, max: 89.99, color: "#C26D7B" },
    { label: "90–94", tier: "High Honors", min: 90, max: 94.99, color: "#8B1528" },
    { label: "95–100", tier: "Top Merit", min: 95, max: 100, color: "#6E0F1F" },
  ];

  const totalCount = Math.max(1, applicants.length);
  const bandData = bandDefs.map((b) => {
    const count = applicants.filter((a) => a.weighted_score >= b.min && a.weighted_score <= b.max).length;
    return {
      ...b,
      count,
      pct: Math.round((count / totalCount) * 100),
    };
  });
  const maxBandCount = Math.max(1, ...bandData.map((b) => b.count));

  const rankedBarData = [...applicants]
    .sort((a, b) => b.weighted_score - a.weighted_score)
    .map((a, idx) => ({
      id: a.id,
      label: `#${idx + 1}`,
      name: a.full_name,
      score: a.weighted_score,
      qualified: a.eligibility_status === "Qualified",
    }));

  const pendingQueue = applicants
    .filter((a) => a.eligibility_status === "Pending Docs")
    .slice(0, 4);

  const filteredFeed = applicants
    .filter((a) => {
      if (feedFilter === "qualified") return a.eligibility_status === "Qualified";
      if (feedFilter === "pending") return a.eligibility_status === "Pending Docs";
      if (feedFilter === "awarded") return a.stage === "Awarded";
      return true;
    })
    .slice(0, 8);

  const medalStyles = [
    "bg-[#FEF7E6] text-[#9A670B] border-[#F3DFB1] dark:bg-[#35260A] dark:text-[#F6C86E] dark:border-[#543D12]",
    "bg-[#F4F4F5] text-[#3F3F46] border-[#E4E4E7] dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700",
    "bg-[#FDF5EF] text-[#9A5B32] border-[#EBD0BC] dark:bg-[#2B1B12] dark:text-[#E5B08B] dark:border-[#4D3020]",
  ];

  return (
    <div className="space-y-6">
      {/* Clean Top Bar: Title + Program Filter Pills + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111113] dark:text-white">
            Screening Workspace
          </h1>
          <p className="text-[13px] text-[#71717A] mt-0.5">
            2026 Cycle · {kpis.active_scholarships} programs · {kpis.total_applicants} candidates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden md:inline-flex items-center p-1 rounded-xl bg-white dark:bg-[#131012] border border-[#ECECEF] dark:border-[#262023] text-xs">
            <button
              onClick={() => setSelectedScholarshipId(null)}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                selectedScholarshipId === null
                  ? "bg-[#8B1528] text-white"
                  : "text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
              }`}
            >
              All
            </button>
            {scholarships.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedScholarshipId(s.id)}
                className={`px-3 py-1 rounded-lg font-medium transition-colors max-w-[140px] truncate ${
                  selectedScholarshipId === s.id
                    ? "bg-[#8B1528] text-white"
                    : "text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                }`}
              >
                {s.name.split(" ")[0]}
              </button>
            ))}
          </div>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#8B1528] hover:bg-[#6E0F1F] text-white text-xs font-medium shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>

      {/* SPLIT COMMAND WORKSPACE: 8-col Main Stream + 4-col Sticky Action Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="xl:col-span-8 space-y-5">
          {/* 1. Unified Inline KPI Metric Strip */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#F0F0F4] dark:divide-[#221C1E]">
            <button
              onClick={() => setActivePage("applicants")}
              className="p-5 text-left hover:bg-[#FAFAFC] dark:hover:bg-[#1A1416] transition-colors first:rounded-tl-2xl sm:first:rounded-l-2xl"
            >
              <div className="text-xs font-medium text-[#71717A]">Candidates</div>
              <div className="text-[28px] font-semibold tracking-tight tabular-nums text-[#111113] dark:text-white mt-1.5 leading-none">
                {kpis.total_applicants}
              </div>
              <div className="text-xs font-medium text-[#166534] dark:text-emerald-400 mt-2">
                {kpis.qualification_rate}% qualified
              </div>
            </button>

            <button
              onClick={() => setActivePage("pipeline")}
              className="p-5 text-left hover:bg-[#FAFAFC] dark:hover:bg-[#1A1416] transition-colors"
            >
              <div className="text-xs font-medium text-[#71717A]">Awarded Slots</div>
              <div className="text-[28px] font-semibold tracking-tight tabular-nums text-[#111113] dark:text-white mt-1.5 leading-none">
                {kpis.awarded}
                <span className="text-sm font-normal text-[#71717A]"> / {totalSlots}</span>
              </div>
              <div className="text-xs text-[#71717A] mt-2">{kpis.waitlisted} waitlisted</div>
            </button>

            <button
              onClick={() => setActivePage("rankings")}
              className="p-5 text-left hover:bg-[#FAFAFC] dark:hover:bg-[#1A1416] transition-colors"
            >
              <div className="text-xs font-medium text-[#71717A]">Avg Merit Score</div>
              <div className="text-[28px] font-semibold tracking-tight tabular-nums text-[#111113] dark:text-white mt-1.5 leading-none">
                {kpis.average_score}
              </div>
              <div className="text-xs text-[#71717A] mt-2">weighted / 100</div>
            </button>

            <button
              onClick={() => setFeedFilter("pending")}
              className="p-5 text-left hover:bg-[#FAFAFC] dark:hover:bg-[#1A1416] transition-colors sm:last:rounded-r-2xl"
            >
              <div className="text-xs font-medium text-[#71717A]">Pending Docs</div>
              <div className="text-[28px] font-semibold tracking-tight tabular-nums text-[#111113] dark:text-white mt-1.5 leading-none">
                {kpis.pending_docs}
              </div>
              <div className="text-xs text-[#9A670B] dark:text-amber-300 mt-2">
                {kpis.not_qualified} ineligible
              </div>
            </button>
          </div>

          {/* 2. Balanced 2-Zone Score Distribution & Cohort Insights Card */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111113] dark:text-white">
                  Score Distribution
                </h2>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Merit tier breakdown and cohort benchmarks
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F6] dark:bg-[#1C1618] text-[11px]">
                  <button
                    onClick={() => setChartView("bands")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      chartView === "bands"
                        ? "bg-white dark:bg-[#2B171C] text-[#111113] dark:text-white shadow-sm"
                        : "text-[#71717A] hover:text-[#111113] dark:hover:text-white"
                    }`}
                  >
                    Score Bands
                  </button>
                  <button
                    onClick={() => setChartView("candidates")}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                      chartView === "candidates"
                        ? "bg-white dark:bg-[#2B171C] text-[#111113] dark:text-white shadow-sm"
                        : "text-[#71717A] hover:text-[#111113] dark:hover:text-white"
                    }`}
                  >
                    Ranked
                  </button>
                </div>

                <button
                  onClick={() => setActivePage("rankings")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
                >
                  Rankings <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {chartView === "bands" ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Left 7 cols: Tight, Well-Proportioned 5-Column Vertical Bar Graph */}
                <div className="lg:col-span-7">
                  <div className="grid grid-cols-5 gap-3">
                    {bandData.map((b) => {
                      const barHeight =
                        b.count > 0 ? Math.max(16, Math.round((b.count / maxBandCount) * 100)) : 0;
                      const isPeak = b.count === maxBandCount && b.count > 0;
                      return (
                        <div key={b.label} className="group flex flex-col items-center gap-2">
                          <div className="text-center tabular-nums leading-none">
                            <span
                              className={`text-xs font-semibold ${
                                isPeak
                                  ? "text-[#8B1528] dark:text-[#F8A5B3]"
                                  : "text-[#111113] dark:text-white"
                              }`}
                            >
                              {b.count}
                            </span>
                            <span className="text-[10px] text-[#71717A] ml-0.5">({b.pct}%)</span>
                          </div>

                          <div
                            title={`${b.label} ${b.tier}: ${b.count} candidates (${b.pct}%)`}
                            className="w-full h-36 rounded-xl bg-[#F4F4F6] dark:bg-[#1E191B] p-1 flex items-end overflow-hidden transition-colors group-hover:bg-[#ECECF0] dark:group-hover:bg-[#261F22]"
                          >
                            {barHeight > 0 && (
                              <div
                                className="w-full rounded-lg transition-all duration-300 group-hover:brightness-110"
                                style={{
                                  height: `${barHeight}%`,
                                  backgroundColor: b.color,
                                }}
                              />
                            )}
                          </div>

                          <div className="text-center leading-tight">
                            <div className="text-xs font-semibold tabular-nums text-[#111113] dark:text-white">
                              {b.label}
                            </div>
                            <div className="text-[10.5px] text-[#71717A] mt-0.5 truncate max-w-[76px]">
                              {b.tier}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right 5 cols: Clean Borderless Cohort Summary */}
                <div className="lg:col-span-5 lg:border-l border-[#F0F0F4] dark:border-[#221C1E] lg:pl-6 flex flex-col justify-between gap-5">
                  {/* Borderless 3-Column Benchmark Row */}
                  <div className="grid grid-cols-3 divide-x divide-[#F0F0F4] dark:divide-[#221C1E]">
                    <div className="pr-3">
                      <div className="text-[11px] font-medium text-[#71717A]">Highest</div>
                      <div className="text-xl font-semibold tracking-tight tabular-nums text-[#111113] dark:text-white mt-1 leading-none">
                        {highestScore.toFixed(1)}
                      </div>
                    </div>
                    <div className="px-3">
                      <div className="text-[11px] font-medium text-[#71717A]">Average</div>
                      <div className="text-xl font-semibold tracking-tight tabular-nums text-[#8B1528] dark:text-[#F8A5B3] mt-1 leading-none">
                        {kpis.average_score}
                      </div>
                    </div>
                    <div className="pl-3">
                      <div className="text-[11px] font-medium text-[#71717A]">Lowest</div>
                      <div className="text-xl font-semibold tracking-tight tabular-nums text-[#52525B] dark:text-zinc-300 mt-1 leading-none">
                        {lowestScore.toFixed(1)}
                      </div>
                    </div>
                  </div>

                  {/* Clean Qualification Mix */}
                  <div className="pt-4 border-t border-[#F0F0F4] dark:border-[#221C1E] space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#111113] dark:text-white">
                        Qualification Mix
                      </span>
                      <span className="font-semibold tabular-nums text-[#166534] dark:text-emerald-400">
                        {kpis.qualification_rate}% pass
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#F4F4F6] dark:bg-[#1E191B] overflow-hidden flex gap-0.5">
                      {kpis.qualified > 0 && (
                        <div
                          className="h-full bg-[#1F7A4D] first:rounded-l-full last:rounded-r-full"
                          style={{ width: `${(kpis.qualified / totalCount) * 100}%` }}
                        />
                      )}
                      {kpis.pending_docs > 0 && (
                        <div
                          className="h-full bg-[#D99B26] first:rounded-l-full last:rounded-r-full"
                          style={{ width: `${(kpis.pending_docs / totalCount) * 100}%` }}
                        />
                      )}
                      {kpis.not_qualified > 0 && (
                        <div
                          className="h-full bg-[#B4233C] first:rounded-l-full last:rounded-r-full"
                          style={{ width: `${(kpis.not_qualified / totalCount) * 100}%` }}
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#71717A] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1F7A4D]" />
                        {kpis.qualified} Qualified
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#D99B26]" />
                        {kpis.pending_docs} Pending
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#B4233C]" />
                        {kpis.not_qualified} Ineligible
                      </span>
                    </div>
                  </div>

                  {/* Clean Honors Footer */}
                  <div className="pt-3.5 border-t border-[#F0F0F4] dark:border-[#221C1E] flex items-center justify-between text-xs">
                    <span className="text-[#71717A]">90+ High Merit Tier</span>
                    <span className="font-semibold tabular-nums text-[#111113] dark:text-white">
                      {bandData
                        .filter((b) => b.min >= 90)
                        .reduce((s, b) => s + b.count, 0)}{" "}
                      <span className="font-normal text-[#71717A]">
                        (
                        {Math.round(
                          (bandData
                            .filter((b) => b.min >= 90)
                            .reduce((s, b) => s + b.count, 0) /
                            totalCount) *
                            100
                        )}
                        %)
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Clean Custom Vertical Bar Graph with Track Rails */}
                <div className="relative pt-6 pb-1 px-1">
                  {/* Subtle Horizontal Cohort Average Guideline */}
                  <div
                    className="absolute left-0 right-0 border-t border-dashed border-[#D99B26]/70 pointer-events-none z-10 flex justify-end"
                    style={{
                      bottom: `${Math.max(12, Math.min(92, ((kpis.average_score - 50) / 50) * 100))}%`,
                    }}
                  >
                    <span className="-mt-2.5 px-1.5 py-0.5 rounded bg-[#FEF7E6] dark:bg-[#35260A] text-[#9A670B] dark:text-[#F6C86E] text-[10px] font-semibold tabular-nums">
                      Avg {kpis.average_score}
                    </span>
                  </div>

                  {/* Bar Columns */}
                  <div className="h-44 flex items-end justify-between gap-2 sm:gap-3">
                    {rankedBarData.map((entry, idx) => {
                      const heightPct = Math.max(
                        12,
                        Math.min(100, Math.round(((entry.score - 50) / 50) * 100))
                      );
                      const barBg = !entry.qualified
                        ? "bg-[#D4D4D8] dark:bg-zinc-700"
                        : idx < 3
                        ? "bg-gradient-to-t from-[#6E0F1F] to-[#A61C31]"
                        : "bg-[#8B1528]/80 dark:bg-[#B4384E]";

                      return (
                        <button
                          key={entry.id}
                          onClick={() => openApplicantDrawer(entry.id)}
                          className="group relative flex-1 h-full flex flex-col items-center justify-end gap-2 focus:outline-none"
                        >
                          {/* Clean Floating Hover Tooltip */}
                          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2 py-1 rounded-md bg-[#1E0B10] text-white text-[11px] font-medium shadow-lg z-20">
                            {entry.name} · <span className="tabular-nums font-bold">{entry.score.toFixed(1)}</span>
                          </div>

                          {/* Track Rail + Filled Vertical Bar */}
                          <div className="w-full max-w-[20px] h-full rounded-full bg-[#F4F4F6] dark:bg-[#1E191B] flex items-end overflow-hidden p-[2px]">
                            <div
                              className={`w-full rounded-full transition-all duration-300 group-hover:brightness-110 ${barBg}`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>

                          {/* Rank Label */}
                          <span
                            className={`text-[11px] tabular-nums transition-colors ${
                              idx < 3
                                ? "font-semibold text-[#8B1528] dark:text-[#F8A5B3]"
                                : "font-medium text-[#71717A] group-hover:text-[#111113] dark:group-hover:text-white"
                            }`}
                          >
                            {entry.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Minimal Inline Legend */}
                <div className="flex items-center justify-between pt-2 border-t border-[#F0F0F4] dark:border-[#1E191B] text-[11px] text-[#71717A]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#6E0F1F]" />
                      Top 3
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#8B1528]/80" />
                      Qualified
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#D4D4D8]" />
                      Pending / Ineligible
                    </span>
                  </div>
                  <span className="hidden sm:inline">Click any bar to inspect</span>
                </div>
              </div>
            )}
          </div>

          {/* 3. Live Candidate Feed */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F0F0F4] dark:border-[#1E191B] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111113] dark:text-white">
                  Live Candidate Feed
                </h2>
                <p className="text-xs text-[#71717A] mt-0.5">
                  Click any candidate to score rubrics or verify documents
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1618] text-[11px]">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "qualified", label: "Qualified" },
                      { id: "pending", label: "Pending" },
                      { id: "awarded", label: "Awarded" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setFeedFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                        feedFilter === tab.id
                          ? "bg-white dark:bg-[#2B171C] text-[#18181B] dark:text-white shadow-sm"
                          : "text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setActivePage("applicants")}
                  className="text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline px-1.5"
                >
                  All →
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#F4F4F5] dark:divide-[#1E191B]">
              {filteredFeed.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#71717A]">
                  No candidates match this filter.
                </div>
              ) : (
                filteredFeed.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => openApplicantDrawer(a.id)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[#FDF2F4]/40 dark:hover:bg-[#241418] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl text-xs font-semibold flex items-center justify-center shrink-0 ${getAvatarStyle(
                          a.id
                        )}`}
                      >
                        {a.full_name.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[#18181B] dark:text-white truncate">
                            {a.full_name}
                          </span>
                          <span className="text-[11px] font-mono text-[#A1A1AA]">
                            #{a.student_id}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#71717A] truncate mt-0.5">
                          {a.scholarship_name} · GPA {a.gpa} · Docs {a.docs_completed}/
                          {a.docs_required}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="hidden sm:flex items-center gap-1.5">
                        <EligibilityBadge status={a.eligibility_status} />
                        <StageBadge stage={a.stage} />
                      </div>
                      <div className="text-right w-14">
                        <div className="text-sm font-semibold tabular-nums text-[#111113] dark:text-white">
                          {a.weighted_score.toFixed(1)}
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#F0F0F4] dark:bg-[#262023] overflow-hidden mt-1">
                          <div
                            className="h-full bg-[#8B1528] rounded-full"
                            style={{ width: `${Math.min(100, Math.round(a.weighted_score))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols): Sticky Live Action Rail */}
        <div className="xl:col-span-4 space-y-5 xl:sticky xl:top-20">
          {/* 1. Clean Fund & Slot Allocation Card */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#111113] dark:text-white">
                Fund &amp; Slot Allocation
              </h2>
              <button
                onClick={() => setActivePage("pipeline")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF2F4] dark:bg-[#2A1419] text-[#8B1528] dark:text-[#F8A5B3] text-xs font-semibold hover:bg-[#FCE6EA] dark:hover:bg-[#3A1A22] transition-colors"
              >
                <Sparkles className="w-3 h-3" /> Allocate
              </button>
            </div>

            {/* Hero Budget Progress */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <div className="tabular-nums">
                  <span className="text-2xl font-semibold tracking-tight text-[#111113] dark:text-white">
                    {formatCurrency(budgetUsed, primaryCurrency)}
                  </span>
                  <span className="text-xs text-[#71717A] ml-1.5">
                    of {formatCurrency(totalBudget, primaryCurrency)}
                  </span>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[#8B1528] dark:text-[#F8A5B3]">
                  {budgetPct}%
                </span>
              </div>

              <div className="h-2.5 w-full rounded-full bg-[#F2F2F5] dark:bg-[#1E191B] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6E0F1F] to-[#A61C31] transition-all"
                  style={{ width: `${Math.min(100, budgetPct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#71717A] tabular-nums">
                <span>
                  {formatCurrency(Math.max(0, totalBudget - budgetUsed), primaryCurrency)} remaining
                </span>
                <span>
                  {kpis.awarded} of {totalSlots} slots awarded
                </span>
              </div>
            </div>

            {/* Per-Program Slot Pips Breakdown */}
            <div className="pt-3.5 border-t border-[#F0F0F4] dark:border-[#1E191B] space-y-3">
              {program_utilization.map((p) => {
                const slotsToRender = Math.min(10, Math.max(1, p.effective_slots));
                const filledPips =
                  p.effective_slots <= 10
                    ? Math.min(p.awarded_count, slotsToRender)
                    : Math.round((p.awarded_count / p.effective_slots) * slotsToRender);

                return (
                  <button
                    key={p.id}
                    onClick={() =>
                      setSelectedScholarshipId(selectedScholarshipId === p.id ? null : p.id)
                    }
                    className="w-full text-left group space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#111113] dark:text-zinc-200 group-hover:text-[#8B1528] dark:group-hover:text-[#F8A5B3] transition-colors truncate">
                        {p.name}
                      </span>
                      <span className="tabular-nums text-[11px] text-[#71717A] shrink-0">
                        <strong className="text-[#111113] dark:text-white font-semibold">
                          {p.awarded_count}
                        </strong>
                        /{p.effective_slots} slots
                      </span>
                    </div>

                    {/* Tactile Segmented Slot Pips */}
                    <div className="flex items-center gap-1">
                      {Array.from({ length: slotsToRender }).map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 flex-1 rounded-full transition-colors ${
                            idx < filledPips
                              ? "bg-[#8B1528] dark:bg-[#C92A42]"
                              : "bg-[#ECECF0] dark:bg-[#241E20]"
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Pending Action Queue (Documents Needing Verification) */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#C88A1E]" />
                <h2 className="text-[15px] font-semibold text-[#111113] dark:text-white">
                  Needs Review
                </h2>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF7E6] dark:bg-[#35260A] text-[#9A670B] dark:text-[#F6C86E]">
                {kpis.pending_docs} pending
              </span>
            </div>

            {pendingQueue.length === 0 ? (
              <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#166534] dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" /> All candidate documents verified!
              </div>
            ) : (
              <div className="space-y-2">
                {pendingQueue.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => openApplicantDrawer(a.id)}
                    className="w-full p-3 rounded-xl bg-[#FAFAFB] dark:bg-[#1B1517] hover:bg-[#FEF7E6]/60 dark:hover:bg-[#2B200B] border border-[#ECECEF] dark:border-[#262023] flex items-center justify-between gap-2 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                        {a.full_name}
                      </div>
                      <div className="text-[11px] text-[#71717A] truncate">
                        {a.docs_completed}/{a.docs_required} docs verified · {a.scholarship_name}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[#8B1528] dark:text-[#F8A5B3] shrink-0">
                      Verify →
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3. Top 3 Scholars Card */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#C88A1E]" />
                <h2 className="text-[15px] font-semibold text-[#111113] dark:text-white">
                  Top Scholars
                </h2>
              </div>
              <button
                onClick={() => setActivePage("rankings")}
                className="text-[11px] font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
              >
                Leaderboard →
              </button>
            </div>

            <div className="space-y-2">
              {top_performers.slice(0, 3).map((a, idx) => (
                <button
                  key={a.id}
                  onClick={() => openApplicantDrawer(a.id)}
                  className="w-full p-2.5 rounded-xl hover:bg-[#FAFAFB] dark:hover:bg-[#1B1517] flex items-center justify-between gap-2.5 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg border text-[11px] font-bold flex items-center justify-center shrink-0 ${medalStyles[idx]}`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                        {a.full_name}
                      </div>
                      <div className="text-[10.5px] text-[#71717A] truncate">
                        {a.scholarship_name}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-[#111113] dark:text-white shrink-0">
                    {a.weighted_score}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
