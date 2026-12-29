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
    "border-[#D99B26] bg-gradient-to-b from-[#FEF9EC] to-white dark:from-[#2B200B] dark:to-[#131012] dark:border-[#D99B26] shadow-sm",
    "border-[#CBD5E1] bg-gradient-to-b from-[#F8FAFC] to-white dark:from-[#1E2126] dark:to-[#131012] dark:border-zinc-600",
    "border-[#E2B89B] bg-gradient-to-b from-[#FDF5EF] to-white dark:from-[#281A12] dark:to-[#131012] dark:border-[#9A6342]",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111113] dark:text-white">
            Rankings
          </h1>
          <p className="text-[13px] text-[#71717A] mt-0.5">
            Automated merit ranking ordered by weighted rubric score and normalized GPA tie-breaker.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium cursor-pointer">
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
                <div className="text-xl font-semibold truncate">
                  {entry.applicant.full_name}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {entry.applicant.scholarship_name}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase text-slate-500">Weighted Score</div>
                  <div className="text-2xl font-semibold text-[#111113] dark:text-white tabular-nums">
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
      <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F4F4F5] dark:border-[#1E1E22] bg-[#FAFAFB] dark:bg-zinc-900/50 text-[11px] uppercase tracking-wider text-[#71717A]">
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
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#111113] dark:text-white">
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
