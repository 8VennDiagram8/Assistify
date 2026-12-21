import React, { useEffect, useState } from 'react';
import { Bell, Download, LogOut, Menu, Moon, Search, Sun } from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { NavPageId } from '../types/crm';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PAGE_TITLES: Record<NavPageId, { title: string; subtitle: string }> = {
  home: { title: 'Home', subtitle: 'Daily eldercare advisory & caretaker priorities' },
  account: { title: 'Your Account', subtitle: 'Profile, preferences & session' },
  inbox: { title: 'Inbox', subtitle: 'Family threads, referrals & multi-channel replies' },
  dashboard: { title: 'Internal Ops Dashboard', subtitle: 'Team velocity, placements & SLA health' },
  tasks: { title: 'Tasks', subtitle: 'Follow-ups, caregiver matches & tour prep' },
  'team-chats': { title: 'Team Chats', subtitle: 'Real-time coordination across advisors & ops' },
  training: { title: 'Training', subtitle: 'CSA certifications, dementia care & compliance' },
  campaigns: { title: 'Campaigns', subtitle: 'Resend partner outreach & family guides' },
  'sources-contacts': {
    title: 'Sources & Contacts',
    subtitle: 'Referral partners, care seekers & AI-transcribed call logs',
  },
  'leads-seekers': {
    title: 'Leads & Seekers',
    subtitle: 'Placement pipeline, care requests & pricing quotes',
  },
  schedule: { title: 'Schedule', subtitle: 'Calendar, upcoming visits & care appointments' },
  analytics: { title: 'Analytics', subtitle: 'Statistics, trends & performance charts' },
  budgets: { title: 'Budgets', subtitle: 'Allocations, expense logs & spend health' },
  settings: { title: 'Settings', subtitle: 'Organization, automations, appearance & data' },
  'summary-report': {
    title: 'Founder Summary Report',
    subtitle: 'Executive figures, trends & leadership briefing',
  },
  members: { title: 'Members', subtitle: 'Team roster, roles & regional coverage' },
  'user-feedback': {
    title: 'User Feedback',
    subtitle: 'Team insights, ratings & product requests',
  },
  'admin-control': {
    title: 'Admin Control',
    subtitle: 'Security controls, RBAC matrix & audit trail',
  },
};

export const TopBar: React.FC<{ onOpenMobileMenu: () => void }> = ({ onOpenMobileMenu }) => {
  const {
    activePage,
    globalSearch,
    setGlobalSearch,
    inbox,
    setActivePage,
    theme,
    toggleTheme,
    signOut,
  } = useCrm();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const unread = inbox.filter((m) => m.unread).length;
  const meta = PAGE_TITLES[activePage];

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3DC] bg-white/90 px-4 py-3 backdrop-blur-md dark:border-[#283D32] dark:bg-[#18261F]/90 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-[#DCE3DC] p-2 text-[#2F4F3E] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="font-display truncate text-lg font-bold text-[#1D2D24] dark:text-white sm:text-xl">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-[#5E7366] dark:text-[#9BB7A6] sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* Global search */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#768A7E]" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search seekers, sources, tasks..."
            className="w-56 rounded-lg border border-[#DCE3DC] bg-[#F4F6F4] py-1.5 pl-9 pr-3 text-xs text-[#1D2D24] placeholder-[#768A7E] focus:border-[#2F4F3E] focus:bg-white focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white dark:focus:bg-[#111B16] lg:w-64"
          />
        </div>

        {/* Dark / Light Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle dark or light mode"
          className="rounded-lg border border-[#DCE3DC] p-2 text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#E7D3A3] dark:hover:bg-[#21342A]"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {installPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2F4F3E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#253F31]"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Install PWA</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActivePage('inbox')}
          className="relative rounded-lg border border-[#DCE3DC] p-2 text-[#2F4F3E] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"
          title="Open Inbox"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C8A96A] text-[10px] font-bold text-[#1D2D24]">
              {unread}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DC] px-2.5 py-1.5 text-xs font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"
          title="Sign Out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
