import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  Handshake,
  HeartHandshake,
  Inbox,
  MapPin,
  Megaphone,
  PhoneCall,
  Plus,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { NavPageId } from '../types/crm';

const STAGE_ORDER = ['New Inquiry', 'Assessment', 'Touring', 'Placement Pending', 'Placed', 'Closed'] as const;

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

const money = (value: number) => `$${value.toLocaleString()}`;

const KpiCard: React.FC<{
  icon: LucideIcon;
  label: string;
  value: string;
  caption: string;
  tone?: string;
  onClick?: () => void;
}> = ({ icon: Icon, label, value, caption, tone, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group rounded-2xl border border-[#DCE3DC] bg-white p-4 text-left transition hover:border-[#9BB7A6] dark:border-[#283D32] dark:bg-[#18261F] dark:hover:border-[#395D49]"
  >
    <div className="flex items-center justify-between">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${tone ?? 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]'}`}>
        <Icon className="h-4 w-4" />
      </span>
      <ArrowUpRight className="h-3.5 w-3.5 text-[#9BB7A6] transition group-hover:text-[#2F4F3E] dark:group-hover:text-white" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </button>
);

const SectionCard: React.FC<{
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, icon: Icon, actionLabel, onAction, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-start gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
        <div>
          <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">{subtitle}</p>}
        </div>
      </div>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F4F3E] hover:underline dark:text-[#C8A96A]">
          {actionLabel} <ArrowRight className="h-3 w-3" />
        </button>
      )}
    </div>
    {children}
  </div>
);

const EmptyHint: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="rounded-xl border border-dashed border-[#DCE3DC] py-6 text-center text-[11px] text-[#9AAEA1] dark:border-[#283D32] dark:text-[#7E9587]">{children}</p>
);

interface Priority {
  id: string;
  icon: LucideIcon;
  title: string;
  detail: string;
  tag: string;
  tone: string;
  page: NavPageId;
}

