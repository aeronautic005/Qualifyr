import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Download,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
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

  // Smooth score distribution curve across ranked cohort
  const scoreCurveData = [...applicants]
    .sort((a, b) => a.weighted_score - b.weighted_score)
    .map((a, idx) => ({
      label: `#${idx + 1}`,
      name: a.full_name,
      score: a.weighted_score,
    }));

  const gaugeData = [
    { name: "Allocated", value: Math.max(budgetUsed, 0) },
    { name: "Remaining", value: Math.max(totalBudget - budgetUsed, 1) },
  ];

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
    <div className="space-y-5">
      {/* Clean Top Bar: Title + Program Filter Pills + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#18181B] dark:text-white">
            Screening Workspace
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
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
          {/* 1. Clean Uniform 4-Card KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <button
              onClick={() => setActivePage("applicants")}
              className="group text-left bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#D9A7B0] dark:hover:border-[#4A1C26] hover:shadow-sm transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#71717A]">Candidates</span>
                <span className="w-7 h-7 rounded-lg bg-[#F4F4F5] dark:bg-[#1E191B] text-[#52525B] dark:text-zinc-300 flex items-center justify-center shrink-0">
                  <Users className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <div className="text-[26px] font-semibold tracking-tight tabular-nums text-[#18181B] dark:text-white leading-none">
                  {kpis.total_applicants}
                </div>
                <div className="mt-2 inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#ECFDF5] text-[#166534] dark:bg-emerald-950/60 dark:text-emerald-300">
                  {kpis.qualification_rate}% qualified
                </div>
              </div>
            </button>

            <button
              onClick={() => setActivePage("pipeline")}
              className="group text-left bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#D9A7B0] dark:hover:border-[#4A1C26] hover:shadow-sm transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#71717A]">Awarded</span>
                <span className="w-7 h-7 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/60 text-[#166534] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Award className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <div className="text-[26px] font-semibold tracking-tight tabular-nums text-[#18181B] dark:text-white leading-none">
                  {kpis.awarded}
                  <span className="text-sm font-normal text-[#A1A1AA]"> / {totalSlots}</span>
                </div>
                <div className="mt-2 inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#F4F4F5] text-[#52525B] dark:bg-[#1E191B] dark:text-zinc-300">
                  {kpis.waitlisted} waitlisted
                </div>
              </div>
            </button>

            <button
              onClick={() => setActivePage("rankings")}
              className="group text-left bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#D9A7B0] dark:hover:border-[#4A1C26] hover:shadow-sm transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#71717A]">Avg Score</span>
                <span className="w-7 h-7 rounded-lg bg-[#FDF2F4] dark:bg-[#2A1419] text-[#8B1528] dark:text-[#F8A5B3] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <div className="text-[26px] font-semibold tracking-tight tabular-nums text-[#18181B] dark:text-white leading-none">
                  {kpis.average_score}
                </div>
                <div className="mt-2 inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#FDF2F4] text-[#8B1528] dark:bg-[#2A1419] dark:text-[#F8A5B3]">
                  out of 100
                </div>
              </div>
            </button>

            <button
              onClick={() => setFeedFilter("pending")}
              className="group text-left bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-[#D9A7B0] dark:hover:border-[#4A1C26] hover:shadow-sm transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#71717A]">Pending Docs</span>
                <span className="w-7 h-7 rounded-lg bg-[#FEF7E6] dark:bg-[#35260A] text-[#9A670B] dark:text-[#F6C86E] flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <div className="text-[26px] font-semibold tracking-tight tabular-nums text-[#18181B] dark:text-white leading-none">
                  {kpis.pending_docs}
                </div>
                <div className="mt-2 inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-medium bg-[#FEF7E6] text-[#9A670B] dark:bg-[#35260A] dark:text-[#F6C86E]">
                  {kpis.not_qualified} ineligible
                </div>
              </div>
            </button>
          </div>

          {/* 2. Cohort Merit Score Curve */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                  Cohort Merit Distribution
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Weighted rubric scores across candidates (dashed line = cohort average{" "}
                  {kpis.average_score})
                </p>
              </div>
              <button
                onClick={() => setActivePage("rankings")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
              >
                Full Rankings <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreCurveData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="crimsonCurve" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B1528" stopOpacity={0.26} />
                      <stop offset="100%" stopColor="#8B1528" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F4" />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#A1A1AA" }}
                  />
                  <YAxis
                    domain={[50, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#A1A1AA" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#260910",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "10px",
                      color: "#FAFAFA",
                      fontSize: "12px",
                    }}
                    formatter={(val: number) => [`${val} / 100`, "Weighted Score"]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ""}
                  />
                  <ReferenceLine
                    y={kpis.average_score}
                    stroke="#D99B26"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8B1528"
                    strokeWidth={2.25}
                    fill="url(#crimsonCurve)"
                    activeDot={{ r: 5, fill: "#8B1528", stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Live Candidate Feed */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F4F4F5] dark:border-[#1E191B] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                  Live Candidate Feed
                </h2>
                <p className="text-[11px] text-[#71717A]">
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
                        <div className="text-sm font-bold font-mono text-[#8B1528] dark:text-[#F8A5B3]">
                          {a.weighted_score.toFixed(1)}
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#F4F4F5] dark:bg-[#262023] overflow-hidden mt-1">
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
          {/* 1. Budget & Slot Radial Gauge Card */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                  Fund &amp; Slot Allocation
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  {formatCurrency(budgetUsed, primaryCurrency)} of{" "}
                  {formatCurrency(totalBudget, primaryCurrency)}
                </p>
              </div>
              <button
                onClick={() => setActivePage("pipeline")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FDF2F4] dark:bg-[#2A1419] text-[#8B1528] dark:text-[#F8A5B3] text-[11px] font-semibold hover:opacity-90"
              >
                <Sparkles className="w-3 h-3" /> Allocate
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-28 h-28 relative shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={gaugeData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      innerRadius={34}
                      outerRadius={48}
                      startAngle={90}
                      endAngle={-270}
                      strokeWidth={0}
                    >
                      <Cell fill="#8B1528" />
                      <Cell fill="#F2ECEE" />
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-bold text-[#18181B] dark:text-white leading-none">
                    {budgetPct}%
                  </span>
                  <span className="text-[9px] text-[#71717A] uppercase mt-0.5">Used</span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 min-w-0">
                {program_utilization.map((p) => {
                  const pct =
                    p.effective_slots > 0
                      ? Math.min(100, Math.round((p.awarded_count / p.effective_slots) * 100))
                      : 0;
                  return (
                    <div key={p.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[#3F3F46] dark:text-zinc-300 truncate pr-2">
                          {p.name.split(" ").slice(0, 2).join(" ")}
                        </span>
                        <span className="font-mono font-semibold text-[#18181B] dark:text-white shrink-0">
                          {p.awarded_count}/{p.effective_slots}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] dark:bg-[#221B1E] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#8B1528]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Pending Action Queue (Documents Needing Verification) */}
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#C88A1E]" />
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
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
          <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-[#C88A1E]" />
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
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
                  <span className="text-xs font-mono font-bold text-[#8B1528] dark:text-[#F8A5B3] shrink-0">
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
