import React, { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  Eye,
  EyeOff,
  Kanban,
  LayoutGrid,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Users,
} from "lucide-react";
import { useApp, type NavPage } from "../context/AppContext";
import { CommandPalette } from "./CommandPalette";

interface LayoutProps {
  children: React.ReactNode;
}

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: "Screening Dashboard",
  scholarships: "Scholarship Programs",
  applicants: "Candidates",
  pipeline: "Pipeline & Allocation",
  rankings: "Merit Rankings",
  reports: "Reports & Notices",
  audit: "Audit Trail",
};

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    user,
    logout,
    activePage,
    setActivePage,
    scholarships,
    selectedScholarshipId,
    setSelectedScholarshipId,
    blindMode,
    toggleBlindMode,
    darkMode,
    toggleDarkMode,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navItems: { id: NavPage; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutGrid className="w-4 h-4" /> },
    { id: "applicants", label: "Candidates", icon: <Users className="w-4 h-4" /> },
    { id: "pipeline", label: "Pipeline", icon: <Kanban className="w-4 h-4" /> },
    { id: "scholarships", label: "Scholarships", icon: <Award className="w-4 h-4" /> },
    { id: "rankings", label: "Rankings", icon: <Trophy className="w-4 h-4" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const initials = (user?.full_name || "QU")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#233329] dark:bg-[#0E1511] text-[#1D2A22] dark:text-[#EEF2EF] p-0 md:p-2.5 gap-0 md:gap-2">
      {/* Deep Forest Left Sidebar */}
      <aside
        className={`${
          collapsed ? "w-[70px]" : "w-[232px]"
        } shrink-0 bg-[#233329] dark:bg-[#0E1511] text-[#A2AFA7] flex flex-col transition-all duration-200 select-none no-print`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between">
          {!collapsed && (
            <button
              onClick={() => setActivePage("dashboard")}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-7 h-7 rounded-full border border-white/25 bg-white/10 flex items-center justify-center text-white">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-[15px] font-semibold text-white tracking-tight">Qualifyr</span>
            </button>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-[#95A49B] hover:text-white hover:bg-white/10 transition-colors mx-auto md:mx-0"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Main Navigation */}
        <nav className="flex-1 px-2.5 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <div key={item.id} className="relative">
                {active && (
                  <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#F4F4F0]" />
                )}
                <button
                  onClick={() => setActivePage(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                    active
                      ? "bg-[#F4F4F0] text-[#1D2A22] shadow-sm dark:bg-[#233329] dark:text-white"
                      : "text-[#9AA89F] hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  <span className={active ? "text-[#1D2A22] dark:text-[#6EE7B7]" : ""}>
                    {item.icon}
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              </div>
            );
          })}
        </nav>

        {/* Bottom Utility Links */}
        <div className="px-2.5 pb-3 pt-2 space-y-1 border-t border-white/[0.08]">
          {user?.role === "admin" && (
            <div className="relative">
              {activePage === "audit" && (
                <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#F4F4F0]" />
              )}
              <button
                onClick={() => setActivePage("audit")}
                title={collapsed ? "Audit Log" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                  activePage === "audit"
                    ? "bg-[#F4F4F0] text-[#1D2A22] dark:bg-[#233329] dark:text-white"
                    : "text-[#9AA89F] hover:text-white hover:bg-white/[0.06]"
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {!collapsed && <span>Audit Trail</span>}
              </button>
            </div>
          )}

          <button
            onClick={toggleDarkMode}
            title="Toggle Theme"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] font-medium text-[#9AA89F] hover:text-white hover:bg-white/[0.06] transition-all"
          >
            {darkMode ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
            {!collapsed && <span>{darkMode ? "Light Theme" : "Dark Theme"}</span>}
          </button>

          {/* User Profile Footer */}
          {user && (
            <div className="mt-2 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 px-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[#3A5143] border border-white/20 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                {!collapsed && (
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-white truncate">
                      {user.full_name}
                    </div>
                    <div className="text-[11px] text-[#95A49B] capitalize truncate">
                      {user.role === "admin" ? "Committee Admin" : "Blind Reviewer"}
                    </div>
                  </div>
                )}
              </div>
              {!collapsed && (
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-1.5 rounded-lg text-[#95A49B] hover:text-rose-300 hover:bg-white/10 transition-colors shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Rounded Warm-Alabaster Main Canvas */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#F4F4F0] dark:bg-[#131B16] md:rounded-[22px] overflow-hidden shadow-2xl border border-white/10 dark:border-white/[0.06]">
        {/* Clean Minimal Header Inside Canvas */}
        <header className="h-16 px-6 md:px-8 border-b border-[#E5E5DF] dark:border-[#233129] flex items-center justify-between gap-4 shrink-0 bg-[#F4F4F0]/90 dark:bg-[#131B16]/90 backdrop-blur sticky top-0 z-20 no-print">
          <div className="flex items-center gap-4 min-w-0">
            <h1 className="text-lg font-semibold tracking-tight text-[#1D2A22] dark:text-[#F1F5F2] truncate">
              {PAGE_TITLES[activePage]}
            </h1>

            {/* Subtle Program Filter Pill */}
            <select
              value={selectedScholarshipId ?? ""}
              onChange={(e) =>
                setSelectedScholarshipId(e.target.value ? Number(e.target.value) : null)
              }
              className="hidden sm:block text-xs font-medium bg-[#EBEBE5] dark:bg-[#1C2720] text-[#35443B] dark:text-[#C5D1C9] border border-[#DFDFD8] dark:border-[#2A3B31] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#233329] max-w-[210px] truncate"
            >
              <option value="">All Programs</option>
              {scholarships.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            {/* Compact Search Trigger */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden lg:flex items-center gap-2 px-3 py-1.5 text-xs text-[#6B766F] dark:text-[#98A69D] bg-white dark:bg-[#1A241E] border border-[#E5E5DF] dark:border-[#27362D] rounded-lg hover:border-[#C9CFCB] transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search...</span>
              <kbd className="ml-1 px-1.5 py-0.5 text-[10px] font-mono bg-[#F4F4F0] dark:bg-[#121A15] border border-[#E5E5DF] dark:border-[#27362D] rounded">
                ⌘K
              </kbd>
            </button>

            {/* Blind Screening Pill */}
            <button
              onClick={toggleBlindMode}
              title={
                user?.role === "reviewer"
                  ? "Blind Screening Mode is enforced for Reviewers"
                  : "Toggle Blind Screening Mode (audit logged)"
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                blindMode
                  ? "bg-[#FCEEE4] text-[#C85A1D] border-[#F2CFB7] dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800"
                  : "bg-white text-[#4E5A52] border-[#E5E5DF] hover:bg-[#EAEAE4] dark:bg-[#1A241E] dark:text-[#C5D1C9] dark:border-[#27362D]"
              }`}
            >
              {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {blindMode ? "Blind Mode" : "Visible"}
              </span>
            </button>

            {/* Primary Forest Action Button (matching + Post New Job) */}
            {user?.role === "admin" && (
              <button
                onClick={() =>
                  setActivePage(activePage === "scholarships" ? "applicants" : "scholarships")
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#233329] hover:bg-[#1A271F] dark:bg-[#34A867] dark:hover:bg-[#2B9158] text-white text-xs font-medium transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {activePage === "scholarships" ? "Add Candidate" : "New Program"}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
          <div className="max-w-[1360px] mx-auto">{children}</div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
