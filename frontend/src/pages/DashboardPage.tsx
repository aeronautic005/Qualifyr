import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Crown,
  Download,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { api } from "../api/client";
import {
  EligibilityBadge,
  formatCurrency,
  getAvatarStyle,
  StageBadge,
} from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant, DashboardSummary } from "../types";

const DONUT_COLORS = ["#1F7A4D", "#D99B26", "#9E2A3B"];

const FUNNEL_STAGES = [
  { key: "Applied", color: "bg-[#D4D4D8] dark:bg-zinc-600" },
  { key: "Screened", color: "bg-[#B86A77]" },
  { key: "Interview", color: "bg-[#D99B26]" },
  { key: "Finalist", color: "bg-[#A61C31]" },
  { key: "Awarded", color: "bg-[#1F7A4D]" },
  { key: "Waitlisted", color: "bg-[#71717A]" },
];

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
  const [activityFilter, setActivityFilter] = useState<"all" | "qualified" | "pending" | "awarded">(
    "all"
  );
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
      <div className="py-20 text-center text-sm text-[#71717A]">
        Loading scholarship command center...
      </div>
    );
  }

  const { kpis, program_utilization, eligibility_breakdown, stage_breakdown, top_performers } = data;
  const totalBudget = program_utilization.reduce((s, p) => s + p.total_budget, 0);
  const budgetUsed = program_utilization.reduce((s, p) => s + p.budget_used, 0);
  const totalSlots = program_utilization.reduce((s, p) => s + p.effective_slots, 0);
  const budgetPct = totalBudget > 0 ? Math.round((budgetUsed / totalBudget) * 100) : 0;
  const primaryCurrency = program_utilization[0]?.currency || "PHP";

  const stageMap = Object.fromEntries(stage_breakdown.map((s) => [s.stage, s.count]));
  const maxStage = Math.max(1, ...FUNNEL_STAGES.map((f) => stageMap[f.key] || 0));

  const topOne = top_performers[0] || null;
  const runnersUp = top_performers.slice(1, 3);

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

  return (
    <div className="space-y-5">
      {/* Optional Collapsible Program Filter Strip */}
      {showFilterBar && (
        <div className="bg-white dark:bg-[#131012] border border-[#ECECEF] dark:border-[#262023] rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs shadow-sm">
          <span className="font-medium text-[#71717A] px-1">Filter Program:</span>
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

      {/* ROW 1: Creative Asymmetric Hero Bento (8-col Crimson Command Banner + 4-col Top Scholar Spotlight) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Deep Crimson Executive Command Banner */}
        <div className="lg:col-span-8 rounded-2xl bg-gradient-to-br from-[#6D1020] via-[#8B1528] to-[#3B0812] text-white p-6 relative overflow-hidden shadow-md flex flex-col justify-between gap-6">
          {/* Subtle atmospheric gold & crimson glows */}
          <div
            className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full opacity-25 blur-3xl"
            style={{ background: "radial-gradient(circle, #F8D07A 0%, transparent 70%)" }}
          />
          <div
            className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full opacity-20 blur-3xl"
            style={{ background: "radial-gradient(circle, #FF5C77 0%, transparent 70%)" }}
          />

          {/* Top Bar inside Hero */}
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-rose-100">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6EE7B7] animate-pulse" />
                2026 Scholarship Cycle · {kpis.active_scholarships} Active Programs
              </div>
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight mt-3 leading-tight">
                Welcome back, {user?.full_name.split(" ")[0] || "Committee"}
              </h1>
              <p className="text-xs text-rose-100/75 mt-1 max-w-lg">
                {kpis.qualified} of {kpis.total_applicants} candidates meet academic &amp; document
                criteria. {kpis.awarded} of {totalSlots} funded slots are currently awarded.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilterBar((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Filter
              </button>
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white text-[#6D1020] hover:bg-rose-50 text-xs font-semibold shadow-sm transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>
            </div>
          </div>

          {/* Integrated Glass KPI Strip */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={() => setActivePage("scholarships")}
              className="text-left p-3.5 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/10 backdrop-blur-sm transition-all"
            >
              <div className="text-[11px] text-rose-100/75 font-medium">Total Fund</div>
              <div className="text-lg font-bold tracking-tight mt-1">
                {formatCurrency(totalBudget, primaryCurrency)}
              </div>
              <div className="mt-2 h-1 w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#F8D07A]"
                  style={{ width: `${Math.min(100, budgetPct)}%` }}
                />
              </div>
              <div className="text-[10px] text-[#F8D07A] font-medium mt-1">
                {budgetPct}% allocated
              </div>
            </button>

            <button
              onClick={() => setActivePage("applicants")}
              className="text-left p-3.5 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/10 backdrop-blur-sm transition-all"
            >
              <div className="text-[11px] text-rose-100/75 font-medium">Candidates</div>
              <div className="text-lg font-bold tracking-tight mt-1">
                {kpis.total_applicants}
              </div>
              <div className="text-[11px] text-[#6EE7B7] font-medium mt-2">
                {kpis.qualification_rate}% qualified
              </div>
            </button>

            <button
              onClick={() => setActivePage("pipeline")}
              className="text-left p-3.5 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/10 backdrop-blur-sm transition-all"
            >
              <div className="text-[11px] text-rose-100/75 font-medium">Funded Slots</div>
              <div className="text-lg font-bold tracking-tight mt-1">
                {kpis.awarded}{" "}
                <span className="text-xs font-normal text-rose-100/70">/ {totalSlots}</span>
              </div>
              <div className="text-[11px] text-rose-100/80 mt-2">
                {kpis.waitlisted} waitlisted
              </div>
            </button>

            <button
              onClick={() => setActivePage("rankings")}
              className="text-left p-3.5 rounded-xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/10 backdrop-blur-sm transition-all"
            >
              <div className="text-[11px] text-rose-100/75 font-medium">Avg Merit Score</div>
              <div className="text-lg font-bold tracking-tight mt-1 font-mono">
                {kpis.average_score}
              </div>
              <div className="text-[11px] text-rose-100/80 mt-2">out of 100.0</div>
            </button>
          </div>
        </div>

        {/* Right 4 cols: Top Scholar Spotlight Card */}
        <div className="lg:col-span-4 bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-[#FEF7E6] dark:bg-[#35260A] text-[#C88A1E] flex items-center justify-center">
                <Crown className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-[#18181B] dark:text-white leading-none">
                  Top Scholar Spotlight
                </h2>
                <p className="text-[11px] text-[#71717A] mt-0.5">Highest weighted rubric score</p>
              </div>
            </div>
            <button
              onClick={() => setActivePage("rankings")}
              className="text-[11px] font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
            >
              Leaderboard →
            </button>
          </div>

          {topOne ? (
            <button
              onClick={() => openApplicantDrawer(topOne.id)}
              className="w-full text-left p-4 rounded-xl bg-gradient-to-br from-[#FEF9EC] via-[#FDF2F4]/60 to-white dark:from-[#2A1F0C] dark:via-[#261116] dark:to-[#131012] border border-[#F3DFB1] dark:border-[#4D3714] hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#8B1528] text-white text-xs font-bold flex items-center justify-center shadow-sm shrink-0">
                    #1
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#18181B] dark:text-white truncate">
                      {topOne.full_name}
                    </div>
                    <div className="text-[11px] text-[#71717A] truncate">
                      {topOne.scholarship_name}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-bold font-mono text-[#8B1528] dark:text-[#F8A5B3] leading-none">
                    {topOne.weighted_score}
                  </div>
                  <div className="text-[10px] text-[#71717A] mt-0.5">GPA {topOne.gpa}</div>
                </div>
              </div>
            </button>
          ) : (
            <div className="py-6 text-center text-xs text-[#71717A]">No candidates yet.</div>
          )}

          {/* Runners-up compact rows */}
          <div className="space-y-1.5">
            {runnersUp.map((a, i) => (
              <button
                key={a.id}
                onClick={() => openApplicantDrawer(a.id)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#FAFAFB] dark:bg-[#1B1517] hover:bg-[#FDF2F4]/60 dark:hover:bg-[#241418] transition-colors text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[11px] font-mono font-bold text-[#71717A] w-5">
                    #{i + 2}
                  </span>
                  <span className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                    {a.full_name}
                  </span>
                </div>
                <span className="text-xs font-mono font-bold text-[#8B1528] dark:text-[#F8A5B3]">
                  {a.weighted_score}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ROW 2: Creative 3-Column Bento (5-col Stage Funnel + 4-col Program Allocation Deck + 3-col Eligibility Pulse) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 5 cols: Visual Candidate Stage Funnel */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Screening Pipeline Funnel
              </h2>
              <p className="text-[11px] text-[#71717A]">Candidate distribution across stages</p>
            </div>
            <button
              onClick={() => setActivePage("pipeline")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
            >
              Pipeline <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {FUNNEL_STAGES.map((st) => {
              const count = stageMap[st.key] || 0;
              const widthPct = Math.max(count > 0 ? 12 : 4, Math.round((count / maxStage) * 100));
              return (
                <button
                  key={st.key}
                  onClick={() => setActivePage("pipeline")}
                  className="w-full group text-left space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#3F3F46] dark:text-zinc-200 group-hover:text-[#8B1528] transition-colors">
                      {st.key}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#18181B] dark:text-white">
                      {count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#F4F4F5] dark:bg-[#1E191B] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${st.color}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Middle 4 cols: Interactive Program Allocation Deck */}
        <div className="lg:col-span-4 bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
                Program Utilization
              </h2>
              <p className="text-[11px] text-[#71717A]">Click a program to filter dashboard</p>
            </div>
            <button
              onClick={() => setActivePage("scholarships")}
              className="text-xs font-semibold text-[#8B1528] dark:text-[#F8A5B3] hover:underline"
            >
              Manage
            </button>
          </div>

          <div className="space-y-3">
            {program_utilization.map((p) => {
              const slotPct =
                p.effective_slots > 0
                  ? Math.min(100, Math.round((p.awarded_count / p.effective_slots) * 100))
                  : 0;
              const isSelected = selectedScholarshipId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedScholarshipId(isSelected ? null : p.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-2 ${
                    isSelected
                      ? "bg-[#FDF2F4] border-[#8B1528] dark:bg-[#2A1419] dark:border-[#D93852]"
                      : "bg-[#FAFAFB] dark:bg-[#1A1517] border-[#ECECEF] dark:border-[#262023] hover:border-[#D9A7B0]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                      {p.name}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-[#8B1528] dark:text-[#F8A5B3] shrink-0">
                      {p.awarded_count}/{p.effective_slots} slots
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#EAEAEF] dark:bg-[#2B2225] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B1528] transition-all"
                      style={{ width: `${slotPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#71717A]">
                    <span>
                      {p.qualified_count} of {p.applicant_count} qualified
                    </span>
                    <span className="font-mono">
                      {formatCurrency(p.budget_used, p.currency)} /{" "}
                      {formatCurrency(p.total_budget, p.currency)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 3 cols: Eligibility Pulse & Action Queue */}
        <div className="lg:col-span-3 bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#18181B] dark:text-white">
              Eligibility Pulse
            </h2>
            <Sparkles className="w-4 h-4 text-[#8B1528] dark:text-[#F8A5B3]" />
          </div>

          <div className="h-36 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eligibility_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={62}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {eligibility_breakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#260910",
                    border: "none",
                    borderRadius: "8px",
                    color: "#FAFAFA",
                    fontSize: "11px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-xl font-bold text-[#18181B] dark:text-white leading-none">
                {Math.round((kpis.qualified / totalElig) * 100)}%
              </div>
              <div className="text-[10px] text-[#71717A] mt-0.5">Qualified</div>
            </div>
          </div>

          {/* Actionable Attention Chips */}
          <div className="space-y-2">
            <button
              onClick={() => setActivityFilter("pending")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#FEF7E6] dark:bg-[#35260A] border border-[#F6DFAA] dark:border-[#543D12] text-left hover:opacity-90 transition-opacity"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold text-[#9A670B] dark:text-[#F6C86E]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {kpis.pending_docs} pending docs
              </span>
              <span className="text-[10px] text-[#9A670B] dark:text-[#F6C86E]">Review →</span>
            </button>

            <button
              onClick={() => setActivePage("pipeline")}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#ECFDF5] dark:bg-[#0E2E1F] border border-[#BBF7D0] dark:border-[#194D35] text-left hover:opacity-90 transition-opacity"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold text-[#166534] dark:text-[#6EE7B7]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {kpis.qualified} ready to rank
              </span>
              <span className="text-[10px] text-[#166534] dark:text-[#6EE7B7]">Allocate →</span>
            </button>
          </div>
        </div>
      </div>

      {/* ROW 3: Modern Candidate Roster with Visual Score Meters */}
      <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#ECECEF] dark:border-[#262023] shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F4F4F5] dark:border-[#1E191B] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#FDF2F4] dark:bg-[#2A1419] text-[#8B1528] dark:text-[#F8A5B3] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#18181B] dark:text-white leading-none">
                Candidate Roster
              </h2>
              <p className="text-[11px] text-[#71717A] mt-0.5">
                Click any candidate to open rubric scoring, document verification, or notices
              </p>
            </div>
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
                <th className="py-2.5 px-4">Program</th>
                <th className="py-2.5 px-4">Eligibility</th>
                <th className="py-2.5 px-4">Stage</th>
                <th className="py-2.5 px-5 text-right">Merit Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4F4F5] dark:divide-[#1E191B]">
              {filteredActivity.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-[#71717A]">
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
                          <div className="text-[11px] font-mono text-[#A1A1AA] truncate">
                            #{a.student_id}
                          </div>
                        </div>
                      </div>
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
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-2.5">
                        <div className="w-16 h-1.5 rounded-full bg-[#F4F4F5] dark:bg-[#262023] overflow-hidden hidden sm:block">
                          <div
                            className="h-full rounded-full bg-[#8B1528]"
                            style={{ width: `${Math.min(100, Math.round(a.weighted_score))}%` }}
                          />
                        </div>
                        <span className="text-[13px] font-bold text-[#8B1528] dark:text-[#F8A5B3] font-mono w-10 text-right">
                          {a.weighted_score.toFixed(1)}
                        </span>
                      </div>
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
