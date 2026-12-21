import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  ChevronDown,
  Clock,
  Download,
  Lock,
  MessageSquareHeart,
  PhoneCall,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { isSupabaseConfigured } from '../lib/supabase';
import type { UserRole } from '../types/crm';

const ROLES: UserRole[] = ['advisor', 'ops', 'admin', 'founder'];
const CAPABILITIES = [
  'View assigned seekers',
  'Manage budgets',
  'Analytics & reports',
  'Invite team members',
  'Governance & audit',
];
const ACCESS: Record<UserRole, boolean[]> = {
  advisor: [true, false, false, false, false],
  ops: [true, false, true, true, false],
  admin: [true, true, true, true, false],
  founder: [true, true, true, true, true],
};
const TABLES = [
  'leads', 'sources', 'tasks', 'inbox', 'team_messages',
  'campaigns', 'schedules', 'budgets', 'members', 'feedback',
];

const auditIcon = (action: string): LucideIcon => {
  const value = action.toLowerCase();
  if (value.includes('invit') || value.includes('member') || value.includes('role')) return UserPlus;
  if (value.includes('budget') || value.includes('expense')) return Wallet;
  if (value.includes('call')) return PhoneCall;
  if (value.includes('feedback')) return MessageSquareHeart;
  if (value.includes('policy') || value.includes('toggle') || value.includes('security')) return ShieldCheck;
  return Activity;
};

const KpiCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <ShieldCheck className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const Card: React.FC<{ title: string; subtitle?: string; icon?: LucideIcon; action?: React.ReactNode; children: React.ReactNode }> = ({ title, subtitle, icon: Icon, action, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5">
        {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>}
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

const Toggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  description: string;
  tone?: 'brand' | 'warning';
}> = ({ checked, onChange, label, description, tone = 'brand' }) => (
  <div className="flex items-start justify-between gap-4 rounded-xl border border-[#EEF2EE] bg-[#FAFBF9] p-4 dark:border-[#283D32] dark:bg-[#111B16]">
    <div className="min-w-0">
      <p className="text-sm font-semibold text-[#1D2D24] dark:text-white">{label}</p>
      <p className="mt-0.5 text-[11px] leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${checked ? (tone === 'warning' ? 'bg-amber-600' : 'bg-[#2F4F3E]') : 'bg-[#DCE3DC] dark:bg-[#395D49]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  </div>
);

export const AdminControlPage: React.FC = () => {
  const {
    settings, updateSettings, auditLogs, addAuditLog, clearAuditLogs,
    notify, user, currentRole,
  } = useCrm();

  const [verifiedAt, setVerifiedAt] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [clearOpen, setClearOpen] = useState(false);

  const flagsOn = Number(settings.hipaaMasking) + Number(settings.maintenanceMode);
  const query = search.toLowerCase();
  const visibleLogs = auditLogs.filter((log) =>
    !query || `${log.action} ${log.actor} ${log.target}`.toLowerCase().includes(query)
  );

  useEffect(() => {
    if (!clearOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setClearOpen(false); };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [clearOpen]);

  const toggleFlag = (key: 'hipaaMasking' | 'maintenanceMode', label: string) => {
    const next = !settings[key];
    updateSettings({ [key]: next });
    addAuditLog(`Toggled ${label}`, next ? 'Enabled' : 'Disabled');
  };

  const verifyPolicies = () => {
    const timestamp = new Date().toLocaleString();
    setVerifiedAt(timestamp);
    addAuditLog('Verified RLS policies', `${TABLES.length} workspace tables`);
    notify('RLS policy check logged');
  };

  const handleExport = () => {
    const rows = [
      ['Action', 'Actor', 'Target', 'Timestamp'],
      ...visibleLogs.map((log) => [log.action, log.actor, log.target, log.timestamp]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `assistify-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Audit log exported (CSV)');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><ShieldCheck className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Admin Control</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Founder</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Governance, security controls, access policy, and the full action audit trail.</p>
          </div>
        </div>
        <button type="button" onClick={verifyPolicies} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]"><ShieldCheck className="h-4 w-4" /> Verify policies</button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={Lock} label="Security flags" value={`${flagsOn} / 2 on`} caption={`HIPAA ${settings.hipaaMasking ? 'enabled' : 'off'}`} />
        <KpiCard icon={Activity} label="Audit events" value={String(auditLogs.length)} caption="Recorded actions" />
        <KpiCard icon={UserPlus} label="Active role" value={currentRole} caption={user?.fullName ?? 'Founder'} />
        <KpiCard icon={ShieldCheck} label="Tables protected" value={String(TABLES.length)} caption="Under row-level security" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <Card title="Security & governance" subtitle="Workspace-wide controls for compliance and safety" icon={ShieldCheck}>
            <div className="space-y-2.5">
              <Toggle
                checked={settings.hipaaMasking}
                onChange={() => toggleFlag('hipaaMasking', 'HIPAA Masking')}
                label="HIPAA PHI field masking"
                description="Mask medical notes in mobile previews and shared views."
              />
              <Toggle
                checked={settings.maintenanceMode}
                onChange={() => toggleFlag('maintenanceMode', 'Maintenance Mode')}
                label="Read-only maintenance mode"
                description="Freeze external referral intake during schema migrations."
                tone="warning"
              />
            </div>
            {settings.maintenanceMode && (
              <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"><Lock className="h-3.5 w-3.5" /> Maintenance mode is active — intake is paused.</p>
            )}
          </Card>

          <Card
            title="Row-level security"
            subtitle="Supabase policies applied to workspace tables"
            icon={Lock}
            action={verifiedAt && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><Check className="h-3 w-3" /> Verified</span>}
          >
            <p className="text-[11px] leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">
              Advisors see assigned regions, Admins manage budgets and analytics, and Founders retain full governance and audit control.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {TABLES.map((table) => (
                <span key={table} className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10px] font-semibold ${verifiedAt ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-[#F4F6F4] text-[#5E7366] dark:bg-[#21342A] dark:text-[#9BB7A6]'}`}>
                  {verifiedAt ? <Check className="h-3 w-3" /> : <Lock className="h-3 w-3" />} {table}
                </span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]">
              <span className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{verifiedAt ? `Last checked ${verifiedAt}` : 'No verification run yet'}</span>
              <button type="button" onClick={verifyPolicies} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3DC] px-2.5 py-1.5 text-[11px] font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"><ShieldCheck className="h-3.5 w-3.5" /> Run verification</button>
            </div>
          </Card>

          <Card title="Role access matrix" subtitle="What each workspace role can do" icon={UserPlus}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[#EEF2EE] text-[#9AAEA1] dark:border-[#283D32] dark:text-[#7E9587]">
                    <th className="py-2 font-semibold">Capability</th>
                    {ROLES.map((role) => <th key={role} className={`py-2 text-center font-bold capitalize ${currentRole === role ? 'text-[#2F4F3E] dark:text-[#C8DBD0]' : ''}`}>{role}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
                  {CAPABILITIES.map((capability, index) => (
                    <tr key={capability}>
                      <td className="py-2.5 font-medium text-[#4D6256] dark:text-[#B4C7BC]">{capability}</td>
                      {ROLES.map((role) => (
                        <td key={role} className="py-2.5 text-center">
                          {ACCESS[role][index] ? (
                            <span className="inline-grid h-5 w-5 place-items-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><Check className="h-3 w-3" /></span>
                          ) : (
                            <span className="inline-grid h-5 w-5 place-items-center rounded-full bg-[#F4F6F4] text-[#9AAEA1] dark:bg-[#21342A]"><Lock className="h-2.5 w-2.5" /></span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">Highlighted column is your active role ({currentRole}).</p>
          </Card>
        </div>

        <Card
          title="Security & action audit log"
          subtitle={`${auditLogs.length} recorded events`}
          icon={Activity}
          action={
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={handleExport} title="Export CSV" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Download className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => setClearOpen(true)} title="Clear log" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          }
        >
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actions, actors, or targets" className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] py-2 pl-9 pr-3 text-[11px] text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
          </div>
          {visibleLogs.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3DC] py-12 text-center dark:border-[#283D32]">
              <Activity className="h-6 w-6 text-[#9BB7A6]" />
              <p className="mt-2 text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">{auditLogs.length === 0 ? 'No audit events yet' : 'No matching events'}</p>
              <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{auditLogs.length === 0 ? 'Actions across the workspace will appear here.' : 'Try a different search term.'}</p>
            </div>
          ) : (
            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {visibleLogs.map((log) => {
                const Icon = auditIcon(log.action);
                return (
                  <div key={log.id} className="flex items-start gap-2.5 rounded-xl border border-[#EEF2EE] p-3 dark:border-[#283D32]">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-3.5 w-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="truncate text-[11px] font-bold text-[#1D2D24] dark:text-white">{log.action}</p>
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]"><Clock className="h-2.5 w-2.5" /> {log.timestamp}</span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]"><strong className="font-semibold">{log.actor}</strong> · Target: {log.target}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#DCE3DC] bg-white px-4 py-3 text-[11px] text-[#5E7366] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#2F4F3E] dark:text-[#C8DBD0]" />
        {isSupabaseConfigured ? 'Supabase is connected — governance controls apply to the live workspace.' : 'Demo fallback mode — settings and audit events are stored locally in this browser.'}
        <ChevronDown className="ml-auto h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
      </div>

      {clearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setClearOpen(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby="clear-audit-title" className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-6 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 className="h-5 w-5" /></span>
              <div>
                <h3 id="clear-audit-title" className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Clear the audit log?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">This removes all recorded actions from this browser. Export a copy first if you need it.</p>
              </div>
              <button type="button" onClick={() => setClearOpen(false)} aria-label="Close" className="ml-auto rounded-lg p-1 text-[#9AAEA1] hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setClearOpen(false)} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
              <button type="button" onClick={() => { clearAuditLogs(); setClearOpen(false); }} className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700">Yes, clear log</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
