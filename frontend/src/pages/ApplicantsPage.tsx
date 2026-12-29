import React, { useEffect, useState } from "react";
import { Archive, EyeOff, Plus, Search, X } from "lucide-react";
import { api } from "../api/client";
import { EligibilityBadge, getAvatarStyle, StageBadge } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { Applicant } from "../types";

export const ApplicantsPage: React.FC = () => {
  const {
    user,
    scholarships,
    selectedScholarshipId,
    blindMode,
    dataVersion,
    bumpDataVersion,
    refreshScholarships,
    openApplicantDrawer,
    toast,
  } = useApp();

  const isAdmin = user?.role === "admin";
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [eligFilter, setEligFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Add Applicant modal
  const [addOpen, setAddOpen] = useState(false);
  const [newScholarshipId, setNewScholarshipId] = useState<number>(0);
  const [newStudentId, setNewStudentId] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newGpa, setNewGpa] = useState("");
  const [newNotes, setNewNotes] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      api
        .listApplicants({
          scholarship_id: selectedScholarshipId,
          search: search.trim() || undefined,
          stage: stageFilter || undefined,
          eligibility: eligFilter || undefined,
          include_archived: showArchived,
          blind_mode: blindMode,
        })
        .then(setApplicants)
        .catch(() => setApplicants([]))
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(timer);
  }, [selectedScholarshipId, search, stageFilter, eligFilter, showArchived, blindMode, dataVersion]);

  const openAddModal = () => {
    setNewScholarshipId(selectedScholarshipId || scholarships[0]?.id || 0);
    setNewStudentId("");
    setNewFullName("");
    setNewEmail("");
    setNewGpa("");
    setNewNotes("");
    setAddOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createApplicant({
        scholarship_id: newScholarshipId,
        student_id: newStudentId,
        full_name: newFullName,
        email: newEmail,
        gpa: Number(newGpa),
        notes: newNotes,
      });
      setAddOpen(false);
      bumpDataVersion();
      refreshScholarships();
      toast(`Added ${created.full_name} (${created.blind_code}).`, "success");
      openApplicantDrawer(created.id);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Failed to create applicant", "error");
    }
  };

  const selectedProgram = scholarships.find((s) => s.id === newScholarshipId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#111113] dark:text-white">
            Candidates
          </h1>
          <p className="text-[13px] text-[#71717A] mt-0.5">
            Search, filter, score rubrics, and verify required documents.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8B1528] hover:bg-[#6E0F1F] text-white text-xs font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Candidate
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              blindMode
                ? "Live search by blind code (e.g. BLIND-001)..."
                : "Live search by name, Student ID, email, or blind code..."
            }
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <select
          value={eligFilter}
          onChange={(e) => setEligFilter(e.target.value)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        >
          <option value="">All Eligibility</option>
          <option value="Qualified">Qualified</option>
          <option value="Pending Docs">Pending Docs</option>
          <option value="Not Qualified">Not Qualified</option>
        </select>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
        >
          <option value="">All Stages</option>
          {["Applied", "Screened", "Interview", "Finalist", "Awarded", "Waitlisted", "Rejected"].map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            )
          )}
        </select>

        {isAdmin && (
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer px-2">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />
            <Archive className="w-3.5 h-3.5" /> Show Archived
          </label>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#131012] rounded-2xl border border-[#E6E6EB] dark:border-[#262023] shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F4F4F5] dark:border-[#1E1E22] bg-[#FAFAFB] dark:bg-zinc-900/50 text-[11px] uppercase tracking-wider text-[#71717A]">
                <th className="py-3 px-4 font-semibold">Candidate</th>
                <th className="py-3 px-4 font-semibold">Program</th>
                <th className="py-3 px-4 font-semibold text-right">GPA</th>
                <th className="py-3 px-4 font-semibold text-right">Weighted</th>
                <th className="py-3 px-4 font-semibold text-center">Docs</th>
                <th className="py-3 px-4 font-semibold">Eligibility</th>
                <th className="py-3 px-4 font-semibold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    Loading applicants...
                  </td>
                </tr>
              ) : applicants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-slate-500">
                    No applicants match your filters.
                  </td>
                </tr>
              ) : (
                applicants.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => openApplicantDrawer(a.id)}
                    className={`cursor-pointer hover:bg-[#FDF2F4]/40 dark:hover:bg-[#241418] transition-colors ${
                      a.is_archived ? "opacity-55" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-7 h-7 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${getAvatarStyle(
                            a.id
                          )}`}
                        >
                          {a.full_name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium">{a.full_name}</span>
                            {a.is_masked && <EyeOff className="w-3.5 h-3.5 text-[#8B1528]" />}
                            {a.is_archived && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700">
                                Archived
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-mono text-slate-500">{a.student_id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {a.scholarship_name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs">
                      {a.gpa}{" "}
                      <span className="text-[10px] text-slate-400">({a.grade_scale})</span>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#111113] dark:text-white">
                      {a.weighted_score}
                    </td>
                    <td className="py-3 px-4 text-center text-xs font-mono">
                      {a.docs_completed}/{a.docs_required}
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

      {/* Add Applicant Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAddOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl font-semibold">Register New Applicant</h3>
              <button
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium mb-1">Scholarship Program</label>
                <select
                  required
                  value={newScholarshipId}
                  onChange={(e) => setNewScholarshipId(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {scholarships.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.grade_scale})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Student ID</label>
                  <input
                    required
                    value={newStudentId}
                    onChange={(e) => setNewStudentId(e.target.value)}
                    placeholder="2026-301"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    GPA / GWA {selectedProgram ? `(${selectedProgram.grade_scale})` : ""}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newGpa}
                    onChange={(e) => setNewGpa(e.target.value)}
                    placeholder={
                      selectedProgram?.grade_scale === "1.0-5.0"
                        ? "1.45"
                        : selectedProgram?.grade_scale === "1.0-4.0"
                        ? "3.75"
                        : "93.5"
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Full Name</label>
                <input
                  required
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="Juan Dela Cruz"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="juan.delacruz@student.edu"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Initial Notes</label>
                <textarea
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#8B1528] hover:bg-[#6E0F1F] text-white"
                >
                  Save & Open Screening Drawer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
