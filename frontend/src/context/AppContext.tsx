import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getStoredToken, setStoredToken } from "../api/client";
import type { Scholarship, User } from "../types";

export type NavPage =
  | "dashboard"
  | "scholarships"
  | "applicants"
  | "pipeline"
  | "rankings"
  | "reports"
  | "audit";

interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, fullName: string, password: string, role: "admin" | "reviewer") => Promise<void>;
  logout: () => void;

  activePage: NavPage;
  setActivePage: (page: NavPage) => void;

  scholarships: Scholarship[];
  refreshScholarships: () => Promise<void>;
  selectedScholarshipId: number | null;
  setSelectedScholarshipId: (id: number | null) => void;

  blindMode: boolean;
  toggleBlindMode: () => Promise<void>;

  darkMode: boolean;
  toggleDarkMode: () => void;

  drawerApplicantId: number | null;
  openApplicantDrawer: (id: number) => void;
  closeApplicantDrawer: () => void;

  dataVersion: number;
  bumpDataVersion: () => void;

  toast: (message: string, type?: "success" | "error" | "info") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activePage, setActivePage] = useState<NavPage>("dashboard");
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [selectedScholarshipId, setSelectedScholarshipId] = useState<number | null>(null);
  const [blindMode, setBlindMode] = useState(false);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("qualifyr_theme") === "dark");
  const [drawerApplicantId, setDrawerApplicantId] = useState<number | null>(null);
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const bumpDataVersion = useCallback(() => setDataVersion((v) => v + 1), []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("qualifyr_theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("qualifyr_theme", "light");
    }
  }, [darkMode]);

  const refreshScholarships = useCallback(async () => {
    try {
      const list = await api.listScholarships();
      setScholarships(list);
    } catch {
      // ignore if unauthenticated
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const token = getStoredToken();
      if (!token) {
        setAuthLoading(false);
        return;
      }
      try {
        const me = await api.me();
        setUser(me);
        if (me.role === "reviewer") {
          setBlindMode(true);
        }
        await refreshScholarships();
      } catch {
        setStoredToken(null);
      } finally {
        setAuthLoading(false);
      }
    };
    init();
  }, [refreshScholarships]);

  const login = async (email: string, password: string) => {
    const res = await api.login(email, password);
    setStoredToken(res.access_token);
    setUser(res.user);
    setBlindMode(res.user.role === "reviewer");
    setActivePage("dashboard");
    await refreshScholarships();
    toast(`Welcome back, ${res.user.full_name}`, "success");
  };

  const register = async (
    email: string,
    fullName: string,
    password: string,
    role: "admin" | "reviewer"
  ) => {
    const res = await api.register(email, fullName, password, role);
    setStoredToken(res.access_token);
    setUser(res.user);
    setBlindMode(res.user.role === "reviewer");
    setActivePage("dashboard");
    await refreshScholarships();
    toast(`Account created! Signed in as ${res.user.role}.`, "success");
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setDrawerApplicantId(null);
    setSelectedScholarshipId(null);
    setActivePage("dashboard");
  };

  const toggleBlindMode = async () => {
    if (!user) return;
    if (user.role !== "admin") {
      toast("Blind Screening Mode is enforced for Reviewers.", "info");
      return;
    }
    const next = !blindMode;
    setBlindMode(next);
    try {
      await api.logBlindToggle(next);
      bumpDataVersion();
      toast(
        next ? "Blind Screening Mode enabled." : "Applicant identities unmasked (logged in Audit Trail).",
        "info"
      );
    } catch {
      // ignore
    }
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        login,
        register,
        logout,
        activePage,
        setActivePage,
        scholarships,
        refreshScholarships,
        selectedScholarshipId,
        setSelectedScholarshipId,
        blindMode: user?.role === "reviewer" ? true : blindMode,
        toggleBlindMode,
        darkMode,
        toggleDarkMode,
        drawerApplicantId,
        openApplicantDrawer: (id) => setDrawerApplicantId(id),
        closeApplicantDrawer: () => setDrawerApplicantId(null),
        dataVersion,
        bumpDataVersion,
        toast,
      }}
    >
      {children}

      {/* Floating Toast Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium border transition-all ${
              t.type === "success"
                ? "bg-emerald-900 text-emerald-50 border-emerald-700"
                : t.type === "error"
                ? "bg-rose-900 text-rose-50 border-rose-700"
                : "bg-slate-900 text-slate-50 border-slate-700 dark:bg-slate-800"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
