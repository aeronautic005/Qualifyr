import React, { useEffect, useState } from "react";
import {
  Award,
  BarChart3,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Eye,
  EyeOff,
  Home,
  Kanban,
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const pageLabels: Record<NavPage, string> = {
    dashboard: "Dashboard",
    applicants: "Candidates",
    pipeline: "Pipeline & Allocation",
    scholarships: "Programs & Rubrics",
    rankings: "Merit Rankings",
    reports: "Reports & Notices",
    audit: "Audit Trail",
  };

  const activeScholarship = scholarships.find((s) => s.id === selectedScholarshipId);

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
    <div className="min-h-screen flex bg-[#FAFAFB] dark:bg-[#0C0A0B] text-[#18181B] dark:text-[#FAFAFA]">
      {/* Crisp White Sidebar with Deep Crimson Accents */}
      <aside
        className={`${
          collapsed ? "w-[68px]" : "w-[236px]"
        } shrink-0 bg-white dark:bg-[#131012] border-r border-[#ECECEF] dark:border-[#262023] flex flex-col transition-all duration-200 select-none no-print`}
      >
        {/* Brand Header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECECEF] dark:border-[#262023]">
          {!collapsed && (
            <button
              onClick={() => setActivePage("dashboard")}
              className="flex items-center gap-2.5 text-left group"
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#8B1528] to-[#5E0C1A] text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4 text-[#F8D07A]" />
              </div>
              <div>
                <div className="text-[15.5px] font-bold tracking-tight text-[#18181B] dark:text-white leading-none">
                  Qualifyr
                </div>
                <div className="text-[10px] font-medium text-[#8B1528] dark:text-[#E87A8D] mt-0.5 tracking-wide">
                  SCHOLARSHIP PORTAL
                </div>
              </div>
            </button>
          )}
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-[#71717A] hover:text-[#8B1528] dark:hover:text-white hover:bg-[#FDF2F4] dark:hover:bg-[#24161A] transition-colors mx-auto md:mx-0"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Workspace / Scholarship Switcher */}
        {!collapsed && (
          <div className="px-4 py-3.5 border-b border-[#F4F4F5] dark:border-[#1E191B]">
            <div className="relative flex items-center bg-[#FAFAFB] dark:bg-[#1B1517] border border-[#ECECEF] dark:border-[#2B2225] rounded-lg px-2.5 py-1.5">
              <select
                value={selectedScholarshipId ?? ""}
                onChange={(e) =>
                  setSelectedScholarshipId(e.target.value ? Number(e.target.value) : null)
                }
                className="w-full appearance-none bg-transparent pr-5 text-[12.5px] font-semibold text-[#18181B] dark:text-white focus:outline-none cursor-pointer truncate"
              >
                <option value="" className="dark:bg-[#131012]">
                  All Programs
                </option>
                {scholarships.map((s) => (
                  <option key={s.id} value={s.id} className="dark:bg-[#131012]">
                    {s.name}
                  </option>
                ))}
              </select>
              <ChevronsUpDown className="w-3.5 h-3.5 text-[#8B1528] dark:text-[#E87A8D] pointer-events-none absolute right-2" />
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
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-6 rounded-r-full bg-[#8B1528] dark:bg-[#D93852]" />
                )}
                <button
                  onClick={() => setActivePage(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center justify-between px-5 py-2.5 text-[13.5px] transition-all ${
                    active
                      ? "font-semibold text-[#7A1122] dark:text-[#F8A5B3] bg-[#FDF2F4]/90 dark:bg-[#2A1419]"
                      : "font-medium text-[#64646D] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white hover:bg-[#FAFAFB] dark:hover:bg-white/[0.03]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={active ? "text-[#8B1528] dark:text-[#E87A8D]" : "text-[#71717A]"}>
                      {item.icon}
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge !== undefined && (
                    <span
                      className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[#8B1528] text-white"
                          : "bg-[#F4F4F5] text-[#52525B] dark:bg-[#262023] dark:text-zinc-300"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* Secondary Section */}
          <div className="pt-4 mt-4 border-t border-[#ECECEF] dark:border-[#262023] space-y-0.5">
            {user?.role === "admin" && (
              <div className="relative">
                {activePage === "audit" && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-6 rounded-r-full bg-[#8B1528] dark:bg-[#D93852]" />
                )}
                <button
                  onClick={() => setActivePage("audit")}
                  title={collapsed ? "Audit Trail" : undefined}
                  className={`w-full flex items-center gap-3 px-5 py-2.5 text-[13.5px] transition-all ${
                    activePage === "audit"
                      ? "font-semibold text-[#7A1122] dark:text-[#F8A5B3] bg-[#FDF2F4]/90 dark:bg-[#2A1419]"
                      : "font-medium text-[#64646D] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white"
                  }`}
                >
                  <ShieldCheck
                    className={`w-[17px] h-[17px] ${
                      activePage === "audit" ? "text-[#8B1528] dark:text-[#E87A8D]" : "text-[#71717A]"
                    }`}
                  />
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
              className="w-full flex items-center justify-between px-5 py-2.5 text-[13.5px] font-medium text-[#64646D] hover:text-[#18181B] dark:text-zinc-400 dark:hover:text-white transition-colors"
            >
              <span className="flex items-center gap-3">
                {blindMode ? (
                  <EyeOff className="w-[17px] h-[17px] text-[#8B1528] dark:text-[#E87A8D]" />
                ) : (
                  <Eye className="w-[17px] h-[17px] text-[#71717A]" />
                )}
                {!collapsed && <span>Blind Mode</span>}
              </span>
              {!collapsed && (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    blindMode
                      ? "bg-[#FDF2F4] text-[#8B1528] border border-[#F5CFD6] dark:bg-[#3A1119] dark:text-[#F8A5B3] dark:border-[#5C1C29]"
                      : "bg-[#F4F4F5] text-[#71717A] dark:bg-[#262023] dark:text-zinc-400"
                  }`}
                >
                  {blindMode && <span className="w-1.5 h-1.5 rounded-full bg-[#8B1528] animate-pulse" />}
                  {blindMode ? "ON" : "OFF"}
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Bottom Dark Mode Switch */}
        <div className="px-5 py-4 border-t border-[#ECECEF] dark:border-[#262023] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#64646D] dark:text-zinc-400">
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
                darkMode ? "bg-[#8B1528] justify-end" : "bg-[#E4E4E7] justify-start"
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow-sm transition-transform" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Crisp Modern Top Header Bar */}
        <header className="h-16 px-6 md:px-8 bg-white/95 dark:bg-[#131012]/95 backdrop-blur border-b border-[#ECECEF] dark:border-[#262023] flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          {/* Left: Breadcrumb Context */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs min-w-0 shrink-0">
            <span className="text-[#A1A1AA] font-medium">Qualifyr</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#D4D4D8] dark:text-zinc-600" />
            <span className="font-semibold text-[#18181B] dark:text-white">
              {pageLabels[activePage]}
            </span>
            {activeScholarship && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#D4D4D8] dark:text-zinc-600" />
                <span className="px-2 py-0.5 rounded-md bg-[#FDF2F4] dark:bg-[#2A1419] text-[#8B1528] dark:text-[#F8A5B3] font-medium max-w-[180px] truncate">
                  {activeScholarship.name}
                </span>
              </>
            )}
          </div>

          {/* Center: Tactile Pill Search Bar */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-[#F4F4F5] hover:bg-[#ECECEF] dark:bg-[#1C1618] dark:hover:bg-[#251D20] border border-transparent hover:border-[#E4E4E7] dark:hover:border-[#33272B] transition-all w-full max-w-sm lg:max-w-md text-left group"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#71717A] group-hover:text-[#8B1528] dark:group-hover:text-[#F8A5B3] transition-colors shrink-0" />
              <span className="truncate text-[13px] text-[#71717A] dark:text-zinc-400">
                Search candidates, IDs, programs...
              </span>
            </span>
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium bg-white dark:bg-[#131012] border border-[#E4E4E7] dark:border-[#2E2427] rounded-md text-[#71717A] shadow-[0_1px_1px_rgba(0,0,0,0.03)] shrink-0">
              Ctrl K
            </kbd>
          </button>

          {/* Right: Actions + Interactive Profile Dropdown */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Blind Mode Pill */}
            <button
              onClick={toggleBlindMode}
              title={blindMode ? "Blind Screening Active" : "Identities Visible"}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                blindMode
                  ? "bg-[#FDF2F4] text-[#8B1528] border-[#F5CFD6] dark:bg-[#3A1119] dark:text-[#F8A5B3] dark:border-[#5C1C29]"
                  : "bg-[#FAFAFB] text-[#52525B] border-[#ECECEF] hover:bg-[#F4F4F5] dark:bg-[#1C1618] dark:text-zinc-300 dark:border-[#2B2225]"
              }`}
            >
              {blindMode ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8B1528] animate-pulse" />
                  <EyeOff className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Blind ON</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Visible</span>
                </>
              )}
            </button>

            {/* Quick Add Candidate (Admin) */}
            {user?.role === "admin" && (
              <button
                onClick={() => setActivePage("applicants")}
                title="Go to Candidates"
                className="hidden sm:inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#8B1528] hover:bg-[#6E0F1F] text-white shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}

            {/* Profile Dropdown Pill */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen((o) => !o)}
                  className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-[#ECECEF] dark:border-[#262023] bg-[#FAFAFB] dark:bg-[#1C1618] hover:bg-[#F4F4F5] dark:hover:bg-[#251D20] transition-colors"
                >
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#8B1528] to-[#5E0C1A] text-white text-[11px] font-semibold flex items-center justify-center shadow-sm">
                    {initials}
                  </div>
                  <div className="hidden sm:block text-left leading-tight">
                    <div className="text-[12.5px] font-semibold text-[#18181B] dark:text-white">
                      {user.full_name}
                    </div>
                    <div className="text-[10.5px] text-[#71717A] capitalize">
                      {user.role === "admin" ? "Admin Committee" : "Blind Reviewer"}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#71717A] hidden sm:block" />
                </button>

                {profileMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setProfileMenuOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#181315] border border-[#ECECEF] dark:border-[#2B2225] shadow-xl py-1.5 z-40">
                      <div className="px-3.5 py-2.5 border-b border-[#F4F4F5] dark:border-[#262023]">
                        <div className="text-xs font-semibold text-[#18181B] dark:text-white truncate">
                          {user.full_name}
                        </div>
                        <div className="text-[11px] text-[#71717A] truncate mt-0.5">
                          {user.email}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          toggleDarkMode();
                          setProfileMenuOpen(false);
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs text-[#3F3F46] dark:text-zinc-300 hover:bg-[#FAFAFB] dark:hover:bg-[#241B1E] flex items-center gap-2.5"
                      >
                        {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                        <span>{darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}</span>
                      </button>
                      <button
                        onClick={() => {
                          setProfileMenuOpen(false);
                          logout();
                        }}
                        className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#8B1528] dark:text-[#F8A5B3] hover:bg-[#FDF2F4] dark:hover:bg-[#2A1419] flex items-center gap-2.5"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-6 md:px-8 py-6">
          <div className="max-w-[1440px] mx-auto">{children}</div>
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
};
