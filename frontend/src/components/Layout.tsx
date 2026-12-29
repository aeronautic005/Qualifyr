import React, { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Home,
  Kanban,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { useApp, type NavPage } from "../context/AppContext";
import { CommandPalette } from "./CommandPalette";

interface LayoutProps {
  children: React.ReactNode;
}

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

  const totalApplicantsCount = scholarships.reduce((sum, s) => sum + s.applicant_count, 0);

  const navItems: {
    id: NavPage;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: "dashboard", label: "Dashboard", icon: <Home className="w-[17px] h-[17px]" /> },
    {
      id: "applicants",
      label: "Candidates",
      icon: <Users className="w-[17px] h-[17px]" />,
      badge: totalApplicantsCount || undefined,
    },
    { id: "pipeline", label: "Pipeline", icon: <Kanban className="w-[17px] h-[17px]" /> },
    {
      id: "scholarships",
      label: "Programs",
      icon: <Award className="w-[17px] h-[17px]" />,
      badge: scholarships.length || undefined,
    },
    { id: "rankings", label: "Rankings", icon: <Trophy className="w-[17px] h-[17px]" /> },
    { id: "reports", label: "Reports", icon: <BarChart3 className="w-[17px] h-[17px]" /> },
  ];

  const initials = (user?.full_name || "QU")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#FAFAFB] dark:bg-[#09090B] text-[#18181B] dark:text-[#FAFAFA]">
      {/* Pure White Minimal Sidebar */}
      <aside
        className={`${
          collapsed ? "w-[68px]" : "w-[232px]"
        } shrink-0 bg-white dark:bg-[#111113] border-r border-[#ECECEF] dark:border-[#242428] flex flex-col transition-all duration-200 select-none no-print`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECECEF] dark:border-[#242428]">
          {!collapsed && (
            <button
              onClick={() => setActivePage("dashboard")}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-7 h-7 rounded-full bg-[#18181B] dark:bg-white text-white dark:text-[#09090B] flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-[16px] font-bold tracking-tight text-[#18181B] dark:text-white">
                Qualifyr
              </span>
            </button>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-[#71717A] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-zinc-800 transition-colors mx-auto md:mx-0"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Workspace / Scholarship Switcher (matching Banana Store ↕) */}
        {!collapsed && (
          <div className="px-4 py-3.5 border-b border-[#F4F4F5] dark:border-[#1E1E22]">
            <div className="relative flex items-center">
              <select
                value={selectedScholarshipId ?? ""}
                onChange={(e) =>
                  setSelectedScholarshipId(e.target.value ? Number(e.target.value) : null)
                }
                className="w-full appearance-none bg-transparent pr-6 py-1 text-[13px] font-semibold text-[#18181B] dark:text-white focus:outline-none cursor-pointer truncate"
              >
                <option value="" className="dark:bg-[#111113]">
                  All Programs
                </option>
                {scholarships.map((s) => (
                  <option key={s.id} value={s.id} className="dark:bg-[#111113]">
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronsUpDown className="w-3.5 h-3.5 text-[#71717A] pointer-events-none absolute right-0" />
            </div>
          </div>
        )}

        {/* Primary Navigation */}
        <nav className="flex-1 py-3 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const active = activePage === item.id;
            return (
              <div key={item.id} className="relative">
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#18181B] dark:bg-white" />
                )}
                <button
                  onClick={() => setActivePage(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between px-5 py-2.5 text-[13.5px] transition-colors ${
                    active
                      ? "font-semibold text-[#18181B] dark:text-white bg-[#FAFAFB] dark:bg-zinc-900/60"
                      : "font-medium text-[#71717A] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white hover:bg-[#FAFAFB] dark:hover:bg-zinc-900/40"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={active ? "text-[#18181B] dark:text-white" : "text-[#71717A]"}>
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge !== undefined && (
                    <span className="w-5 h-5 rounded-full bg-[#71717A] dark:bg-zinc-700 text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                      {item.badge}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Secondary Utility Section */}
          <div className="pt-4 mt-4 border-t border-[#ECECEF] dark:border-[#242428] space-y-0.5">
            {user?.role === "admin" && (
              <div className="relative">
                {activePage === "audit" && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[#18181B] dark:bg-white" />
                )}
                <button
                  onClick={() => setActivePage("audit")}
                  title={collapsed ? "Audit Trail" : undefined}
                  className={`w-full flex items-center gap-3 px-5 py-2.5 text-[13.5px] transition-colors ${
                    activePage === "audit"
                      ? "font-semibold text-[#18181B] dark:text-white bg-[#FAFAFB] dark:bg-zinc-900/60"
                      : "font-medium text-[#71717A] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  <ShieldCheck className="w-[17px] h-[17px]" />
                  {!collapsed && <span>Audit Trail</span>}
                </button>
              </div>
            )}

            <button
              onClick={toggleBlindMode}
              title={
                user?.role === "reviewer"
                  ? "Blind Screening Mode is enforced for Reviewers"
                  : "Toggle Blind Screening Mode"
              }
              className="w-full flex items-center justify-between px-5 py-2.5 text-[13.5px] font-medium text-[#71717A] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white transition-colors"
            >
              <span className="flex items-center gap-3">
                {blindMode ? (
                  <EyeOff className="w-[17px] h-[17px] text-[#18181B] dark:text-white" />
                ) : (
                  <Eye className="w-[17px] h-[17px]" />
                )}
                {!collapsed && <span>Blind Mode</span>}
              </span>
              {!collapsed && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    blindMode
                      ? "bg-[#18181B] text-white dark:bg-white dark:text-[#09090B]"
                      : "bg-[#F4F4F5] text-[#71717A] dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {blindMode ? "ON" : "OFF"}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Bottom Dark Mode Switch (matching reference bottom-left) */}
        <div className="px-5 py-4 border-t border-[#ECECEF] dark:border-[#242428] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#71717A] dark:text-zinc-400">
            <Moon className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Dark Mode</span>}
          </div>
          {!collapsed && (
            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={toggleDarkMode}
              className={`w-9 h-5 rounded-full transition-colors p-0.5 flex items-center ${
                darkMode ? "bg-[#FAFAFA] justify-end" : "bg-[#E4E4E7] justify-start"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full shadow-sm transition-transform ${
                  darkMode ? "bg-[#09090B]" : "bg-white"
                }`}
              />
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Crisp White Top Header Bar */}
        <header className="h-16 px-6 md:px-8 bg-white dark:bg-[#111113] border-b border-[#ECECEF] dark:border-[#242428] flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          {/* Global Search Input Trigger */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex items-center gap-2.5 text-sm text-[#A1A1AA] hover:text-[#52525B] dark:hover:text-zinc-300 transition-colors w-full max-w-md text-left"
          >
            <Search className="w-4 h-4 text-[#71717A] shrink-0" />
            <span className="truncate text-[13.5px]">
              Search candidate, student ID, program, etc...
            </span>
          </button>

          {/* Right User Profile & Actions */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              onClick={toggleBlindMode}
              title={blindMode ? "Blind Screening Active" : "Identities Visible"}
              className={`p-2 rounded-lg transition-colors ${
                blindMode
                  ? "bg-[#18181B] text-white dark:bg-white dark:text-[#09090B]"
                  : "text-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-zinc-800"
              }`}
            >
              {blindMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>

            {user && (
              <div className="flex items-center gap-3 pl-3 border-l border-[#ECECEF] dark:border-[#242428]">
                <div className="w-8 h-8 rounded-full bg-[#27272A] dark:bg-zinc-700 text-white text-xs font-semibold flex items-center justify-center">
                  {initials}
                </div>
                <div className="hidden sm:block leading-tight">
                  <div className="text-[13px] font-semibold text-[#18181B] dark:text-white">
                    {user.full_name}
                  </div>
                  <div className="text-[11px] text-[#71717A] capitalize">
                    {user.role === "admin" ? "Admin Committee" : "Blind Reviewer"}
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-1.5 rounded-md text-[#71717A] hover:text-[#18181B] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-zinc-800 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
          <div className="max-w-[1320px] mx-auto">{children}</div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
