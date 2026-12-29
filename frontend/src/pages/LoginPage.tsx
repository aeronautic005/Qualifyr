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
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#09090B] flex flex-col lg:flex-row">
      {/* Left Minimal Charcoal Panel */}
      <div className="lg:w-1/2 bg-[#18181B] text-white p-10 lg:p-16 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white text-[#18181B] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold tracking-tight">Qualifyr</span>
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mt-14 leading-tight">
            Minimal, merit-first scholarship screening.
          </h1>
          <p className="text-zinc-400 mt-4 text-sm max-w-md leading-relaxed">
            Configure weighted rubrics across programs, review candidates in Blind Screening Mode,
            verify documents, and allocate funded slots with a complete audit trail.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Sparkles className="w-4 h-4 text-zinc-300" />
              Weighted Rubrics
            </div>
            <p className="text-zinc-400 mt-1.5 leading-relaxed">
              Supports 0–100%, 1.0–4.0 GPA, and 1.0–5.0 GWA scales with auto-allocation.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-zinc-300" />
              Blind Screening & Audit
            </div>
            <p className="text-zinc-400 mt-1.5 leading-relaxed">
              Reviewers score anonymized candidates while Admins manage budgets & logs.
            </p>
          </div>
        </div>
      </div>

      {/* Right Crisp White Auth Card */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white dark:bg-[#111113] rounded-xl border border-[#ECECEF] dark:border-[#242428] p-8 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <h2 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">
            {mode === "login" ? "Sign in to Qualifyr" : "Create committee account"}
          </h2>
          <p className="text-xs text-[#71717A] mt-1">
            {mode === "login"
              ? "Enter your credentials to access your analytics workspace."
              : "Register as an Administrator or Blind Reviewer."}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-[#3F3F46] dark:text-zinc-300 mb-1">
                  Full Name
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Dr. Maria Clara"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] focus:outline-none focus:ring-2 focus:ring-[#18181B]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#3F3F46] dark:text-zinc-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@qualifyr.edu"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] focus:outline-none focus:ring-2 focus:ring-[#18181B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3F3F46] dark:text-zinc-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] focus:outline-none focus:ring-2 focus:ring-[#18181B]"
              />
            </div>

            {mode === "register" && (
              <div>
                <label className="block text-xs font-medium text-[#3F3F46] dark:text-zinc-300 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "admin" | "reviewer")}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#09090B] focus:outline-none focus:ring-2 focus:ring-[#18181B]"
                >
                  <option value="reviewer">Reviewer (Blind Screening Mode)</option>
                  <option value="admin">Administrator (Full Access)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#27272A] hover:bg-[#18181B] dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-[#09090B] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-6 p-3.5 rounded-lg bg-[#FAFAFB] dark:bg-[#09090B] border border-[#ECECEF] dark:border-[#242428] text-xs">
              <div className="font-semibold text-[#3F3F46] dark:text-zinc-300 mb-2">
                Quick Demo Accounts
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("admin@qualifyr.edu");
                    setPassword("admin123");
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#18181B] text-left transition-colors"
                >
                  <div className="font-semibold text-[#18181B] dark:text-white">Admin</div>
                  <div className="text-[11px] text-[#71717A] truncate">admin@qualifyr.edu</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("reviewer@qualifyr.edu");
                    setPassword("review123");
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#18181B] text-left transition-colors"
                >
                  <div className="font-semibold text-[#18181B] dark:text-white">Reviewer</div>
                  <div className="text-[11px] text-[#71717A] truncate">reviewer@qualifyr.edu</div>
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 text-center text-xs text-[#71717A]">
            {mode === "login" ? (
              <>
                Need a committee account?{" "}
                <button
                  onClick={() => setMode("register")}
                  className="text-[#18181B] dark:text-white font-semibold hover:underline"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-[#18181B] dark:text-white font-semibold hover:underline"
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
