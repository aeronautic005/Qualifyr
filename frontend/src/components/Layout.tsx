import React, { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Moon,
  Search,
  ShieldCheck,
  Sun,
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

  const navItems: { id: NavPage; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "scholarships", label: "Scholarships", icon: <Award className="w-4 h-4" /> },
    { id: "applicants", label: "Applicants", icon: <Users className="w-4 h-4" /> },
    { id: "pipeline", label: "Pipeline & Budget", icon: <Kanban className="w-4 h-4" /> },
    { id: "rankings", label: "Rankings", icon: <Trophy className="w-4 h-4" /> },
    { id: "reports", label: "Reports & Notices", icon: <BarChart3 className="w-4 h-4" /> },
    { id: "audit", label: "Audit Log", icon: <ShieldCheck className="w-4 h-4" />, adminOnly: true },
  ];

  const visibleNav = navItems.filter((item) => !item.adminOnly || user?.role === "admin");

  return (
    <div className="min-h-screen flex bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Slim Collapsible Left Rail */}
      <aside
        className={`${
          collapsed ? "w-16" : "w-60"
        } shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col transition-all duration-200 no-print`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-serif font-semibold text-lg shadow-sm">
                Q
              </div>
              <div>
                <div className="font-serif text-lg font-semibold leading-none tracking-tight">
                  Qualifyr
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-0.5">
                  Scholarship OS
                </div>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                <span className={active ? "text-teal-700 dark:text-teal-400" : ""}>{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          {!collapsed && user && (
            <div className="mb-2 px-2">
              <div className="text-xs font-semibold truncate">{user.full_name}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${
                    user.role === "admin" ? "bg-teal-600" : "bg-amber-500"
                  }`}
                />
                <span className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {user.role}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={logout}
            title="Sign Out"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            {/* Active Scholarship Selector */}
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 hidden sm:block" />
              <select
                value={selectedScholarshipId ?? ""}
                onChange={(e) =>
                  setSelectedScholarshipId(e.target.value ? Number(e.target.value) : null)
                }
                className="text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-600 max-w-[240px] truncate"
              >
                <option value="">All Scholarship Programs</option>
                {scholarships.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Ctrl+K Command Trigger */}
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Quick search applicants or pages...</span>
              <kbd className="ml-2 px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Blind Screening Toggle / Badge */}
            <button
              onClick={toggleBlindMode}
              title={
                user?.role === "reviewer"
                  ? "Blind Screening Mode is enforced for Reviewers"
                  : "Toggle Blind Screening Mode (audit logged)"
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                blindMode
                  ? "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                  : "bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 hover:bg-slate-100"
              }`}
            >
              {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {blindMode ? "Blind Mode ON" : "Identities Visible"}
              </span>
            </button>

            {/* Dark Mode Toggle */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              title="Toggle Dark Mode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
