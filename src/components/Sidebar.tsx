import React from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  FileBarChart2,
  Home,
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  MessageSquareHeart,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { NavPageId } from '../types/crm';

interface NavItem {
  id: NavPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavSection {
  title?: string;
  items: NavItem[];
}

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activePage, setActivePage, inbox, tasks, feedback, user, signOut } = useCrm();

  const unreadCount = inbox.filter((m) => m.unread).length;
  const openTasksCount = tasks.filter((t) => t.status !== 'Completed').length;
  const openFeedbackCount = feedback.filter((f) => f.status === 'Open').length;

  const sections: NavSection[] = [
    {
      items: [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'inbox', label: 'Inbox', icon: Inbox, badge: unreadCount || undefined },
      ],
    },
    {
      title: 'Internal Ops',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'tasks', label: 'Tasks', icon: CheckSquare, badge: openTasksCount || undefined },
        { id: 'team-chats', label: 'Team Chats', icon: MessageSquare },
        { id: 'training', label: 'Training', icon: BookOpen },
        { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
      ],
    },
    {
      title: 'Field Ops',
      items: [
        { id: 'sources-contacts', label: 'Sources & Contacts', icon: Building2 },
        { id: 'leads-seekers', label: 'Leads & Seekers', icon: UserCheck },
        { id: 'schedule', label: 'Schedule', icon: CalendarDays },
      ],
    },
    {
      title: 'Admins',
      items: [
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'budgets', label: 'Budgets', icon: Wallet },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
    {
      title: 'Founder',
      items: [
        { id: 'summary-report', label: 'Summary Report', icon: FileBarChart2 },
        { id: 'members', label: 'Members', icon: Users },
        {
          id: 'user-feedback',
          label: 'User Feedback',
          icon: MessageSquareHeart,
          badge: openFeedbackCount || undefined,
        },
        { id: 'admin-control', label: 'Admin Control', icon: ShieldCheck },
      ],
    },
  ];

  const handleNavigate = (id: NavPageId) => {
    setActivePage(id);
    onCloseMobile();
  };


  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navContent = (
    <aside className="flex h-full w-64 flex-col bg-[#233B2E] text-[#E6EFE8] select-none dark:bg-[#0F1914]">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-[#345242] px-5 py-4 dark:border-[#1E3026]">
        <div className="flex items-center">
          <img
            src="/images/Logo Main.png"
            alt="Assistify"
            className="h-9 w-auto max-w-[168px] object-contain"
          />
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-[#A6BFB0] hover:bg-[#2E4B3B] hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="sidebar-scroll flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sections.map((section, idx) => (
          <div key={section.title ?? `top-${idx}`}>
            {section.title && (
              <div className="mb-2 flex items-center gap-2 px-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8FB09C]">
                  {section.title}
                </span>
                <div className="h-px flex-1 bg-[#345242] dark:bg-[#1E3026]" />
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`group relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#395D49] text-white shadow-sm dark:bg-[#263E31]'
                          : 'text-[#C8DBD0] hover:bg-[#2E4B3B] hover:text-white dark:hover:bg-[#1A2B22]'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#C8A96A]" />
                      )}
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive
                              ? 'text-[#E7D3A3]'
                              : 'text-[#8FB09C] group-hover:text-[#D5E6DC]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span
                          className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isActive
                              ? 'bg-[#233B2E] text-[#E7D3A3]'
                              : 'bg-[#2F4F3E] text-[#C8DBD0]'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer User & Sign Out */}
      <div className="border-t border-[#345242] p-3.5 dark:border-[#1E3026]">
        <div className="flex items-center gap-1 rounded-xl bg-[#1C3025] p-1.5 dark:bg-[#15241C]">
          <button
            type="button"
            onClick={() => handleNavigate('account')}
            title="Your account"
            aria-label="Open your account page"
            className={`flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-[#2E4B3B] dark:hover:bg-[#1A2B22] ${
              activePage === 'account' ? 'bg-[#2E4B3B] dark:bg-[#1A2B22]' : ''
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4D7760] text-xs font-bold text-white">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-white">
                {user?.fullName || 'Signed In'}
              </span>
              <span className="block truncate text-[11px] capitalize text-[#9BB7A6]">
                {user?.role || 'advisor'}
              </span>
            </span>
            <Settings className="h-3.5 w-3.5 shrink-0 text-[#8FB09C]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={signOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="shrink-0 rounded-lg p-2 text-[#A6BFB0] transition hover:bg-[#2E4B3B] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{navContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#14231B]/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full shadow-2xl">{navContent}</div>
        </div>
      )}
    </>
  );
};
