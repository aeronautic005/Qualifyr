import React from "react";
import { ApplicantDrawer } from "./components/ApplicantDrawer";
import { Layout } from "./components/Layout";
import { AppProvider, useApp } from "./context/AppContext";
import { ApplicantsPage } from "./pages/ApplicantsPage";
import { AuditLogPage } from "./pages/AuditLogPage";
import { DashboardPage } from "./pages/DashboardPage";
import { LoginPage } from "./pages/LoginPage";
import { PipelinePage } from "./pages/PipelinePage";
import { RankingsPage } from "./pages/RankingsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { ScholarshipsPage } from "./pages/ScholarshipsPage";

const WorkspaceRouter: React.FC = () => {
  const { user, authLoading, activePage } = useApp();

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] dark:bg-slate-950 text-sm text-slate-500">
        Loading Qualifyr...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Layout>
      {activePage === "dashboard" && <DashboardPage />}
      {activePage === "scholarships" && <ScholarshipsPage />}
      {activePage === "applicants" && <ApplicantsPage />}
      {activePage === "pipeline" && <PipelinePage />}
      {activePage === "rankings" && <RankingsPage />}
      {activePage === "reports" && <ReportsPage />}
      {activePage === "audit" && user.role === "admin" && <AuditLogPage />}
      <ApplicantDrawer />
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <WorkspaceRouter />
    </AppProvider>
  );
}
