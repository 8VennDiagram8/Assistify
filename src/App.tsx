import React, { useEffect, useState } from 'react';
import { Mic, X } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { ToastStack } from './components/ToastStack';
import { TopBar } from './components/TopBar';
import { IncomingCallManager } from './components/IncomingCallManager';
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

const MicrophoneReminder: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const [status, setStatus] = useState<'unknown' | 'granted' | 'denied' | 'prompt'>('unknown');

  useEffect(() => {
    let mounted = true;
    const check = async () => {
      try {
        if (!navigator.permissions?.query) return;
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        if (!mounted) return;
        setStatus(result.state as 'granted' | 'denied' | 'prompt');
        result.onchange = () => {
          if (mounted) setStatus(result.state as 'granted' | 'denied' | 'prompt');
        };
      } catch {
        // Permissions API not supported; keep reminder visible.
      }
    };
    void check();
    return () => {
      mounted = false;
    };
  }, []);

  const requestAccess = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      setStatus('granted');
      setVisible(false);
    } catch {
      setStatus('denied');
    }
  };

  if (!visible || status === 'granted') return null;

  return (
    <div className="mx-4 mt-4 flex items-start gap-3 rounded-xl border border-[#D9C48A] bg-[#FBF6E8] px-4 py-3 text-sm text-[#5C4A12] dark:border-[#6B5A2A] dark:bg-[#2A2414] dark:text-[#F2E6B8] sm:mx-6">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F0E4B8] text-[#7A5F10] dark:bg-[#3A3118] dark:text-[#F2D97A]">
        <Mic size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium">Microphone access needed for calls</p>
        <p className="mt-0.5 text-xs opacity-90">
          {status === 'denied'
            ? 'Microphone access is blocked. Please allow microphone access in your browser settings, then reload.'
            : 'Please allow microphone access so you can make and hear two-way outbound calls from the web.'}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {status !== 'denied' && (
          <button
            type="button"
            onClick={() => void requestAccess()}
            className="rounded-lg bg-[#7A5F10] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#6A520D]"
          >
            Allow microphone
          </button>
        )}
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="rounded-md p-1 text-[#7A5F10]/70 hover:bg-[#F0E4B8] hover:text-[#7A5F10] dark:hover:bg-[#3A3118]"
          aria-label="Dismiss microphone reminder"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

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
        <MicrophoneReminder />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{renderPage()}</main>
      </div>
      <IncomingCallManager />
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
