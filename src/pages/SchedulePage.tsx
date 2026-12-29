import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarClock,
  Pencil,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Handshake,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  User,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { sendEmailViaResend } from '../lib/supabase';
import type { ScheduleEvent } from '../types/crm';

type EventType = ScheduleEvent['eventType'];
type EventStatus = ScheduleEvent['status'];

interface ScheduleFormState {
  title: string;
  eventType: EventType;
  seekerName: string;
  date: string;
  time: string;
  location: string;
  advisor: string;
  status: EventStatus;
  notes: string;
}

const EVENT_TYPES: EventType[] = [
  'Facility Tour',
  'Home Assessment',
  'Family Consult',
  'Caregiver Shift',
];
const EVENT_STATUSES: EventStatus[] = ['Confirmed', 'Pending', 'Completed'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EVENT_META: Record<EventType, { icon: LucideIcon; chip: string; dot: string }> = {
  'Facility Tour': {
    icon: Building2,
    chip: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  'Home Assessment': {
    icon: ClipboardList,
    chip: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
  'Family Consult': {
    icon: Users,
    chip: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  'Caregiver Shift': {
    icon: Handshake,
    chip: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
};
const STATUS_TONE: Record<EventStatus, string> = {
  Confirmed: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
  Pending: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Completed: 'bg-[#F4F6F4] text-[#5E7366] dark:bg-[#21342A] dark:text-[#9BB7A6]',
};

const toISODate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const parseTime = (value: string) => {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value.trim());
  if (!match) return 0;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return hour * 60 + minute;
};

const sortByWhen = (a: ScheduleEvent, b: ScheduleEvent) =>
  a.date.localeCompare(b.date) || parseTime(a.time) - parseTime(b.time);

const makeEmptyForm = (date: string): ScheduleFormState => ({
  title: '',
  eventType: 'Facility Tour',
  seekerName: '',
  date,
  time: '10:00 AM',
  location: '',
  advisor: 'Maya Lin',
  status: 'Confirmed',
  notes: '',
});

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

const InputIcon: React.FC<{ icon: LucideIcon }> = ({ icon: Icon }) => (
  <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
);

const SelectChevron: React.FC = () => (
  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
);

const fieldClass = (hasError?: boolean) =>
  `w-full appearance-none rounded-xl border bg-[#FAFBF9] py-2.5 pl-10 pr-9 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError
      ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15'
      : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-3">
    <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[#5A7D6A] dark:text-[#9BB7A6]">{children}</span>
    <span className="h-px flex-1 bg-[#EEF2EE] dark:bg-[#283D32]" />
  </div>
);

const StatCard: React.FC<{
  icon: LucideIcon;
  label: string;
  value: string;
  caption: string;
}> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
        <Icon className="h-4.5 w-4.5" />
      </span>
      <CalendarClock className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const EmptyState: React.FC<{
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white px-6 py-10 text-center dark:border-[#283D32] dark:bg-[#18261F]">
    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]">
      <Icon className="h-5 w-5" />
    </span>
    <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h4>
    <p className="mt-1 max-w-xs text-xs text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#253F31]">
        <Plus className="h-3.5 w-3.5" /> {actionLabel}
      </button>
    )}
  </div>
);

export const SchedulePage: React.FC = () => {
  const {
    schedules,
    addSchedule,
    updateSchedule,
    updateScheduleStatus,
    removeSchedule,
    leads,
    globalSearch,
    notify,
  } = useCrm();

  const today = new Date();
  const todayISO = toISODate(today);
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [typeFilter, setTypeFilter] = useState<'All' | EventType>('All');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleFormState>(makeEmptyForm(todayISO));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const query = globalSearch.toLowerCase();
  const filtered = schedules.filter(
    (event) =>
      (typeFilter === 'All' || event.eventType === typeFilter) &&
      (!query ||
        `${event.title} ${event.seekerName} ${event.eventType} ${event.location} ${event.advisor}`
          .toLowerCase()
          .includes(query))
  );

  const eventsByDate = filtered.reduce<Record<string, ScheduleEvent[]>>((acc, event) => {
    (acc[event.date] ??= []).push(event);
    return acc;
  }, {});
  Object.values(eventsByDate).forEach((events) => events.sort(sortByWhen));

  const upcoming = filtered
    .filter((event) => event.date >= todayISO && event.status !== 'Completed')
    .sort(sortByWhen);
  const monthPrefix = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}`;
  const thisMonthCount = filtered.filter((event) => event.date.startsWith(monthPrefix)).length;
  const pendingCount = filtered.filter((event) => event.status === 'Pending').length;
  const completedCount = filtered.filter((event) => event.status === 'Completed').length;
  const selectedEvents = eventsByDate[selectedDate] ?? [];

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) return null;
    const date = toISODate(new Date(year, month, day));
    return { date, day, isToday: date === todayISO };
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingId(null);
    setErrors({});
  };

  const openDialog = (date?: string) => {
    setEditingId(null);
    setForm(makeEmptyForm(date ?? selectedDate));
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (event: ScheduleEvent) => {
    setEditingId(event.id);
    setForm({
      title: event.title,
      eventType: event.eventType,
      seekerName: event.seekerName,
      date: event.date,
      time: event.time,
      location: event.location,
      advisor: event.advisor,
      status: event.status,
      notes: event.notes ?? '',
    });
    setErrors({});
    setDialogOpen(true);
  };

  useEffect(() => {
    if (!dialogOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDialog();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [dialogOpen]);

  const patchForm = (patch: Partial<ScheduleFormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!form.title.trim()) nextErrors.title = 'This field is required.';
    if (!form.seekerName.trim()) nextErrors.seekerName = 'This field is required.';
    if (!form.date) nextErrors.date = 'Choose a date.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const payload = {
      title: form.title.trim(),
      eventType: form.eventType,
      seekerName: form.seekerName.trim(),
      date: form.date,
      time: form.time.trim() || '10:00 AM',
      location: form.location.trim() || 'TBD',
      advisor: form.advisor.trim() || 'Maya Lin',
      status: form.status,
      notes: form.notes.trim(),
    };
    if (editingId) updateSchedule(editingId, payload);
    else addSchedule(payload);
    setSelectedDate(form.date);
    const [y, m] = form.date.split('-').map(Number);
    setViewDate(new Date(y, m - 1, 1));
    closeDialog();
  };

  const sendReminder = async (event: ScheduleEvent) => {
    const lead = leads.find((item) => item.seniorName === event.seekerName);
    if (!lead?.email) {
      notify('No family email on file for this seeker', 'warning');
      return;
    }
    const res = await sendEmailViaResend({
      to: lead.email,
      recipientName: lead.familyContact,
      subject: `Reminder: ${event.title} for ${event.seekerName}`,
      body: `A reminder from Assistify: ${event.title} is scheduled for ${event.date} at ${event.time} (${event.location}). Your advisor ${event.advisor} will be there.`,
      category: 'tour_confirmation',
    });
    notify(res.simulated ? `Reminder queued for ${lead.familyContact}` : `Reminder sent to ${lead.email}`);
  };

  const selectedLabel = new Date(`${selectedDate}T00:00:00`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Schedule</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Field ops</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Plan tours, assessments, and family consults — and see what is coming up next.</p>
          </div>
        </div>
        <button type="button" onClick={() => openDialog()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]">
          <Plus className="h-4 w-4" /> New event
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarDays}
          label={viewDate.getMonth() === today.getMonth() && viewDate.getFullYear() === today.getFullYear() ? 'This month' : viewDate.toLocaleDateString('en-US', { month: 'long' })}
          value={String(thisMonthCount)}
          caption="Appointments scheduled"
        />
        <StatCard icon={Clock} label="Upcoming" value={String(upcoming.length)} caption="Still to be visited" />
        <StatCard icon={CalendarClock} label="Pending" value={String(pendingCount)} caption="Awaiting confirmation" />
        <StatCard icon={Check} label="Completed" value={String(completedCount)} caption="Visits wrapped up" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...EVENT_TYPES] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                typeFilter === type
                  ? 'bg-[#2F4F3E] text-white'
                  : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Showing {filtered.length} of {schedules.length} events</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">
                  {viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
                <p className="mt-0.5 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Select a day to view its agenda</p>
              </div>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setViewDate(new Date(year, month - 1, 1))} aria-label="Previous month" className="rounded-lg p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => { setViewDate(new Date(today.getFullYear(), today.getMonth(), 1)); setSelectedDate(todayISO); }} className="rounded-lg border border-[#DCE3DC] px-2.5 py-1.5 text-[11px] font-semibold text-[#4D6256] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
                  Today
                </button>
                <button type="button" onClick={() => setViewDate(new Date(year, month + 1, 1))} aria-label="Next month" className="rounded-lg p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wide text-[#9AAEA1] dark:text-[#7E9587]">
              {WEEKDAYS.map((day) => <span key={day} className="py-1">{day}</span>)}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((cell, index) =>
                cell ? (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelectedDate(cell.date)}
                    className={`min-h-[82px] rounded-xl border p-1.5 text-left transition ${
                      selectedDate === cell.date
                        ? 'border-[#2F4F3E] bg-[#E9EFEA] dark:border-[#9BB7A6] dark:bg-[#21342A]'
                        : 'border-transparent hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]'
                    }`}
                  >
                    <span className={`inline-grid h-5 w-5 place-items-center rounded-full text-[11px] font-semibold ${
                      cell.isToday
                        ? 'bg-[#2F4F3E] text-white'
                        : selectedDate === cell.date
                          ? 'text-[#2F4F3E] dark:text-white'
                          : 'text-[#4D6256] dark:text-[#B4C7BC]'
                    }`}>
                      {cell.day}
                    </span>
                    <div className="mt-1 space-y-0.5">
                      {(eventsByDate[cell.date] ?? []).slice(0, 2).map((event) => (
                        <span key={event.id} className={`block truncate rounded px-1 py-0.5 text-[9px] font-semibold ${EVENT_META[event.eventType].chip}`} title={event.title}>
                          {event.title}
                        </span>
                      ))}
                      {(eventsByDate[cell.date]?.length ?? 0) > 2 && (
                        <span className="block px-1 text-[9px] text-[#768A7E] dark:text-[#9BB7A6]">+{(eventsByDate[cell.date]?.length ?? 0) - 2} more</span>
                      )}
                    </div>
                  </button>
                ) : (
                  <div key={`blank-${index}`} className="min-h-[82px]" />
                )
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" />
                <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">{selectedLabel}</h3>
                <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{selectedEvents.length}</span>
              </div>
              <button type="button" onClick={() => openDialog(selectedDate)} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3DC] px-2.5 py-1.5 text-[11px] font-semibold text-[#4D6256] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
                <Plus className="h-3 w-3" /> Add event
              </button>
            </div>
            {selectedEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#DCE3DC] py-6 text-center text-xs text-[#9AAEA1] dark:border-[#283D32] dark:text-[#7E9587]">
                Nothing scheduled for this day.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedEvents.map((event) => {
                  const Icon = EVENT_META[event.eventType].icon;
                  return (
                    <div key={event.id} className="flex items-start gap-3 rounded-xl border border-[#EEF2EE] p-3 dark:border-[#283D32]">
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${EVENT_META[event.eventType].chip}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{event.title}</p>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_TONE[event.status]}`}>{event.status}</span>
                        </div>
                        <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">
                          <Clock className="h-3 w-3" /> {event.time} · <MapPin className="h-3 w-3" /> {event.location}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{event.seekerName} · {event.advisor}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button type="button" onClick={() => openEdit(event)} title={`Edit ${event.title}`} className="rounded-lg p-1 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => removeSchedule(event.id)} title="Remove event" className="rounded-lg p-1 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" />
              <h3 className="font-display text-sm font-bold text-[#1D2D24] dark:text-white">Upcoming events</h3>
            </div>
            <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{upcoming.length}</span>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming events"
              description="Book a tour, assessment, or consult and it will appear here."
              actionLabel="New event"
              onAction={() => openDialog()}
            />
          ) : (
            <div className="max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
              {upcoming.map((event) => {
                const eventDate = new Date(`${event.date}T00:00:00`);
                const Icon = EVENT_META[event.eventType].icon;
                return (
                  <div key={event.id} className="rounded-xl border border-[#EEF2EE] p-3 transition hover:border-[#DCE3DC] dark:border-[#283D32] dark:hover:border-[#395D49]">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => { setSelectedDate(event.date); setViewDate(new Date(eventDate.getFullYear(), eventDate.getMonth(), 1)); }}
                        className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-[#F4F6F4] py-1.5 transition hover:bg-[#E9EFEA] dark:bg-[#21342A] dark:hover:bg-[#2E4B3B]"
                        title="Show on calendar"
                      >
                        <span className="text-[9px] font-bold uppercase tracking-wide text-[#5A7D6A] dark:text-[#9BB7A6]">{eventDate.toLocaleDateString('en-US', { month: 'short' })}</span>
                        <span className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{eventDate.getDate()}</span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{event.title}</p>
                          <div className="flex shrink-0 items-center gap-1">
                            <button type="button" onClick={() => openEdit(event)} title={`Edit ${event.title}`} className="rounded-lg p-1 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                            <button type="button" onClick={() => removeSchedule(event.id)} title="Remove event" className="rounded-lg p-1 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="mt-0.5 inline-flex flex-wrap items-center gap-1 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">
                          <Clock className="h-3 w-3" /> {event.time} · <MapPin className="h-3 w-3" /> {event.location}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">
                          <User className="h-3 w-3" /> {event.seekerName} · {event.advisor}
                        </p>
                        {event.notes && (
                          <p className="mt-0.5 truncate text-[11px] italic text-[#9AAEA1] dark:text-[#7E9587]">{event.notes}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-semibold ${EVENT_META[event.eventType].chip}`}>
                            <Icon className="h-3 w-3" /> {event.eventType}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => sendReminder(event)} title="Send reminder" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5A7D6A] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                              <Mail className="h-3.5 w-3.5" />
                            </button>
                            <div className="relative">
                              <select
                                value={event.status}
                                onChange={(e) => updateScheduleStatus(event.id, e.target.value as EventStatus)}
                                aria-label={`Status for ${event.title}`}
                                className={`w-auto appearance-none rounded-lg border border-[#DCE3DC] py-1.5 pl-2.5 pr-7 text-[11px] font-semibold transition focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] ${STATUS_TONE[event.status]}`}
                              >
                                {EVENT_STATUSES.map((status) => <option key={status}>{status}</option>)}
                              </select>
                              <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 opacity-60" aria-hidden="true" />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14231B]/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDialog();
          }}
        >
          <form
            noValidate
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-modal-title"
            aria-describedby="schedule-modal-description"
            className="relative my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]"
          >
            <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 id="schedule-modal-title" className="font-display text-lg font-bold leading-tight text-[#1D2D24] dark:text-white">{editingId ? 'Edit appointment' : 'New appointment'}</h3>
                <p id="schedule-modal-description" className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">Book a visit and it will appear on the calendar and in upcoming events.</p>
              </div>
              <button type="button" onClick={closeDialog} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:hover:bg-[#21342A] dark:hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[58vh] space-y-5 overflow-y-auto px-6 py-5">
              <div className="space-y-4">
                <SectionTitle>Appointment</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Title" htmlFor="event-title" required error={errors.title}>
                    <div className="relative"><InputIcon icon={CalendarDays} /><input id="event-title" autoFocus value={form.title} onChange={(e) => patchForm({ title: e.target.value })} placeholder="e.g. Oakridge Community Tour" className={fieldClass(Boolean(errors.title))} /></div>
                  </Field>
                  <Field label="Event type" htmlFor="event-type">
                    <div className="relative"><InputIcon icon={ClipboardList} /><select id="event-type" value={form.eventType} onChange={(e) => patchForm({ eventType: e.target.value as EventType })} className={fieldClass()}>{EVENT_TYPES.map((type) => <option key={type}>{type}</option>)}</select><SelectChevron /></div>
                  </Field>
                  <Field label="Care seeker" htmlFor="event-seeker" required error={errors.seekerName} hint="Pick an existing seeker or type a name.">
                    <div className="relative"><InputIcon icon={User} /><input id="event-seeker" list="event-seeker-options" value={form.seekerName} onChange={(e) => patchForm({ seekerName: e.target.value })} placeholder="e.g. Eleanor Whitfield" className={fieldClass(Boolean(errors.seekerName))} />
                      <datalist id="event-seeker-options">{leads.map((lead) => <option key={lead.id} value={lead.seniorName} />)}</datalist>
                    </div>
                  </Field>
                  <Field label="Status" htmlFor="event-status">
                    <div className="relative"><InputIcon icon={Check} /><select id="event-status" value={form.status} onChange={(e) => patchForm({ status: e.target.value as EventStatus })} className={fieldClass()}>{EVENT_STATUSES.map((status) => <option key={status}>{status}</option>)}</select><SelectChevron /></div>
                  </Field>
                </div>
              </div>
              <div className="space-y-4">
                <SectionTitle>When &amp; where</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Date" htmlFor="event-date" required error={errors.date}>
                    <div className="relative"><InputIcon icon={CalendarDays} /><input id="event-date" type="date" value={form.date} onChange={(e) => patchForm({ date: e.target.value })} className={fieldClass(Boolean(errors.date))} /></div>
                  </Field>
                  <Field label="Time" htmlFor="event-time">
                    <div className="relative"><InputIcon icon={Clock} /><input id="event-time" value={form.time} onChange={(e) => patchForm({ time: e.target.value })} placeholder="10:00 AM" className={fieldClass()} /></div>
                  </Field>
                  <Field label="Location" htmlFor="event-location">
                    <div className="relative"><InputIcon icon={MapPin} /><input id="event-location" value={form.location} onChange={(e) => patchForm({ location: e.target.value })} placeholder="e.g. Oakridge Senior Community" className={fieldClass()} /></div>
                  </Field>
                  <Field label="Advisor" htmlFor="event-advisor">
                    <div className="relative"><InputIcon icon={Users} /><input id="event-advisor" value={form.advisor} onChange={(e) => patchForm({ advisor: e.target.value })} placeholder="Maya Lin" className={fieldClass()} /></div>
                  </Field>
                  <Field label="Notes" htmlFor="event-notes">
                    <div className="relative"><MessageSquare className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9AAEA1]" aria-hidden="true" /><textarea id="event-notes" rows={2} value={form.notes} onChange={(e) => patchForm({ notes: e.target.value })} placeholder="Anything the team should know..." className={`${fieldClass()} py-2.5`} /></div>
                  </Field>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
              <p className="text-[11px] text-[#768A7E] dark:text-[#829B8D]"><span className="text-[#C0695B]">*</span> Required fields</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={closeDialog} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">Cancel</button>
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31] focus:outline-none focus:ring-2 focus:ring-[#2F4F3E]/30">
                  <Check className="h-3.5 w-3.5" /> {editingId ? 'Save changes' : 'Book event'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
