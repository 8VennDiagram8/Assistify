import React, { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Hash,
  Megaphone,
  MessageCircle,
  Paperclip,
  Image,
  Link,
  Smile,
  AtSign,
  FileText,
  Plus,
  Send,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { sendEmailViaResend } from '../lib/supabase';
import type { CampaignItem, CrmTask } from '../types/crm';

export const DashboardPage: React.FC = () => {
  const { leads, sources, tasks, inbox, schedules, setActivePage } = useCrm();
  const [networkTab, setNetworkTab] = useState<'seekers' | 'references'>('seekers');

  const placementsClosed = leads.filter(
    (l) => l.stage === 'Placed' || l.stage === 'Closed'
  ).length;
  const placedCount = leads.filter((l) => l.stage === 'Placed').length;
  const newLeadsCount = leads.filter((l) => l.stage === 'New Inquiry').length;

  const careBreakdown = [
    { label: 'Memory Care', count: leads.filter((l) => l.careLevel === 'Memory Care').length },
    { label: 'Home Care', count: leads.filter((l) => l.careLevel === 'In-Home Caretaker').length },
    {
      label: 'Assisted Living',
      count: leads.filter((l) => l.careLevel === 'Assisted Living').length,
    },
    {
      label: 'Independent Living',
      count: leads.filter((l) => l.careLevel === 'Independent Living').length,
    },
  ];

  // Build 6-month Monthly Referral Volume series with Placements Closed & New Leads
  const monthSeries = Array.from({ length: 6 }, (_, idx) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (5 - idx));
    const key = d.toISOString().slice(0, 7);
    const label = d.toLocaleString('en-US', { month: 'short' });
    const monthLeads = leads.filter((l) => l.createdAt.startsWith(key));
    const closed = monthLeads.filter(
      (l) => l.stage === 'Placed' || l.stage === 'Closed'
    ).length;
    const newLeads = monthLeads.filter((l) => l.stage === 'New Inquiry').length;
    return { key, label, closed, newLeads };
  });
  const maxMonthCount = Math.max(
    ...monthSeries.flatMap((m) => [m.closed, m.newLeads]),
    1
  );

  // Most active Care Seekers (exclude Closed, prioritize Immediate)
  const activeSeekers = [...leads]
    .filter((l) => l.stage !== 'Closed')
    .sort((a, b) => (a.urgency === 'Immediate' ? -1 : b.urgency === 'Immediate' ? 1 : 0));

  // Most active References (sorted by referralsYtd)
  const activeReferences = [...sources].sort((a, b) => b.referralsYtd - a.referralsYtd);

  // Aggregate Source Origin counts
  const originMap = new Map<string, { origin: string; category: string; count: number }>();
  sources.forEach((s) => {
    originMap.set(s.organization, {
      origin: s.organization,
      category: s.category,
      count: s.referralsYtd,
    });
  });
  leads.forEach((l) => {
    const key = l.sourceName || 'Direct Intake';
    const existing = originMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      originMap.set(key, { origin: key, category: 'Seeker Intake', count: 1 });
    }
  });
  const referralOrigins = Array.from(originMap.values()).sort((a, b) => b.count - a.count);

  // Build Alerts needing attention
  const alerts: Array<{
    id: string;
    title: string;
    detail: string;
    severity: 'high' | 'medium';
    page: 'leads-seekers' | 'tasks' | 'inbox' | 'schedule';
  }> = [
    ...leads
      .filter((l) => l.urgency === 'Immediate' && l.stage !== 'Placed' && l.stage !== 'Closed')
      .map((l) => ({
        id: `alert-lead-${l.id}`,
        title: `Immediate seeker: ${l.seniorName}`,
        detail: `${l.careLevel === 'In-Home Caretaker' ? 'Home Care' : l.careLevel} · Stage: ${l.stage}`,
        severity: 'high' as const,
        page: 'leads-seekers' as const,
      })),
    ...tasks
      .filter((t) => t.priority === 'High' && t.status !== 'Completed')
      .map((t) => ({
        id: `alert-task-${t.id}`,
        title: t.title,
        detail: `High priority task · Due ${t.dueDate}`,
        severity: 'high' as const,
        page: 'tasks' as const,
      })),
    ...inbox
      .filter((m) => m.unread)
      .map((m) => ({
        id: `alert-inbox-${m.id}`,
        title: `Unread message from ${m.senderName}`,
        detail: m.subject,
        severity: 'medium' as const,
        page: 'inbox' as const,
      })),
    ...schedules
      .filter((s) => s.status === 'Pending')
      .map((s) => ({
        id: `alert-sch-${s.id}`,
        title: `Pending confirmation: ${s.title}`,
        detail: `${s.date} at ${s.time} · ${s.seekerName}`,
        severity: 'medium' as const,
        page: 'schedule' as const,
      })),
  ];

  // Build Reminders from incomplete tasks due today or within the next 7 days.
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const reminderEnd = new Date(today);
  reminderEnd.setDate(reminderEnd.getDate() + 7);
  const reminderEndKey = reminderEnd.toISOString().slice(0, 10);
  const reminders = tasks
    .filter(
      (task) =>
        task.status !== 'Completed' &&
        task.dueDate <= reminderEndKey
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const recentActivities = tasks.slice(0, 5);
  const projectMilestones = (['Follow-Up', 'Assessment', 'Facility Tour', 'Paperwork', 'Caregiver Match'] as const).map(
    (category) => {
      const categoryTasks = tasks.filter((task) => task.category === category);
      const completed = categoryTasks.filter((task) => task.status === 'Completed').length;
      return {
        category,
        total: categoryTasks.length,
        completed,
        progress: categoryTasks.length ? Math.round((completed / categoryTasks.length) * 100) : 0,
      };
    }
  );
  const upcomingEvents = schedules
    .filter((event) => event.status !== 'Completed')
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);

  const getReminderLabel = (dueDate: string) => {
    if (dueDate < todayKey) return 'Overdue';
    if (dueDate === todayKey) return 'Today';
    return new Date(`${dueDate}T00:00:00`).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  // SVG Line Graph coordinates (viewBox 0 0 360 150)
  const chartW = 360;
  const chartH = 140;
  const padX = 24;
  const padTop = 16;
  const padBottom = 24;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padTop - padBottom;

  const getPoint = (idx: number, val: number) => {
    const x =
      monthSeries.length > 1
        ? padX + (idx / (monthSeries.length - 1)) * plotW
        : padX + plotW / 2;
    const y = padTop + plotH - (val / maxMonthCount) * plotH;
    return { x, y };
  };

  // Build a full-year population trend from dated seeker activity.
  const trendYear = new Date().getFullYear();
  const populationTrend = Array.from({ length: 12 }, (_, idx) => {
    const month = String(idx + 1).padStart(2, '0');
    const key = `${trendYear}-${month}`;
    const monthLeads = leads.filter((lead) => lead.createdAt.startsWith(key));
    return {
      key,
      label: new Date(trendYear, idx, 1).toLocaleString('en-US', { month: 'short' }),
      careSeekers: monthLeads.length,
      revenue: monthLeads
        .filter((lead) => lead.stage === 'Placed' || lead.stage === 'Closed')
        .reduce((sum, lead) => sum + lead.monthlyBudget, 0),
      referralSources: monthLeads.filter((lead) => Boolean(lead.sourceName)).length,
    };
  });
  const operationsCountMax = Math.max(
    ...populationTrend.flatMap((month) => [month.careSeekers, month.referralSources]),
    1
  );
  const operationsChartW = 480;
  const operationsPadX = 12;
  const operationsPlotW = operationsChartW - operationsPadX * 2;

  const closedPoints = monthSeries.map((m, i) => getPoint(i, m.closed));
  const newLeadsPoints = monthSeries.map((m, i) => getPoint(i, m.newLeads));
  const toPolyline = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="text-xs font-medium text-[#5E7366] dark:text-[#9BB7A6]">Care Seekers</p>
          <p className="font-display mt-2 text-2xl font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">
            {leads.length}
          </p>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            Active &amp; in pipeline
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="text-xs font-medium text-[#5E7366] dark:text-[#9BB7A6]">
            Placements Closed
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-[#1D2D24] dark:text-white">
            {placementsClosed}
          </p>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            {placedCount} successfully placed
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="text-xs font-medium text-[#5E7366] dark:text-[#9BB7A6]">
            Referral Sources
          </p>
          <p className="font-display mt-2 text-2xl font-bold text-[#1D2D24] dark:text-white">
            {sources.length}
          </p>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            Hospitals, rehab &amp; partners
          </p>
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="text-xs font-medium text-[#5E7366] dark:text-[#9BB7A6]">New Leads</p>
          <p className="font-display mt-2 text-2xl font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">
            {newLeadsCount}
          </p>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            Awaiting assessment
          </p>
        </div>
      </div>

      {/* Row 2: Care Level (1 card) + Monthly Referral Volume Graph */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
              Care Level
            </h3>
            <span className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">
              {leads.length} total seekers
            </span>
          </div>
          <div className="space-y-3.5">
            {careBreakdown.map((item) => {
              const pct = leads.length ? Math.round((item.count / leads.length) * 100) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span className="text-[#1D2D24] dark:text-[#E9F0EB]">{item.label}</span>
                    <span className="text-[#5E7366] dark:text-[#9BB7A6]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#E9EFEA] dark:bg-[#111B16]">
                    <div
                      className="h-full rounded-full bg-[#2F4F3E] dark:bg-[#C8A96A]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
              Monthly Referral Volume
            </h3>
            <div className="flex items-center gap-3 text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2F4F3E] dark:bg-[#6A997E]" />
                Placements Closed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C8A96A]" />
                New Leads
              </span>
            </div>
          </div>

          <div className="w-full">
            <svg viewBox={`0 0 ${chartW} ${chartH}`} className="h-44 w-full overflow-visible">
              {/* Grid lines */}
              {[0, 0.5, 1].map((ratio) => {
                const y = padTop + plotH * (1 - ratio);
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray="3 3"
                    className="text-[#DCE3DC] dark:text-[#283D32]"
                  />
                );
              })}

              {/* Placements Closed Line */}
              <polyline
                fill="none"
                stroke="#2F4F3E"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="dark:stroke-[#6A997E]"
                points={toPolyline(closedPoints)}
              />

              {/* New Leads Line */}
              <polyline
                fill="none"
                stroke="#C8A96A"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(newLeadsPoints)}
              />

              {/* Data points & X-axis labels */}
              {monthSeries.map((m, i) => {
                const cp = closedPoints[i];
                const np = newLeadsPoints[i];
                return (
                  <g key={m.key}>
                    <circle
                      cx={cp.x}
                      cy={cp.y}
                      r="3.5"
                      className="fill-[#2F4F3E] stroke-white dark:fill-[#6A997E] dark:stroke-[#18261F]"
                      strokeWidth="1.5"
                    >
                      <title>{`${m.label} Placements Closed: ${m.closed}`}</title>
                    </circle>
                    <circle
                      cx={np.x}
                      cy={np.y}
                      r="3.5"
                      className="fill-[#C8A96A] stroke-white dark:stroke-[#18261F]"
                      strokeWidth="1.5"
                    >
                      <title>{`${m.label} New Leads: ${m.newLeads}`}</title>
                    </circle>
                    <text
                      x={cp.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      className="fill-[#5E7366] text-[10px] font-medium dark:fill-[#9BB7A6]"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Operations Trend */}
      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-5">
          <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
            Operations Trend
          </h3>
          <p className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            Year-to-date activity for {trendYear}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(180px,0.8fr)_minmax(0,2fr)]">
          <div>
            <div className="mb-3 flex h-4 items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#C8A96A]" />
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#5E7366] dark:text-[#9BB7A6]">
                Revenue Generated / Month
              </h4>
            </div>
            <div className="grid h-[240px] grid-rows-12 divide-y divide-[#EEF2EE] rounded-xl border border-[#E6EBE6] bg-[#FAFBF9] px-3 dark:divide-[#283D32] dark:border-[#283D32] dark:bg-[#111B16]">
              {populationTrend.map((month) => (
                <div key={month.key} className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-[#5E7366] dark:text-[#9BB7A6]">{month.label}</span>
                  <span className="font-semibold text-[#1D2D24] dark:text-white">
                    ${month.revenue.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <div className="mb-3 flex h-4 flex-wrap items-center gap-3 text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2F4F3E] dark:bg-[#6A997E]" />
                Care Seekers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7B61A8]" />
                Referral Sources
              </span>
            </div>
            <svg viewBox={`0 0 ${operationsChartW} ${chartH}`} className="h-[220px] w-full overflow-visible">
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={operationsPadX}
                  x2={operationsChartW - operationsPadX}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="3 3"
                  className="text-[#DCE3DC] dark:text-[#283D32]"
                />
              );
            })}

            {populationTrend.map((month, idx) => {
              const groupWidth = operationsPlotW / populationTrend.length;
              const centerX = operationsPadX + groupWidth * idx + groupWidth / 2;
              const barWidth = Math.min(6, groupWidth / 4);
              const seekerHeight = (month.careSeekers / operationsCountMax) * plotH;
              const sourceHeight = (month.referralSources / operationsCountMax) * plotH;
              const baseline = padTop + plotH;
              return (
                <g key={month.key}>
                  <rect x={centerX - barWidth * 1.5} y={baseline - seekerHeight} width={barWidth} height={seekerHeight} rx="1" className="fill-[#2F4F3E] dark:fill-[#6A997E]">
                    <title>{`${month.label}: ${month.careSeekers} care seekers`}</title>
                  </rect>
                  <rect x={centerX + barWidth / 2} y={baseline - sourceHeight} width={barWidth} height={sourceHeight} rx="1" className="fill-[#7B61A8]">
                    <title>{`${month.label}: ${month.referralSources} referral sources`}</title>
                  </rect>
                </g>
              );
            })}
          </svg>
          <div className="mt-1 grid h-5 grid-cols-12 pl-2 pr-2 text-center text-[10px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">
            {populationTrend.map((month) => (
              <span key={month.key}>{month.label}</span>
            ))}
          </div>
          </div>
        </div>
      </div>

      {/* Row 4: Active Network (2 clickable tabs) + Source Origin */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Active Network */}
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
              Active Network
            </h3>
            <div className="flex rounded-xl bg-[#F4F6F4] p-1 dark:bg-[#111B16]">
              <button
                type="button"
                onClick={() => setNetworkTab('seekers')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  networkTab === 'seekers'
                    ? 'bg-[#2F4F3E] text-white'
                    : 'text-[#5E7366] hover:text-[#1D2D24] dark:text-[#9BB7A6] dark:hover:text-white'
                }`}
              >
                Care Seekers
              </button>
              <button
                type="button"
                onClick={() => setNetworkTab('references')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  networkTab === 'references'
                    ? 'bg-[#2F4F3E] text-white'
                    : 'text-[#5E7366] hover:text-[#1D2D24] dark:text-[#9BB7A6] dark:hover:text-white'
                }`}
              >
                References
              </button>
            </div>
          </div>

          {networkTab === 'seekers' ? (
            activeSeekers.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">
                No active care seekers yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
                {activeSeekers.slice(0, 6).map((lead) => (
                  <div key={lead.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">
                        {lead.seniorName}
                      </p>
                      <p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">
                        {lead.familyContact} ({lead.relationship}) · {lead.urgency}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="inline-block rounded-lg bg-[#E9EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
                        {lead.careLevel === 'In-Home Caretaker' ? 'Home Care' : lead.careLevel}
                      </span>
                      <p className="mt-0.5 text-[11px] text-[#768A7E]">{lead.stage}</p>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : activeReferences.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">
              No active references yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {activeReferences.slice(0, 6).map((src) => (
                <div key={src.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">
                      {src.contactName}
                    </p>
                    <p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">
                      {src.organization} · {src.category}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E9EFEA] px-3 py-1 text-xs font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#E7D3A3]">
                    {src.referralsYtd} refs
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Source Origin */}
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
              Source Origin
            </h3>
            <button
              type="button"
              onClick={() => setActivePage('sources-contacts')}
              className="text-xs font-semibold text-[#2F4F3E] hover:underline dark:text-[#C8A96A]"
            >
              View Sources
            </button>
          </div>
          {referralOrigins.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">
              No source origins recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {referralOrigins.slice(0, 6).map((src) => (
                <div key={src.origin} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">
                      {src.origin}
                    </p>
                    <p className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">{src.category}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#E9EFEA] px-3 py-1 text-xs font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#E7D3A3]">
                    {src.count} {src.count === 1 ? 'referral' : 'referrals'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Alerts and Reminders */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Alerts Card */}
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#C8A96A]" />
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
              Alerts
            </h3>
          </div>
          <span className="rounded-full bg-[#E9EFEA] px-2.5 py-0.5 text-xs font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#E7D3A3]">
            {alerts.length} {alerts.length === 1 ? 'item' : 'items'} needing attention
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#DCE3DC] p-6 text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">
            <CheckCircle2 className="h-4 w-4 text-[#2F4F3E] dark:text-[#6A997E]" />
            All clear — nothing needs immediate attention.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {alerts.slice(0, 6).map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => setActivePage(alert.page)}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#E6EBE6] bg-[#FAFBF9] p-3.5 text-left transition hover:border-[#2F4F3E]/40 dark:border-[#283D32] dark:bg-[#111B16] dark:hover:border-[#5A7D6A]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">
                    {alert.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">
                    {alert.detail}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    alert.severity === 'high'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                      : 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]'
                  }`}
                >
                  {alert.severity === 'high' ? 'Urgent' : 'Review'}
                </span>
              </button>
            ))}
          </div>
        )}
        </div>

        {/* Reminders Card */}
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#2F4F3E] dark:text-[#C8A96A]" />
              <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
                Reminders
              </h3>
            </div>
            <span className="rounded-full bg-[#E9EFEA] px-2.5 py-0.5 text-xs font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#E7D3A3]">
              {reminders.length} {reminders.length === 1 ? 'task' : 'tasks'} due soon
            </span>
          </div>

          {reminders.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#DCE3DC] p-6 text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">
              <CheckCircle2 className="h-4 w-4 text-[#2F4F3E] dark:text-[#6A997E]" />
              No tasks due in the next 7 days.
            </div>
          ) : (
            <div className="space-y-3">
              {reminders.slice(0, 6).map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setActivePage('tasks')}
                  className="flex w-full items-start justify-between gap-3 rounded-xl border border-[#E6EBE6] bg-[#FAFBF9] p-3.5 text-left transition hover:border-[#2F4F3E]/40 dark:border-[#283D32] dark:bg-[#111B16] dark:hover:border-[#5A7D6A]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">
                      {task.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">
                      {task.assignee} · {task.category}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      task.dueDate < todayKey
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                        : 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]'
                    }`}
                  >
                    {getReminderLabel(task.dueDate)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="hidden grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Activities</h3>
              <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Recent task activity</p>
            </div>
            <span className="rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
              {tasks.length} total
            </span>
          </div>
          {recentActivities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">No task activity yet.</p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {recentActivities.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{task.title}</p>
                    <p className="mt-0.5 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{task.assignee} · {task.category}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${task.status === 'Completed' ? 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'}`}>
                    {task.status === 'Todo' ? 'Pending' : task.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Upcoming Events</h3>
              <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Scheduled visits and consultations</p>
            </div>
            <span className="rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
              {upcomingEvents.length} upcoming
            </span>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">No upcoming events scheduled.</p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {upcomingEvents.map((event) => (
                <div key={event.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{event.title}</p>
                    <p className="mt-0.5 truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{event.seekerName} · {event.location}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs font-semibold text-[#2F4F3E] dark:text-[#E7D3A3]">{event.date}</p>
                    <p className="mt-0.5 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{event.time}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="hidden grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Activities</h3>
              <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Recent task activity</p>
            </div>
            <span className="rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{tasks.length} total</span>
          </div>
          {recentActivities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">No task activity yet.</p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {recentActivities.map((task) => (
                <div key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{task.title}</p><p className="mt-0.5 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{task.assignee} · {task.category}</p></div>
                  <span className="shrink-0 rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{task.status === 'Todo' ? 'Pending' : task.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between">
            <div><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Upcoming Events</h3><p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Scheduled visits and consultations</p></div>
            <span className="rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{upcomingEvents.length} upcoming</span>
          </div>
          {upcomingEvents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] p-6 text-center text-xs text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]">No upcoming events scheduled.</p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {upcomingEvents.map((event) => (
                <div key={event.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{event.title}</p><p className="mt-0.5 truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{event.seekerName} · {event.location}</p></div><div className="shrink-0 text-right"><p className="text-xs font-semibold text-[#2F4F3E] dark:text-[#E7D3A3]">{event.date}</p><p className="mt-0.5 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{event.time}</p></div></div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="hidden rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Milestones and Projects</h3>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Progress across task categories</p>
          </div>
          <span className="text-xs font-semibold text-[#5E7366] dark:text-[#9BB7A6]">{tasks.length} tasks tracked</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {projectMilestones.map((project) => (
            <div key={project.category} className="rounded-xl border border-[#E6EBE6] bg-[#FAFBF9] p-3.5 dark:border-[#283D32] dark:bg-[#111B16]">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-[#1D2D24] dark:text-white">{project.category}</p>
                <span className="text-[11px] font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">{project.progress}%</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E9EFEA] dark:bg-[#21342A]">
                <div className="h-full rounded-full bg-[#2F4F3E] transition-all dark:bg-[#C8A96A]" style={{ width: `${project.progress}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{project.completed} of {project.total} completed</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

type CampaignChannel = NonNullable<CampaignItem['channel']>;

const campaignChannels: { id: CampaignChannel; label: string; description: string }[] = [
  { id: 'facebook', label: 'Facebook', description: 'Organic posts and community updates' },
  { id: 'meta-ads', label: 'Meta Ads', description: 'Paid Facebook and Instagram campaigns' },
  { id: 'instagram', label: 'Instagram', description: 'Feed, story, and reel content' },
  { id: 'google-ads', label: 'Google Ads', description: 'Search ads and keyword campaigns' },
  { id: 'sms', label: 'SMS', description: 'Short text updates and reminders' },
  { id: 'email', label: 'Email', description: 'Newsletters and outreach sequences' },
];

const campaignFields: Record<CampaignChannel, { key: string; label: string; placeholder: string; multiline?: boolean }[]> = {
  facebook: [
    { key: 'caption', label: 'Post copy', placeholder: 'Write the Facebook post...' , multiline: true },
    { key: 'mediaUrl', label: 'Media URL', placeholder: 'https://...' },
    { key: 'callToAction', label: 'Call to action', placeholder: 'Book a care consultation' },
  ],
  'meta-ads': [
    { key: 'primaryText', label: 'Primary text', placeholder: 'Ad copy shown above the creative...', multiline: true },
    { key: 'headline', label: 'Headline', placeholder: 'Find the right care with confidence' },
    { key: 'description', label: 'Description', placeholder: 'Supporting ad description...', multiline: true },
    { key: 'destinationUrl', label: 'Destination URL', placeholder: 'https://...' },
    { key: 'dailyBudget', label: 'Daily budget (USD)', placeholder: '50' },
  ],
  instagram: [
    { key: 'caption', label: 'Caption', placeholder: 'Write the Instagram caption...', multiline: true },
    { key: 'mediaUrl', label: 'Image or reel URL', placeholder: 'https://...' },
    { key: 'hashtags', label: 'Hashtags', placeholder: '#eldercare #caregiving' },
  ],
  'google-ads': [
    { key: 'headlines', label: 'Headlines', placeholder: 'Up to 15 headlines, separated by commas', multiline: true },
    { key: 'descriptions', label: 'Descriptions', placeholder: 'Ad descriptions...', multiline: true },
    { key: 'finalUrl', label: 'Final URL', placeholder: 'https://...' },
    { key: 'keywords', label: 'Keywords', placeholder: 'senior care, assisted living, memory care' },
  ],
  sms: [
    { key: 'message', label: 'SMS message', placeholder: 'Keep your message concise...', multiline: true },
    { key: 'senderId', label: 'Sender name', placeholder: 'Assistify Care' },
    { key: 'optOutText', label: 'Opt-out text', placeholder: 'Reply STOP to unsubscribe' },
  ],
  email: [
    { key: 'subject', label: 'Subject line', placeholder: 'Email subject line' },
    { key: 'preheader', label: 'Preheader text', placeholder: 'Short preview text' },
    { key: 'body', label: 'Email body', placeholder: 'Write the email message...', multiline: true },
    { key: 'fromName', label: 'From name', placeholder: 'Assistify Care Team' },
  ],
};

export const CampaignsPage: React.FC = () => {
  const { campaigns, addCampaign, launchCampaign } = useCrm();
  const [channel, setChannel] = useState<CampaignChannel>('facebook');
  const [name, setName] = useState('');
  const [audience, setAudience] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  const currentChannel = campaignChannels.find((item) => item.id === channel) || campaignChannels[0];
  const channelCampaigns = campaigns.filter((campaign) => (campaign.channel || 'email') === channel);
  const setField = (key: string, value: string) => setFields((current) => ({ ...current, [key]: value }));

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const primaryContent = fields.subject || fields.headline || fields.caption || fields.message || fields.primaryText || fields.headlines || '';
    if (!name.trim() || !primaryContent.trim()) return;
    addCampaign({
      channel,
      name: name.trim(),
      audience: audience.trim() || 'All active contacts',
      status: 'Draft',
      subject: fields.subject || fields.headline || currentChannel.label,
      body: fields.body || primaryContent,
      formatData: fields,
    });
    setName('');
    setAudience('');
    setFields({});
  };

  const handleDispatch = async (campaign: CampaignItem) => {
    if (channel === 'email') {
      await sendEmailViaResend({ to: 'partners@assistify.care', subject: campaign.subject, body: campaign.body, category: 'campaign' });
    }
    launchCampaign(campaign.id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Campaigns</h2>
        <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Create channel-ready campaigns from one workspace.</p>
      </div>
      <div className="grid gap-2 rounded-2xl border border-[#DCE3DC] bg-white p-2 dark:border-[#283D32] dark:bg-[#18261F] sm:grid-cols-3 lg:grid-cols-6">
        {campaignChannels.map((item) => <button key={item.id} type="button" onClick={() => { setChannel(item.id); setFields({}); }} className={`rounded-xl px-3 py-3 text-left transition ${channel === item.id ? 'bg-[#2F4F3E] text-white' : 'text-[#344D40] hover:bg-[#E9EFEA] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]'}`}><p className="text-sm font-bold">{item.label}</p><p className={`mt-1 text-[10px] ${channel === item.id ? 'text-white/75' : 'text-[#768A7E]'}`}>{item.description}</p></button>)}
      </div>
      <form onSubmit={handleCreate} className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-5 flex items-center gap-2"><Megaphone className="h-4 w-4 text-[#2F4F3E]" /><div><h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Create {currentChannel.label} campaign</h3><p className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">Use the content format required for this channel.</p></div></div>
        <div className="grid gap-3 md:grid-cols-2"><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaign name" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Target audience" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />{campaignFields[channel].map((field) => field.multiline ? <textarea key={field.key} required={field.key === 'body' || field.key === 'message' || field.key === 'caption' || field.key === 'primaryText'} rows={3} value={fields[field.key] || ''} onChange={(e) => setField(field.key, e.target.value)} placeholder={field.placeholder} className="md:col-span-2 rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /> : <input key={field.key} required={field.key === 'subject' || field.key === 'headline' || field.key === 'message'} value={fields[field.key] || ''} onChange={(e) => setField(field.key, e.target.value)} placeholder={field.label} aria-label={field.label} className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />)}</div>
        <div className="mt-4 flex justify-end"><button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#253F31]"><Plus className="h-4 w-4" /> Save draft</button></div>
      </form>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {channelCampaigns.map((campaign) => <div key={campaign.id} className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]"><div><div className="flex items-center justify-between"><span className="rounded-full bg-[#E9EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{campaign.status}</span><span className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">{campaign.sentCount} sent</span></div><h4 className="mt-3 font-display text-base font-bold text-[#1D2D24] dark:text-white">{campaign.name}</h4><p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{campaign.audience}</p><p className="mt-2 rounded-lg bg-[#FAFBF9] p-2.5 text-xs text-[#4D6256] dark:bg-[#111B16] dark:text-[#C8DBD0]"><strong>{channel === 'email' ? 'Subject' : 'Content'}:</strong> {campaign.subject}</p></div><div className="mt-4 flex items-center justify-between border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]"><div className="flex items-center gap-3 text-xs text-[#5E7366] dark:text-[#9BB7A6]"><span>{campaign.openRate}% open</span><span>{campaign.replyRate}% reply</span></div>{campaign.status !== 'Active' && campaign.status !== 'Completed' && <button type="button" onClick={() => handleDispatch(campaign)} className="rounded-lg bg-[#2F4F3E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#253F31]">{channel === 'email' ? 'Send email' : 'Launch campaign'}</button>}</div></div>)}
        {channelCampaigns.length === 0 && <div className="rounded-2xl border border-dashed border-[#DCE3DC] p-8 text-center text-sm text-[#768A7E] dark:border-[#283D32] md:col-span-2 xl:col-span-3">No {currentChannel.label} campaigns yet. Create the first draft above.</div>}
      </div>
    </div>
  );
};

export const TasksPage: React.FC = () => {
  const { tasks, leads, schedules, addTask, removeTask, toggleTaskStatus, globalSearch } = useCrm();
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Completed'>('Pending');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<CrmTask['priority']>('Medium');
  const [category, setCategory] = useState<CrmTask['category']>('Follow-Up');
  const [assignee, setAssignee] = useState('Maya Lin');
  const [relatedSeeker, setRelatedSeeker] = useState('');
  const [valueUsd, setValueUsd] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      priority,
      category,
      status: 'Todo',
      dueDate,
      assignee,
      relatedSeeker: relatedSeeker || undefined,
      valueUsd: valueUsd ? Number(valueUsd) : undefined,
    });
    setTitle('');
    setRelatedSeeker('');
    setValueUsd('');
    setDueDate(new Date().toISOString().slice(0, 10));
    setIsAddTaskOpen(false);
  };

  const allTasksCount = tasks.length;
  const completedTasksCount = tasks.filter((task) => task.status === 'Completed').length;
  const pendingTasksCount = allTasksCount - completedTasksCount;
  const completionRate = allTasksCount
    ? Math.round((completedTasksCount / allTasksCount) * 100)
    : 0;

  const visible = tasks.filter((t) => {
    const matchesStatus =
      filter === 'All' || (filter === 'Completed' ? t.status === 'Completed' : t.status !== 'Completed');
    const matchesSearch =
      !globalSearch ||
      t.title.toLowerCase().includes(globalSearch.toLowerCase()) ||
      t.assignee.toLowerCase().includes(globalSearch.toLowerCase());
    return matchesStatus && matchesSearch;
  });
  const upcomingEvents = schedules
    .filter((event) => event.status !== 'Completed')
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
    .slice(0, 5);
  const recentActivities = tasks.slice(0, 5);
  const projectMilestones = (['Follow-Up', 'Assessment', 'Facility Tour', 'Paperwork', 'Caregiver Match'] as const).map(
    (category) => {
      const categoryTasks = tasks.filter((task) => task.category === category);
      const completed = categoryTasks.filter((task) => task.status === 'Completed').length;
      return {
        category,
        total: categoryTasks.length,
        completed,
        progress: categoryTasks.length ? Math.round((completed / categoryTasks.length) * 100) : 0,
      };
    }
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'All Tasks', value: allTasksCount, detail: 'Across internal operations' },
          { label: 'Pending', value: pendingTasksCount, detail: 'Todo or in progress' },
          { label: 'Completed', value: completedTasksCount, detail: 'Finished tasks' },
          { label: 'Completion Rate', value: `${completionRate}%`, detail: 'Of all tasks' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]"
          >
            <p className="text-xs font-medium text-[#5E7366] dark:text-[#9BB7A6]">{card.label}</p>
            <p className="font-display mt-2 text-2xl font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">
              {card.value}
            </p>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{card.detail}</p>
          </div>
        ))}
      </div>

      {isAddTaskOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/60 p-4 backdrop-blur-sm">
          <form
        onSubmit={handleAdd}
        className="relative grid w-full max-w-2xl gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F] sm:grid-cols-2"
      >
        <div className="flex items-center justify-between sm:col-span-2">
          <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Add Task</h3>
          <button type="button" onClick={() => setIsAddTaskOpen(false)} className="text-xs font-semibold text-[#5E7366] hover:text-[#2F4F3E] dark:text-[#9BB7A6] dark:hover:text-white">
            Cancel
          </button>
        </div>
        <div className="min-w-[220px] flex-1">
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            New Ops Task
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Confirm memory care tour with Cedar Grove..."
            className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#2F4F3E] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Seeker
          </label>
          <select
            value={relatedSeeker}
            onChange={(e) => setRelatedSeeker(e.target.value)}
            className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          >
            <option value="">No seeker linked</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.seniorName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Value (USD)
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={valueUsd}
            onChange={(e) => setValueUsd(e.target.value)}
            placeholder="e.g., 5000"
            className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#2F4F3E] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            required
            className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm focus:border-[#2F4F3E] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CrmTask['category'])}
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          >
            <option>Follow-Up</option>
            <option>Assessment</option>
            <option>Facility Tour</option>
            <option>Paperwork</option>
            <option>Caregiver Match</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Priority
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as CrmTask['priority'])}
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          >
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#5E7366]">
            Assignee
          </label>
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          >
            <option>Maya Lin</option>
            <option>Jordan Reyes</option>
            <option>Liam O’Connor</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#253F31]"
        >
          <Plus className="h-4 w-4" /> Add Task
        </button>
          </form>
        </div>
      )}

      <div className="hidden flex-wrap gap-2">
        {(['All', 'Todo', 'In Progress', 'Completed'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st === 'Completed' ? 'Completed' : st === 'All' ? 'All' : 'Pending')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === st
                ? 'bg-[#2F4F3E] text-white'
                : 'border border-[#DCE3DC] bg-white text-[#4D6256] hover:bg-[#E9EFEA]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="hidden divide-y divide-[#EEF2EE] rounded-2xl border border-[#DCE3DC] bg-white">
        {visible.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <button
              type="button"
              onClick={() => toggleTaskStatus(t.id)}
              className="flex items-center gap-3 text-left"
              title="Click to cycle status"
            >
              {t.status === 'Completed' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#2F4F3E]" />
              ) : t.status === 'In Progress' ? (
                <Clock className="h-5 w-5 shrink-0 text-[#C8A96A]" />
              ) : (
                <Circle className="h-5 w-5 shrink-0 text-[#9BB0A0]" />
              )}
              <div>
                <p
                  className={`text-sm font-medium ${
                    t.status === 'Completed' ? 'text-[#768A7E] line-through' : 'text-[#1D2D24]'
                  }`}
                >
                  {t.title}
                </p>
                <p className="text-xs text-[#5E7366]">
                  {t.category} · {t.assignee} · Due {t.dueDate}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  t.priority === 'High'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-[#E9EFEA] text-[#2F4F3E]'
                }`}
              >
                {t.priority}
              </span>
              <span className="rounded-lg bg-[#F4F6F4] px-2.5 py-1 text-[11px] font-medium text-[#4D6256]">
                {t.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="flex items-center justify-between gap-4 border-b border-[#E6EBE6] px-5 py-4 dark:border-[#283D32]">
          <div>
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">My Tasks</h3>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Review, prioritize, and update your operations workload.</p>
          </div>
          <button type="button" onClick={() => setIsAddTaskOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#253F31]">
            <Plus className="h-4 w-4" /> Add Task
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-[#F4F6F4] text-[10px] font-bold uppercase tracking-wide text-[#5E7366] dark:bg-[#111B16] dark:text-[#9BB7A6]">
              <tr>
                <th className="px-5 py-3">Task Title</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Value (USD)</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Assignee</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {visible.map((task) => {
                const customer = leads.find((lead) => lead.id === task.relatedSeeker || lead.seniorName === task.relatedSeeker);
                return (
                  <tr key={task.id} className="text-[#1D2D24] dark:text-[#E9F0EB]">
                    <td className="px-5 py-4"><button type="button" onClick={() => toggleTaskStatus(task.id)} title="Click to cycle status" className="flex items-center gap-2 text-left">{task.status === 'Completed' ? <CheckCircle2 className="h-4 w-4 text-[#2F4F3E]" /> : task.status === 'In Progress' ? <Clock className="h-4 w-4 text-[#C8A96A]" /> : <Circle className="h-4 w-4 text-[#9BB0A0]" />}<span className={task.status === 'Completed' ? 'text-[#768A7E] line-through' : 'font-medium'}>{task.title}</span></button></td>
                    <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 font-semibold ${task.priority === 'High' ? 'bg-amber-100 text-amber-800' : task.priority === 'Medium' ? 'bg-[#E9EFEA] text-[#2F4F3E]' : 'bg-[#F4F6F4] text-[#5E7366]'}`}>{task.priority}</span></td>
                    <td className="whitespace-nowrap px-4 py-4 text-[#5E7366] dark:text-[#9BB7A6]">{task.dueDate}</td>
                    <td className="whitespace-nowrap px-4 py-4 font-semibold">
                      {task.valueUsd !== undefined
                        ? `$${task.valueUsd.toLocaleString()}`
                        : customer
                          ? `$${customer.monthlyBudget.toLocaleString()}`
                          : '—'}
                    </td>
                    <td className="px-4 py-4">{customer?.seniorName || '—'}</td><td className="px-4 py-4">{task.assignee}</td><td className="px-4 py-4 text-[#5E7366] dark:text-[#9BB7A6]">{task.category}</td>
                    <td className="px-4 py-4"><button type="button" onClick={() => { if (window.confirm(`Remove task "${task.title}"?`)) removeTask(task.id); }} className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/30">Remove</button></td>
                  </tr>
                );
              })}
              {visible.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-[#5E7366] dark:text-[#9BB7A6]">No {filter.toLowerCase()} tasks found.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#E6EBE6] px-5 py-3 dark:border-[#283D32]">
          <label htmlFor="task-status-filter" className="text-xs font-semibold text-[#5E7366] dark:text-[#9BB7A6]">Show:</label>
          <select id="task-status-filter" value={filter === 'All' ? 'Pending' : filter} onChange={(e) => setFilter(e.target.value as 'Pending' | 'Completed')} className="rounded-lg border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-1.5 text-xs font-semibold text-[#2F4F3E] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#C8DBD0]">
            <option value="Pending">Pending</option><option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Activities</h3>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Recent task activity</p>
          <div className="mt-4 divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
            {recentActivities.length === 0 ? <p className="py-6 text-center text-xs text-[#5E7366] dark:text-[#9BB7A6]">No task activity yet.</p> : recentActivities.map((task) => (
              <div key={task.id} className="flex items-center justify-between gap-3 py-3"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{task.title}</p><span className="shrink-0 text-[10px] font-bold text-[#5E7366] dark:text-[#9BB7A6]">{task.status === 'Todo' ? 'Pending' : task.status}</span></div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Upcoming Events</h3>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Scheduled visits and consultations</p>
          <div className="mt-4 divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
            {upcomingEvents.length === 0 ? <p className="py-6 text-center text-xs text-[#5E7366] dark:text-[#9BB7A6]">No upcoming events scheduled.</p> : upcomingEvents.map((event) => (
              <div key={event.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{event.title}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{event.seekerName} · {event.location}</p></div><span className="shrink-0 text-right text-xs font-semibold text-[#2F4F3E] dark:text-[#E7D3A3]">{event.date}<br />{event.time}</span></div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Milestones and Projects</h3>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Progress across task categories</p>
          </div>
          <span className="text-xs font-semibold text-[#5E7366] dark:text-[#9BB7A6]">{tasks.length} tasks tracked</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {projectMilestones.map((project) => (
            <div key={project.category} className="rounded-xl border border-[#E6EBE6] bg-[#FAFBF9] p-3.5 dark:border-[#283D32] dark:bg-[#111B16]">
              <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-[#1D2D24] dark:text-white">{project.category}</p><span className="text-[11px] font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">{project.progress}%</span></div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E9EFEA] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#2F4F3E] transition-all dark:bg-[#C8A96A]" style={{ width: `${project.progress}%` }} /></div>
              <p className="mt-2 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{project.completed} of {project.total} completed</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface TeamChatGroup {
  id: string;
  name: string;
  memberIds: string[];
}

export const TeamChatsPage: React.FC = () => {
  const { teamMessages, sendTeamMessage, reactToTeamMessage, members, user } = useCrm();
  const [groups, setGroups] = useState<TeamChatGroup[]>([]);
  const [activeChannel, setActiveChannel] = useState('');
  const [draft, setDraft] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [attachment, setAttachment] = useState<{ kind: 'image' | 'file' | 'gif' | 'link'; name: string; url: string } | undefined>();
  const [linkUrl, setLinkUrl] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [showGifInput, setShowGifInput] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [expandedReactionMessageId, setExpandedReactionMessageId] = useState<string | null>(null);

  const people = user && !members.some((member) => member.email === user.email)
    ? [{ id: `user-${user.id}`, fullName: user.fullName, email: user.email, role: user.role }, ...members]
    : members;
  const activeGroup = groups.find((group) => group.id === activeChannel);
  const activePerson = activeChannel.startsWith('dm:')
    ? people.find((person) => `dm:${person.id}` === activeChannel)
    : undefined;
  const activeTitle = activeGroup?.name || activePerson?.fullName || 'Select a conversation';
  const messages = teamMessages.filter((message) => message.channel === activeChannel);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if ((!draft.trim() && !attachment) || !activeChannel) return;
    const mentions = draft.match(/@[\w-]+/g) || [];
    sendTeamMessage(activeChannel, draft.trim(), { attachment, mentions });
    setDraft('');
    setAttachment(undefined);
    setShowLinkInput(false);
    setShowGifInput(false);
  };

  const addMention = (mention: string) => {
    setDraft((current) => `${current}${current && !current.endsWith(' ') ? ' ' : ''}@${mention} `);
    setShowMentions(false);
  };

  const renderMessageContent = (content: string) => content.split(/(https?:\/\/[^\s]+)/g).map((part, index) => part.match(/^https?:\/\//)
    ? <a key={`${part}-${index}`} href={part} target="_blank" rel="noreferrer" className="underline decoration-white/60 underline-offset-2">{part}</a>
    : <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGroupId) {
      setGroups((previous) => previous.map((group) => group.id === editingGroupId ? { ...group, memberIds: selectedMembers } : group));
      setEditingGroupId(null);
      setSelectedMembers([]);
      setIsCreatingGroup(false);
      return;
    }
    if (!groupName.trim()) return;
    const id = `group:${Date.now()}`;
    setGroups((previous) => [...previous, { id, name: groupName.trim(), memberIds: selectedMembers }]);
    setActiveChannel(id);
    setGroupName('');
    setSelectedMembers([]);
    setIsCreatingGroup(false);
  };

  const openCreateGroup = () => {
    setEditingGroupId(null);
    setGroupName('');
    setSelectedMembers([]);
    setIsCreatingGroup(true);
  };

  const openAddMembers = () => {
    if (!activeGroup) return;
    setEditingGroupId(activeGroup.id);
    setSelectedMembers(activeGroup.memberIds);
    setIsCreatingGroup(true);
  };

  return (
    <div className="flex h-[calc(100vh-128px)] min-h-[560px] overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-sm dark:border-[#283D32] dark:bg-[#18261F]">
      <aside className="hidden w-72 shrink-0 border-r border-[#E6EBE6] bg-[#FAFBF9] dark:border-[#283D32] dark:bg-[#111B16] md:flex md:flex-col">
        <div className="flex items-center justify-between border-b border-[#E6EBE6] px-4 py-4 dark:border-[#283D32]">
          <div><h2 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Messages</h2><p className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Team conversations</p></div>
          <button type="button" onClick={openCreateGroup} title="Create group chat" className="rounded-lg bg-[#2F4F3E] p-2 text-white hover:bg-[#253F31]"><Plus className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-[#768A7E]">Group chats</p>
          <div className="space-y-1">
            {groups.map((group) => (
              <button key={group.id} type="button" onClick={() => setActiveChannel(group.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeChannel === group.id ? 'bg-[#2F4F3E] text-white' : 'text-[#344D40] hover:bg-[#E9EFEA] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]'}`}>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#DCE8DF] text-[#2F4F3E] dark:bg-[#2F4F3E] dark:text-[#E7D3A3]"><Users className="h-4 w-4" /></div><span className="truncate font-medium">{group.name}</span>
              </button>
            ))}
          </div>
          <p className="mb-2 mt-6 px-2 text-[10px] font-bold uppercase tracking-wider text-[#768A7E]">Private messages</p>
          <div className="space-y-1">
            {people.filter((person) => person.email !== user?.email).map((person) => {
              const channel = `dm:${person.id}`;
              return <button key={channel} type="button" onClick={() => setActiveChannel(channel)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeChannel === channel ? 'bg-[#2F4F3E] text-white' : 'text-[#344D40] hover:bg-[#E9EFEA] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]'}`}><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#C8A96A] text-xs font-bold text-[#233B2E]">{person.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><div className="min-w-0"><p className="truncate font-medium">{person.fullName}</p><p className="truncate text-[10px] opacity-70">{person.role}</p></div></button>;
            })}
          </div>
        </div>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col">
        {!activeChannel ? (
          <div className="flex flex-1 items-center justify-center bg-[#F8FAF8] p-6 text-center dark:bg-[#0F1914]">
            <div>
              <MessageCircle className="mx-auto mb-3 h-10 w-10 text-[#B4C7BC]" />
              <h3 className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">Start a conversation</h3>
              <p className="mt-1 text-sm text-[#768A7E]">Choose a private message or create a new group chat.</p>
              <button type="button" onClick={openCreateGroup} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#253F31]"><Plus className="h-4 w-4" /> New group chat</button>
            </div>
          </div>
        ) : (
          <>
        <header className="flex items-center justify-between border-b border-[#E6EBE6] px-4 py-3.5 dark:border-[#283D32] sm:px-5">
          <div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#2F4F3E] dark:text-[#E7D3A3]">{activePerson ? <MessageCircle className="h-4 w-4" /> : <Users className="h-4 w-4" />}</div><div className="min-w-0"><h3 className="truncate font-display text-base font-bold text-[#1D2D24] dark:text-white">{activeTitle}</h3><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{activePerson ? 'Private conversation' : activeGroup ? `${activeGroup.memberIds.length} members` : 'Team conversation'}</p></div></div>
          <div className="flex items-center gap-2">
            {activeGroup && <button type="button" onClick={openAddMembers} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DC] px-3 py-1.5 text-xs font-semibold text-[#2F4F3E] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"><Users className="h-3.5 w-3.5" /><span className="hidden sm:inline">Add members</span></button>}
            {!activeGroup && <button type="button" onClick={openCreateGroup} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DC] px-3 py-1.5 text-xs font-semibold text-[#2F4F3E] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"><Plus className="h-3.5 w-3.5" /><span className="hidden sm:inline">New group</span></button>}
          </div>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#F8FAF8] p-4 dark:bg-[#0F1914] sm:p-6">
          {messages.length === 0 ? <div className="flex h-full items-center justify-center text-center text-sm text-[#768A7E]"><div><MessageCircle className="mx-auto mb-2 h-8 w-8 text-[#B4C7BC]" /><p>{activeChannel ? 'No messages yet.' : 'Select a private conversation or create a group chat.'}</p><p className="mt-1 text-xs">{activeChannel ? 'Start the conversation below.' : 'Your conversations will appear here.'}</p></div></div> : messages.map((message) => { const mine = message.authorName === user?.fullName; return <div key={message.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[78%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}><span className="mb-1 px-1 text-[10px] text-[#768A7E]">{mine ? 'You' : message.authorName} · {message.timestamp}</span><div className={`rounded-2xl px-4 py-2.5 text-sm ${mine ? 'rounded-br-sm bg-[#2F4F3E] text-white' : 'rounded-bl-sm bg-white text-[#1D2D24] shadow-sm dark:bg-[#18261F] dark:text-[#E9F0EB]'}`}><div className="whitespace-pre-wrap">{renderMessageContent(message.content)}</div>{message.attachment && <a href={message.attachment.url} target="_blank" rel="noreferrer" className="mt-2 block rounded-lg bg-black/10 p-2 text-xs font-semibold underline">{message.attachment.kind === 'image' || message.attachment.kind === 'gif' ? <img src={message.attachment.url} alt={message.attachment.name} className="mb-1 max-h-48 rounded-md object-contain" /> : <span className="inline-flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" />{message.attachment.name}</span>}</a>}</div><div className="relative mt-1 flex gap-1"><button type="button" onClick={() => setExpandedReactionMessageId((current) => current === message.id ? null : message.id)} className="rounded-full border border-[#DCE3DC] bg-white px-2 py-0.5 text-[11px] text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F]">☺ React</button>{expandedReactionMessageId === message.id && <div className="absolute bottom-full left-0 mb-1 flex gap-1 rounded-full border border-[#DCE3DC] bg-white p-1 shadow-sm dark:border-[#283D32] dark:bg-[#18261F]">{['👍', '❤️', '😂'].map((emoji) => { const count = message.reactions?.[emoji]?.length || 0; return <button key={emoji} type="button" onClick={() => { reactToTeamMessage(message.id, emoji); setExpandedReactionMessageId(null); }} className="rounded-full px-2 py-0.5 text-[11px] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]">{emoji}{count ? ` ${count}` : ''}</button>; })}</div>}{Object.entries(message.reactions || {}).filter(([, reactors]) => reactors.length > 0).map(([emoji, reactors]) => <span key={emoji} className="rounded-full border border-[#DCE3DC] bg-white px-2 py-0.5 text-[11px] dark:border-[#283D32] dark:bg-[#18261F]">{emoji} {reactors.length}</span>)}</div></div></div>; })}
        </div>
        <form onSubmit={handleSend} className="border-t border-[#E6EBE6] p-3 dark:border-[#283D32] sm:p-4">{attachment && <div className="mb-2 flex items-center justify-between rounded-lg bg-[#E9EFEA] px-3 py-2 text-xs text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><span className="truncate">Attached: {attachment.name}</span><button type="button" onClick={() => setAttachment(undefined)} className="font-bold">×</button></div>}{(showLinkInput || showGifInput) && <div className="mb-2 flex gap-2"><input autoFocus value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder={showGifInput ? 'Paste GIF URL' : 'Paste URL'} className="min-w-0 flex-1 rounded-lg border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-xs focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:bg-[#111B16] dark:text-white" /><button type="button" onClick={() => { if (linkUrl.trim()) { setAttachment({ kind: showGifInput ? 'gif' : 'link', name: showGifInput ? 'GIF' : linkUrl.trim(), url: linkUrl.trim() }); setLinkUrl(''); setShowLinkInput(false); setShowGifInput(false); } }} className="rounded-lg bg-[#2F4F3E] px-3 text-xs font-semibold text-white">Attach</button></div>}{showMentions && <div className="mb-2 flex flex-wrap gap-1.5 rounded-lg border border-[#DCE3DC] bg-white p-2 dark:border-[#283D32] dark:bg-[#18261F]"><button type="button" onClick={() => addMention('everyone')} className="rounded-md bg-[#E9EFEA] px-2 py-1 text-xs font-semibold text-[#2F4F3E]">@everyone</button>{people.filter((person) => person.email !== user?.email).map((person) => <button key={person.id} type="button" onClick={() => addMention(person.fullName.replace(/\s+/g, '-'))} className="rounded-md bg-[#E9EFEA] px-2 py-1 text-xs text-[#2F4F3E]">@{person.fullName}</button>)}</div>}<div className="flex gap-2"><div className="flex items-center gap-1"><label title="Attach image" className="cursor-pointer rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><Image className="h-4 w-4" /><input type="file" accept="image/*" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) setAttachment({ kind: 'image', name: file.name, url: URL.createObjectURL(file) }); }} /></label><label title="Attach file" className="cursor-pointer rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><Paperclip className="h-4 w-4" /><input type="file" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) setAttachment({ kind: 'file', name: file.name, url: URL.createObjectURL(file) }); }} /></label><button type="button" title="Add URL" onClick={() => { setShowLinkInput((value) => !value); setShowGifInput(false); }} className="rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><Link className="h-4 w-4" /></button><button type="button" title="Add GIF" onClick={() => { setShowGifInput((value) => !value); setShowLinkInput(false); }} className="rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><span className="text-[10px] font-black">GIF</span></button><button type="button" title="Mention someone or everyone" onClick={() => setShowMentions((value) => !value)} className="rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><AtSign className="h-4 w-4" /></button><button type="button" title="Emoji" onClick={() => setDraft((value) => `${value} 😊`)} className="rounded-lg p-2 text-[#5E7366] hover:bg-[#E9EFEA]"><Smile className="h-4 w-4" /></button></div><input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} disabled={!activeChannel} placeholder={`Message ${activeTitle}...`} className="min-w-0 flex-1 rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-4 py-2.5 text-sm focus:border-[#2F4F3E] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><button type="submit" disabled={!activeChannel || (!draft.trim() && !attachment)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#253F31] disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-3.5 w-3.5" /><span className="hidden sm:inline">Send</span></button></div></form>
          </>
        )}
      </section>

      {isCreatingGroup && <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/60 p-4 backdrop-blur-sm"><form onSubmit={handleCreateGroup} className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-5 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]"><div className="mb-4 flex items-center justify-between"><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{editingGroupId ? 'Add members' : 'Create group chat'}</h3><button type="button" onClick={() => { setEditingGroupId(null); setIsCreatingGroup(false); }} className="rounded-lg p-1 text-[#768A7E] hover:bg-[#E9EFEA]"><X className="h-4 w-4" /></button></div>{!editingGroupId && <input required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Group name" className="mb-4 w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />}<p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#5E7366] dark:text-[#9BB7A6]">Add members</p><div className="max-h-52 space-y-1 overflow-y-auto">{people.filter((person) => person.email !== user?.email).map((person) => <label key={person.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]"><input type="checkbox" checked={selectedMembers.includes(person.id)} onChange={(e) => setSelectedMembers((current) => e.target.checked ? [...current, person.id] : current.filter((id) => id !== person.id))} className="accent-[#2F4F3E]" /><span className="text-sm text-[#1D2D24] dark:text-white">{person.fullName}</span><span className="ml-auto text-[10px] text-[#768A7E]">{person.role}</span></label>)}</div><button type="submit" className="mt-5 w-full rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#253F31]">{editingGroupId ? 'Save members' : 'Create group'}</button></form></div>}
    </div>
  );
};

export const LegacyTeamChatsPage: React.FC = () => {
  const { teamMessages, sendTeamMessage } = useCrm();
  const channels = ['#placements', '#field-ops', '#urgent-triage', '#caregiver-ops'];
  const [activeChannel, setActiveChannel] = useState('#placements');
  const [draft, setDraft] = useState('');

  const msgs = teamMessages.filter((m) => m.channel === activeChannel);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    sendTeamMessage(activeChannel, draft.trim());
    setDraft('');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 lg:col-span-3">
        <h3 className="font-display mb-3 text-xs font-bold uppercase tracking-wider text-[#5E7366]">
          Ops Channels
        </h3>
        <div className="space-y-1">
          {channels.map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setActiveChannel(ch)}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                activeChannel === ch
                  ? 'bg-[#2F4F3E] text-white'
                  : 'text-[#4D6256] hover:bg-[#E9EFEA]'
              }`}
            >
              <Hash className="h-4 w-4 opacity-75" />
              {ch.replace('#', '')}
            </button>
          ))}
        </div>
      </div>

      <div className="flex h-[520px] flex-col rounded-2xl border border-[#DCE3DC] bg-white lg:col-span-9">
        <div className="border-b border-[#E6EBE6] px-5 py-3.5">
          <h3 className="font-display text-base font-bold text-[#1D2D24]">{activeChannel}</h3>
          <p className="text-xs text-[#5E7366]">
            Live coordination for advisors, caretakers &amp; intake
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {msgs.length === 0 ? (
            <p className="text-sm text-[#768A7E]">No messages in {activeChannel} yet.</p>
          ) : (
            msgs.map((m) => (
              <div key={m.id} className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2F4F3E] text-xs font-bold text-white">
                  {m.authorName
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="rounded-2xl rounded-tl-xs bg-[#F4F6F4] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#1D2D24]">{m.authorName}</span>
                    <span className="text-[10px] font-medium text-[#5E7366]">{m.authorRole}</span>
                    <span className="text-[10px] text-[#768A7E]">{m.timestamp}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#1D2D24]">{m.content}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="flex gap-2 border-t border-[#E6EBE6] p-3.5">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Message ${activeChannel}...`}
            className="flex-1 rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3.5 py-2 text-sm focus:border-[#2F4F3E] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#253F31]"
          >
            <Send className="h-3.5 w-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
};

export const TrainingPage: React.FC = () => {
  const { training, addTrainingModule, advanceTraining } = useCrm();
  const [title, setTitle] = useState('');
  const [track, setTrack] = useState<
    'Placement Advisory' | 'Dementia & Memory Care' | 'Compliance & HIPAA' | 'Sales & Empathy'
  >('Placement Advisory');
  const [instructor, setInstructor] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTrainingModule({
      title: title.trim(),
      track,
      duration: '30 min',
      required: true,
      instructor: instructor.trim() || 'Operations Lead',
    });
    setTitle('');
    setInstructor('');
  };

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F] sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Training Module Title"
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white lg:col-span-2"
          required
        />
        <select
          value={track}
          onChange={(e) => setTrack(e.target.value as typeof track)}
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white"
        >
          <option>Placement Advisory</option>
          <option>Dementia &amp; Memory Care</option>
          <option>Compliance &amp; HIPAA</option>
          <option>Sales &amp; Empathy</option>
        </select>
        <input
          type="text"
          value={instructor}
          onChange={(e) => setInstructor(e.target.value)}
          placeholder="Instructor"
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#253F31]"
        >
          <Plus className="h-4 w-4" /> Add Module
        </button>
      </form>

      {training.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DCE3DC] bg-white p-10 text-center text-sm text-[#5E7366] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]">
          No training modules yet. Add your first onboarding or compliance course above.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {training.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#E9EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
                    {mod.track}
                  </span>
                  {mod.required && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      Required
                    </span>
                  )}
                </div>
                <h3 className="font-display mt-3 text-base font-bold text-[#1D2D24] dark:text-white">
                  {mod.title}
                </h3>
                <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
                  Instructor: {mod.instructor} · {mod.duration}
                </p>
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                  <span className="text-[#4D6256] dark:text-[#B4C7BC]">Completion</span>
                  <span className="font-bold text-[#2F4F3E] dark:text-[#E7D3A3]">
                    {mod.completion}%
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#E9EFEA] dark:bg-[#111B16]">
                  <div
                    className="h-full rounded-full bg-[#2F4F3E] transition-all"
                    style={{ width: `${mod.completion}%` }}
                  />
                </div>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={mod.completion >= 100}
                    onClick={() => advanceTraining(mod.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#253F31] disabled:bg-[#E9EFEA] disabled:text-[#5E7366] dark:disabled:bg-[#21342A]"
                  >
                    <Award className="h-3.5 w-3.5" />
                    {mod.completion >= 100 ? 'Certified' : 'Complete Next Lesson'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const LegacyCampaignsPage: React.FC = () => {
  const { campaigns, addCampaign, launchCampaign } = useCrm();
  const [name, setName] = useState('');
  const [audience, setAudience] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    addCampaign({
      name: name.trim(),
      audience: audience.trim() || 'All Active Referral Partners',
      status: 'Draft',
      subject: subject.trim(),
      body: body.trim() || 'Seasonal eldercare placement availability update.',
    });
    setName('');
    setAudience('');
    setSubject('');
    setBody('');
  };

  const handleDispatch = async (id: string, subj: string, content: string) => {
    await sendEmailViaResend({
      to: 'partners@assistify.care',
      subject: subj,
      body: content,
      category: 'campaign',
    });
    launchCampaign(id);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 md:grid-cols-2"
      >
        <div className="md:col-span-2 flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-[#2F4F3E]" />
          <h3 className="font-display text-sm font-bold text-[#1D2D24]">
            Create Resend Outreach Campaign
          </h3>
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Campaign Name (e.g., January Hospital Discharge Check-in)"
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          placeholder="Target Audience (e.g., Rehab Social Workers)"
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Email Subject Line"
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm md:col-span-2"
        />
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Email message body..."
          className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm md:col-span-2"
        />
        <div className="md:col-span-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#253F31]"
          >
            <Plus className="h-4 w-4" /> Save Draft
          </button>
        </div>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className="flex flex-col justify-between rounded-2xl border border-[#DCE3DC] bg-white p-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#E9EFEA] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F4F3E]">
                  {c.status}
                </span>
                <span className="text-xs text-[#5E7366]">{c.sentCount} sent</span>
              </div>
              <h4 className="font-display mt-3 text-base font-bold text-[#1D2D24]">{c.name}</h4>
              <p className="mt-1 text-xs text-[#5E7366]">{c.audience}</p>
              <p className="mt-2 rounded-lg bg-[#FAFBF9] p-2.5 text-xs text-[#4D6256]">
                <strong>Subject:</strong> {c.subject}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#EEF2EE] pt-3">
              <div className="flex items-center gap-3 text-xs text-[#5E7366]">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-[#2F4F3E]" />
                  {c.openRate}% open
                </span>
                <span>{c.replyRate}% reply</span>
              </div>
              {c.status !== 'Active' && c.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => handleDispatch(c.id, c.subject, c.body)}
                  className="rounded-lg bg-[#2F4F3E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#253F31]"
                >
                  Send via Resend
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
