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
    <div className="min-h-screen bg-[#FAFAFB] dark:bg-[#0C0A0B] flex flex-col lg:flex-row">
      {/* Left Deep Crimson Academic Hero */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#3D0A14] via-[#26070D] to-[#13090C] text-white p-10 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle atmospheric crimson glow */}
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, #B91C36 0%, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-15 blur-3xl"
          style={{ background: "radial-gradient(circle, #D99B26 0%, transparent 70%)" }}
        />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#F8D07A]" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight leading-none">Qualifyr</div>
              <div className="text-[10px] uppercase tracking-widest text-rose-200/70 mt-0.5">
                Excellence · Service · Virtue
              </div>
            </div>
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mt-14 leading-tight">
            Merit-driven scholarship screening, built for academic excellence.
          </h1>
          <p className="text-rose-100/70 mt-4 text-sm max-w-md leading-relaxed">
            Configure weighted rubrics across university programs, evaluate candidates in Blind
            Screening Mode, verify documents, and allocate funded slots transparently.
          </p>
        </div>

        <div className="relative z-10 mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-sm">
            <div className="flex items-center gap-2 font-semibold text-white">
              <Sparkles className="w-4 h-4 text-[#F8D07A]" />
              Weighted Rubrics
            </div>
            <p className="text-rose-100/70 mt-1.5 leading-relaxed">
              Supports 0–100%, 1.0–4.0 GPA, and 1.0–5.0 GWA scales with auto-allocation.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.06] border border-white/10 backdrop-blur-sm">
            <div className="flex items-center gap-2 font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-[#6EE7B7]" />
              Blind Screening & Audit
            </div>
            <p className="text-rose-100/70 mt-1.5 leading-relaxed">
              Reviewers score anonymized candidates while Admins oversee budgets & audit trails.
            </p>
          </div>
        </div>
      </div>

      {/* Right Crisp White Auth Card */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white dark:bg-[#131012] rounded-xl border border-[#ECECEF] dark:border-[#262023] p-8 shadow-sm">
          <h2 className="text-2xl font-bold tracking-tight text-[#18181B] dark:text-white">
            {mode === "login" ? "Sign in to Qualifyr" : "Create committee account"}
          </h2>
          <p className="text-xs text-[#71717A] mt-1">
            {mode === "login"
              ? "Enter your credentials to access the scholarship screening console."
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
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#2B2225] bg-white dark:bg-[#0C0A0B] focus:outline-none focus:ring-2 focus:ring-[#8B1528]"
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
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#2B2225] bg-white dark:bg-[#0C0A0B] focus:outline-none focus:ring-2 focus:ring-[#8B1528]"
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
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#2B2225] bg-white dark:bg-[#0C0A0B] focus:outline-none focus:ring-2 focus:ring-[#8B1528]"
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
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#E4E4E7] dark:border-[#2B2225] bg-white dark:bg-[#0C0A0B] focus:outline-none focus:ring-2 focus:ring-[#8B1528]"
                >
                  <option value="reviewer">Reviewer (Blind Screening Mode)</option>
                  <option value="admin">Administrator (Full Access)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#8B1528] hover:bg-[#6E0F1F] text-white text-sm font-semibold transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          {mode === "login" && (
            <div className="mt-6 p-3.5 rounded-lg bg-[#FAFAFB] dark:bg-[#0C0A0B] border border-[#ECECEF] dark:border-[#262023] text-xs">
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
                  className="flex-1 py-2 px-3 rounded-md bg-white dark:bg-[#131012] border border-[#E4E4E7] dark:border-[#2B2225] hover:border-[#8B1528] text-left transition-colors"
                >
                  <div className="font-semibold text-[#8B1528] dark:text-[#F8A5B3]">Admin</div>
                  <div className="text-[11px] text-[#71717A] truncate">admin@qualifyr.edu</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("reviewer@qualifyr.edu");
                    setPassword("review123");
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-white dark:bg-[#131012] border border-[#E4E4E7] dark:border-[#2B2225] hover:border-[#C88A1E] text-left transition-colors"
                >
                  <div className="font-semibold text-[#9A670B] dark:text-[#F6C86E]">Reviewer</div>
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
                  className="text-[#8B1528] dark:text-[#F8A5B3] font-semibold hover:underline"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => setMode("login")}
                  className="text-[#8B1528] dark:text-[#F8A5B3] font-semibold hover:underline"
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
