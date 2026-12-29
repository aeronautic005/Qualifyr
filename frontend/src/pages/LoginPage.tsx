import React, { useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useApp } from "../context/AppContext";

export const LoginPage: React.FC = () => {
  const { login, register, toast } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("admin@qualifyr.edu");
  const [password, setPassword] = useState("admin123");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"admin" | "reviewer">("reviewer");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, fullName, password, role);
      }
    } catch (err: unknown) {
      toast(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Editorial Hero */}
      <div className="lg:w-1/2 bg-teal-900 text-teal-50 p-10 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-serif font-semibold text-2xl">
              Q
            </div>
            <span className="font-serif text-2xl font-semibold tracking-tight">Qualifyr</span>
          </div>

          <h1 className="font-serif text-4xl lg:text-5xl font-medium mt-12 leading-tight">
            Fair, transparent scholarship screening at scale.
          </h1>
          <p className="text-teal-100/80 mt-5 text-base max-w-md leading-relaxed">
            Configure weighted rubrics across multiple programs, evaluate applicants in Blind
            Screening Mode, verify documents, and allocate funded slots with a complete audit trail.
          </p>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-white/10 border border-white/15">
            <div className="flex items-center gap-2 font-semibold">
              <Sparkles className="w-4 h-4 text-teal-300" />
              Weighted Rubrics
            </div>
            <p className="text-xs text-teal-100/75 mt-1">
              Supports 0–100%, 1.0–4.0 GPA, and 1.0–5.0 GWA scales with auto-allocation.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white/10 border border-white/15">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="w-4 h-4 text-teal-300" />
              Blind Screening & Audit
            </div>
            <p className="text-xs text-teal-100/75 mt-1">
              Reviewers score anonymized candidates while Admins oversee budgets & unmask logs.
            </p>
          </div>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">
            {mode === "login" ? "Sign in to Qualifyr" : "Create committee account"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {mode === "login"
              ? "Access your scholarship screening workspace."
              : "Register as an Administrator or Blind Reviewer."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Maria Clara"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@qualifyr.edu"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "admin" | "reviewer")}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="reviewer">Reviewer (Blind Screening Mode)</option>
                  <option value="admin">Administrator (Full Access)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-6 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="font-semibold text-slate-700 dark:text-slate-200 mb-2">
                Quick Demo Accounts
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("admin@qualifyr.edu");
                    setPassword("admin123");
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-left"
                >
                  <div className="font-semibold text-teal-700 dark:text-teal-400">Admin</div>
                  <div className="text-[11px] text-slate-500 truncate">admin@qualifyr.edu</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("reviewer@qualifyr.edu");
                    setPassword("review123");
                  }}
                  className="flex-1 py-1.5 px-2.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-500 text-left"
                >
                  <div className="font-semibold text-amber-700 dark:text-amber-400">Reviewer</div>
                  <div className="text-[11px] text-slate-500 truncate">reviewer@qualifyr.edu</div>
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 text-center text-xs text-slate-500">
            {mode === "login" ? (
              <>
                Need a committee account?{" "}
                <button
                  onClick={() => setMode("register")}
                  className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-teal-700 dark:text-teal-400 font-semibold hover:underline"
                >
                  Sign In
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
