import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Award,
  Clock,
  Download,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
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
import {
  EligibilityBadge,
  formatCurrency,
  getAvatarStyle,
  StageBadge,
} from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

// Laurel Emerald (Qualified), Heritage Gold (Pending Docs), Deep Crimson (Not Qualified)
const DONUT_COLORS = ["#1F7A4D", "#D99B26", "#9E2A3B"];

function shortProgramLabel(name: string): string {
  if (name.length <= 18) return name;
  const cleaned = name
    .replace(/Scholarship|Grant|Program/gi, "")
    .replace(/\s*&\s*$/, "")
    .trim();
  return cleaned.length > 18 ? `${cleaned.slice(0, 17).trim()}…` : cleaned;
}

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
  const [chartMode, setChartMode] = useState<"program" | "stage">("program");
  const [activityFilter, setActivityFilter] = useState<"all" | "qualified" | "pending" | "awarded">("all");
  const [showFilterBar, setShowFilterBar] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.getDashboard(selectedScholarshipId, blindMode),
      api.listApplicants({ scholarship_id: selectedScholarshipId, blind_mode: blindMode }),
    ])
      .then(([summary, apps]) => {
        setData(summary);
        setRecentApplicants(apps.slice(0, 7));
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

  const { kpis, program_utilization, eligibility_breakdown, stage_breakdown } = data;
  const totalBudget = program_utilization.reduce((s, p) => s + p.total_budget, 0);
  const budgetUsed = program_utilization.reduce((s, p) => s + p.budget_used, 0);
  const totalSlots = program_utilization.reduce((s, p) => s + p.effective_slots, 0);
  const budgetPct = totalBudget > 0 ? Math.round((budgetUsed / totalBudget) * 100) : 0;
  const primaryCurrency = program_utilization[0]?.currency || "PHP";

  const chartData =
    chartMode === "program" && program_utilization.length > 0
      ? program_utilization.map((p) => ({
          name: shortProgramLabel(p.name),
          fullName: p.name,
          Qualified: p.qualified_count,
          Total: p.applicant_count,
        }))
      : stage_breakdown.map((s) => ({
          name: s.stage,
          fullName: s.stage,
          Qualified: s.count,
          Total: s.count,
        }));

  const filteredActivity = recentApplicants.filter((a) => {
    if (activityFilter === "qualified") return a.eligibility_status === "Qualified";
    if (activityFilter === "pending") return a.eligibility_status === "Pending Docs";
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
      icon: <Wallet className="w-4 h-4 text-[#8B1528] dark:text-[#F8A5B3]" />,
      iconBg: "bg-[#FDF2F4] dark:bg-[#3A1119]",
      chipText: `${budgetPct}% used`,
      chipPositive: true,
      sub: `${formatCurrency(budgetUsed, primaryCurrency)} allocated`,
      onClick: () => setActivePage("scholarships"),
    },
    {
      title: "Total Candidates",
      value: kpis.total_applicants.toLocaleString(),
      icon: <Users className="w-4 h-4 text-[#18181B] dark:text-zinc-200" />,
      iconBg: "bg-[#F4F4F5] dark:bg-zinc-800",
      chipText: `${kpis.qualification_rate}%`,
      chipPositive: true,
      sub: `${kpis.qualified} qualified`,
      onClick: () => setActivePage("applicants"),
    },
    {
      title: "Awarded Scholars",
      value: `${kpis.awarded} / ${totalSlots}`,
      icon: <Award className="w-4 h-4 text-[#166534] dark:text-emerald-300" />,
      iconBg: "bg-[#ECFDF5] dark:bg-emerald-950/70",
      chipText: `Avg ${kpis.average_score}`,
      chipPositive: true,
      sub: `${kpis.waitlisted} waitlisted`,
      onClick: () => setActivePage("rankings"),
    },
    {
      title: "Pending Review",
      value: (kpis.pending_docs + kpis.not_qualified).toLocaleString(),
      icon: <Clock className="w-4 h-4 text-[#9A670B] dark:text-amber-300" />,
      iconBg: "bg-[#FEF7E6] dark:bg-amber-950/70",
      chipText: `${kpis.pending_docs} docs`,
      chipPositive: false,
      sub: `${kpis.not_qualified} not qualified`,
      onClick: () => setActivePage("pipeline"),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#18181B] dark:text-white">
            Dashboard
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
            Live overview of scholarship applications, eligibility, and funded slots
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFilterBar((s) => !s)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
              showFilterBar || selectedScholarshipId !== null
                ? "bg-[#FDF2F4] border-[#F5CFD6] text-[#8B1528] dark:bg-[#2A1419] dark:border-[#5C1C29] dark:text-[#F8A5B3]"
                : "bg-white dark:bg-[#131012] border-[#E4E4E7] dark:border-[#262023] text-[#3F3F46] dark:text-zinc-200 hover:bg-[#FAFAFB]"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filter by
          </button>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#8B1528] hover:bg-[#6E0F1F] text-white text-xs font-medium transition-colors shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Exports
          </button>
        </div>
      </div>

      {/* Collapsible Program Filter Bar */}
      {showFilterBar && (
        <div className="bg-white dark:bg-[#131012] border border-[#ECECEF] dark:border-[#262023] rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs shadow-sm">
          <span className="font-medium text-[#71717A] px-1">Program:</span>
          <button
            onClick={() => setSelectedScholarshipId(null)}
            className={`px-3 py-1 rounded-md font-medium transition-colors ${
              selectedScholarshipId === null
                ? "bg-[#8B1528] text-white"
                : "bg-[#F4F4F5] text-[#52525B] hover:bg-[#EAEAEF] dark:bg-[#221B1E] dark:text-zinc-300"
            }`}
          >
            All Programs
          </button>
          {scholarships.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedScholarshipId(s.id)}
              className={`px-3 py-1 rounded-md font-medium transition-colors ${
                selectedScholarshipId === s.id
                  ? "bg-[#8B1528] text-white"
                  : "bg-[#F4F4F5] text-[#52525B] hover:bg-[#EAEAEF] dark:bg-[#221B1E] dark:text-zinc-300"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {/* Row 1: Compact 4-Column Uniform KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <button
            key={card.title}
            onClick={card.onClick}
            className="group text-left bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-4 shadow-sm hover:shadow-md hover:border-[#E2C2C8] dark:hover:border-[#4A1C26] hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center ${card.iconBg}`}
                >
                  {card.icon}
                </span>
                <span className="text-xs font-medium text-[#71717A]">{card.title}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#A1A1AA] group-hover:text-[#8B1528] dark:group-hover:text-[#F8A5B3] transition-colors" />
            </div>

            <div className="text-[24px] font-bold tracking-tight text-[#18181B] dark:text-white mt-3">
              {card.value}
            </div>

            <div className="flex items-center gap-2 mt-2 text-[11px]">
              <span
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-semibold ${
                  card.chipPositive
                    ? "bg-[#ECFDF5] text-[#166534] dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-[#FEF7E6] text-[#9A670B] dark:bg-amber-950/60 dark:text-amber-300"
                }`}
              >
                {card.chipPositive ? (
                  <TrendingUp className="w-3 h-3" />
                ) : (
                  <TrendingDown className="w-3 h-3" />
                )}
                {card.chipText}
              </span>
              <span className="text-[#71717A] truncate">{card.sub}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Row 2: Balanced 12-Col Analytics Row (7-col Bar Chart + 5-col Eligibility & Budget Card) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Screening Performance */}
        <div className="lg:col-span-7 bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Screening Performance
              </h2>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">
                  {kpis.average_score}
                  <span className="text-xs font-normal text-[#71717A]"> / 100 avg</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#166534] dark:bg-emerald-950/60 dark:text-emerald-300">
                  {kpis.qualification_rate}% qualified
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#1C1618] text-[11px]">
              <button
                onClick={() => setChartMode("program")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  chartMode === "program"
                    ? "bg-white dark:bg-[#2B171C] text-[#18181B] dark:text-white shadow-sm"
                    : "text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                }`}
              >
                By Program
              </button>
              <button
                onClick={() => setChartMode("stage")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                  chartMode === "stage"
                    ? "bg-white dark:bg-[#2B171C] text-[#18181B] dark:text-white shadow-sm"
                    : "text-[#71717A] hover:text-[#18181B] dark:hover:text-white"
                }`}
              >
                By Stage
              </button>
            </div>
          </div>

          <div className="h-52 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={8} barSize={chartMode === "program" ? 28 : 20}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F4" />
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
                  width={26}
                />
                <Tooltip
                  cursor={{ fill: "rgba(139,21,40,0.04)" }}
                  contentStyle={{
                    backgroundColor: "#260910",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#FAFAFA",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="Qualified"
                  name={chartMode === "program" ? "Qualified" : "Candidates"}
                  fill="#8B1528"
                  radius={[5, 5, 0, 0]}
                />
                {chartMode === "program" && (
                  <Bar dataKey="Total" name="Total Applicants" fill="#E5D2D6" radius={[5, 5, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {chartMode === "program" && (
            <div className="flex items-center justify-end gap-4 pt-2 border-t border-[#F4F4F5] dark:border-[#1E191B] text-[11px] text-[#71717A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#8B1528]" />
                Qualified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#E5D2D6]" />
                Total Applicants
              </span>
            </div>
          )}
        </div>

        {/* Right 5 cols: Compact Side-by-Side Eligibility & Budget Utilization */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Eligibility & Budget
              </h2>
              <p className="text-[11px] text-[#71717A]">Real-time qualification mix</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FDF2F4] dark:bg-[#2A1419] text-[11px] font-semibold text-[#8B1528] dark:text-[#F8A5B3]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#8B1528]" />
              Live
            </span>
          </div>

          {/* Side-by-side Donut + Breakdown List (no empty vertical void!) */}
          <div className="grid grid-cols-12 items-center gap-3">
            <div className="col-span-5 h-40 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={eligibility_breakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={64}
                    paddingAngle={2}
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
                      backgroundColor: "#260910",
                      border: "none",
                      borderRadius: "8px",
                      color: "#FAFAFA",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-xl font-bold text-[#18181B] dark:text-white leading-none">
                  {kpis.total_applicants}
                </div>
                <div className="text-[10px] text-[#71717A] mt-0.5">Total</div>
              </div>
            </div>

            <div className="col-span-7 space-y-3">
              {eligibility_breakdown.map((item, idx) => {
                const pct = Math.round((item.value / totalElig) * 100);
                return (
                  <div key={item.name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#3F3F46] dark:text-zinc-200">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-[11px] text-[#71717A]">
                        <strong className="text-[#18181B] dark:text-white">{item.value}</strong> ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] dark:bg-[#221B1E] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Clean Budget Allocation Footer */}
          <div className="pt-3 border-t border-[#F4F4F5] dark:border-[#1E191B] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#71717A] font-medium">Budget Utilized ({budgetPct}%)</span>
              <span className="font-mono font-semibold text-[#18181B] dark:text-white">
                {formatCurrency(budgetUsed, primaryCurrency)}{" "}
                <span className="text-[#A1A1AA] font-normal">
                  / {formatCurrency(totalBudget, primaryCurrency)}
                </span>
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#F4F4F5] dark:bg-[#221B1E] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#8B1528] transition-all"
                style={{ width: `${Math.min(100, budgetPct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Full-Width Clean Recent Candidates Table */}
      <div className="bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F4F4F5] dark:border-[#1E191B] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Recent Candidates
            </h2>
            <p className="text-[11px] text-[#71717A]">
              Select any candidate to open rubric scoring, documents, or decision notices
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
                  onClick={() => setActivityFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    activityFilter === tab.id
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
              className="text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline px-2"
            >
              View all →
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#FAFAFB] dark:bg-[#181315] border-b border-[#F4F4F5] dark:border-[#1E191B] text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                <th className="py-2.5 px-5">Candidate</th>
                <th className="py-2.5 px-4">Student ID</th>
                <th className="py-2.5 px-4">Program</th>
                <th className="py-2.5 px-4">Eligibility</th>
                <th className="py-2.5 px-4">Stage</th>
                <th className="py-2.5 px-5 text-right">Weighted Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#1E191B]">
              {filteredActivity.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#71717A]">
                    No candidates match this filter.
                  </td>
                </tr>
              ) : (
                filteredActivity.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => openApplicantDrawer(a.id)}
                    className="cursor-pointer hover:bg-[#FDF2F4]/40 dark:hover:bg-[#241418] transition-colors"
                  >
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${getAvatarStyle(
                            a.id
                          )}`}
                        >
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
                    <td className="py-3 px-4 text-xs font-mono text-[#52525B] dark:text-zinc-300">
                      #{a.student_id}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#52525B] dark:text-zinc-300">
                      {a.scholarship_name}
                    </td>
                    <td className="py-3 px-4">
                      <EligibilityBadge status={a.eligibility_status} />
                    </td>
                    <td className="py-3 px-4">
                      <StageBadge stage={a.stage} />
                    </td>
                    <td className="py-3 px-5 text-right text-[13px] font-bold text-[#8B1528] dark:text-[#F8A5B3] font-mono">
                      {a.weighted_score.toFixed(1)}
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
