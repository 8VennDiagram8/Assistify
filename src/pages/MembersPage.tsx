import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  Clock,
  LayoutGrid,
  List,
  Mail,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { isSupabaseConfigured, sendEmailViaResend } from '../lib/supabase';
import { inviteUser } from '../lib/inviteUser';
import type { TeamMember, UserRole } from '../types/crm';

type Status = TeamMember['status'];
type MemberDialog = { mode: 'invite' } | { mode: 'edit'; member: TeamMember } | null;

const ROLES: UserRole[] = ['advisor', 'ops', 'admin', 'founder'];
const STATUSES: Status[] = ['Active', 'Invited', 'Paused'];
const ROLE_COLORS: Record<UserRole, string> = {
  advisor: '#2F4F3E',
  ops: '#C8A96A',
  admin: '#5A7D6A',
  founder: '#8A6FA8',
};
const ROLE_TONE: Record<UserRole, string> = {
  advisor: 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]',
  ops: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  admin: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
  founder: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
};
const STATUS_TONE: Record<Status, string> = {
  Active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  Invited: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  Paused: 'bg-[#F4F6F4] text-[#5E7366] dark:bg-[#21342A] dark:text-[#9BB7A6]',
};

interface MemberForm {
  fullName: string;
  email: string;
  role: UserRole;
  region: string;
}
const EMPTY_FORM: MemberForm = { fullName: '', email: '', role: 'advisor', region: 'Oakridge' };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');

const KpiCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <Users className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const Card: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h3>
    {subtitle && <p className="mt-0.5 mb-5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">{subtitle}</p>}
    {!subtitle && <div className="mb-5" />}
    {children}
  </div>
);

const Field: React.FC<{
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, required, error, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">
      {label}{required && <span className="ml-0.5 text-[#C0695B]">*</span>}
    </label>
    {children}
    {error && <p className="mt-1 text-[11px] font-medium text-[#C0695B]">{error}</p>}
  </div>
);

