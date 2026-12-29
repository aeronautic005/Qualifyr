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
    <div className="min-h-screen bg-[#233329] p-3 md:p-5 flex items-stretch justify-center">
      <div className="w-full max-w-6xl rounded-[26px] overflow-hidden bg-[#F4F4F0] dark:bg-[#131B16] shadow-2xl border border-white/10 flex flex-col lg:flex-row">
        {/* Left Deep Forest Editorial Panel */}
        <div className="lg:w-1/2 bg-[#1D2B22] text-[#EEF2EF] p-10 lg:p-14 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full border border-white/25 bg-white/10 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-[#74D99F]" />
              </div>
              <span className="text-xl font-semibold tracking-tight text-white">Qualifyr</span>
            </div>

            <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight mt-12 leading-tight text-white">
              Fair, transparent scholarship screening at scale.
            </h1>
            <p className="text-[#9EADA3] mt-4 text-sm max-w-md leading-relaxed">
              Configure weighted rubrics across multiple programs, evaluate candidates in Blind
              Screening Mode, verify documents, and allocate funded slots with a full audit trail.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <div className="flex items-center gap-2 font-semibold text-white text-xs">
                <Sparkles className="w-4 h-4 text-[#34A867]" />
                Weighted Rubrics
              </div>
              <p className="text-xs text-[#9EADA3] mt-1.5 leading-relaxed">
                Supports 0–100%, 1.0–4.0 GPA, and 1.0–5.0 GWA scales with semi-automated allocation.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
              <div className="flex items-center gap-2 font-semibold text-white text-xs">
                <ShieldCheck className="w-4 h-4 text-[#E67332]" />
                Blind Screening & Audit
              </div>
              <p className="text-xs text-[#9EADA3] mt-1.5 leading-relaxed">
                Reviewers score anonymized candidates while Admins oversee budgets and audit logs.
              </p>
            </div>
          </div>
        </div>

        {/* Right Alabaster Auth Card */}
        <div className="flex-1 flex items-center justify-center p-8 lg:p-14 bg-[#F4F4F0] dark:bg-[#131B16]">
          <div className="w-full max-w-md bg-[#F9F9F6] dark:bg-[#19231D] rounded-2xl border border-[#E5E5DF] dark:border-[#26352C] p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-[#1D2A22] dark:text-white">
              {mode === "login" ? "Sign in to Qualifyr" : "Create committee account"}
            </h2>
            <p className="text-xs text-[#7D8780] mt-1">
              {mode === "login"
                ? "Access your scholarship screening workspace."
                : "Register as a Committee Administrator or Blind Reviewer."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9] mb-1">
                    Full Name
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Maria Clara"
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DFDFD8] dark:border-[#2B3B31] bg-white dark:bg-[#131B16] focus:outline-none focus:ring-2 focus:ring-[#233329]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@qualifyr.edu"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DFDFD8] dark:border-[#2B3B31] bg-white dark:bg-[#131B16] focus:outline-none focus:ring-2 focus:ring-[#233329]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DFDFD8] dark:border-[#2B3B31] bg-white dark:bg-[#131B16] focus:outline-none focus:ring-2 focus:ring-[#233329]"
                />
              </div>

              {mode === "register" && (
                <div>
                  <label className="block text-xs font-medium text-[#3A463E] dark:text-[#C5D1C9] mb-1">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "admin" | "reviewer")}
                    className="w-full px-3.5 py-2 text-sm rounded-xl border border-[#DFDFD8] dark:border-[#2B3B31] bg-white dark:bg-[#131B16] focus:outline-none focus:ring-2 focus:ring-[#233329]"
                  >
                    <option value="reviewer">Reviewer (Blind Screening Mode)</option>
                    <option value="admin">Administrator (Full Access)</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-[#233329] hover:bg-[#1A271F] dark:bg-[#34A867] dark:hover:bg-[#2B9158] text-white text-sm font-medium transition-colors disabled:opacity-60"
              >
                {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>

            {mode === "login" && (
              <div className="mt-6 p-3.5 rounded-xl bg-[#EFEFE9] dark:bg-[#131B16] border border-[#E5E5DF] dark:border-[#26352C] text-xs">
                <div className="font-semibold text-[#3A463E] dark:text-[#C5D1C9] mb-2">
                  Quick Demo Accounts
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("admin@qualifyr.edu");
                      setPassword("admin123");
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-white dark:bg-[#19231D] border border-[#E2E2DC] dark:border-[#2B3B31] hover:border-[#233329] text-left transition-colors"
                  >
                    <div className="font-semibold text-[#233329] dark:text-[#56C886]">Admin</div>
                    <div className="text-[11px] text-[#7D8780] truncate">admin@qualifyr.edu</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("reviewer@qualifyr.edu");
                      setPassword("review123");
                    }}
                    className="flex-1 py-2 px-3 rounded-lg bg-white dark:bg-[#19231D] border border-[#E2E2DC] dark:border-[#2B3B31] hover:border-[#E67332] text-left transition-colors"
                  >
                    <div className="font-semibold text-[#C85A1D] dark:text-[#F49C68]">Reviewer</div>
                    <div className="text-[11px] text-[#7D8780] truncate">reviewer@qualifyr.edu</div>
                  </button>
                </div>
              </div>
            )}

            <div className="mt-6 text-center text-xs text-[#7D8780]">
              {mode === "login" ? (
                <>
                  Need a committee account?{" "}
                  <button
                    onClick={() => setMode("register")}
                    className="text-[#233329] dark:text-[#56C886] font-semibold hover:underline"
                  >
                    Sign Up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    onClick={() => setMode("login")}
                    className="text-[#233329] dark:text-[#56C886] font-semibold hover:underline"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
