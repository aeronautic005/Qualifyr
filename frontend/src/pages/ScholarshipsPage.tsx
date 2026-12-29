import React, { useState } from "react";
import { Award, Edit3, Plus, Trash2, X } from "lucide-react";
import { api } from "../api/client";
import { formatCurrency } from "../components/Badges";
import { useApp } from "../context/AppContext";
import type { GradeScale, RequiredDocument, RubricCriterion, Scholarship } from "../types";

export const ScholarshipsPage: React.FC = () => {
  const { user, scholarships, refreshScholarships, bumpDataVersion, toast } = useApp();
  const isAdmin = user?.role === "admin";

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Scholarship | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState("PHP");
  const [totalBudget, setTotalBudget] = useState("200000");
  const [awardAmount, setAwardAmount] = useState("40000");
  const [maxSlots, setMaxSlots] = useState("5");
  const [gradeScale, setGradeScale] = useState<GradeScale>("0-100");
  const [minGpa, setMinGpa] = useState("90");
  const [criteria, setCriteria] = useState<RubricCriterion[]>([
    { name: "Academic GPA", weight_percent: 40, max_score: 100, is_gpa_linked: true },
    { name: "Qualifying Exam", weight_percent: 35, max_score: 100, is_gpa_linked: false },
    { name: "Interview", weight_percent: 25, max_score: 100, is_gpa_linked: false },
  ]);
  const [requiredDocs, setRequiredDocs] = useState<RequiredDocument[]>([
    { name: "Transcript of Records", is_mandatory: true },
    { name: "Valid Student ID", is_mandatory: true },
  ]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setCurrency("PHP");
    setTotalBudget("200000");
    setAwardAmount("40000");
    setMaxSlots("5");
    setGradeScale("0-100");
    setMinGpa("90");
    setCriteria([
      { name: "Academic GPA", weight_percent: 40, max_score: 100, is_gpa_linked: true },
      { name: "Qualifying Exam", weight_percent: 35, max_score: 100, is_gpa_linked: false },
      { name: "Interview", weight_percent: 25, max_score: 100, is_gpa_linked: false },
    ]);
    setRequiredDocs([
      { name: "Transcript of Records", is_mandatory: true },
      { name: "Valid Student ID", is_mandatory: true },
    ]);
    setModalOpen(true);
  };

  const openEdit = (s: Scholarship) => {
    setEditing(s);
    setName(s.name);
    setDescription(s.description);
    setCurrency(s.currency);
    setTotalBudget(String(s.total_budget));
    setAwardAmount(String(s.award_amount));
    setMaxSlots(String(s.max_slots));
    setGradeScale(s.grade_scale);
    setMinGpa(String(s.min_gpa));
    setCriteria(s.criteria.map((c) => ({ ...c })));
    setRequiredDocs(s.required_documents.map((d) => ({ ...d })));
    setModalOpen(true);
  };

  const totalWeight = criteria.reduce((sum, c) => sum + Number(c.weight_percent || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Math.abs(totalWeight - 100) > 0.01) {
      toast(`Rubric weights must sum to 100% (currently ${totalWeight}%).`, "error");
      return;
    }
    const payload = {
      name,
      description,
      currency,
      total_budget: Number(totalBudget),
      award_amount: Number(awardAmount),
      max_slots: Number(maxSlots),
      grade_scale: gradeScale,
      min_gpa: Number(minGpa),
      is_active: true,
      criteria: criteria.map((c) => ({
        ...(c.id ? { id: c.id } : {}),
        name: c.name,
        weight_percent: Number(c.weight_percent),
        max_score: Number(c.max_score),
        is_gpa_linked: c.is_gpa_linked,
      })),
      required_documents: requiredDocs.map((d) => ({
        ...(d.id ? { id: d.id } : {}),
        name: d.name,
        is_mandatory: d.is_mandatory,
      })),
    };
    try {
      if (editing) {
        await api.updateScholarship(editing.id, payload);
        toast("Scholarship rubric updated & applicants recalculated.", "success");
      } else {
        await api.createScholarship(payload);
        toast("Scholarship program created.", "success");
      }
      await refreshScholarships();
      bumpDataVersion();
      setModalOpen(false);
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Save failed", "error");
    }
  };

  const handleDelete = async (s: Scholarship) => {
    if (!window.confirm(`Delete "${s.name}" and all its applicant records?`)) return;
    try {
      await api.deleteScholarship(s.id);
      await refreshScholarships();
      bumpDataVersion();
      toast("Scholarship deleted.", "info");
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight text-[#18181B] dark:text-white">
            Programs
          </h1>
          <p className="text-xs text-[#71717A] mt-0.5">
            Configure scholarship rubrics, grading scales, budgets, and required documents.
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white text-xs font-medium"
          >
            <Plus className="w-4 h-4" /> New Program
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {scholarships.map((s) => {
          const slotPct =
            s.effective_slots > 0
              ? Math.min(100, Math.round((s.awarded_count / s.effective_slots) * 100))
              : 0;
          return (
            <div
              key={s.id}
              className="bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.02)] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-zinc-800 text-[#18181B] dark:text-white flex items-center justify-center">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-base">{s.name}</h2>
                      <div className="text-xs text-slate-500">
                        Scale: <span className="font-mono">{s.grade_scale}</span> · Cutoff:{" "}
                        <span className="font-mono font-semibold">
                          {s.grade_scale === "1.0-5.0" ? "≤" : "≥"} {s.min_gpa}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Edit Program & Rubric"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(s)}
                        className="p-1.5 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete Program"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {s.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
                    {s.description}
                  </p>
                )}

                {/* Weighted Criteria Pills */}
                <div className="mt-4">
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 mb-1.5">
                    Weighted Rubric (100%)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {s.criteria.map((c) => (
                      <span
                        key={c.id ?? c.name}
                        className="px-2.5 py-1 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        {c.name}: <strong>{c.weight_percent}%</strong>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Required Docs */}
                <div className="mt-3">
                  <div className="text-[11px] uppercase tracking-wider font-semibold text-slate-400 mb-1.5">
                    Required Documents ({s.required_documents.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {s.required_documents.map((d) => (
                      <span
                        key={d.id ?? d.name}
                        className="px-2 py-0.5 rounded text-[11px] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                      >
                        {d.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Budget & Slot Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Grant: <strong>{formatCurrency(s.award_amount, s.currency)}</strong>/scholar
                  </span>
                  <span className="font-medium">
                    {s.awarded_count}/{s.effective_slots} Awarded ·{" "}
                    {formatCurrency(s.budget_used, s.currency)} /{" "}
                    {formatCurrency(s.total_budget, s.currency)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F4F4F5] dark:bg-zinc-800 overflow-hidden">
                  <div className="h-full bg-[#27272A] dark:bg-white rounded-full" style={{ width: `${slotPct}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl font-semibold">
                {editing ? "Edit Scholarship & Rubric" : "Create Scholarship Program"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">Program Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="PHP">PHP (₱)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Total Budget</label>
                  <input
                    type="number"
                    min={0}
                    value={totalBudget}
                    onChange={(e) => setTotalBudget(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Award / Scholar</label>
                  <input
                    type="number"
                    min={0}
                    value={awardAmount}
                    onChange={(e) => setAwardAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Max Slots</label>
                  <input
                    type="number"
                    min={1}
                    value={maxSlots}
                    onChange={(e) => setMaxSlots(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Grade Scale</label>
                  <select
                    value={gradeScale}
                    onChange={(e) => {
                      const sc = e.target.value as GradeScale;
                      setGradeScale(sc);
                      setMinGpa(sc === "0-100" ? "90" : sc === "1.0-4.0" ? "3.0" : "1.75");
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="0-100">0–100%</option>
                    <option value="1.0-4.0">1.0–4.0 GPA</option>
                    <option value="1.0-5.0">1.0–5.0 GWA</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Min GPA Cutoff</label>
                  <input
                    type="number"
                    step="0.01"
                    value={minGpa}
                    onChange={(e) => setMinGpa(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>

              {/* Rubric Criteria Builder */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold">
                    Weighted Rubric Criteria{" "}
                    <span
                      className={
                        Math.abs(totalWeight - 100) < 0.01 ? "text-emerald-600" : "text-rose-600"
                      }
                    >
                      (Total: {totalWeight}%)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setCriteria((prev) => [
                        ...prev,
                        { name: "New Criterion", weight_percent: 10, max_score: 100, is_gpa_linked: false },
                      ])
                    }
                    className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    + Add Criterion
                  </button>
                </div>
                <div className="space-y-2">
                  {criteria.map((c, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        value={c.name}
                        onChange={(e) =>
                          setCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        placeholder="Criterion Name"
                        className="col-span-5 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="number"
                        value={c.weight_percent}
                        onChange={(e) =>
                          setCriteria((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, weight_percent: Number(e.target.value) } : item
                            )
                          )
                        }
                        placeholder="Weight %"
                        className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <input
                        type="number"
                        value={c.max_score}
                        onChange={(e) =>
                          setCriteria((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, max_score: Number(e.target.value) } : item
                            )
                          )
                        }
                        placeholder="Max"
                        className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="col-span-2 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={c.is_gpa_linked}
                          onChange={(e) =>
                            setCriteria((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, is_gpa_linked: e.target.checked } : item
                              )
                            )
                          }
                        />
                        GPA
                      </label>
                      <button
                        type="button"
                        onClick={() => setCriteria((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 text-rose-500 hover:text-rose-700 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Required Documents Builder */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold">Required Documents Checklist</div>
                  <button
                    type="button"
                    onClick={() =>
                      setRequiredDocs((prev) => [...prev, { name: "New Document", is_mandatory: true }])
                    }
                    className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                  >
                    + Add Document
                  </button>
                </div>
                <div className="space-y-2">
                  {requiredDocs.map((d, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={d.name}
                        onChange={(e) =>
                          setRequiredDocs((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={d.is_mandatory}
                          onChange={(e) =>
                            setRequiredDocs((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, is_mandatory: e.target.checked } : item
                              )
                            )
                          }
                        />
                        Mandatory
                      </label>
                      <button
                        type="button"
                        onClick={() => setRequiredDocs((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:text-[#09090B] text-white"
                >
                  {editing ? "Save Changes" : "Create Program"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
