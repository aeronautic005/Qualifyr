import React, { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Clock,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../api/client";
import { EligibilityBadge, formatCurrency, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { DashboardSummary } from "../types";

const PIE_COLORS = ["#0F766E", "#D97706", "#E11D48"];

export const DashboardPage: React.FC = () => {
  const { selectedScholarshipId, blindMode, dataVersion, openApplicantDrawer, setActivePage } =
    useApp();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getDashboard(selectedScholarshipId, blindMode)
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [selectedScholarshipId, blindMode, dataVersion]);

  if (loading || !data) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading dashboard metrics...</div>;
  }

  const { kpis } = data;

  const kpiCards = [
    {
      label: "Total Applicants",
      value: kpis.total_applicants,
      sub: `${kpis.active_scholarships} active program(s)`,
      icon: <Users className="w-5 h-5 text-teal-700 dark:text-teal-400" />,
    },
    {
      label: "Qualified",
      value: kpis.qualified,
      sub: `${kpis.qualification_rate}% qualification rate`,
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />,
    },
    {
      label: "Pending Docs",
      value: kpis.pending_docs,
      sub: `${kpis.not_qualified} not qualified`,
      icon: <Clock className="w-5 h-5 text-amber-600" />,
    },
    {
      label: "Awarded Scholars",
      value: kpis.awarded,
      sub: `${kpis.waitlisted} on waitlist · Avg ${kpis.average_score}`,
      icon: <Award className="w-5 h-5 text-teal-700 dark:text-teal-400" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">Screening Overview</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Live scholarship pipeline metrics, eligibility rates, and budget utilization.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActivePage("pipeline")}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white"
          >
            Open Pipeline & Allocation
          </button>
          <button
            onClick={() => setActivePage("applicants")}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            View Directory
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              {card.icon}
            </div>
            <div className="text-3xl font-bold mt-2 tracking-tight">{card.value}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stage Breakdown Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold">Pipeline Stage Distribution</h2>
              <p className="text-xs text-slate-500">Applicants across every screening stage</p>
            </div>
            <TrendingUp className="w-4 h-4 text-teal-600" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.stage_breakdown}>
                <XAxis dataKey="stage" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <Tooltip />
                <Bar dataKey="count" fill="#0F766E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Eligibility Pie Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h2 className="text-sm font-semibold">Eligibility Breakdown</h2>
          <p className="text-xs text-slate-500 mb-3">Automated GPA & document screening</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.eligibility_breakdown}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={3}
                >
                  {data.eligibility_breakdown.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs mt-2">
            {data.eligibility_breakdown.map((e, idx) => (
              <div key={e.name} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                />
                <span className="text-slate-600 dark:text-slate-300">
                  {e.name} ({e.value})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Performers & Program Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Performers */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-semibold">Top Ranked Candidates</h2>
            </div>
            <button
              onClick={() => setActivePage("rankings")}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Full Leaderboard
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.top_performers.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">No applicants yet.</div>
            ) : (
              data.top_performers.map((a, idx) => (
                <button
                  key={a.id}
                  onClick={() => openApplicantDrawer(a.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{a.full_name}</div>
                      <div className="text-xs text-slate-500 truncate">{a.scholarship_name}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <EligibilityBadge status={a.eligibility_status} />
                    <StageBadge stage={a.stage} />
                    <span className="font-mono text-sm font-bold text-teal-700 dark:text-teal-400 w-12 text-right">
                      {a.weighted_score}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Budget & Slot Utilization */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Program Budget & Slot Utilization</h2>
            <button
              onClick={() => setActivePage("scholarships")}
              className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
            >
              Manage Programs
            </button>
          </div>
          <div className="space-y-4">
            {data.program_utilization.map((p) => {
              const pct =
                p.effective_slots > 0
                  ? Math.min(100, Math.round((p.awarded_count / p.effective_slots) * 100))
                  : 0;
              return (
                <div key={p.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {p.name}
                    </span>
                    <span className="text-slate-500 shrink-0">
                      {p.awarded_count}/{p.effective_slots} slots ·{" "}
                      {formatCurrency(p.budget_used, p.currency)} /{" "}
                      {formatCurrency(p.total_budget, p.currency)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-teal-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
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
