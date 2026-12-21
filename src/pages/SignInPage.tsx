import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, Mail, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useCrm } from '../context/CrmContext';

interface SignInPageProps {
  onBack: () => void;
}

export const SignInPage: React.FC<SignInPageProps> = ({ onBack }) => {
  const { signIn, continueAsGuest, theme, toggleTheme } = useCrm();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await signIn(email, password);
    if (res.error) setError(res.error);
    setSubmitting(false);
  };

  const inputClass = 'w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] py-2.5 pl-9 pr-3 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2F4F3E]/15 dark:border-[#283D32] dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F]';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F4F6F4] px-4 py-10 text-[#1D2D24] dark:bg-[#111B16] dark:text-[#E9F0EB]">
      <div className="absolute left-4 top-5 flex items-center gap-2 sm:left-6">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DC] bg-white px-3 py-2 text-xs font-semibold text-[#4D6256] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </button>
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute right-4 top-5 inline-flex items-center gap-2 rounded-xl border border-[#DCE3DC] bg-white px-3 py-2 text-xs font-semibold text-[#2F4F3E] shadow-xs hover:bg-[#E9EFEA] sm:right-6 dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#E9F0EB] dark:hover:bg-[#21342A]"
        aria-label="Toggle dark or light mode"
      >
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        <span className="hidden sm:inline">{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
      </button>

      <div className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-7 shadow-sm dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 rounded-2xl bg-[#233B2E] px-5 py-3 shadow-xs">
            <img src="/images/Logo Main.png" alt="Assistify" className="h-10 w-auto object-contain" />
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E9EFEA] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
            <ShieldCheck className="h-3 w-3" /> Employee access only
          </span>
          <h1 className="font-display mt-3 text-xl font-bold text-[#1D2D24] dark:text-white">Staff sign in</h1>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">
            Sign in to the Assistify CRM. Families and customers should use the contact options on our home page.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="staff-email" className="mb-1 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Work email</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#768A7E]" />
              <input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@assistify.care" required className={inputClass} />
            </div>
          </div>

          <div>
            <label htmlFor="staff-password" className="mb-1 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#768A7E]" />
              <input id="staff-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} className={inputClass} />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#253F31] disabled:opacity-60">
            {submitting ? 'Please wait...' : 'Sign in'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#DCE3DC] dark:bg-[#283D32]" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#768A7E]">or</span>
          <div className="h-px flex-1 bg-[#DCE3DC] dark:bg-[#283D32]" />
        </div>

        <button type="button" onClick={continueAsGuest} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-4 py-2.5 text-sm font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]">
          Explore demo workspace
        </button>
        <p className="mt-3 text-center text-[10px] leading-relaxed text-[#9AAEA1] dark:text-[#7E9587]">
          CRM access is restricted to Assistify employees and invited partners. Need an account? Ask your workspace admin to invite you.
        </p>
      </div>
    </div>
  );
};