export const HomePage: React.FC = () => {
  const { user, leads, tasks, schedules, inbox, requests, quotes, sources, callLogs, settings, setActivePage } = useCrm();

  const activeLeads = leads.filter((lead) => lead.stage !== 'Closed' && lead.stage !== 'Placed');
  const openTasks = tasks.filter((task) => task.status !== 'Completed');
  const unread = inbox.filter((message) => message.unread);
  const placed = leads.filter((lead) => lead.stage === 'Placed').length;
  const pipelineValue = activeLeads.reduce((sum, lead) => sum + lead.monthlyBudget, 0);
  const immediate = leads.filter((lead) => lead.urgency === 'Immediate' && lead.stage !== 'Closed');
  const today = new Date().toISOString().slice(0, 10);

  const upcoming = [...schedules]
    .filter((event) => event.status !== 'Completed' && event.date >= today)
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const pendingAppointments = schedules.filter((event) => event.status === 'Pending').length;

  const priorities: Priority[] = [
    ...immediate.slice(0, 2).map((lead) => ({
      id: `lead-${lead.id}`,
      icon: UserCheck,
      title: lead.seniorName,
      detail: `${lead.familyContact} · ${lead.careLevel}`,
      tag: 'Immediate',
      tone: 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300',
      page: 'leads-seekers' as NavPageId,
    })),
    ...openTasks
      .filter((task) => task.priority === 'High')
      .slice(0, 2)
      .map((task) => ({
        id: `task-${task.id}`,
        icon: CheckSquare,
        title: task.title,
        detail: `${task.assignee} · Due ${task.dueDate}`,
        tag: 'High priority',
        tone: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
        page: 'tasks' as NavPageId,
      })),
    ...unread.slice(0, 2).map((message) => ({
      id: `msg-${message.id}`,
      icon: Inbox,
      title: message.senderName,
      detail: message.subject,
      tag: `${message.channel} · unread`,
      tone: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
      page: 'inbox' as NavPageId,
    })),
  ].slice(0, 5);

  const stageRows = STAGE_ORDER.map((stage) => ({
    stage,
    count: leads.filter((lead) => lead.stage === stage).length,
  }));
  const stageMax = Math.max(1, ...stageRows.map((row) => row.count));

  const activity: Array<{ id: string; icon: LucideIcon; title: string; detail: string; when: string; page: NavPageId }> = [
    ...inbox.slice(0, 3).map((message) => ({
      id: `inbox-${message.id}`,
      icon: Inbox,
      title: `${message.channel} from ${message.senderName}`,
      detail: message.subject,
      when: message.receivedAt,
      page: 'inbox' as NavPageId,
    })),
    ...callLogs.slice(0, 2).map((log) => ({
      id: `call-${log.id}`,
      icon: PhoneCall,
      title: `Call with ${log.contactName}`,
      detail: `${log.organization} · ${log.sentiment}`,
      when: `${log.date} ${log.time}`,
      page: 'sources-contacts' as NavPageId,
    })),
    ...requests.slice(0, 2).map((request) => ({
      id: `req-${request.id}`,
      icon: Handshake,
      title: `Care request · ${request.seniorName}`,
      detail: `${request.status} · ${request.familyContact}`,
      when: request.createdAt,
      page: 'leads-seekers' as NavPageId,
    })),
    ...quotes.slice(0, 2).map((quote) => ({
      id: `quote-${quote.id}`,
      icon: FileText,
      title: `Quote for ${quote.seniorName}`,
      detail: `${quote.status} · ${money(quote.monthlyRate)}/mo`,
      when: quote.createdAt,
      page: 'leads-seekers' as NavPageId,
    })),
  ]
    .sort((a, b) => (Date.parse(b.when) || 0) - (Date.parse(a.when) || 0))
    .slice(0, 6);

  const quickLinks: Array<{ id: NavPageId; label: string; icon: LucideIcon; detail: string }> = [
    { id: 'leads-seekers', label: 'Leads & Seekers', icon: UserCheck, detail: 'Pipeline, requests, quotes' },
    { id: 'sources-contacts', label: 'Sources & Contacts', icon: Users, detail: 'Partners & call logs' },
    { id: 'schedule', label: 'Schedule', icon: CalendarDays, detail: 'Tours & assessments' },
    { id: 'budgets', label: 'Budgets', icon: Wallet, detail: 'Allocations & spend' },
    { id: 'campaigns', label: 'Campaigns', icon: Megaphone, detail: 'Outreach & guides' },
    { id: 'training', label: 'Training', icon: BookOpen, detail: 'Certifications' },
  ];

  const todayLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#233B2E] via-[#2F4F3E] to-[#3B5E4C] p-6 text-white shadow-sm">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-14 right-24 h-32 w-32 rounded-full bg-[#C8A96A]/10" />
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E7D3A3]">
              <HeartHandshake className="h-3.5 w-3.5" /> {settings.organizationName} · {todayLabel}
            </span>
            <h2 className="font-display mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
              {greeting()}, {user?.fullName?.split(' ')[0] || 'Advisor'}
            </h2>
            <p className="mt-1 max-w-xl text-sm text-[#D1E0D6]">
              You have <strong className="text-white">{unread.length} unread</strong> conversations,{' '}
              <strong className="text-white">{openTasks.length} open tasks</strong>, and{' '}
              <strong className="text-white">{upcoming.length} upcoming visits</strong> on the calendar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" onClick={() => setActivePage('leads-seekers')} className="inline-flex items-center gap-2 rounded-xl bg-[#C8A96A] px-4 py-2.5 text-xs font-bold text-[#1D2D24] shadow-sm transition hover:bg-[#D5B97E]">
              <Plus className="h-4 w-4" /> New care seeker
            </button>
            <button type="button" onClick={() => setActivePage('schedule')} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20">
              <CalendarDays className="h-4 w-4" /> Book tour
            </button>
            <button type="button" onClick={() => setActivePage('inbox')} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20">
              <Inbox className="h-4 w-4" /> Inbox
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={UserCheck} label="Active care seekers" value={String(activeLeads.length)} caption={`${immediate.length} immediate urgency`} onClick={() => setActivePage('leads-seekers')} />
        <KpiCard icon={TrendingUp} label="Pipeline value" value={money(pipelineValue)} caption="Monthly care value" onClick={() => setActivePage('analytics')} />
        <KpiCard icon={CheckSquare} label="Open ops tasks" value={String(openTasks.length)} caption={`${openTasks.filter((task) => task.priority === 'High').length} high priority`} tone="bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" onClick={() => setActivePage('tasks')} />
        <KpiCard icon={CheckCircle2} label="Placements completed" value={String(placed)} caption={`${sources.length} referral partners`} tone="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" onClick={() => setActivePage('summary-report')} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Focus today" subtitle="Priorities that need you first" icon={Sparkles} actionLabel="All tasks" onAction={() => setActivePage('tasks')}>
          {priorities.length === 0 ? (
            <EmptyHint>You are all caught up. New inquiries, tasks, and messages will appear here.</EmptyHint>
          ) : (
            <div className="space-y-2">
              {priorities.map((item) => (
                <button key={item.id} type="button" onClick={() => setActivePage(item.page)} className="flex w-full items-center gap-3 rounded-xl border border-[#EEF2EE] px-3 py-2.5 text-left transition hover:border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:border-[#395D49] dark:hover:bg-[#111B16]">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${item.tone}`}><item.icon className="h-3.5 w-3.5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-[#1D2D24] dark:text-white">{item.title}</span>
                    <span className="block truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{item.detail}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${item.tone}`}>{item.tag}</span>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9AAEA1]" />
                </button>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard title="Upcoming schedule" subtitle={`${upcoming.length} visits planned${pendingAppointments ? ` · ${pendingAppointments} pending` : ''}`} icon={CalendarDays} actionLabel="Open calendar" onAction={() => setActivePage('schedule')}>
          {upcoming.length === 0 ? (
            <EmptyHint>No upcoming visits. Book a tour or assessment from the Schedule tab.</EmptyHint>
          ) : (
            <div className="space-y-2">
              {upcoming.slice(0, 4).map((event) => {
                const date = new Date(`${event.date}T00:00:00`);
                return (
                  <button key={event.id} type="button" onClick={() => setActivePage('schedule')} className="flex w-full items-center gap-3 rounded-xl border border-[#EEF2EE] px-3 py-2.5 text-left transition hover:border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:border-[#395D49] dark:hover:bg-[#111B16]">
                    <span className="flex w-10 shrink-0 flex-col items-center rounded-lg bg-[#F4F6F4] py-1 dark:bg-[#21342A]">
                      <span className="text-[9px] font-bold uppercase text-[#5A7D6A] dark:text-[#9BB7A6]">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      <span className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{date.getDate()}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-[#1D2D24] dark:text-white">{event.title}</span>
                      <span className="flex items-center gap-1 truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]"><Clock className="h-2.5 w-2.5" /> {event.time} · <MapPin className="h-2.5 w-2.5" /> {event.location}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{event.eventType}</span>
                  </button>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Pipeline snapshot" subtitle="Seekers by stage" icon={TrendingUp} actionLabel="Open" onAction={() => setActivePage('leads-seekers')}>
          {leads.length === 0 ? (
            <EmptyHint>No care seekers yet.</EmptyHint>
          ) : (
            <div className="space-y-2.5">
              {stageRows.map((row) => (
                <div key={row.stage}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-[#4D6256] dark:text-[#B4C7BC]">{row.stage}</span>
                    <span className="font-bold text-[#1D2D24] dark:text-white">{row.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                    <div className="h-full rounded-full bg-[#2F4F3E]" style={{ width: `${(row.count / stageMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <div className="lg:col-span-2">
          <SectionCard title="Recent activity" subtitle="Latest messages, calls, requests, and quotes" icon={Bell}>
            {activity.length === 0 ? (
              <EmptyHint>No activity yet. It will show up here as the team works.</EmptyHint>
            ) : (
              <div className="space-y-1">
                {activity.map((item) => (
                  <button key={item.id} type="button" onClick={() => setActivePage(item.page)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><item.icon className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-semibold text-[#1D2D24] dark:text-white">{item.title}</span>
                      <span className="block truncate text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{item.detail}</span>
                    </span>
                    <span className="shrink-0 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{item.when}</span>
                  </button>
                ))}
              </div>
            )}
          </SectionCard>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><ArrowRight className="h-4 w-4" /></span>
          <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Jump back in</h3>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map((link) => (
            <button key={link.id} type="button" onClick={() => setActivePage(link.id)} className="group flex items-center gap-3 rounded-xl border border-[#EEF2EE] px-3 py-2.5 text-left transition hover:border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:border-[#395D49] dark:hover:bg-[#111B16]">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#F4F6F4] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]"><link.icon className="h-3.5 w-3.5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-[#1D2D24] dark:text-white">{link.label}</span>
                <span className="block truncate text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{link.detail}</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9BB7A6] transition group-hover:translate-x-0.5 group-hover:text-[#2F4F3E] dark:group-hover:text-white" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
