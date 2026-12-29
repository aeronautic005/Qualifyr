import React, { useEffect, useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip } from "recharts";
import { api } from "../api/client";
import { EligibilityBadge, formatCurrency, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

type DashTab = "overview" | "programs" | "insights";

const AVATAR_PALETTE = [
  "bg-[#233329] text-white",
  "bg-[#E67332] text-white",
  "bg-[#34A867] text-white",
  "bg-[#4A6B5D] text-white",
];

export const DashboardPage: React.FC = () => {
  const {
    selectedScholarshipId,
    blindMode,
    dataVersion,
    openApplicantDrawer,
    setActivePage,
  } = useApp();

  const [data, setData] = useState<DashboardSummary | null>(null);
  const [recentApplicants, setRecentApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [dashTab, setDashTab] = useState<DashTab>("overview");
  const [pipelineScope, setPipelineScope] = useState<"all" | "qualified" | "awarded">("all");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getDashboard(selectedScholarshipId, blindMode),
      api.listApplicants({ scholarship_id: selectedScholarshipId, blind_mode: blindMode }),
    ])
      .then(([summary, apps]) => {
        setData(summary);
        setRecentApplicants(apps.slice(0, 6));
      })
      .catch(() => {
        setData(null);
        setRecentApplicants([]);
      })
      .finally(() => setLoading(false));
  }, [selectedScholarshipId, blindMode, dataVersion]);

  if (loading || !data) {
    return (
      <div className="py-20 text-center text-sm text-[#7D8780]">
        Loading screening dashboard...
      </div>
    );
  }

  const { kpis, stage_breakdown, program_utilization } = data;

  const totalSlots = program_utilization.reduce((s, p) => s + p.effective_slots, 0);
  const totalBudget = program_utilization.reduce((s, p) => s + p.total_budget, 0);
  const primaryCurrency = program_utilization[0]?.currency || "PHP";

  // Mini vertical bar heights for Card 1
  const maxStageCount = Math.max(1, ...stage_breakdown.map((s) => s.count));
  const peakStageIdx = stage_breakdown.reduce(
    (best, cur, i) => (cur.count > stage_breakdown[best].count ? i : best),
    0
  );

  // Smooth sparkline points for Card 2 & Award Trend
  const sparkData =
    data.top_performers.length > 1
      ? [...data.top_performers]
          .reverse()
          .map((a, idx) => ({ name: `#${idx + 1}`, val: a.weighted_score }))
      : [
          { name: "1", val: 74 },
          { name: "2", val: 81 },
          { name: "3", val: 79 },
          { name: "4", val: 88 },
          { name: "5", val: 94 },
        ];

  const trendData = stage_breakdown.map((s, idx) => ({
    name: s.stage,
    val: Math.max(1, s.count * 12 + idx * 5),
    count: s.count,
  }));

  // Pipeline comparison metrics
  const total = Math.max(1, kpis.total_applicants);
  const qualifiedPct = Math.round((kpis.qualified / total) * 100);
  const reviewCount = kpis.pending_docs + kpis.not_qualified;
  const reviewPct = Math.max(0, 100 - qualifiedPct);

  const finalistsCount =
    (stage_breakdown.find((s) => s.stage === "Finalist")?.count || 0) +
    (stage_breakdown.find((s) => s.stage === "Waitlisted")?.count || 0);

  const filteredRecent = recentApplicants.filter((a) => {
    if (pipelineScope === "qualified") return a.eligibility_status === "Qualified";
    if (pipelineScope === "awarded") return a.stage === "Awarded";
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Sub-navigation Pills (matching Overview | Recruiters | Open Roles | Insights) */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "programs", label: "Programs" },
            { id: "insights", label: "Insights" },
          ] as { id: DashTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setDashTab(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              dashTab === t.id
                ? "bg-[#E6E6DF] text-[#1D2A22] dark:bg-[#233329] dark:text-white"
                : "bg-transparent text-[#6E7871] dark:text-[#95A49B] border border-[#E2E2DC] dark:border-[#24322A] hover:bg-[#ECECE6] dark:hover:bg-[#1B2620]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB — Iconic Bento Layout */}
      {dashTab === "overview" && (
        <>
          {/* Row 1: 3 Equal Bento KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Applications Received + Mini Vertical Bar Chart */}
            <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-5 flex flex-col justify-between min-h-[154px]">
              <div className="text-[13px] font-medium text-[#3A463E] dark:text-[#C5D1C9]">
                Applications Received
              </div>
              <div className="flex items-end justify-between gap-4 mt-4">
                <div>
                  <div className="text-[32px] font-semibold tracking-tight leading-none text-[#1D2A22] dark:text-white">
                    {kpis.total_applicants.toLocaleString()}
                  </div>
                  <div className="text-xs mt-2">
                    <span className="font-semibold text-[#2E945B] dark:text-[#56C886]">
                      +{kpis.qualification_rate}%
                    </span>{" "}
                    <span className="text-[#88928B]">qualified rate</span>
                  </div>
                </div>

                {/* Mini Vertical Pill Bars */}
                <div className="flex items-end gap-1.5 h-16 pb-0.5">
                  {stage_breakdown.map((s, idx) => {
                    const pct = Math.max(22, Math.round((s.count / maxStageCount) * 100));
                    const isPeak = idx === peakStageIdx;
                    return (
                      <div
                        key={s.stage}
                        title={`${s.stage}: ${s.count}`}
                        className={`w-2 rounded-full transition-all ${
                          isPeak
                            ? "bg-[#233329] dark:bg-[#34A867]"
                            : "bg-[#DFDFD8] dark:bg-[#2B3B31]"
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Card 2: Qualified Candidates + Smooth Mint Sparkline */}
            <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-5 flex flex-col justify-between min-h-[154px]">
              <div className="text-[13px] font-medium text-[#3A463E] dark:text-[#C5D1C9]">
                Qualified Candidates
              </div>
              <div className="flex items-end justify-between gap-3 mt-4">
                <div>
                  <div className="text-[32px] font-semibold tracking-tight leading-none text-[#1D2A22] dark:text-white">
                    {kpis.qualified.toLocaleString()}
                  </div>
                  <div className="text-xs mt-2">
                    <span className="font-semibold text-[#E67332]">
                      {kpis.pending_docs} pending
                    </span>{" "}
                    <span className="text-[#88928B]">doc checks</span>
                  </div>
                </div>

                <div className="w-32 h-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={sparkData}>
                      <defs>
                        <linearGradient id="mintSpark" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34A867" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#34A867" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <Area
                        type="monotone"
                        dataKey="val"
                        stroke="#2E7D54"
                        strokeWidth={1.75}
                        fill="url(#mintSpark)"
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Card 3: Active Programs + Overlapping Avatars & Total Budget */}
            <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-5 flex flex-col justify-between min-h-[154px]">
              <div className="text-[13px] font-medium text-[#3A463E] dark:text-[#C5D1C9]">
                Active Scholarships
              </div>
              <div className="flex items-end justify-between gap-3 mt-4">
                <div>
                  <div className="text-[32px] font-semibold tracking-tight leading-none text-[#1D2A22] dark:text-white">
                    {kpis.active_scholarships}
                  </div>
                  <div className="text-xs mt-2">
                    <span className="font-semibold text-[#2E945B] dark:text-[#56C886]">
                      +{totalSlots} slots
                    </span>{" "}
                    <span className="text-[#88928B]">available</span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <div className="flex items-center -space-x-2">
                    {program_utilization.slice(0, 3).map((p, idx) => (
                      <div
                        key={p.id}
                        title={p.name}
                        className={`w-8 h-8 rounded-full border-2 border-[#F9F9F6] dark:border-[#19231D] flex items-center justify-center text-[11px] font-semibold ${
                          AVATAR_PALETTE[idx % AVATAR_PALETTE.length]
                        }`}
                      >
                        {p.name
                          .split(" ")
                          .map((w) => w[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()}
                      </div>
                    ))}
                    <button
                      onClick={() => setActivePage("scholarships")}
                      title="Manage Scholarships"
                      className="w-8 h-8 rounded-full border-2 border-[#F9F9F6] dark:border-[#19231D] bg-[#E8E8E2] dark:bg-[#28372E] text-[#233329] dark:text-white flex items-center justify-center hover:bg-[#DCDCD4] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-[11px] text-[#7D8780]">
                    <span className="font-semibold text-[#1D2A22] dark:text-white">
                      {formatCurrency(totalBudget, primaryCurrency)}
                    </span>{" "}
                    Total
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Asymmetric 2-Column Bento (2/3 Pipeline Overview + 1/3 Award Trend) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left 2/3: Candidate Pipeline Overview */}
            <div className="lg:col-span-2 bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-6 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[14px] font-medium text-[#2A372F] dark:text-[#DDE5DF]">
                  Candidate Pipeline Overview
                </h2>

                {/* Segmented Pill Switcher */}
                <div className="inline-flex items-center p-1 rounded-lg bg-[#EFEFE9] dark:bg-[#121A15] border border-[#E5E5DF] dark:border-[#26352C] text-[11px]">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "qualified", label: "Qualified" },
                      { id: "awarded", label: "Awarded" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setPipelineScope(opt.id)}
                      className={`px-3 py-1 rounded-md font-medium transition-all ${
                        pipelineScope === opt.id
                          ? "bg-white dark:bg-[#233329] text-[#1D2A22] dark:text-white shadow-sm"
                          : "text-[#7A847D] hover:text-[#1D2A22] dark:hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Big Hero Number */}
              <div className="text-[34px] font-semibold tracking-tight leading-none text-[#1D2A22] dark:text-white">
                {kpis.total_applicants.toLocaleString()}{" "}
                <span className="font-normal text-[#87918A]">Candidates</span>
              </div>

              {/* Split Comparison Bars (Qualified VS In Review | Finalists | Awarded) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2 items-end">
                {/* Left: Qualified vs In Review */}
                <div className="md:col-span-6 space-y-3">
                  <div className="flex items-end justify-between text-center">
                    <div className="text-left">
                      <div className="text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9]">
                        Qualified
                      </div>
                      <div className="text-sm font-semibold mt-1">{qualifiedPct}%</div>
                      <div className="text-[11px] text-[#88928B]">
                        {kpis.qualified} candidates
                      </div>
                    </div>
                    <div className="text-[11px] font-semibold text-[#88928B] pb-3">VS</div>
                    <div className="text-right">
                      <div className="text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9]">
                        In Review
                      </div>
                      <div className="text-sm font-semibold mt-1">{reviewPct}%</div>
                      <div className="text-[11px] text-[#88928B]">{reviewCount} candidates</div>
                    </div>
                  </div>
                  <div className="flex gap-1.5 h-2.5">
                    <div
                      className="rounded-full bg-[#233329] dark:bg-[#34A867] transition-all"
                      style={{ width: `${Math.max(8, qualifiedPct)}%` }}
                    />
                    <div
                      className="rounded-full bg-[#E0E0D9] dark:bg-[#2B3B31] flex-1"
                    />
                  </div>
                </div>

                {/* Right: Finalists/Waitlisted (Orange) & Awarded (Mint) */}
                <div className="md:col-span-6 grid grid-cols-2 gap-3">
                  <div className="pl-4 border-l border-dashed border-[#D6D6CE] dark:border-[#2C3D33] flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#1D2A22] dark:text-white">
                        {finalistsCount}
                      </div>
                      <div className="text-[11px] text-[#7D8780]">Finalists / Waitlist</div>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E67332]" />
                  </div>

                  <div className="pl-4 border-l border-dashed border-[#D6D6CE] dark:border-[#2C3D33] flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#1D2A22] dark:text-white">
                        {kpis.awarded}
                      </div>
                      <div className="text-[11px] text-[#7D8780]">Awarded</div>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#34A867]" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right 1/3: Award & Score Trend */}
            <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-medium text-[#2A372F] dark:text-[#DDE5DF]">
                  Screening Trend
                </h2>
                <button
                  onClick={() => setActivePage("rankings")}
                  className="p-1 rounded-md text-[#6E7871] hover:text-[#1D2A22] dark:hover:text-white hover:bg-[#EAEAE3] dark:hover:bg-[#24322A] transition-colors"
                  title="Open Rankings"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              <div className="text-[32px] font-semibold tracking-tight leading-none text-[#1D2A22] dark:text-white">
                {kpis.awarded}{" "}
                <span className="font-normal text-[#87918A]">Awarded</span>
              </div>

              <div className="h-28 -mx-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34A867" stopOpacity={0.26} />
                        <stop offset="100%" stopColor="#34A867" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#233329",
                        border: "none",
                        borderRadius: "8px",
                        color: "#fff",
                        fontSize: "11px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="val"
                      stroke="#2E7D54"
                      strokeWidth={1.75}
                      fill="url(#trendGrad)"
                      dot={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#88928B]">Avg Weighted Score</span>
                  <span className="font-semibold text-[#1D2A22] dark:text-white font-mono">
                    {kpis.average_score} / 100
                  </span>
                </div>
                <button
                  onClick={() => setActivePage("scholarships")}
                  className="w-full py-2 rounded-xl border border-[#DFDFD8] dark:border-[#2B3C32] bg-white/70 dark:bg-[#131B16] hover:bg-white dark:hover:bg-[#233329] text-xs font-medium text-[#1D2A22] dark:text-white transition-colors"
                >
                  View Scholarships
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Recent Candidate Activity Table */}
          <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[14px] font-medium text-[#2A372F] dark:text-[#DDE5DF]">
                Recent Candidate Activity
              </h2>
              <button
                onClick={() => setActivePage("applicants")}
                className="text-xs font-medium text-[#2E7D54] dark:text-[#56C886] hover:underline"
              >
                View all candidates
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E9E9E3] dark:border-[#26352C] text-[11px] font-medium text-[#8A948D]">
                    <th className="pb-3 pr-4">Code / ID</th>
                    <th className="pb-3 pr-4">Candidate</th>
                    <th className="pb-3 pr-4">Scholarship Program</th>
                    <th className="pb-3 pr-4">Weighted Score</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 text-right">Documents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECECE6] dark:divide-[#233129]">
                  {filteredRecent.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#88928B]">
                        No candidates match this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRecent.map((a, idx) => (
                      <tr
                        key={a.id}
                        onClick={() => openApplicantDrawer(a.id)}
                        className="cursor-pointer hover:bg-[#EFEFE9]/70 dark:hover:bg-[#202D25] transition-colors"
                      >
                        <td className="py-3.5 pr-4 text-xs font-mono text-[#7A847D]">
                          {a.student_id}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 ${
                                AVATAR_PALETTE[idx % AVATAR_PALETTE.length]
                              }`}
                            >
                              {a.full_name.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="font-medium text-[#1D2A22] dark:text-white">
                              {a.full_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#59655D] dark:text-[#A9B8AE]">
                          {a.scholarship_name}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#1D2A22] dark:text-white">
                          {a.weighted_score}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-1.5">
                            <StageBadge stage={a.stage} />
                            <EligibilityBadge status={a.eligibility_status} />
                          </div>
                        </td>
                        <td className="py-3.5 text-right text-xs font-mono text-[#6E7871]">
                          {a.docs_completed}/{a.docs_required} verified
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* PROGRAMS SUB-TAB */}
      {dashTab === "programs" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {program_utilization.map((p) => {
            const pct =
              p.effective_slots > 0
                ? Math.min(100, Math.round((p.awarded_count / p.effective_slots) * 100))
                : 0;
            return (
              <div
                key={p.id}
                onClick={() => setActivePage("scholarships")}
                className="cursor-pointer bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-5 hover:border-[#233329] transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm">{p.name}</div>
                  <ArrowUpRight className="w-4 h-4 text-[#7D8780] shrink-0" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[#88928B]">Candidates</div>
                    <div className="text-lg font-semibold mt-0.5">{p.applicant_count}</div>
                  </div>
                  <div>
                    <div className="text-[#88928B]">Awarded / Slots</div>
                    <div className="text-lg font-semibold mt-0.5 text-[#2E945B]">
                      {p.awarded_count} / {p.effective_slots}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-[#7D8780]">
                    <span>Budget Used</span>
                    <span className="font-mono">
                      {formatCurrency(p.budget_used, p.currency)} /{" "}
                      {formatCurrency(p.total_budget, p.currency)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#E5E5DF] dark:bg-[#26352C] overflow-hidden">
                    <div className="h-full bg-[#233329] dark:bg-[#34A867] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INSIGHTS SUB-TAB */}
      {dashTab === "insights" && (
        <div className="bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Top Ranked Performers</h2>
              <p className="text-xs text-[#7D8780]">
                Highest weighted merit scores across active scholarship programs
              </p>
            </div>
            <button
              onClick={() => setActivePage("rankings")}
              className="px-3 py-1.5 rounded-lg bg-[#233329] text-white text-xs font-medium"
            >
              Open Full Leaderboard
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.top_performers.map((a, i) => (
              <button
                key={a.id}
                onClick={() => openApplicantDrawer(a.id)}
                className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-[#131B16] border border-[#E5E5DF] dark:border-[#26352C] hover:border-[#233329] text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-[#233329] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    #{i + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{a.full_name}</div>
                    <div className="text-xs text-[#7D8780] truncate">{a.scholarship_name}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-base font-bold text-[#2E945B]">
                    {a.weighted_score}
                  </div>
                  <div className="text-[11px] text-[#7D8780]">GPA {a.gpa}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
