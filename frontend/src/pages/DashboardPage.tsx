import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Download,
  MoreHorizontal,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import { formatCurrency, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

const DONUT_COLORS = ["#52525B", "#A1A1AA", "#D4D4D8"];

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
  const [recentApplicants, setRecentApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [activityFilter, setActivityFilter] = useState<"all" | "qualified" | "awarded">("all");
  const [showFilterBar, setShowFilterBar] = useState(false);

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
      <div className="py-20 text-center text-sm text-[#71717A]">Loading analytics...</div>
    );
  }

  const { kpis, program_utilization, eligibility_breakdown } = data;
  const totalBudget = program_utilization.reduce((s, p) => s + p.total_budget, 0);
  const budgetUsed = program_utilization.reduce((s, p) => s + p.budget_used, 0);
  const budgetPct = totalBudget > 0 ? Math.round((budgetUsed / totalBudget) * 100) : 0;
  const primaryCurrency = program_utilization[0]?.currency || "PHP";

  // Grouped Bar Chart data (Qualified vs Total Applicants per program or stage)
  const barData =
    program_utilization.length > 1
      ? program_utilization.map((p) => ({
          name: p.name.split(" ").slice(0, 2).join(" "),
          Qualified: p.qualified_count,
          Total: p.applicant_count,
        }))
      : data.stage_breakdown.slice(0, 6).map((s) => ({
          name: s.stage.slice(0, 6),
          Qualified: s.count,
          Total: Math.max(s.count, Math.round(kpis.total_applicants / 3)),
        }));

  const filteredActivity = recentApplicants.filter((a) => {
    if (activityFilter === "qualified") return a.eligibility_status === "Qualified";
    if (activityFilter === "awarded") return a.stage === "Awarded";
    return true;
  });

  const totalElig = Math.max(
    1,
    eligibility_breakdown.reduce((sum, e) => sum + e.value, 0)
  );

  const kpiCards = [
    {
      title: "Total Budget",
      value: formatCurrency(totalBudget, primaryCurrency),
      trendUp: true,
      trendPct: `${budgetPct}%`,
      trendNote: `${formatCurrency(budgetUsed, primaryCurrency)} allocated`,
      onReport: () => setActivePage("scholarships"),
    },
    {
      title: "Total Candidates",
      value: kpis.total_applicants.toLocaleString(),
      trendUp: true,
      trendPct: `${kpis.qualification_rate}%`,
      trendNote: `${kpis.qualified} qualified`,
      onReport: () => setActivePage("applicants"),
    },
    {
      title: "Awarded Scholars",
      value: kpis.awarded.toLocaleString(),
      trendUp: true,
      trendPct: `${kpis.average_score}`,
      trendNote: `${kpis.waitlisted} waitlisted`,
      onReport: () => setActivePage("rankings"),
    },
    {
      title: "Pending Review",
      value: (kpis.pending_docs + kpis.not_qualified).toLocaleString(),
      trendUp: false,
      trendPct: `${kpis.pending_docs}`,
      trendNote: `${kpis.not_qualified} not qualified`,
      onReport: () => setActivePage("pipeline"),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title & Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#18181B] dark:text-white">
            Dashboard
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">Here&apos;s your analytic details</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowFilterBar((s) => !s)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#3F3F46] dark:text-zinc-200 hover:bg-[#F4F4F5] dark:hover:bg-zinc-800 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter by
          </button>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3F3F46] hover:bg-[#18181B] dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#09090B] text-xs font-medium transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Exports
          </button>
        </div>
      </div>

      {/* Collapsible Quick Filter Bar */}
      {showFilterBar && (
        <div className="bg-white dark:bg-[#111113] border border-[#ECECEF] dark:border-[#242428] rounded-xl p-3.5 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-medium text-[#71717A]">Scholarship Program:</span>
          <button
            onClick={() => setSelectedScholarshipId(null)}
            className={`px-3 py-1 rounded-md font-medium ${
              selectedScholarshipId === null
                ? "bg-[#18181B] text-white dark:bg-white dark:text-[#09090B]"
                : "bg-[#F4F4F5] text-[#52525B] dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            All Programs
          </button>
          {scholarships.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedScholarshipId(s.id)}
              className={`px-3 py-1 rounded-md font-medium ${
                selectedScholarshipId === s.id
                  ? "bg-[#18181B] text-white dark:bg-white dark:text-[#09090B]"
                  : "bg-[#F4F4F5] text-[#52525B] dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Upper Row: Left 2x2 KPI Cards + Right Grouped Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 6 cols: 2x2 KPI Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {kpiCards.map((card) => (
            <div
              key={card.title}
              className="bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between"
            >
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-[#71717A]">
                  <span className="font-medium">{card.title}</span>
                  <button
                    onClick={card.onReport}
                    className="text-[#A1A1AA] hover:text-[#18181B] dark:hover:text-white"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-[24px] font-bold tracking-tight text-[#18181B] dark:text-white mt-2.5">
                  {card.value}
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#71717A]">
                  {card.trendUp ? (
                    <TrendingUp className="w-3.5 h-3.5 text-[#3F3F46] dark:text-zinc-300" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5 text-[#71717A]" />
                  )}
                  <span className="font-semibold text-[#27272A] dark:text-zinc-200">
                    {card.trendPct}
                  </span>
                  <span className="truncate">{card.trendNote}</span>
                </div>
              </div>

              <button
                onClick={card.onReport}
                className="px-5 py-3 border-t border-[#F4F4F5] dark:border-[#1E1E22] flex items-center justify-between text-xs font-semibold text-[#18181B] dark:text-zinc-200 hover:bg-[#FAFAFB] dark:hover:bg-zinc-900/60 rounded-b-xl transition-colors"
              >
                <span>View Report</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#52525B]" />
              </button>
            </div>
          ))}
        </div>

        {/* Right 6 cols: Program Breakdown Grouped Bar Chart (matching Revenue card) */}
        <div className="lg:col-span-6 bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Screening Performance
              </h2>
              <button
                onClick={() => setActivePage("reports")}
                className="px-2.5 py-1 rounded-md border border-[#ECECEF] dark:border-[#27272A] text-[11px] font-medium text-[#52525B] dark:text-zinc-300 hover:bg-[#FAFAFB] dark:hover:bg-zinc-800"
              >
                Cycle View
              </button>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2">
              <div className="flex items-baseline gap-2">
                <span className="text-[26px] font-bold tracking-tight text-[#18181B] dark:text-white">
                  {kpis.average_score}
                  <span className="text-sm font-normal text-[#71717A]"> / 100</span>
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] dark:text-zinc-400">
                  <TrendingUp className="w-3.5 h-3.5" /> {kpis.qualification_rate}%
                </span>
              </div>

              <div className="flex items-center gap-4 text-[11px] text-[#71717A]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#4B4B52] dark:bg-zinc-200" />
                  Qualified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#D4D4D8] dark:bg-zinc-600" />
                  Total
                </span>
              </div>
            </div>
          </div>

          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={6} barSize={18}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#F1F1F4"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#71717A" }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#A1A1AA" }}
                  width={28}
                />
                <Tooltip
                  cursor={{ fill: "rgba(24,24,27,0.03)" }}
                  contentStyle={{
                    backgroundColor: "#27272A",
                    border: "none",
                    borderRadius: "8px",
                    color: "#FAFAFA",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="Qualified" fill="#52525B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Total" fill="#D4D4D8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lower Row: Left 8 cols Recent Activity + Right 4 cols Eligibility Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Recent Activity */}
        <div className="lg:col-span-8 bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Recent Activity
            </h2>
            <select
              value={activityFilter}
              onChange={(e) =>
                setActivityFilter(e.target.value as "all" | "qualified" | "awarded")
              }
              className="px-2.5 py-1 rounded-md border border-[#ECECEF] dark:border-[#27272A] bg-white dark:bg-[#111113] text-[11px] font-medium text-[#52525B] dark:text-zinc-300 focus:outline-none"
            >
              <option value="all">All Recent</option>
              <option value="qualified">Qualified</option>
              <option value="awarded">Awarded</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#F4F4F5] dark:border-[#1E1E22] text-[11px] font-medium text-[#A1A1AA]">
                  <th className="pb-3 pr-4">Candidate</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Student ID</th>
                  <th className="pb-3 pr-4">Program</th>
                  <th className="pb-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#1E1E22]">
                {filteredActivity.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-[#71717A]">
                      No candidate activity found.
                    </td>
                  </tr>
                ) : (
                  filteredActivity.map((a) => (
                    <tr
                      key={a.id}
                      onClick={() => openApplicantDrawer(a.id)}
                      className="cursor-pointer hover:bg-[#FAFAFB] dark:hover:bg-zinc-900/50 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#F4F4F5] dark:bg-zinc-800 text-[#27272A] dark:text-zinc-200 text-xs font-semibold flex items-center justify-center shrink-0">
                            {a.full_name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#18181B] dark:text-white truncate">
                              {a.full_name}
                            </div>
                            <div className="text-[11px] text-[#A1A1AA] truncate">
                              {a.is_masked ? a.blind_code : a.email || a.blind_code}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <StageBadge stage={a.stage} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-[#3F3F46] dark:text-zinc-300 font-mono">
                        #{a.student_id}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#71717A] max-w-[170px] truncate">
                        {a.scholarship_name}
                      </td>
                      <td className="py-3.5 text-right text-[13px] font-semibold text-[#18181B] dark:text-white font-mono">
                        {a.weighted_score.toFixed(1)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 cols: Eligibility Channel Donut Chart (matching Traffic Channel) */}
        <div className="lg:col-span-4 bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] shadow-[0_1px_2px_rgba(0,0,0,0.02)] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Eligibility Channel
            </h2>
            <span className="px-2.5 py-1 rounded-md border border-[#ECECEF] dark:border-[#27272A] text-[11px] font-medium text-[#52525B] dark:text-zinc-300">
              All time
            </span>
          </div>

          <div className="h-52 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eligibility_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  strokeWidth={0}
                >
                  {eligibility_breakdown.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#27272A",
                    border: "none",
                    borderRadius: "8px",
                    color: "#FAFAFA",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F4F4F5] dark:border-[#1E1E22] text-center">
            {eligibility_breakdown.map((item, idx) => {
              const pct = Math.round((item.value / totalElig) * 100);
              return (
                <div key={item.name} className="space-y-0.5">
                  <div className="text-xs font-bold text-[#18181B] dark:text-white">{pct}%</div>
                  <div className="inline-flex items-center justify-center gap-1 text-[11px] text-[#71717A]">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                    />
                    <span className="truncate">{item.name.split(" ")[0]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
