import React, { useEffect, useState } from "react";
import {
  ArrowRight,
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
import { formatCurrency, getAvatarStyle, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

// Laurel Emerald (Qualified), Heritage Gold (Pending Docs), Deep Crimson (Not Qualified)
const DONUT_COLORS = ["#1F7A4D", "#D99B26", "#9E2A3B"];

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
      icon: <Wallet className="w-4 h-4 text-[#8B1528] dark:text-[#F8A5B3]" />,
      iconBg: "bg-[#FDF2F4] dark:bg-[#3A1119]",
      trendUp: true,
      trendPct: `${budgetPct}%`,
      trendNote: `${formatCurrency(budgetUsed, primaryCurrency)} allocated`,
      progress: budgetPct,
      onReport: () => setActivePage("scholarships"),
    },
    {
      title: "Total Candidates",
      value: kpis.total_applicants.toLocaleString(),
      icon: <Users className="w-4 h-4 text-[#18181B] dark:text-zinc-200" />,
      iconBg: "bg-[#F4F4F5] dark:bg-zinc-800",
      trendUp: true,
      trendPct: `${kpis.qualification_rate}%`,
      trendNote: `${kpis.qualified} qualified`,
      onReport: () => setActivePage("applicants"),
    },
    {
      title: "Awarded Scholars",
      value: kpis.awarded.toLocaleString(),
      icon: <Award className="w-4 h-4 text-[#166534] dark:text-emerald-300" />,
      iconBg: "bg-[#ECFDF5] dark:bg-emerald-950/70",
      trendUp: true,
      trendPct: `Avg ${kpis.average_score}`,
      trendNote: `${kpis.waitlisted} waitlisted`,
      onReport: () => setActivePage("rankings"),
    },
    {
      title: "Pending Review",
      value: (kpis.pending_docs + kpis.not_qualified).toLocaleString(),
      icon: <Clock className="w-4 h-4 text-[#9A670B] dark:text-amber-300" />,
      iconBg: "bg-[#FEF7E6] dark:bg-amber-950/70",
      trendUp: false,
      trendPct: `${kpis.pending_docs} docs`,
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
          <p className="text-xs text-[#71717A] mt-0.5">
            Here&apos;s your live scholarship screening analytics
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowFilterBar((s) => !s)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
              showFilterBar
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

      {/* Collapsible Quick Filter Bar */}
      {showFilterBar && (
        <div className="bg-white dark:bg-[#131012] border border-[#ECECEF] dark:border-[#262023] rounded-xl p-3.5 flex flex-wrap items-center gap-2 text-xs shadow-sm">
          <span className="font-medium text-[#71717A] mr-1">Program:</span>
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

      {/* Upper Row: Left 2x2 KPI Cards + Right Grouped Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 6 cols: 2x2 Living KPI Cards */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {kpiCards.map((card) => (
            <div
              key={card.title}
              className="bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
            >
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#71717A]">{card.title}</span>
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconBg}`}
                  >
                    {card.icon}
                  </div>
                </div>

                <div className="text-[24px] font-bold tracking-tight text-[#18181B] dark:text-white mt-2">
                  {card.value}
                </div>

                <div className="flex items-center gap-1.5 mt-2 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-semibold ${
                      card.trendUp
                        ? "bg-[#ECFDF5] text-[#166534] dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-[#FEF7E6] text-[#9A670B] dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {card.trendUp ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {card.trendPct}
                  </span>
                  <span className="text-[#71717A] truncate">{card.trendNote}</span>
                </div>

                {card.progress !== undefined && (
                  <div className="mt-3 h-1.5 w-full rounded-full bg-[#F4F4F5] dark:bg-[#262023] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B1528] transition-all"
                      style={{ width: `${Math.min(100, card.progress)}%` }}
                    />
                  </div>
                )}
              </div>

              <button
                onClick={card.onReport}
                className="px-5 py-3 border-t border-[#F4F4F5] dark:border-[#1E191B] flex items-center justify-between text-xs font-semibold text-[#18181B] dark:text-zinc-200 hover:text-[#8B1528] dark:hover:text-[#F8A5B3] hover:bg-[#FDF2F4]/40 dark:hover:bg-[#241418] rounded-b-xl transition-colors"
              >
                <span>View Report</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Right 6 cols: Screening Performance Grouped Bar Chart */}
        <div className="lg:col-span-6 bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Screening Performance
              </h2>
              <button
                onClick={() => setActivePage("reports")}
                className="px-2.5 py-1 rounded-md border border-[#ECECEF] dark:border-[#262023] text-[11px] font-medium text-[#52525B] dark:text-zinc-300 hover:border-[#8B1528] hover:text-[#8B1528] transition-colors"
              >
                Full Report
              </button>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2 mt-2">
              <div className="flex items-baseline gap-2.5">
                <span className="text-[26px] font-bold tracking-tight text-[#18181B] dark:text-white">
                  {kpis.average_score}
                  <span className="text-sm font-normal text-[#71717A]"> / 100</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#166534] dark:bg-emerald-950/60 dark:text-emerald-300">
                  <TrendingUp className="w-3 h-3" /> {kpis.qualification_rate}% qualified
                </span>
              </div>

              <div className="flex items-center gap-4 text-[11px] text-[#71717A]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8B1528]" />
                  Qualified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5D2D6] dark:bg-[#4B3238]" />
                  Total
                </span>
              </div>
            </div>
          </div>

          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} barGap={6} barSize={20}>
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
                  width={28}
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
                <Bar dataKey="Qualified" fill="#8B1528" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Total" fill="#E5D2D6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Lower Row: Left 8 cols Recent Activity + Right 4 cols Eligibility Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Recent Activity */}
        <div className="lg:col-span-8 bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Recent Activity
              </h2>
              <p className="text-[11px] text-[#71717A]">
                Click any candidate row to open rubric scoring & documents
              </p>
            </div>
            <select
              value={activityFilter}
              onChange={(e) =>
                setActivityFilter(e.target.value as "all" | "qualified" | "awarded")
              }
              className="px-2.5 py-1.5 rounded-lg border border-[#ECECEF] dark:border-[#262023] bg-white dark:bg-[#131012] text-[11px] font-medium text-[#52525B] dark:text-zinc-300 focus:outline-none focus:ring-1 focus:ring-[#8B1528]"
            >
              <option value="all">All Recent</option>
              <option value="qualified">Qualified</option>
              <option value="awarded">Awarded</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#F4F4F5] dark:border-[#1E191B] text-[11px] font-medium text-[#A1A1AA]">
                  <th className="pb-3 pr-4">Candidate</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Student ID</th>
                  <th className="pb-3 pr-4">Program</th>
                  <th className="pb-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#1E191B]">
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
                      className="cursor-pointer hover:bg-[#FDF2F4]/40 dark:hover:bg-[#241418] transition-colors"
                    >
                      <td className="py-3.5 pr-4">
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
                      <td className="py-3.5 pr-4">
                        <StageBadge stage={a.stage} />
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-[#3F3F46] dark:text-zinc-300 font-mono">
                        #{a.student_id}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#71717A] max-w-[170px] truncate">
                        {a.scholarship_name}
                      </td>
                      <td className="py-3.5 text-right text-[13px] font-bold text-[#8B1528] dark:text-[#F8A5B3] font-mono">
                        {a.weighted_score.toFixed(1)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 4 cols: Semantic Eligibility Donut with Center Stat */}
        <div className="lg:col-span-4 bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Eligibility Channel
            </h2>
            <span className="px-2.5 py-1 rounded-md bg-[#FDF2F4] dark:bg-[#2A1419] text-[11px] font-medium text-[#8B1528] dark:text-[#F8A5B3]">
              Live
            </span>
          </div>

          <div className="h-52 my-2 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eligibility_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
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
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#FAFAFA",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center Donut Metric */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-2xl font-bold text-[#18181B] dark:text-white leading-none">
                {kpis.total_applicants}
              </div>
              <div className="text-[11px] text-[#71717A] mt-0.5">Candidates</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#F4F4F5] dark:border-[#1E191B] text-center">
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
