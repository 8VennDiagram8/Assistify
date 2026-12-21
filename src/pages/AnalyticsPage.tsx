import React, { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  CalendarDays,
  ChartColumn,
  ChartLine,
  ChartPie,
  CheckCircle2,
  CircleDollarSign,
  Clock,
  FileText,
  Handshake,
  PhoneCall,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { CareLevel, LeadStage, UrgencyLevel } from '../types/crm';

const STAGES: LeadStage[] = [
  'New Inquiry',
  'Assessment',
  'Touring',
  'Placement Pending',
  'Placed',
  'Closed',
];
const CARE_LEVELS: CareLevel[] = [
  'Assisted Living',
  'Memory Care',
  'In-Home Caretaker',
  'Independent Living',
  'Skilled Nursing',
];
const URGENCIES: UrgencyLevel[] = ['Immediate', '30 Days', '60-90 Days', 'Planning'];
const CARE_COLORS = ['#2F4F3E', '#C8A96A', '#5A7D6A', '#5B8FA8', '#8A6FA8'];
const URGENCY_COLORS = ['#C0695B', '#C8A96A', '#5A7D6A', '#2F4F3E'];

const money = (value: number) => `$${value.toLocaleString()}`;
const pct = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

interface MonthPoint {
  label: string;
  inquiries: number;
  placements: number;
  referrals: number;
}
type TrendKey = 'inquiries' | 'placements' | 'referrals';

const TREND_SERIES: Array<{ key: TrendKey; label: string; color: string }> = [
  { key: 'inquiries', label: 'Inquiries', color: '#2F4F3E' },
  { key: 'placements', label: 'Placements', color: '#C8A96A' },
  { key: 'referrals', label: 'Referrals', color: '#5A7D6A' },
];

const Card: React.FC<{
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, icon: Icon, action, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        {Icon && (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
            <Icon className="h-4 w-4" />
          </span>
        )}
        <div>
          <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h3>
          {subtitle && <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
    {children}
  </div>
);

const KpiCard: React.FC<{
  icon: LucideIcon;
  label: string;
  value: string;
  caption: string;
}> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <TrendingUp className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-2xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const TrendChart: React.FC<{ data: MonthPoint[] }> = ({ data }) => {
  const W = 720;
  const H = 240;
  const left = 40;
  const right = 14;
  const top = 18;
  const bottom = 34;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = Math.max(1, ...data.flatMap((d) => TREND_SERIES.map((s) => d[s.key])));
  const x = (index: number) => left + (data.length > 1 ? (index / (data.length - 1)) * plotW : plotW / 2);
  const y = (value: number) => top + plotH - (value / max) * plotH;
  const points = (key: TrendKey) => data.map((d, i) => `${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');
  const area = data.length
    ? `M ${x(0).toFixed(1)} ${(top + plotH).toFixed(1)} L ${data.map((d, i) => `${x(i).toFixed(1)},${y(d.inquiries).toFixed(1)}`).join(' L ')} L ${x(data.length - 1).toFixed(1)} ${(top + plotH).toFixed(1)} Z`
    : '';

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" role="img" aria-label="Monthly inquiries, placements, and referrals trend">
        <defs>
          <linearGradient id="analytics-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2F4F3E" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#2F4F3E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const gy = top + plotH - tick * plotH;
          return (
            <g key={tick}>
              <line x1={left} y1={gy} x2={W - right} y2={gy} className="stroke-[#EEF2EE] dark:stroke-[#283D32]" strokeWidth={1} strokeDasharray={tick === 0 ? undefined : '4 4'} />
              <text x={left - 10} y={gy + 4} textAnchor="end" className="fill-[#9AAEA1] text-[10px]">{Math.round(max * tick)}</text>
            </g>
          );
        })}
        {data.map((d, i) => (
          <text key={d.label} x={x(i)} y={H - 10} textAnchor="middle" className="fill-[#9AAEA1] text-[10px]">{d.label}</text>
        ))}
        <path d={area} fill="url(#analytics-area)" />
        {TREND_SERIES.map((series) => (
          <g key={series.key}>
            <polyline points={points(series.key)} fill="none" stroke={series.color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            {data.map((d, i) => (
              <circle key={`${series.key}-${d.label}`} cx={x(i)} cy={y(d[series.key])} r={3.2} fill={series.color} className="stroke-white dark:stroke-[#18261F]" strokeWidth={1.5}>
                <title>{`${d.label}: ${series.label} ${d[series.key]}`}</title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        {TREND_SERIES.map((series) => (
          <span key={series.key} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: series.color }} /> {series.label}
          </span>
        ))}
      </div>
    </div>
  );
};

const DonutChart: React.FC<{ data: Array<{ label: string; value: number }>; total: number }> = ({ data, total }) => {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const segments = data
    .map((item, index) => ({ ...item, color: CARE_COLORS[index % CARE_COLORS.length] }))
    .filter((item) => item.value > 0);
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90" role="img" aria-label="Care level distribution">
          <circle cx={80} cy={80} r={radius} fill="none" strokeWidth={18} className="stroke-[#E9EFEA] dark:stroke-[#21342A]" />
          {segments.map((segment) => {
            const length = (segment.value / Math.max(1, total)) * circumference;
            const dash = `${length} ${circumference - length}`;
            const dashOffset = -offset;
            offset += length;
            return <circle key={segment.label} cx={80} cy={80} r={radius} fill="none" stroke={segment.color} strokeWidth={18} strokeDasharray={dash} strokeDashoffset={dashOffset} />;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-[#1D2D24] dark:text-white">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Seekers</span>
        </div>
      </div>
      <div className="min-w-[140px] flex-1 space-y-2">
        {data.map((item, index) => (
          <div key={item.label} className="flex items-center justify-between gap-3 text-[11px]">
            <span className="flex min-w-0 items-center gap-2 text-[#5E7366] dark:text-[#9BB7A6]">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CARE_COLORS[index % CARE_COLORS.length] }} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 font-bold text-[#1D2D24] dark:text-white">{item.value} <span className="font-normal text-[#9AAEA1]">({pct(item.value, total)}%)</span></span>
          </div>
        ))}
      </div>
    </div>
  );
};

const BarChart: React.FC<{
  data: Array<{ label: string; value: number; color?: string }>;
  format?: (value: number) => string;
}> = ({ data, format = (value) => String(value) }) => {
  const W = 440;
  const H = 210;
  const left = 12;
  const right = 8;
  const top = 22;
  const bottom = 34;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = Math.max(1, ...data.map((d) => d.value));
  const slot = plotW / Math.max(1, data.length);
  const barW = Math.min(44, slot * 0.55);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" role="img" aria-label="Bar chart">
      {[0, 0.5, 1].map((tick) => {
        const gy = top + plotH - tick * plotH;
        return <line key={tick} x1={left} y1={gy} x2={W - right} y2={gy} className="stroke-[#EEF2EE] dark:stroke-[#283D32]" strokeWidth={1} strokeDasharray={tick === 0 ? undefined : '4 4'} />;
      })}
      {data.map((item, index) => {
        const height = (item.value / max) * plotH;
        const bx = left + index * slot + (slot - barW) / 2;
        const by = top + plotH - height;
        return (
          <g key={item.label}>
            <rect x={bx} y={by} width={barW} height={Math.max(2, height)} rx={6} fill={item.color ?? '#2F4F3E'} opacity={0.9}>
              <title>{`${item.label}: ${format(item.value)}`}</title>
            </rect>
            <text x={bx + barW / 2} y={by - 6} textAnchor="middle" className="fill-[#4D6256] text-[10px] font-semibold dark:fill-[#B4C7BC]">{format(item.value)}</text>
            <text x={bx + barW / 2} y={H - 10} textAnchor="middle" className="fill-[#9AAEA1] text-[10px]">{item.label}</text>
          </g>
        );
      })}
    </svg>
  );
};

const Gauge: React.FC<{ value: number; label: string; caption: string }> = ({ value, label, caption }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex items-center gap-5">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 140 140" className="h-32 w-32 -rotate-90" role="img" aria-label={label}>
          <circle cx={70} cy={70} r={radius} fill="none" strokeWidth={12} className="stroke-[#E9EFEA] dark:stroke-[#21342A]" />
          <circle cx={70} cy={70} r={radius} fill="none" stroke="#2F4F3E" strokeWidth={12} strokeLinecap="round" strokeDasharray={`${(value / 100) * circumference} ${circumference}`} />
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-[#1D2D24] dark:text-white">{value}%</span>
          <span className="text-[9px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">{label}</span>
        </div>
      </div>
      <div className="min-w-0 space-y-2 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
        <p className="leading-relaxed">{caption}</p>
        <p className="font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]">Keep the momentum going.</p>
      </div>
    </div>
  );
};

export const AnalyticsPage: React.FC = () => {
  const { leads, sources, tasks, inbox, schedules, requests, quotes, callLogs, budgets } = useCrm();
  const [range, setRange] = useState<6 | 12>(6);

  const placed = leads.filter((lead) => lead.stage === 'Placed').length;
  const active = leads.filter((lead) => lead.stage !== 'Placed' && lead.stage !== 'Closed');
  const pipelineValue = active.reduce((sum, lead) => sum + lead.monthlyBudget, 0);
  const avgBudget = leads.length ? Math.round(leads.reduce((sum, lead) => sum + lead.monthlyBudget, 0) / leads.length) : 0;
  const referralTotal = sources.reduce((sum, source) => sum + source.referralsYtd, 0);
  const completedTasks = tasks.filter((task) => task.status === 'Completed').length;
  const openTasks = tasks.length - completedTasks;
  const callMinutes = Math.round(callLogs.reduce((sum, log) => sum + log.durationSeconds, 0) / 60);
  const acceptedValue = quotes.filter((quote) => quote.status === 'Accepted').reduce((sum, quote) => sum + quote.monthlyRate * quote.termMonths + quote.setupFee, 0);

  const monthSeries: MonthPoint[] = Array.from({ length: range }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (range - 1 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const monthLeads = leads.filter((lead) => lead.createdAt.startsWith(key));
    return {
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      inquiries: monthLeads.length,
      placements: monthLeads.filter((lead) => lead.stage === 'Placed' || lead.stage === 'Closed').length,
      referrals: monthLeads.filter((lead) => lead.sourceName && lead.sourceName !== 'Direct / Web Intake').length,
    };
  });

  const funnel = STAGES.map((stage) => ({ stage, count: leads.filter((lead) => lead.stage === stage).length }));
  const funnelMax = Math.max(1, ...funnel.map((item) => item.count));
  const valueByStage = STAGES.map((stage) => ({
    stage,
    value: leads.filter((lead) => lead.stage === stage).reduce((sum, lead) => sum + lead.monthlyBudget, 0),
  }));
  const valueMax = Math.max(1, ...valueByStage.map((item) => item.value));

  const careMix = CARE_LEVELS.map((level) => ({ label: level, value: leads.filter((lead) => lead.careLevel === level).length }));
  const urgencyMix = URGENCIES.map((level, index) => ({
    label: level,
    value: leads.filter((lead) => lead.urgency === level).length,
    color: URGENCY_COLORS[index],
  }));
  const channelMix = [
    { label: 'Email', value: inbox.filter((m) => m.channel === 'Email').length },
    { label: 'Referral', value: inbox.filter((m) => m.channel === 'Referral').length },
    { label: 'SMS', value: inbox.filter((m) => m.channel === 'SMS').length },
    { label: 'Portal', value: inbox.filter((m) => m.channel === 'Portal').length },
    { label: 'Calls', value: callLogs.length },
  ];
  const leaders = [...sources].sort((a, b) => b.referralsYtd - a.referralsYtd).slice(0, 5);
  const leaderMax = Math.max(1, ...leaders.map((source) => source.referralsYtd));
  const quoteStatuses = ['Draft', 'Sent', 'Accepted', 'Declined'] as const;
  const totalBudget = budgets.reduce((sum, line) => sum + line.allocated, 0);
  const spentBudget = budgets.reduce((sum, line) => sum + line.spent, 0);

  const topPartner = leaders[0];
  const busiestMonth = [...monthSeries].sort((a, b) => b.inquiries - a.inquiries)[0];
  const topCare = [...careMix].sort((a, b) => b.value - a.value)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><ChartLine className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Analytics</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Live figures</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Placement performance, pipeline health, referral ROI, and channel activity at a glance.</p>
          </div>
        </div>
        <div className="inline-flex rounded-xl border border-[#DCE3DC] bg-white p-0.5 dark:border-[#283D32] dark:bg-[#18261F]">
          {([6, 12] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${range === option ? 'bg-[#2F4F3E] text-white' : 'text-[#768A7E] hover:bg-[#F4F6F4] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'}`}
            >
              {option}M
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard icon={UserCheck} label="Care seekers" value={String(leads.length)} caption={`${active.length} active in pipeline`} />
        <KpiCard icon={Target} label="Placement rate" value={`${pct(placed, leads.length)}%`} caption={`${placed} of ${leads.length} placed`} />
        <KpiCard icon={CircleDollarSign} label="Pipeline value" value={money(pipelineValue)} caption={`${money(avgBudget)} average budget`} />
        <KpiCard icon={Handshake} label="Referrals YTD" value={String(referralTotal)} caption={`${sources.length} active partners`} />
        <KpiCard icon={Clock} label="Open tasks" value={String(openTasks)} caption={`${completedTasks} completed`} />
        <KpiCard icon={PhoneCall} label="Calls logged" value={String(callLogs.length)} caption={`${callMinutes} min transcribed`} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: Award, label: 'Top referral partner', value: topPartner?.organization ?? 'No partners yet', detail: topPartner ? `${topPartner.referralsYtd} referrals · ${topPartner.relationshipTier} tier` : 'Add a source to start tracking' },
          { icon: Users, label: 'Most common care level', value: topCare?.label ?? 'No seekers yet', detail: topCare ? `${topCare.value} seekers · ${pct(topCare.value, leads.length)}% of pipeline` : 'Add a care seeker to see the mix' },
          { icon: CalendarDays, label: 'Busiest intake month', value: busiestMonth?.label ?? '—', detail: busiestMonth ? `${busiestMonth.inquiries} inquiries in the last ${range} months` : 'No dated activity yet' },
        ].map((insight) => (
          <div key={insight.label} className="flex items-start gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#F4F6F4] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]"><insight.icon className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]"><Sparkles className="h-3 w-3" /> {insight.label}</p>
              <p className="mt-1 truncate text-sm font-bold text-[#1D2D24] dark:text-white">{insight.value}</p>
              <p className="mt-0.5 truncate text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{insight.detail}</p>
            </div>
            <ArrowUpRight className="ml-auto h-3.5 w-3.5 shrink-0 text-[#9BB7A6]" aria-hidden="true" />
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Placement & inquiry trend" subtitle={`Monthly activity over the last ${range} months`} icon={ChartLine}>
            <TrendChart data={monthSeries} />
          </Card>
        </div>
        <Card title="Care level mix" subtitle="Distribution of active seekers" icon={ChartPie}>
          <DonutChart data={careMix} total={leads.length} />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Placement conversion funnel" subtitle="Seekers by pipeline stage" icon={ChartColumn}>
          <div className="space-y-4">
            {funnel.map((item, index) => {
              const previous = index > 0 ? funnel[index - 1].count : item.count;
              const conversion = index > 0 && previous ? pct(item.count, previous) : null;
              return (
                <div key={item.stage}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-[#1D2D24] dark:text-white">{item.stage}</span>
                    <span className="flex items-center gap-2">
                      {conversion !== null && <span className="text-[#9AAEA1] dark:text-[#7E9587]">{conversion}% from previous</span>}
                      <span className="font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{item.count}</span>
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                    <div className="h-full rounded-full bg-[#2F4F3E]" style={{ width: `${(item.count / funnelMax) * 100}%`, opacity: 1 - index * 0.12 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Pipeline value by stage" subtitle="Monthly care budget totals" icon={CircleDollarSign}>
          <div className="space-y-4">
            {valueByStage.map((item, index) => (
              <div key={item.stage}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#1D2D24] dark:text-white">{item.stage}</span>
                  <span className="font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{money(item.value)}</span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                  <div className="h-full rounded-full" style={{ width: `${(item.value / valueMax) * 100}%`, backgroundColor: CARE_COLORS[index % CARE_COLORS.length] }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Referral partner leaderboard" subtitle="Top partners by introductions this year" icon={Award}>
          {leaders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DCE3DC] py-8 text-center text-xs text-[#768A7E] dark:border-[#283D32]">No referral partners yet.</p>
          ) : (
            <div className="space-y-3.5">
              {leaders.map((source, index) => (
                <div key={source.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#E9EFEA] text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{index + 1}</span>
                      <span className="truncate font-semibold text-[#1D2D24] dark:text-white">{source.organization}</span>
                      <span className="shrink-0 text-[#9AAEA1] dark:text-[#7E9587]">{source.category}</span>
                    </span>
                    <span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{source.referralsYtd}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                    <div className="h-full rounded-full bg-[#5A7D6A]" style={{ width: `${(source.referralsYtd / leaderMax) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Urgency & channel activity" subtitle="Where attention is concentrated" icon={ChartColumn}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Seeker urgency</p>
              <BarChart data={urgencyMix} />
            </div>
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Inbox channels</p>
              <BarChart data={channelMix.map((item, index) => ({ ...item, color: CARE_COLORS[index % CARE_COLORS.length] }))} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Task health" subtitle="Completion across the workspace" icon={CheckCircle2}>
          <Gauge value={pct(completedTasks, tasks.length)} label="Complete" caption={`${completedTasks} of ${tasks.length} tasks are done, with ${openTasks} still open across the team.`} />
        </Card>

        <Card title="Quote performance" subtitle="Proposal pipeline and accepted value" icon={FileText}>
          <div className="grid grid-cols-2 gap-2">
            {quoteStatuses.map((status, index) => {
              const count = quotes.filter((quote) => quote.status === status).length;
              return (
                <div key={status} className="rounded-xl border border-[#EEF2EE] p-3 dark:border-[#283D32]">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">{status}</p>
                  <p className="mt-1 font-display text-lg font-bold text-[#1D2D24] dark:text-white">{count}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]">
                    <div className="h-full rounded-full" style={{ width: `${pct(count, quotes.length)}%`, backgroundColor: CARE_COLORS[index % CARE_COLORS.length] }} />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Accepted proposal value: <strong className="text-[#2F4F3E] dark:text-[#C8DBD0]">{money(acceptedValue)}</strong></p>
        </Card>

        <Card title="Operations snapshot" subtitle="Requests, appointments & spend" icon={Building2}>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-[#FAFBF9] px-3 py-2.5 dark:bg-[#111B16]">
              <span className="text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">Open care requests</span>
              <span className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{requests.filter((request) => request.status !== 'Converted').length}</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#FAFBF9] px-3 py-2.5 dark:bg-[#111B16]">
              <span className="text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">Upcoming appointments</span>
              <span className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{schedules.filter((event) => event.status !== 'Completed').length}</span>
            </div>
            <div className="rounded-xl bg-[#FAFBF9] p-3 dark:bg-[#111B16]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">Budget utilized</span>
                <span className="text-[11px] font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{pct(spentBudget, totalBudget)}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E9EFEA] dark:bg-[#21342A]">
                <div className="h-full rounded-full bg-[#C8A96A]" style={{ width: `${pct(spentBudget, totalBudget)}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{money(spentBudget)} of {money(totalBudget)} allocated</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