const inputClass = (hasError?: boolean) =>
  `w-full appearance-none rounded-xl border bg-[#FAFBF9] px-3 py-2.5 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15' : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const compactSelectClass =
  'w-auto appearance-none rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] py-1.5 pl-2.5 pr-7 text-[11px] font-semibold text-[#1D2D24] transition focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white';

const RoleDonut: React.FC<{ data: Array<{ label: string; value: number }>; total: number }> = ({ data, total }) => {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const segments = data.map((item) => ({ ...item, color: ROLE_COLORS[item.label as UserRole] })).filter((item) => item.value > 0);
  let offset = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90" role="img" aria-label="Team role distribution">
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
          <span className="text-[9px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Members</span>
        </div>
      </div>
      <div className="min-w-[120px] flex-1 space-y-2">
        {data.map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex items-center gap-2 capitalize text-[#5E7366] dark:text-[#9BB7A6]"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: ROLE_COLORS[item.label as UserRole] }} /> {item.label}</span>
            <span className="font-bold text-[#1D2D24] dark:text-white">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MembersPage: React.FC = () => {
  const {
    members, inviteMember, updateMember, updateMemberRole,
    updateMemberStatus, removeMember, notify,
  } = useCrm();

  const placements = members.reduce((sum, member) => sum + member.placementsQtd, 0);
  const regions = new Set(members.map((member) => member.region)).size;
  const activeCount = members.filter((member) => member.status === 'Active').length;
  const invitedCount = members.filter((member) => member.status === 'Invited').length;

  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [dialog, setDialog] = useState<MemberDialog>(null);
  const [form, setForm] = useState<MemberForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [inviteError, setInviteError] = useState('');
  const [sending, setSending] = useState(false);

  const roleData = ROLES.map((role) => ({ label: role, value: members.filter((member) => member.role === role).length }));
  const placementRows = [...members].sort((a, b) => b.placementsQtd - a.placementsQtd).slice(0, 6);
  const placementMax = Math.max(1, ...placementRows.map((member) => member.placementsQtd));
  const regionRows = Object.entries(members.reduce<Record<string, number>>((acc, member) => {
    acc[member.region] = (acc[member.region] ?? 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const regionMax = Math.max(1, ...regionRows.map(([, count]) => count));

  const query = search.toLowerCase();
  const visible = members.filter((member) => {
    const statusMatch = statusFilter === 'All' || member.status === statusFilter;
    const roleMatch = roleFilter === 'All' || member.role === roleFilter;
    const searchMatch = !query || `${member.fullName} ${member.email} ${member.region}`.toLowerCase().includes(query);
    return statusMatch && roleMatch && searchMatch;
  });

  useEffect(() => {
    if (!dialog) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') closeDialog(); };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [dialog]);

  const closeDialog = () => {
    setDialog(null);
    setErrors({});
    setInviteError('');
  };

  const openInvite = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setInviteError('');
    setDialog({ mode: 'invite' });
  };

  const openEdit = (member: TeamMember) => {
    setForm({ fullName: member.fullName, email: member.email, role: member.role, region: member.region });
    setErrors({});
    setDialog({ mode: 'edit', member });
  };

  const patchForm = (patch: Partial<MemberForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'This field is required.';
    if (!form.email.trim()) nextErrors.email = 'This field is required.';
    else if (!EMAIL_PATTERN.test(form.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!form.region.trim()) nextErrors.region = 'This field is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (dialog?.mode === 'edit') {
      updateMember(dialog.member.id, {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        region: form.region.trim(),
      });
      closeDialog();
      return;
    }

    setSending(true);
    setInviteError('');

    if (isSupabaseConfigured) {
      const result = await inviteUser({
        email: form.email.trim(),
        fullName: form.fullName.trim(),
        role: form.role,
      });
      setSending(false);
      if (result.error) {
        setInviteError(result.error);
        return;
      }
      if (result.simulated) {
        await sendEmailViaResend({
          to: form.email.trim(),
          recipientName: form.fullName.trim(),
          subject: 'You are invited to Assistify CRM',
          body: `You have been invited to join Assistify CRM as a ${form.role} in the ${form.region} region.`,
          category: 'team_invite',
        });
      }
      notify(result.message || `Invitation sent to ${form.email.trim()}`);
    } else {
      await sendEmailViaResend({
        to: form.email.trim(),
        recipientName: form.fullName.trim(),
        subject: 'You are invited to Assistify CRM',
        body: `You have been invited to join Assistify CRM as a ${form.role} in the ${form.region} region.`,
        category: 'team_invite',
      });
      setSending(false);
    }

    inviteMember({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      role: form.role,
      region: form.region.trim(),
    });
    closeDialog();
  };

  const resendInvite = async (member: TeamMember) => {
    const res = await sendEmailViaResend({
      to: member.email,
      recipientName: member.fullName,
      subject: 'Reminder: your Assistify CRM invitation',
      body: `This is a reminder that you have been invited to Assistify CRM as a ${member.role} in the ${member.region} region.`,
      category: 'team_invite',
    });
    notify(res.simulated ? `Invitation queued for ${member.fullName}` : `Invitation resent to ${member.email}`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><Users className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Members</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Team</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Manage advisors, ops leads, and regional assignments across the workspace.</p>
          </div>
        </div>
        <button type="button" onClick={openInvite} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]"><UserPlus className="h-4 w-4" /> Invite member</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Users} label="Total members" value={String(members.length)} caption="Rostered in Assistify" />
        <KpiCard icon={UserCheck} label="Active" value={String(activeCount)} caption={`${invitedCount} invited`} />
        <KpiCard icon={Award} label="Team placements" value={String(placements)} caption="Contributed this quarter" />
        <KpiCard icon={ShieldCheck} label="Regions" value={String(regions)} caption="Coverage across the roster" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Role distribution" subtitle="Who makes up the team">
          <RoleDonut data={roleData} total={members.length} />
        </Card>
        <Card title="Placements by member" subtitle="Top contributors this quarter">
          {placementRows.length === 0 ? <p className="py-8 text-center text-xs text-[#9AAEA1]">No members yet.</p> : (
            <div className="space-y-3.5">
              {placementRows.map((member) => (
                <div key={member.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]"><span className="truncate font-semibold text-[#1D2D24] dark:text-white">{member.fullName}</span><span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{member.placementsQtd}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#2F4F3E]" style={{ width: `${(member.placementsQtd / placementMax) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title="Regional coverage" subtitle="Members by assigned region">
          {regionRows.length === 0 ? <p className="py-8 text-center text-xs text-[#9AAEA1]">No members yet.</p> : (
            <div className="space-y-3.5">
              {regionRows.map(([region, count]) => (
                <div key={region}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]"><span className="truncate font-semibold text-[#1D2D24] dark:text-white">{region}</span><span className="shrink-0 font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{count}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#5A7D6A]" style={{ width: `${(count / regionMax) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...STATUSES] as const).map((status) => (
            <button key={status} type="button" onClick={() => setStatusFilter(status)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${statusFilter === status ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{status}</button>
          ))}
          <span className="mx-1 h-4 w-px bg-[#DCE3DC] dark:bg-[#283D32]" />
          {(['All', ...ROLES] as const).map((role) => (
            <button key={role} type="button" onClick={() => setRoleFilter(role)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold capitalize transition ${roleFilter === role ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{role}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members" className="w-44 rounded-xl border border-[#DCE3DC] bg-white py-2 pl-9 pr-3 text-[11px] text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#18261F] dark:text-white" />
          </div>
          <div className="inline-flex rounded-xl border border-[#DCE3DC] bg-white p-0.5 dark:border-[#283D32] dark:bg-[#18261F]">
            <button type="button" onClick={() => setView('grid')} aria-label="Card view" className={`rounded-lg p-1.5 ${view === 'grid' ? 'bg-[#2F4F3E] text-white' : 'text-[#768A7E]'}`}><LayoutGrid className="h-4 w-4" /></button>
            <button type="button" onClick={() => setView('table')} aria-label="Table view" className={`rounded-lg p-1.5 ${view === 'table' ? 'bg-[#2F4F3E] text-white' : 'text-[#768A7E]'}`}><List className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white px-6 py-12 text-center dark:border-[#283D32] dark:bg-[#18261F]">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A]"><Users className="h-5 w-5" /></span>
          <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">{members.length === 0 ? 'No members yet' : 'No matching members'}</h4>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{members.length === 0 ? 'Invite your first teammate to start building the roster.' : 'Try another filter or search term.'}</p>
          <button type="button" onClick={openInvite} className="mt-4 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white">Invite member</button>
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((member) => (
            <div key={member.id} className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-sm font-bold text-white">{initials(member.fullName)}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{member.fullName}</p>
                    <p className="truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{member.email}</p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_TONE[member.status]}`}>{member.status}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className={`rounded-md px-2 py-1 text-[10px] font-bold capitalize ${ROLE_TONE[member.role]}`}>{member.role}</span>
                <span className="rounded-md bg-[#F4F6F4] px-2 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">{member.region}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[#FAFBF9] px-3 py-2 dark:bg-[#111B16]"><p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">Placements QTD</p><p className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{member.placementsQtd}</p></div>
                <div className="rounded-lg bg-[#FAFBF9] px-3 py-2 dark:bg-[#111B16]"><p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">Active seekers</p><p className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{member.activeSeekers}</p></div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]">
                <div className="relative">
                  <select value={member.role} onChange={(e) => updateMemberRole(member.id, e.target.value as UserRole)} aria-label={`Role for ${member.fullName}`} className={`${compactSelectClass} capitalize`}>
                    {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9AAEA1]" />
                </div>
                <div className="relative">
                  <select value={member.status} onChange={(e) => updateMemberStatus(member.id, e.target.value as Status)} aria-label={`Status for ${member.fullName}`} className={compactSelectClass}>
                    {STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9AAEA1]" />
                </div>
                <button type="button" onClick={() => openEdit(member)} title="Edit member" className="ml-auto rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => resendInvite(member)} title="Resend invite" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Mail className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => removeMember(member.id)} title="Remove member" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E6EBE6] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7366] dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#9BB7A6]">
              <tr><th className="px-4 py-3">Member</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Region</th><th className="px-4 py-3">Placements</th><th className="px-4 py-3">Seekers</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
              {visible.map((member) => (
                <tr key={member.id} className="hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]">
                  <td className="px-4 py-3.5"><div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#2F4F3E] text-[10px] font-bold text-white">{initials(member.fullName)}</span><div><p className="font-semibold text-[#1D2D24] dark:text-white">{member.fullName}</p><p className="text-xs text-[#5E7366] dark:text-[#9BB7A6]">{member.email}</p></div></div></td>
                  <td className="px-4 py-3.5"><span className={`rounded-md px-2 py-1 text-[10px] font-bold capitalize ${ROLE_TONE[member.role]}`}>{member.role}</span></td>
                  <td className="px-4 py-3.5 text-xs text-[#4D6256] dark:text-[#B4C7BC]">{member.region}</td>
                  <td className="px-4 py-3.5 font-semibold text-[#1D2D24] dark:text-white">{member.placementsQtd}</td>
                  <td className="px-4 py-3.5 text-xs text-[#4D6256] dark:text-[#B4C7BC]">{member.activeSeekers}</td>
                  <td className="px-4 py-3.5"><span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${STATUS_TONE[member.status]}`}>{member.status}</span></td>
                  <td className="px-4 py-3.5"><div className="flex justify-end gap-1.5"><button type="button" onClick={() => openEdit(member)} title="Edit" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button><button type="button" onClick={() => resendInvite(member)} title="Resend invite" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] dark:border-[#283D32] dark:text-[#9BB7A6]"><Mail className="h-3.5 w-3.5" /></button><button type="button" onClick={() => removeMember(member.id)} title="Remove" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDialog(); }}>
          <form noValidate onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="member-dialog-title" className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white"><UserPlus className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h3 id="member-dialog-title" className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">{dialog.mode === 'edit' ? 'Edit member' : 'Invite a member'}</h3>
                <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{dialog.mode === 'edit' ? 'Update their profile, role, and region.' : 'Send an invitation through Resend and add them to the roster.'}</p>
              </div>
              <button type="button" onClick={closeDialog} aria-label="Close" className="rounded-lg p-1.5 text-[#768A7E] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="member-name" required error={errors.fullName}>
                  <input id="member-name" autoFocus value={form.fullName} onChange={(e) => patchForm({ fullName: e.target.value })} placeholder="e.g. Maya Lin" className={inputClass(Boolean(errors.fullName))} />
                </Field>
                <Field label="Work email" htmlFor="member-email" required error={errors.email}>
                  <input id="member-email" type="email" value={form.email} onChange={(e) => patchForm({ email: e.target.value })} placeholder="name@assistify.care" className={inputClass(Boolean(errors.email))} />
                </Field>
                <Field label="Role" htmlFor="member-role">
                  <div className="relative"><select id="member-role" value={form.role} onChange={(e) => patchForm({ role: e.target.value as UserRole })} className={`${inputClass()} appearance-none`}>{ROLES.map((role) => <option key={role} value={role}>{role}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" /></div>
                </Field>
                <Field label="Region" htmlFor="member-region" required error={errors.region}>
                  <input id="member-region" value={form.region} onChange={(e) => patchForm({ region: e.target.value })} placeholder="e.g. Oakridge" className={inputClass(Boolean(errors.region))} />
                </Field>
              </div>
              {inviteError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                  {inviteError}
                </div>
              )}
              {dialog.mode === 'invite' && <p className="flex items-center gap-1.5 rounded-xl bg-[#FAFBF9] px-3 py-2.5 text-[11px] text-[#5E7366] dark:bg-[#111B16] dark:text-[#9BB7A6]"><Clock className="h-3.5 w-3.5" /> {isSupabaseConfigured ? 'Supabase will email a password setup link pointing to your live site.' : 'The new member will start with an “Invited” status.'}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
              <button type="button" onClick={closeDialog} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]">Cancel</button>
              <button type="submit" disabled={sending} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31] disabled:opacity-50">{dialog.mode === 'edit' ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />} {dialog.mode === 'edit' ? 'Save changes' : sending ? 'Sending...' : 'Send invite'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
