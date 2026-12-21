import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Building2,
  CalendarDays,
  ChartLine,
  CheckCircle2,
  Download,
  FileBarChart2,
  Handshake,
  Mail,
  Send,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { sendEmailViaResend } from '../lib/supabase';
import type { CareLevel } from '../types/crm';

type Period = 'month' | 'quarter' | 'year' | 'all';

const PERIODS: Array<{ id: Period; label: string }> = [
  { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'This quarter' },
  { id: 'year', label: 'This year' },
  { id: 'all', label: 'All time' },
];
const CARE_COLORS = ['#2F4F3E', '#C8A96A', '#5A7D6A', '#5B8FA8', '#8A6FA8'];
const CARE_LEVELS: CareLevel[] = [
  'Assisted Living',
  'Memory Care',
  'In-Home Caretaker',
  'Independent Living',
  'Skilled Nursing',
];

const money = (value: number) => `$${value.toLocaleString()}`;
const compactMoney = (value: number) => (value >= 1000 ? `$${Math.round(value / 1000)}k` : `$${value}`);
const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

const periodStart = (period: Period) => {
  if (period === 'all') return null;
  const now = new Date();
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === 'quarter') return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  return new Date(now.getFullYear(), 0, 1);
};
const withinPeriod = (date: string, start: Date | null) =>
  !start || date >= `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;

const KpiCard: React.FC<{
  icon: LucideIcon;
  label: string;
  value: string;
  caption: string;
  accent?: boolean;
}> = ({ icon: Icon, label, value, caption, accent }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${accent ? 'bg-[#C8A96A]/20 text-[#8A6F35] dark:text-[#E7D3A3]' : 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]'}`}><Icon className="h-4 w-4" /></span>
      <TrendingUp className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const Card: React.FC<{ title: string; subtitle?: string; icon?: LucideIcon; children: React.ReactNode }> = ({ title, subtitle, icon: Icon, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="mb-5 flex items-start gap-2.5">
      {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>}
      <div>
        <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

interface TrendPoint { label: string; revenue: number; spend: number }

const RevenueChart: React.FC<{ data: TrendPoint[] }> = ({ data }) => {
  const W = 720;
  const H = 250;
  const left = 46;
  const right = 14;
  const top = 18;
  const bottom = 34;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = Math.max(1, ...data.flatMap((d) => [d.revenue, d.spend]));
  const x = (index: number) => left + (data.length > 1 ? (index / (data.length - 1)) * plotW : plotW / 2);
  const y = (value: number) => top + plotH - (value / max) * plotH;
  const line = (key: 'revenue' | 'spend') => data.map((d, i) => `${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ');
  const area = data.length
    ? `M ${x(0).toFixed(1)} ${(top + plotH).toFixed(1)} L ${data.map((d, i) => `${x(i).toFixed(1)},${y(d.revenue).toFixed(1)}`).join(' L ')} L ${x(data.length - 1).toFixed(1)} ${(top + plotH).toFixed(1)} Z`
    : '';

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-60 w-full" role="img" aria-label="Monthly placement revenue versus operating spend">
        <defs>
          <linearGradient id="report-revenue-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2F4F3E" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#2F4F3E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const gy = top + plotH - tick * plotH;
          return (
            <g key={tick}>
              <line x1={left} y1={gy} x2={W - right} y2={gy} className="stroke-[#EEF2EE] dark:stroke-[#283D32]" strokeWidth={1} strokeDasharray={tick === 0 ? undefined : '4 4'} />
              <text x={left - 8} y={gy + 4} textAnchor="end" className="fill-[#9AAEA1] text-[10px]">{compactMoney(Math.round(max * tick))}</text>
            </g>
          );
        })}
        {data.map((d, i) => <text key={d.label} x={x(i)} y={H - 10} textAnchor="middle" className="fill-[#9AAEA1] text-[10px]">{d.label}</text>)}
        <path d={area} fill="url(#report-revenue-area)" />
        <polyline points={line('revenue')} fill="none" stroke="#2F4F3E" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        <polyline points={line('spend')} fill="none" stroke="#C8A96A" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => (
          <g key={`dots-${d.label}`}>
            <circle cx={x(i)} cy={y(d.revenue)} r={3.2} fill="#2F4F3E" className="stroke-white dark:stroke-[#18261F]" strokeWidth={1.5}><title>{`${d.label} revenue ${money(d.revenue)}`}</title></circle>
            <circle cx={x(i)} cy={y(d.spend)} r={3.2} fill="#C8A96A" className="stroke-white dark:stroke-[#18261F]" strokeWidth={1.5}><title>{`${d.label} spend ${money(d.spend)}`}</title></circle>
          </g>
        ))}
      </svg>
      <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2F4F3E]" /> Placement revenue</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#C8A96A]" /> Operating spend</span>
      </div>
    </div>
  );
};

const Donut: React.FC<{ data: Array<{ label: string; value: number }>; total: number }> = ({ data, total }) => {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const segments = data.map((item, index) => ({ ...item, color: CARE_COLORS[index % CARE_COLORS.length] })).filter((item) => item.value > 0);
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90" role="img" aria-label="Revenue mix by care level">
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
          <span className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">{compactMoney(total)}</span>
          <span className="text-[9px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Revenue</span>
        </div>
      </div>
      <div className="min-w-[130px] flex-1 space-y-2">
        {data.map((item, index) => (
          <div key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-2 text-[#5E7366] dark:text-[#9BB7A6]"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CARE_COLORS[index % CARE_COLORS.length] }} /><span className="truncate">{item.label}</span></span>
            <span className="shrink-0 font-bold text-[#1D2D24] dark:text-white">{compactMoney(item.value)} <span className="font-normal text-[#9AAEA1]">({percent(item.value, total)}%)</span></span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const SummaryReportPage: React.FC = () => {
  const {
    leads, sources, members, budgets, budgetExpenses, tasks, schedules,
    inbox, requests, quotes, callLogs, settings, user, notify,
  } = useCrm();

  const [period, setPeriod] = useState<Period>('quarter');
  const [notes, setNotes] = useState('');
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sending, setSending] = useState(false);

  const start = periodStart(period);
  const periodLabel = PERIODS.find((item) => item.id === period)?.label ?? 'This quarter';
  const periodLeads = leads.filter((lead) => withinPeriod(lead.createdAt, start));
  const placedLeads = periodLeads.filter((lead) => lead.stage === 'Placed');
  const activeLeads = leads.filter((lead) => lead.stage !== 'Placed' && lead.stage !== 'Closed');
  const placementRevenue = placedLeads.reduce((sum, lead) => sum + lead.monthlyBudget, 0);
  const periodExpenses = budgetExpenses.filter((expense) => withinPeriod(expense.date, start));
  const operatingSpend = periodExpenses.length
    ? periodExpenses.reduce((sum, expense) => sum + expense.amount, 0)
    : budgets.reduce((sum, budget) => sum + budget.spent, 0);
  const spendSource = periodExpenses.length ? 'From logged expenses' : 'From budget lines';
  const netMargin = placementRevenue - operatingSpend;
  const conversion = percent(placedLeads.length, periodLeads.length);
  const pipelineValue = activeLeads.reduce((sum, lead) => sum + lead.monthlyBudget, 0);
  const teamPlacements = members.reduce((sum, member) => sum + member.placementsQtd, 0);
  const referralTotal = sources.reduce((sum, source) => sum + source.referralsYtd, 0);
  const acceptedValue = quotes.filter((quote) => quote.status === 'Accepted').reduce((sum, quote) => sum + quote.monthlyRate * quote.termMonths + quote.setupFee, 0);
  const callMinutes = Math.round(callLogs.reduce((sum, log) => sum + log.durationSeconds, 0) / 60);
  const completedTasks = tasks.filter((task) => task.status === 'Completed').length;

  const trend: TrendPoint[] = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return {
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      revenue: leads.filter((lead) => lead.createdAt.startsWith(key) && (lead.stage === 'Placed' || lead.stage === 'Closed')).reduce((sum, lead) => sum + lead.monthlyBudget, 0),
      spend: budgetExpenses.filter((expense) => expense.date.startsWith(key)).reduce((sum, expense) => sum + expense.amount, 0),
    };
  });

  const revenueMix = CARE_LEVELS.map((level) => ({
    label: level,
    value: placedLeads.filter((lead) => lead.careLevel === level).reduce((sum, lead) => sum + lead.monthlyBudget, 0),
  }));
  const topCare = [...revenueMix].sort((a, b) => b.value - a.value)[0];
  const topPartner = [...sources].sort((a, b) => b.referralsYtd - a.referralsYtd)[0];
  const bestMonth = [...trend].sort((a, b) => b.revenue - a.revenue)[0];
  const teamRows = [...members].sort((a, b) => b.placementsQtd - a.placementsQtd).slice(0, 6);
  const teamMax = Math.max(1, ...teamRows.map((member) => member.placementsQtd));
  const partnerRows = [...sources].sort((a, b) => b.referralsYtd - a.referralsYtd).slice(0, 5);
  const partnerMax = Math.max(1, ...partnerRows.map((source) => source.referralsYtd));
  const spendRows = [...budgets].sort((a, b) => b.spent - a.spent).slice(0, 6);
  const spendMax = Math.max(1, ...spendRows.map((budget) => budget.spent));

  const buildCsv = () => {
    const rows: string[][] = [
      ['Assistify Executive Summary', periodLabel],
      ['Generated', new Date().toLocaleString()],
      ['Organization', settings.organizationName],
      ['Metric', 'Value'],
      ['Placement revenue', money(placementRevenue)],
      ['Placements closed', String(placedLeads.length)],
      ['Operating spend', money(operatingSpend)],
      ['Net operating margin', money(netMargin)],
      ['Conversion rate', `${conversion}%`],
      ['Pipeline value', money(pipelineValue)],
      ['Active care seekers', String(activeLeads.length)],
      ['Referral partners', String(sources.length)],
      ['Referrals YTD', String(referralTotal)],
      ['Team placements', String(teamPlacements)],
      ['Accepted quote value', money(acceptedValue)],
      ['Call minutes transcribed', String(callMinutes)],
      ['Open care requests', String(requests.filter((request) => request.status !== 'Converted').length)],
      ['Upcoming appointments', String(schedules.filter((event) => event.status !== 'Completed').length)],
      ['Unread messages', String(inbox.filter((message) => message.unread).length)],
      ['Tasks completed', `${completedTasks}/${tasks.length}`],
      [],
      ['Revenue by care level', 'Value'],
      ...revenueMix.map((item) => [item.label, money(item.value)]),
      [],
      ['Monthly trend', 'Revenue', 'Spend'],
      ...trend.map((item) => [item.label, money(item.revenue), money(item.spend)]),
      [],
      ['Founder notes', notes || '—'],
    ];
    return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  };

  const handleExport = () => {
    const blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `assistify-summary-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Executive summary exported (CSV)');
  };

  const openEmail = () => {
    setEmailTo(user?.email ?? '');
    setEmailMessage(`Team,\n\nHere is the ${periodLabel.toLowerCase()} executive summary for ${settings.organizationName}:\n\n• Placement revenue: ${money(placementRevenue)}\n• Placements closed: ${placedLeads.length}\n• Operating spend: ${money(operatingSpend)}\n• Net margin: ${money(netMargin)}\n• Referrals YTD: ${referralTotal}\n\n${notes ? `Notes: ${notes}` : ''}\n\nBest,\n${user?.fullName ?? 'Founder'}`);
    setEmailError('');
    setEmailOpen(true);
  };

  useEffect(() => {
    if (!emailOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setEmailOpen(false); };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [emailOpen]);

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTo.trim())) {
      setEmailError('Enter a valid recipient address.');
      return;
    }
    setSending(true);
    const res = await sendEmailViaResend({
      to: emailTo.trim(),
      recipientName: emailTo.trim().split('@')[0],
      subject: `${settings.organizationName} — ${periodLabel} Executive Summary`,
      body: emailMessage,
      category: 'campaign',
    });
    setSending(false);
    setEmailOpen(false);
    notify(res.simulated ? `Summary queued for ${emailTo.trim()}` : `Summary emailed to ${emailTo.trim()}`);
  };

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#233B2E] via-[#2F4F3E] to-[#3B5E4C] p-6 text-white shadow-sm">
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[#E7D3A3]"><FileBarChart2 className="h-5 w-5" /></span>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#E7D3A3]"><Sparkles className="h-3 w-3" /> Founder briefing</span>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight">Executive Summary Report</h2>
              <p className="mt-1 max-w-xl text-sm text-[#D1E0D6]">Consolidated placement revenue, operating spend, partner growth, and team performance for {periodLabel.toLowerCase()}.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={openEmail} className="inline-flex items-center gap-2 rounded-xl bg-[#C8A96A] px-4 py-2.5 text-xs font-bold text-[#1D2D24] shadow-sm transition hover:bg-[#D5B97E]"><Send className="h-4 w-4" /> Email report</button>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"><Download className="h-4 w-4" /> Export CSV</button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-[#768A7E]" aria-hidden="true" />
          {PERIODS.map((item) => (
            <button key={item.id} type="button" onClick={() => setPeriod(item.id)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${period === item.id ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{item.label}</button>
          ))}
        </div>
        <p className="text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Prepared for {settings.organizationName} · {user?.fullName ?? 'Founder'}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Wallet} label="Placement revenue" value={money(placementRevenue)} caption={`From ${placedLeads.length} placed seekers`} accent />
        <KpiCard icon={UserCheck} label="Placements closed" value={String(placedLeads.length)} caption={`${conversion}% of ${periodLeads.length} inquiries`} />
        <KpiCard icon={TrendingUp} label="Operating spend" value={money(operatingSpend)} caption={spendSource} />
        <KpiCard icon={ChartLine} label="Net operating margin" value={money(netMargin)} caption={netMargin >= 0 ? 'Positive period result' : 'Spend exceeds revenue'} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Building2} label="Pipeline value" value={money(pipelineValue)} caption={`${activeLeads.length} active seekers`} />
        <KpiCard icon={Handshake} label="Referrals YTD" value={String(referralTotal)} caption={`${sources.length} active partners`} />
        <KpiCard icon={Users} label="Team placements" value={String(teamPlacements)} caption={`${members.length} rostered members`} />
        <KpiCard icon={CheckCircle2} label="Quotes accepted" value={money(acceptedValue)} caption={`${quotes.filter((quote) => quote.status === 'Accepted').length} accepted proposals`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Revenue vs operating spend" subtitle="Monthly placement value against logged expenses" icon={ChartLine}>
            <RevenueChart data={trend} />
          </Card>
        </div>
        <Card title="Revenue by care level" subtitle="Where placement value is concentrated" icon={Award}>
          <Donut data={revenueMix} total={placementRevenue} />
        </Card>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Sparkles className="h-4 w-4" /></span>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Executive highlights</h3>
            <p className="text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Key signals drawn from live workspace data</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { icon: Handshake, label: 'Top referral partner', value: topPartner?.organization ?? 'No partners', detail: topPartner ? `${topPartner.referralsYtd} referrals · ${topPartner.category}` : 'Add a referral source' },
            { icon: Award, label: 'Highest revenue care level', value: topCare?.label ?? 'No placements', detail: topCare ? `${money(topCare.value)} · ${percent(topCare.value, placementRevenue)}% of revenue` : 'Close a placement to see the mix' },
            { icon: CalendarDays, label: 'Strongest revenue month', value: bestMonth?.label ?? '—', detail: bestMonth ? `${money(bestMonth.revenue)} in placement value` : 'No dated activity' },
            { icon: Users, label: 'Team utilization', value: `${members.length} members`, detail: `${teamPlacements} placements contributed across the roster` },
            { icon: Mail, label: 'Family engagement', value: `${inbox.length} threads`, detail: `${inbox.filter((message) => message.unread).length} unread · ${callMinutes} call minutes transcribed` },
            { icon: CheckCircle2, label: 'Operational health', value: `${percent(completedTasks, tasks.length)}% tasks done`, detail: `${schedules.filter((event) => event.status !== 'Completed').length} upcoming visits · ${requests.filter((request) => request.status !== 'Converted').length} open requests` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-[#EEF2EE] p-3.5 dark:border-[#283D32]">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]"><item.icon className="h-3 w-3" /> {item.label}</p>
              <p className="mt-2 truncate text-sm font-bold text-[#1D2D24] dark:text-white">{item.value}</p>
              <p className="mt-1 truncate text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Team performance" subtitle="Placements contributed by each advisor" icon={Users}>
          {teamRows.length === 0 ? <p className="rounded-xl border border-dashed border-[#DCE3DC] py-8 text-center text-xs text-[#768A7E] dark:border-[#283D32]">No team members yet.</p> : (
            <div className="space-y-3.5">
              {teamRows.map((member, index) => (
                <div key={member.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex min-w-0 items-center gap-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-[#E9EFEA] text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{index + 1}</span><span className="truncate font-semibold text-[#1D2D24] dark:text-white">{member.fullName}</span></span>
                    <span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{member.placementsQtd}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#2F4F3E]" style={{ width: `${(member.placementsQtd / teamMax) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Referral contribution" subtitle="Top partners by introductions" icon={Handshake}>
          {partnerRows.length === 0 ? <p className="rounded-xl border border-dashed border-[#DCE3DC] py-8 text-center text-xs text-[#768A7E] dark:border-[#283D32]">No referral partners yet.</p> : (
            <div className="space-y-3.5">
              {partnerRows.map((source) => (
                <div key={source.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]"><span className="truncate font-semibold text-[#1D2D24] dark:text-white">{source.organization}</span><span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{source.referralsYtd}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#5A7D6A]" style={{ width: `${(source.referralsYtd / partnerMax) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Spend by department" subtitle="Where operating budget was used" icon={Wallet}>
          {spendRows.length === 0 ? <p className="rounded-xl border border-dashed border-[#DCE3DC] py-8 text-center text-xs text-[#768A7E] dark:border-[#283D32]">No budget lines yet.</p> : (
            <div className="space-y-3.5">
              {spendRows.map((budget, index) => (
                <div key={budget.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]"><span className="truncate font-semibold text-[#1D2D24] dark:text-white">{budget.department}</span><span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{money(budget.spent)}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full" style={{ width: `${(budget.spent / spendMax) * 100}%`, backgroundColor: CARE_COLORS[index % CARE_COLORS.length] }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Founder notes</h3>
            <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Context to include in the exported report and emailed summary.</p>
          </div>
          <ArrowUpRight className="h-4 w-4 text-[#9BB7A6]" aria-hidden="true" />
        </div>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add commentary on the quarter, risks, or next priorities..." className="w-full resize-none rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] p-3 text-xs text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
      </div>

      {emailOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setEmailOpen(false); }}>
          <form onSubmit={handleEmail} noValidate role="dialog" aria-modal="true" aria-labelledby="report-email-title" className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white"><Mail className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h3 id="report-email-title" className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">Email executive summary</h3>
                <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Send the {periodLabel.toLowerCase()} briefing to your leadership team.</p>
              </div>
              <button type="button" onClick={() => setEmailOpen(false)} aria-label="Close" className="rounded-lg p-1.5 text-[#768A7E] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <div>
                <label htmlFor="report-email-to" className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Recipient<span className="ml-0.5 text-[#C0695B]">*</span></label>
                <input id="report-email-to" type="email" value={emailTo} onChange={(e) => { setEmailTo(e.target.value); setEmailError(''); }} className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
                {emailError && <p className="mt-1 text-[11px] font-medium text-[#C0695B]">{emailError}</p>}
              </div>
              <div>
                <label htmlFor="report-email-body" className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Message</label>
                <textarea id="report-email-body" rows={9} value={emailMessage} onChange={(e) => setEmailMessage(e.target.value)} className="w-full resize-none rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] p-3 text-xs leading-relaxed text-[#1D2D24] dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
              <button type="button" onClick={() => setEmailOpen(false)} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
              <button type="submit" disabled={sending} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31] disabled:opacity-50"><Send className="h-3.5 w-3.5" /> {sending ? 'Sending...' : 'Send summary'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
