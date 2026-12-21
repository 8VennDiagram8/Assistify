import React from 'react';
import { Check, LogOut, Mail, Moon, Settings, ShieldCheck, Sun, User } from 'lucide-react';
import { useCrm } from '../context/CrmContext';

export const AccountPage: React.FC = () => {
  const { user, currentRole, theme, toggleTheme, signOut, settings } = useCrm();

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><User className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Your Account</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Personal</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Your profile, personal preferences, and current session.</p>
          </div>
        </div>
        <button type="button" onClick={signOut} className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10">
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-5 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><User className="h-4 w-4" /></span>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Profile</h3>
            <p className="text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">The identity you use in this workspace.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#2F4F3E] text-lg font-bold text-white">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">{user?.fullName ?? 'Signed In'}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5E7366] dark:text-[#9BB7A6]"><Mail className="h-3.5 w-3.5" /> {user?.email ?? 'guest@assistify.care'}</p>
          </div>
          <span className="rounded-full bg-[#E9EFEA] px-3 py-1 text-[11px] font-bold capitalize text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{user?.isGuest ? 'Guest' : currentRole}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-5 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Settings className="h-4 w-4" /></span>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Preferences</h3>
            <p className="text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Personal display settings stored on this device.</p>
          </div>
        </div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">Theme</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => { if (theme === 'dark') toggleTheme(); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${theme === 'light' ? 'border-[#2F4F3E] bg-[#E9EFEA] dark:bg-[#21342A]' : 'border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:bg-[#111B16]'}`}>
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-100 text-amber-700"><Sun className="h-5 w-5" /></span>
            <span>
              <span className="block text-sm font-bold text-[#1D2D24] dark:text-white">Light</span>
              <span className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Bright, high-contrast workspace</span>
            </span>
            {theme === 'light' && <Check className="ml-auto h-4 w-4 text-[#2F4F3E] dark:text-[#C8DBD0]" />}
          </button>
          <button type="button" onClick={() => { if (theme === 'light') toggleTheme(); }} className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${theme === 'dark' ? 'border-[#2F4F3E] bg-[#E9EFEA] dark:bg-[#21342A]' : 'border-[#DCE3DC] hover:bg-[#FAFBF9] dark:border-[#283D32] dark:hover:bg-[#111B16]'}`}>
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#233B2E] text-[#E7D3A3]"><Moon className="h-5 w-5" /></span>
            <span>
              <span className="block text-sm font-bold text-[#1D2D24] dark:text-white">Dark</span>
              <span className="text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">Easy on the eyes for evening work</span>
            </span>
            {theme === 'dark' && <Check className="ml-auto h-4 w-4 text-[#2F4F3E] dark:text-[#C8DBD0]" />}
          </button>
        </div>
        <p className="mt-3 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Theme changes apply immediately and are saved locally on this device.</p>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-5 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><ShieldCheck className="h-4 w-4" /></span>
          <div>
            <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Session</h3>
            <p className="text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Details about your current workspace access.</p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl bg-[#FAFBF9] px-4 py-3 dark:bg-[#111B16]">
            <span className="text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">Workspace</span>
            <span className="text-[11px] font-bold text-[#1D2D24] dark:text-white">{settings.organizationName}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#FAFBF9] px-4 py-3 dark:bg-[#111B16]">
            <span className="text-[11px] font-medium text-[#5E7366] dark:text-[#9BB7A6]">Access level</span>
            <span className="text-[11px] font-bold capitalize text-[#1D2D24] dark:text-white">{user?.isGuest ? 'Guest' : currentRole}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
