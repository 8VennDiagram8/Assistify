import React, { useEffect, useState } from 'react';
import {
  Bell,
  Building2,
  Check,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Mail,
  Moon,
  Palette,
  RefreshCw,
  Settings as SettingsIcon,
  Shield,
  Sun,
  Trash2,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { DEFAULT_SETTINGS } from '../data/seedData';
import { isSupabaseConfigured } from '../lib/supabase';
import type { WorkspaceSettings } from '../types/crm';

type Section = 'organization' | 'automation' | 'appearance' | 'integrations' | 'data';
type ToggleKey = 'autoAssignLeads' | 'smsReminders' | 'offlineSyncEnabled' | 'hipaaMasking' | 'maintenanceMode';

const SECTIONS: Array<{ id: Section; label: string; description: string; icon: LucideIcon }> = [
  { id: 'organization', label: 'Organization', description: 'Name, region & sender', icon: Building2 },
  { id: 'automation', label: 'Automation', description: 'Routing & reminders', icon: Zap },
  { id: 'appearance', label: 'Appearance', description: 'Theme & display', icon: Palette },
  { id: 'integrations', label: 'Integrations', description: 'Connected services', icon: CheckCircle2 },
  { id: 'data', label: 'Data & storage', description: 'Export & reset', icon: Database },
];

const TOGGLES: Array<{ key: ToggleKey; label: string; description: string; icon: LucideIcon }> = [
  { key: 'autoAssignLeads', label: 'Auto-assign referrals', description: 'Route incoming hospital referrals by region automatically.', icon: Zap },
  { key: 'smsReminders', label: 'SMS reminders', description: 'Send families a tour reminder 24 hours before the visit.', icon: Bell },
  { key: 'offlineSyncEnabled', label: 'Offline sync', description: 'Cache the workspace on field advisors’ devices via PWA.', icon: Cloud },
  { key: 'hipaaMasking', label: 'HIPAA masking', description: 'Mask sensitive family details in shared views and exports.', icon: Shield },
  { key: 'maintenanceMode', label: 'Maintenance mode', description: 'Temporarily pause outbound automations for the workspace.', icon: RefreshCw },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const Field: React.FC<{
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, htmlFor, required, error, hint, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">
      {label}
      {required && <span className="ml-0.5 text-[#C0695B]">*</span>}
    </label>
    {children}
    {error ? (
      <p className="mt-1 text-[11px] font-medium text-[#C0695B]">{error}</p>
    ) : hint ? (
      <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{hint}</p>
    ) : null}
  </div>
);

const inputClass = (hasError?: boolean) =>
  `w-full rounded-xl border bg-[#FAFBF9] px-3 py-2.5 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError
      ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15'
      : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const SectionHeading: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <div className="mb-6 border-b border-[#EEF2EE] pb-4 dark:border-[#283D32]">
    <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{title}</h3>
    <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{subtitle}</p>
  </div>
);

const Toggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  icon: LucideIcon;
  label: string;
  description: string;
}> = ({ checked, onChange, icon: Icon, label, description }) => (
  <div className="flex items-start justify-between gap-4 rounded-xl border border-[#EEF2EE] bg-[#FAFBF9] px-4 py-3.5 dark:border-[#283D32] dark:bg-[#111B16]">
    <div className="flex min-w-0 items-start gap-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#1D2D24] dark:text-white">{label}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
      </div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${checked ? 'bg-[#2F4F3E]' : 'bg-[#DCE3DC] dark:bg-[#395D49]'}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  </div>
);

export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    resetDemoData,
    theme,
    toggleTheme,
    notify,
    leads,
    sources,
    requests,
    quotes,
    callLogs,
    budgets,
    budgetExpenses,
    tasks,
    inbox,
    schedules,
  } = useCrm();

  const [section, setSection] = useState<Section>('organization');
  const [draft, setDraft] = useState<WorkspaceSettings>(settings);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resetOpen, setResetOpen] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings);

  useEffect(() => {
    if (!resetOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setResetOpen(false); };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [resetOpen]);

  const patchDraft = (patch: Partial<WorkspaceSettings>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleSave = () => {
    const nextErrors: Record<string, string> = {};
    if (!draft.organizationName.trim()) nextErrors.organizationName = 'This field is required.';
    if (!draft.defaultRegion.trim()) nextErrors.defaultRegion = 'This field is required.';
    if (!EMAIL_PATTERN.test(draft.resendFromEmail.trim())) nextErrors.resendFromEmail = 'Enter a valid sender address.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    updateSettings({
      ...draft,
      organizationName: draft.organizationName.trim(),
      defaultRegion: draft.defaultRegion.trim(),
      resendFromEmail: draft.resendFromEmail.trim(),
    });
  };

  const handleDiscard = () => {
    setDraft(settings);
    setErrors({});
  };

  const handleRestoreDefaults = () => {
    setDraft(DEFAULT_SETTINGS);
    setErrors({});
    notify('Defaults loaded — save to apply', 'info');
  };

  const handleExport = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      workspace: settings,
      leads,
      sources,
      requests,
      quotes,
      callLogs,
      budgets,
      budgetExpenses,
      tasks,
      inbox,
      schedules,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `assistify-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Workspace data exported', 'info');
  };

  const handleReset = () => {
    resetDemoData();
    setResetOpen(false);
    window.setTimeout(() => setDraft(DEFAULT_SETTINGS), 0);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><SettingsIcon className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Settings</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Workspace</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Manage your organization, automations, appearance, and connected services.</p>
          </div>
        </div>
        <button type="button" onClick={handleSave} disabled={!dirty} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31] disabled:opacity-40">
          <Check className="h-4 w-4" /> Save changes
        </button>
      </div>

      {dirty && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C8A96A]/40 bg-[#C8A96A]/10 px-4 py-3 dark:border-[#C8A96A]/30">
          <p className="text-xs font-semibold text-[#7A6438] dark:text-[#E7D3A3]">You have unsaved changes. Save to apply them to this workspace.</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleDiscard} className="rounded-lg border border-[#C8A96A]/50 px-3 py-1.5 text-[11px] font-semibold text-[#7A6438] dark:text-[#E7D3A3]">Discard</button>
            <button type="button" onClick={handleSave} className="rounded-lg bg-[#2F4F3E] px-3 py-1.5 text-[11px] font-semibold text-white">Save now</button>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-3 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AAEA1] dark:text-[#7E9587]">Preferences</p>
          <div className="flex flex-wrap gap-1 lg:flex-col">
            {SECTIONS.map(({ id, label, description, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`flex flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition lg:flex-none ${section === id ? 'bg-[#2F4F3E] text-white' : 'text-[#5E7366] hover:bg-[#F4F6F4] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'}`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold">{label}</span>
                  <span className={`hidden truncate text-[10px] lg:block ${section === id ? 'text-white/70' : 'text-[#9AAEA1] dark:text-[#7E9587]'}`}>{description}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 sm:p-6 dark:border-[#283D32] dark:bg-[#18261F]">
          {section === 'organization' && (
            <>
              <SectionHeading title="Organization" subtitle="Identity and default details used across quotes, emails, and reports." />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Organization name" htmlFor="settings-org" required error={errors.organizationName}>
                  <input id="settings-org" value={draft.organizationName} onChange={(e) => patchDraft({ organizationName: e.target.value })} className={inputClass(Boolean(errors.organizationName))} />
                </Field>
                <Field label="Default region" htmlFor="settings-region" required error={errors.defaultRegion}>
                  <input id="settings-region" value={draft.defaultRegion} onChange={(e) => patchDraft({ defaultRegion: e.target.value })} className={inputClass(Boolean(errors.defaultRegion))} />
                </Field>
                <div className="sm:col-span-2">
                  <Field label="Resend sender address" htmlFor="settings-sender" required error={errors.resendFromEmail} hint="Replies, tour confirmations, and placement packets are sent from this address.">
                    <input id="settings-sender" type="email" value={draft.resendFromEmail} onChange={(e) => patchDraft({ resendFromEmail: e.target.value })} className={inputClass(Boolean(errors.resendFromEmail))} />
                  </Field>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAFBF9] px-4 py-3 dark:bg-[#111B16]">
                <p className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Want to start from the shipped defaults?</p>
                <button type="button" onClick={handleRestoreDefaults} className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3DC] px-3 py-1.5 text-[11px] font-semibold text-[#4D6256] transition hover:bg-white dark:border-[#283D32] dark:text-[#B4C7BC]"><RefreshCw className="h-3 w-3" /> Restore defaults</button>
              </div>
            </>
          )}

          {section === 'automation' && (
            <>
              <SectionHeading title="Automation & notifications" subtitle="Control how Assistify routes work and keeps families informed. Changes are saved with the Save button." />
              <div className="space-y-2.5">
                {TOGGLES.map((item) => (
                  <Toggle key={item.key} checked={draft[item.key]} onChange={() => patchDraft({ [item.key]: !draft[item.key] })} icon={item.icon} label={item.label} description={item.description} />
                ))}
              </div>
              {draft.maintenanceMode && (
                <p className="mt-4 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300"><Shield className="h-3.5 w-3.5" /> Maintenance mode is on — outbound automations are paused.</p>
              )}
            </>
          )}

          {section === 'appearance' && (
            <>
              <SectionHeading title="Appearance" subtitle="Choose how the workspace looks on this device." />
              <p className="mb-3 text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Theme</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => { if (theme === 'dark') toggleTheme(); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${theme === 'light' ? 'border-[#2F4F3E] bg-[#E9EFEA] dark:bg-[#21342A]' : 'border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:bg-[#111B16]'}`}>
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-100 text-amber-700"><Sun className="h-5 w-5" /></span>
                  <span><span className="block text-sm font-bold text-[#1D2D24] dark:text-white">Light</span><span className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Bright, high-contrast workspace</span></span>
                  {theme === 'light' && <Check className="ml-auto h-4 w-4 text-[#2F4F3E] dark:text-[#C8DBD0]" />}
                </button>
                <button type="button" onClick={() => { if (theme === 'light') toggleTheme(); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${theme === 'dark' ? 'border-[#2F4F3E] bg-[#E9EFEA] dark:bg-[#21342A]' : 'border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:bg-[#111B16]'}`}>
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#233B2E] text-[#E7D3A3]"><Moon className="h-5 w-5" /></span>
                  <span><span className="block text-sm font-bold text-[#1D2D24] dark:text-white">Dark</span><span className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Easy on the eyes for evening work</span></span>
                  {theme === 'dark' && <Check className="ml-auto h-4 w-4 text-[#2F4F3E] dark:text-[#C8DBD0]" />}
                </button>
              </div>
              <p className="mt-4 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Theme is stored locally and applied instantly — it does not require saving.</p>
            </>
          )}

          {section === 'integrations' && (
            <>
              <SectionHeading title="Integrations" subtitle="Live status of the services powering this workspace." />
              <div className="space-y-2.5">
                {[
                  { label: 'Supabase database', detail: isSupabaseConfigured ? 'Connected' : 'Demo fallback', ok: isSupabaseConfigured, icon: Database },
                  { label: 'Resend email API', detail: '/api/send-email', ok: true, icon: Mail },
                  { label: 'PWA & offline cache', detail: draft.offlineSyncEnabled ? 'Enabled' : 'Disabled', ok: draft.offlineSyncEnabled, icon: Cloud },
                  { label: 'HIPAA masking', detail: draft.hipaaMasking ? 'Enabled' : 'Disabled', ok: draft.hipaaMasking, icon: Shield },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between gap-3 rounded-xl border border-[#EEF2EE] px-4 py-3 dark:border-[#283D32]">
                    <span className="flex items-center gap-2.5 text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]"><item.icon className="h-4 w-4 text-[#5A7D6A]" /> {item.label}</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${item.ok ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-[#F4F6F4] text-[#768A7E] dark:bg-[#21342A] dark:text-[#9BB7A6]'}`}>
                      {item.ok && <CheckCircle2 className="h-3 w-3" />} {item.detail}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-[#9AAEA1] dark:text-[#7E9587]">When Supabase is not configured, Assistify stores data locally in your browser and simulates email delivery through the API fallback.</p>
            </>
          )}

          {section === 'data' && (
            <>
              <SectionHeading title="Data & storage" subtitle="Take a copy of your workspace or clear local demo data." />
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#EEF2EE] p-4 dark:border-[#283D32]">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Download className="h-4 w-4" /></span>
                  <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">Export workspace data</h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Download all leads, contacts, calls, budgets, and settings as a JSON file.</p>
                  <button type="button" onClick={handleExport} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#2F4F3E] px-3 py-2 text-[11px] font-semibold text-white"><Download className="h-3 w-3" /> Export JSON</button>
                </div>
                <div className="rounded-xl border border-rose-200 p-4 dark:border-rose-500/30">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 className="h-4 w-4" /></span>
                  <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">Reset local demo data</h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Clear every record stored in this browser and restore shipped defaults. This cannot be undone.</p>
                  <button type="button" onClick={() => setResetOpen(true)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"><RefreshCw className="h-3 w-3" /> Reset data</button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: 'Leads', value: leads.length },
                  { label: 'Call logs', value: callLogs.length },
                  { label: 'Tasks', value: tasks.length },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg bg-[#FAFBF9] px-3 py-2 text-center dark:bg-[#111B16]">
                    <p className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{item.value}</p>
                    <p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{item.label}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {resetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setResetOpen(false); }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="reset-title" className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-6 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 className="h-5 w-5" /></span>
              <div>
                <h3 id="reset-title" className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Reset all local data?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">This clears every record stored in this browser, including leads, calls, budgets, and messages.</p>
              </div>
              <button type="button" onClick={() => setResetOpen(false)} aria-label="Close" className="ml-auto rounded-lg p-1 text-[#9AAEA1] hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setResetOpen(false)} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
              <button type="button" onClick={handleReset} className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700">Yes, reset data</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
