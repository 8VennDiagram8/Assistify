import React, { useEffect, useState } from 'react';
import {
  ChartColumn,
  Check,
  ChevronDown,
  Clock,
  Download,
  MessageSquareHeart,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { FeedbackItem } from '../types/crm';

type Status = FeedbackItem['status'];
type Category = FeedbackItem['category'];
type FeedbackDialog = { mode: 'add' } | { mode: 'edit'; item: FeedbackItem } | null;

const CATEGORIES: Category[] = ['UX & Mobile PWA', 'Lead Routing', 'Caregiver Matching', 'Reporting'];
const STATUSES: Status[] = ['Open', 'Reviewed', 'Shipped'];
const STATUS_TONE: Record<Status, string> = {
  Open: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  Reviewed: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Shipped: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
};
const STATUS_BAR: Record<Status, string> = {
  Open: '#5B8FA8',
  Reviewed: '#C8A96A',
  Shipped: '#2F4F3E',
};
const CATEGORY_COLORS = ['#2F4F3E', '#C8A96A', '#5A7D6A', '#5B8FA8'];

interface FeedbackForm {
  category: Category;
  rating: number;
  comment: string;
}
const EMPTY_FORM: FeedbackForm = { category: 'UX & Mobile PWA', rating: 5, comment: '' };

const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

const KpiCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>
      <TrendingUp className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const Card: React.FC<{ title: string; subtitle?: string; icon?: LucideIcon; children: React.ReactNode }> = ({ title, subtitle, icon: Icon, children }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-start gap-2.5">
      {Icon && <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4 w-4" /></span>}
      <div>
        <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">{subtitle}</p>}
      </div>
    </div>
    <div className="mb-5 mt-4" />
    {children}
  </div>
);

const Field: React.FC<{ label: string; htmlFor: string; required?: boolean; error?: string; children: React.ReactNode }> = ({ label, htmlFor, required, error, children }) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">{label}{required && <span className="ml-0.5 text-[#C0695B]">*</span>}</label>
    {children}
    {error && <p className="mt-1 text-[11px] font-medium text-[#C0695B]">{error}</p>}
  </div>
);

const inputClass = (hasError?: boolean) =>
  `w-full appearance-none rounded-xl border bg-[#FAFBF9] px-3 py-2.5 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15' : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const Stars: React.FC<{ rating: number; size?: string }> = ({ rating, size = 'h-3.5 w-3.5' }) => (
  <span className="inline-flex items-center gap-0.5">
    {Array.from({ length: 5 }, (_, index) => (
      <Star key={index} className={`${size} ${index < rating ? 'fill-[#C8A96A] text-[#C8A96A]' : 'text-[#DCE3DC] dark:text-[#395D49]'}`} />
    ))}
  </span>
);

export const UserFeedbackPage: React.FC = () => {
  const {
    user, feedback, addFeedback, updateFeedback, updateFeedbackStatus, removeFeedback, notify,
  } = useCrm();

  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | Category>('All');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<FeedbackDialog>(null);
  const [form, setForm] = useState<FeedbackForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const total = feedback.length;
  const average = total ? (feedback.reduce((sum, item) => sum + item.rating, 0) / total).toFixed(1) : '0.0';
  const openCount = feedback.filter((item) => item.status === 'Open').length;
  const shippedCount = feedback.filter((item) => item.status === 'Shipped').length;
  const ratingRows = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: feedback.filter((item) => item.rating === stars).length }));
  const ratingMax = Math.max(1, ...ratingRows.map((row) => row.count));
  const categoryRows = CATEGORIES.map((category, index) => {
    const items = feedback.filter((item) => item.category === category);
    return {
      category,
      count: items.length,
      avg: items.length ? (items.reduce((sum, item) => sum + item.rating, 0) / items.length).toFixed(1) : '—',
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    };
  });
  const categoryMax = Math.max(1, ...categoryRows.map((row) => row.count));
  const statusRows = STATUSES.map((status) => ({ status, count: feedback.filter((item) => item.status === status).length }));
  const statusMax = Math.max(1, ...statusRows.map((row) => row.count));

  const query = search.toLowerCase();
  const visible = feedback.filter((item) => {
    const statusMatch = statusFilter === 'All' || item.status === statusFilter;
    const categoryMatch = categoryFilter === 'All' || item.category === categoryFilter;
    const searchMatch = !query || `${item.comment} ${item.submittedBy} ${item.role} ${item.category}`.toLowerCase().includes(query);
    return statusMatch && categoryMatch && searchMatch;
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

  const closeDialog = () => { setDialog(null); setErrors({}); };

  const openAdd = () => { setForm(EMPTY_FORM); setErrors({}); setDialog({ mode: 'add' }); };

  const openEdit = (item: FeedbackItem) => {
    setForm({ category: item.category, rating: item.rating, comment: item.comment });
    setErrors({});
    setDialog({ mode: 'edit', item });
  };

  const patchForm = (patch: Partial<FeedbackForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.comment.trim()) nextErrors.comment = 'Tell us what is on your mind.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (dialog?.mode === 'edit') {
      updateFeedback(dialog.item.id, {
        category: form.category,
        rating: form.rating,
        comment: form.comment.trim(),
      });
    } else {
      addFeedback({
        submittedBy: user?.fullName || 'Team Member',
        role: user?.role || 'advisor',
        rating: form.rating,
        category: form.category,
        comment: form.comment.trim(),
      });
    }
    closeDialog();
  };

  const handleExport = () => {
    const rows = [
      ['Submitted by', 'Role', 'Category', 'Rating', 'Status', 'Date', 'Comment'],
      ...feedback.map((item) => [
        item.submittedBy,
        item.role,
        item.category,
        String(item.rating),
        item.status,
        item.createdAt,
        item.comment,
      ]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `assistify-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Feedback exported (CSV)');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><MessageSquareHeart className="h-5 w-5" /></span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">User Feedback</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Product</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Capture field-ops friction and feature ideas, then track them through to launch.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DC] bg-white px-3 py-2.5 text-xs font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]"><Download className="h-4 w-4" /> Export CSV</button>
          <button type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]"><Plus className="h-4 w-4" /> Submit feedback</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={MessageSquareHeart} label="Submissions" value={String(total)} caption="Across the team" />
        <KpiCard icon={Star} label="Average rating" value={`${average} / 5`} caption="From all submissions" />
        <KpiCard icon={Clock} label="Open items" value={String(openCount)} caption="Awaiting founder review" />
        <KpiCard icon={Check} label="Shipped" value={String(shippedCount)} caption={`${percent(shippedCount, total)}% of all feedback`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Rating distribution" subtitle="How the team is scoring the product">
          <div className="space-y-3">
            {ratingRows.map((row) => (
              <div key={row.stars}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5"><Stars rating={row.stars} size="h-3 w-3" /></span>
                  <span className="font-bold text-[#1D2D24] dark:text-white">{row.count}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full bg-[#C8A96A]" style={{ width: `${(row.count / ratingMax) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Feedback by category" subtitle="Volume and average score per area">
          <div className="space-y-3.5">
            {categoryRows.map((row) => (
              <div key={row.category}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold text-[#1D2D24] dark:text-white">{row.category}</span>
                  <span className="shrink-0 text-[#9AAEA1] dark:text-[#7E9587]">{row.count} · <strong className="text-[#2F4F3E] dark:text-[#C8DBD0]">{row.avg}</strong></span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full" style={{ width: `${(row.count / categoryMax) * 100}%`, backgroundColor: row.color }} /></div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Review pipeline" subtitle="Status of every submission" icon={ChartColumn}>
          <div className="space-y-3.5">
            {statusRows.map((row) => (
              <div key={row.status}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#1D2D24] dark:text-white">{row.status}</span>
                  <span className="font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">{row.count}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#EEF2EE] dark:bg-[#21342A]"><div className="h-full rounded-full" style={{ width: `${(row.count / statusMax) * 100}%`, backgroundColor: STATUS_BAR[row.status] }} /></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...STATUSES] as const).map((status) => (
            <button key={status} type="button" onClick={() => setStatusFilter(status)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${statusFilter === status ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{status}</button>
          ))}
          <span className="mx-1 h-4 w-px bg-[#DCE3DC] dark:bg-[#283D32]" />
          {(['All', ...CATEGORIES] as const).map((category) => (
            <button key={category} type="button" onClick={() => setCategoryFilter(category)} className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${categoryFilter === category ? 'bg-[#2F4F3E] text-white' : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6]'}`}>{category}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search feedback" className="w-44 rounded-xl border border-[#DCE3DC] bg-white py-2 pl-9 pr-3 text-[11px] text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#18261F] dark:text-white" />
          </div>
          <span className="text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{visible.length} shown</span>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white px-6 py-12 text-center dark:border-[#283D32] dark:bg-[#18261F]">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A]"><MessageSquareHeart className="h-5 w-5" /></span>
          <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">{feedback.length === 0 ? 'No feedback yet' : 'No matching feedback'}</h4>
          <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{feedback.length === 0 ? 'Share the first product or field-ops insight with the founders.' : 'Try another filter or search term.'}</p>
          <button type="button" onClick={openAdd} className="mt-4 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white">Submit feedback</button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((item) => (
            <div key={item.id} className="flex flex-col rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-md bg-[#E9EFEA] px-2 py-1 text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{item.category}</span>
                <Stars rating={item.rating} />
              </div>
              <p className="mt-3 flex-1 text-xs leading-relaxed text-[#4D6256] dark:text-[#B4C7BC]">{item.comment}</p>
              <div className="mt-3 flex items-center gap-2 border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#2F4F3E] text-[9px] font-bold text-white">{item.submittedBy.slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-[#1D2D24] dark:text-white">{item.submittedBy}</p>
                  <p className="truncate text-[10px] capitalize text-[#9AAEA1] dark:text-[#7E9587]">{item.role} · {item.createdAt}</p>
                </div>
                <button type="button" onClick={() => openEdit(item)} title="Edit feedback" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button>
                <button type="button" onClick={() => removeFeedback(item.id)} title="Remove feedback" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_TONE[item.status]}`}>{item.status}</span>
                <div className="relative">
                  <select value={item.status} onChange={(e) => updateFeedbackStatus(item.id, e.target.value as Status)} aria-label={`Status for ${item.category} feedback`} className="w-auto appearance-none rounded-lg border border-[#DCE3DC] bg-white py-1.5 pl-2.5 pr-7 text-[11px] font-semibold text-[#4D6256] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#B4C7BC]">
                    {STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#9AAEA1]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {dialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) closeDialog(); }}>
          <form noValidate onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="feedback-dialog-title" className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white"><MessageSquareHeart className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h3 id="feedback-dialog-title" className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">{dialog.mode === 'edit' ? 'Edit feedback' : 'Submit feedback'}</h3>
                <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Share workflow friction, ideas, or something that is working well.</p>
              </div>
              <button type="button" onClick={closeDialog} aria-label="Close" className="rounded-lg p-1.5 text-[#768A7E] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category" htmlFor="feedback-category">
                  <div className="relative">
                    <select id="feedback-category" value={form.category} onChange={(e) => patchForm({ category: e.target.value as Category })} className={`${inputClass()} appearance-none`}>
                      {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" />
                  </div>
                </Field>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">Rating</p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((value) => (
                      <button key={value} type="button" onClick={() => patchForm({ rating: value })} aria-label={`${value} stars`} className="rounded-lg p-0.5 transition hover:scale-110">
                        <Star className={`h-6 w-6 ${value <= form.rating ? 'fill-[#C8A96A] text-[#C8A96A]' : 'text-[#DCE3DC] dark:text-[#395D49]'}`} />
                      </button>
                    ))}
                    <span className="ml-2 text-[11px] font-semibold text-[#5E7366] dark:text-[#9BB7A6]">{form.rating}/5</span>
                  </div>
                </div>
              </div>
              <Field label="Your feedback" htmlFor="feedback-comment" required error={errors.comment}>
                <textarea id="feedback-comment" rows={5} autoFocus value={form.comment} onChange={(e) => patchForm({ comment: e.target.value })} placeholder="What should we improve, or what is working well?" className={`${inputClass(Boolean(errors.comment))} resize-none`} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
              <button type="button" onClick={closeDialog} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31]">{dialog.mode === 'edit' ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} {dialog.mode === 'edit' ? 'Save changes' : 'Submit feedback'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
