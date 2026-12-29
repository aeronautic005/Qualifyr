import React, { useEffect, useState } from "react";
import { Medal, Trophy } from "lucide-react";
import { api } from "../api/client";
import { EligibilityBadge, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { RankingEntry } from "../types";

export const RankingsPage: React.FC = () => {
  const { selectedScholarshipId, blindMode, dataVersion, openApplicantDrawer } = useApp();
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [qualifiedOnly, setQualifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getRankings(selectedScholarshipId, qualifiedOnly, blindMode)
      .then(setRankings)
      .catch(() => setRankings([]))
      .finally(() => setLoading(false));
  }, [selectedScholarshipId, qualifiedOnly, blindMode, dataVersion]);

  const top3 = rankings.slice(0, 3);
  const podiumColors = [
    "border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-700",
    "border-slate-300 bg-slate-50/70 dark:bg-slate-800/40 dark:border-slate-600",
    "border-orange-300 bg-orange-50/40 dark:bg-orange-950/20 dark:border-orange-800",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">Rankings Leaderboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Automated merit ranking ordered by weighted rubric score and normalized GPA tie-breaker.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={qualifiedOnly}
            onChange={(e) => setQualifiedOnly(e.target.checked)}
          />
          Show Qualified Candidates Only
        </label>
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3.map((entry, idx) => (
            <div
              key={entry.applicant.id}
              onClick={() => openApplicantDrawer(entry.applicant.id)}
              className={`p-5 rounded-xl border-2 cursor-pointer transition-transform hover:-translate-y-0.5 ${podiumColors[idx]}`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  {idx === 0 ? (
                    <Trophy className="w-4 h-4 text-amber-500" />
                  ) : (
                    <Medal className="w-4 h-4 text-slate-500" />
                  )}
                  Rank #{entry.rank}
                </span>
                <StageBadge stage={entry.applicant.stage} />
              </div>
              <div className="mt-3">
                <div className="font-serif text-xl font-semibold truncate">
                  {entry.applicant.full_name}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {entry.applicant.scholarship_name}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Weighted Score</div>
                  <div className="text-2xl font-bold text-teal-700 dark:text-teal-400 font-mono">
                    {entry.applicant.weighted_score}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] uppercase text-slate-500">
                    GPA ({entry.applicant.grade_scale})
                  </div>
                  <div className="text-sm font-mono font-semibold">{entry.applicant.gpa}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Full Leaderboard Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4 w-16 text-center">Rank</th>
                <th className="py-3 px-4">Candidate</th>
                <th className="py-3 px-4">Scholarship</th>
                <th className="py-3 px-4 text-right">GPA</th>
                <th className="py-3 px-4 text-right">Weighted Score</th>
                <th className="py-3 px-4">Eligibility</th>
                <th className="py-3 px-4">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    Computing rankings...
                  </td>
                </tr>
              ) : rankings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    No ranked candidates available.
                  </td>
                </tr>
              ) : (
                rankings.map(({ rank, applicant: a }) => (
                  <tr
                    key={a.id}
                    onClick={() => openApplicantDrawer(a.id)}
                    className="cursor-pointer hover:bg-teal-50/40 dark:hover:bg-slate-800/60"
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                      #{rank}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium">{a.full_name}</div>
                      <div className="text-xs font-mono text-slate-500">{a.student_id}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {a.scholarship_name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">{a.gpa}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-teal-700 dark:text-teal-400">
                      {a.weighted_score}
                    </td>
                    <td className="py-3 px-4">
                      <EligibilityBadge status={a.eligibility_status} />
                    </td>
                    <td className="py-3 px-4">
                      <StageBadge stage={a.stage} />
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
