import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ToastStack } from './components/ToastStack';
import { TopBar } from './components/TopBar';
import { CrmProvider, useCrm } from './context/CrmContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignInPage } from './pages/SignInPage';
import { LandingPage } from './pages/LandingPage';
import { AccountPage } from './pages/AccountPage';
import { HomePage } from './pages/HomePage';
import { InboxPage } from './pages/InboxPage';
import { LeadsSeekersPage } from './pages/LeadsSeekersPage';
import { SchedulePage } from './pages/SchedulePage';
import { SourcesContactsPage } from './pages/SourcesContactsPage';
import { AdminControlPage } from './pages/AdminControlPage';
import { MembersPage } from './pages/MembersPage';
import { UserFeedbackPage } from './pages/UserFeedbackPage';
import { SummaryReportPage } from './pages/SummaryReportPage';
import {
  CampaignsPage,
  DashboardPage,
  TasksPage,
  TeamChatsPage,
  TrainingPage,
} from './pages/InternalOpsPages';

const WorkspaceContent: React.FC = () => {
  const { activePage, user, authLoading } = useCrm();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#F4F6F4] text-sm font-medium text-[#2F4F3E] dark:bg-[#111B16] dark:text-[#C8DBD0]">
        Loading Assistify...
      </div>
    );
  }

  if (!user) {
    return showSignIn ? (
      <SignInPage onBack={() => setShowSignIn(false)} />
    ) : (
      <LandingPage onSignIn={() => setShowSignIn(true)} />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <HomePage />;
      case 'account':
        return <AccountPage />;
      case 'inbox':
        return <InboxPage />;
      case 'dashboard':
        return <DashboardPage />;
      case 'tasks':
        return <TasksPage />;
      case 'team-chats':
        return <TeamChatsPage />;
      case 'training':
        return <TrainingPage />;
      case 'campaigns':
        return <CampaignsPage />;
      case 'sources-contacts':
        return <SourcesContactsPage />;
      case 'leads-seekers':
        return <LeadsSeekersPage />;
      case 'schedule':
        return <SchedulePage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'budgets':
        return <BudgetsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'summary-report':
        return <SummaryReportPage />;
      case 'members':
        return <MembersPage />;
      case 'user-feedback':
        return <UserFeedbackPage />;
      case 'admin-control':
        return <AdminControlPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F6F4] text-[#1D2D24] dark:bg-[#111B16] dark:text-[#E9F0EB]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{renderPage()}</main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <CrmProvider>
      <WorkspaceContent />
      <ToastStack />
    </CrmProvider>
  );
}

export default App;
