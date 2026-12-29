import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeDollarSign,
  CalendarClock,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  ClipboardList,
  FileText,
  Filter,
  Handshake,
  Inbox,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { PhoneInput } from '../components/PhoneInput';
import { useCrm } from '../context/CrmContext';
import { sendEmailViaResend } from '../lib/supabase';
import type {
  CareLevel,
  CareRequest,
  LeadSeeker,
  LeadStage,
  Quote,
  QuoteStatus,
  RequestStatus,
  UrgencyLevel,
} from '../types/crm';

type LeadTab = 'pipeline' | 'requests' | 'quotes';
type DialogKind = 'seeker' | 'request' | 'quote';
type DialogState = { type: DialogKind; id?: string } | null;

interface LeadsFormState {
  seniorName: string;
  familyContact: string;
  relationship: string;
  email: string;
  phone: string;
  city: string;
  careLevel: CareLevel;
  urgency: UrgencyLevel;
  budget: string;
  notes: string;
  monthlyRate: string;
  setupFee: string;
  termMonths: string;
  validUntil: string;
}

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
const RELATIONSHIPS = ['Family', 'Son / Daughter', 'Spouse', 'Caregiver', 'Friend', 'Other'];
const REQUEST_STATUSES: RequestStatus[] = ['New', 'Contacted', 'Scheduled', 'Converted'];
const QUOTE_STATUSES: QuoteStatus[] = ['Draft', 'Sent', 'Accepted', 'Declined'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STAGE_DOT: Record<LeadStage, string> = {
  'New Inquiry': 'bg-sky-500',
  Assessment: 'bg-violet-500',
  Touring: 'bg-amber-500',
  'Placement Pending': 'bg-orange-500',
  Placed: 'bg-emerald-500',
  Closed: 'bg-[#9BB7A6]',
};
const REQUEST_TONE: Record<RequestStatus, string> = {
  New: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
  Contacted: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
  Scheduled: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  Converted: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
};
const EMPTY_FORM: LeadsFormState = {
  seniorName: '',
  familyContact: '',
  relationship: 'Family',
  email: '',
  phone: '',
  city: 'Oakridge',
  careLevel: 'Assisted Living',
  urgency: '30 Days',
  budget: '5500',
  notes: '',
  monthlyRate: '5500',
  setupFee: '1500',
  termMonths: '12',
  validUntil: '',
};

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

const fieldClass = (hasError?: boolean) =>
  `w-full appearance-none rounded-xl border bg-[#FAFBF9] py-2.5 pl-10 pr-9 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError
      ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15'
      : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const compactSelectClass =
  'w-auto appearance-none rounded-lg border border-[#DCE3DC] bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-[#1D2D24] transition focus:border-[#2F4F3E] focus:outline-none focus:ring-2 focus:ring-[#2F4F3E]/15 dark:border-[#283D32] dark:bg-[#111B16] dark:text-white';

const SelectChevron: React.FC = () => (
  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
);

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
      <TrendingUp className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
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
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DCE3DC] bg-white px-6 py-12 text-center dark:border-[#283D32] dark:bg-[#18261F]">
    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]">
      <Icon className="h-5 w-5" />
    </span>
    <h4 className="mt-3 font-display text-sm font-bold text-[#1D2D24] dark:text-white">{title}</h4>
    <p className="mt-1 max-w-sm text-xs text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#253F31]">
        <Plus className="h-3.5 w-3.5" /> {actionLabel}
      </button>
    )}
  </div>
);

const Modal: React.FC<{
  title: string;
  description: string;
  icon: LucideIcon;
  saveLabel: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, description, icon: Icon, saveLabel, onClose, onSubmit, wide, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14231B]/70 p-4 backdrop-blur-sm"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <form
      noValidate
      onSubmit={onSubmit}
      role="dialog"
      aria-modal="true"
      aria-labelledby="leads-modal-title"
      aria-describedby="leads-modal-description"
      className={`relative my-auto w-full overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F] ${wide ? 'max-w-2xl' : 'max-w-xl'}`}
    >
      <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="leads-modal-title" className="font-display text-lg font-bold leading-tight text-[#1D2D24] dark:text-white">{title}</h3>
          <p id="leads-modal-description" className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{description}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:hover:bg-[#21342A] dark:hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[58vh] space-y-5 overflow-y-auto px-6 py-5">{children}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
        <p className="text-[11px] text-[#768A7E] dark:text-[#829B8D]"><span className="text-[#C0695B]">*</span> Required fields</p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
            Cancel
          </button>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31] focus:outline-none focus:ring-2 focus:ring-[#2F4F3E]/30">
            <Check className="h-3.5 w-3.5" /> {saveLabel}
          </button>
        </div>
      </div>
    </form>
  </div>
);

export const LeadsSeekersPage: React.FC = () => {
  const {
    leads,
    addLead,
    updateLead,
    updateLeadStage,
    removeLead,
    requests,
    addRequest,
    updateRequest,
    updateRequestStatus,
    convertRequestToLead,
    removeRequest,
    quotes,
    addQuote,
    updateQuote,
    updateQuoteStatus,
    removeQuote,
    globalSearch,
    notify,
  } = useCrm();

  const [tab, setTab] = useState<LeadTab>('pipeline');
  const [view, setView] = useState<'board' | 'table'>('board');
  const [dialog, setDialog] = useState<DialogState>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'lead' | 'request' | 'quote'; id: string; name: string } | null>(null);
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [requestFilter, setRequestFilter] = useState<'All' | RequestStatus>('All');
  const [quoteFilter, setQuoteFilter] = useState<'All' | QuoteStatus>('All');
  const [form, setForm] = useState<LeadsFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const query = globalSearch.toLowerCase();
  const matches = (value: string) => !query || value.toLowerCase().includes(query);
  const visibleLeads = leads.filter(
    (lead) =>
      (stageFilter === 'All' || lead.stage === stageFilter) &&
      matches(`${lead.seniorName} ${lead.familyContact} ${lead.careLevel} ${lead.stage} ${lead.city}`)
  );
  const visibleRequests = requests.filter(
    (request) =>
      (requestFilter === 'All' || request.status === requestFilter) &&
      matches(`${request.seniorName} ${request.familyContact} ${request.careLevel} ${request.status}`)
  );
  const visibleQuotes = quotes.filter(
    (quote) =>
      (quoteFilter === 'All' || quote.status === quoteFilter) &&
      matches(`${quote.seniorName} ${quote.careLevel} ${quote.status}`)
  );

  const activeLeads = leads.filter((lead) => lead.stage !== 'Placed' && lead.stage !== 'Closed');
  const pipelineValue = activeLeads.reduce((sum, lead) => sum + lead.monthlyBudget, 0);
  const openRequests = requests.filter((request) => request.status !== 'Converted').length;
  const sentQuotes = quotes.filter((quote) => quote.status === 'Sent').length;
  const acceptedValue = quotes
    .filter((quote) => quote.status === 'Accepted')
    .reduce((sum, quote) => sum + quote.monthlyRate * quote.termMonths + quote.setupFee, 0);

  const closeDialog = () => {
    setDialog(null);
    setErrors({});
  };

  const openDialog = (type: DialogKind, prefill?: Partial<LeadsFormState>, id?: string) => {
    const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setForm({ ...EMPTY_FORM, validUntil, ...prefill });
    setErrors({});
    setDialog({ type, id });
  };

  const openEditLead = (lead: LeadSeeker) =>
    openDialog('seeker', {
      seniorName: lead.seniorName,
      familyContact: lead.familyContact,
      relationship: lead.relationship,
      email: lead.email,
      phone: lead.phone,
      city: lead.city,
      careLevel: lead.careLevel,
      urgency: lead.urgency,
      budget: String(lead.monthlyBudget),
    }, lead.id);

  const openEditRequest = (request: CareRequest) =>
    openDialog('request', {
      seniorName: request.seniorName,
      familyContact: request.familyContact,
      email: request.email,
      phone: request.phone,
      careLevel: request.careLevel,
      urgency: request.urgency,
      notes: request.notes,
    }, request.id);

  const openEditQuote = (quote: Quote) =>
    openDialog('quote', {
      seniorName: quote.seniorName,
      careLevel: quote.careLevel,
      monthlyRate: String(quote.monthlyRate),
      setupFee: String(quote.setupFee),
      termMonths: String(quote.termMonths),
      validUntil: quote.validUntil,
      notes: quote.notes,
    }, quote.id);

  useEffect(() => {
    if (!dialog && !confirmDelete) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmDelete) setConfirmDelete(null);
      else closeDialog();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [dialog, confirmDelete]);

  const patchForm = (patch: Partial<LeadsFormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialog) return;
    const nextErrors: Record<string, string> = {};
    if (!form.seniorName.trim()) {
      nextErrors.seniorName = dialog?.type === 'quote' ? 'Choose or enter a care seeker.' : 'This field is required.';
    }
    if (dialog.type !== 'quote' && !form.familyContact.trim()) {
      nextErrors.familyContact = 'This field is required.';
    }
    if (dialog?.type === 'quote' && (!Number(form.monthlyRate) || Number(form.monthlyRate) <= 0)) {
      nextErrors.monthlyRate = 'Enter a valid monthly rate.';
    }
    if (form.email.trim() && !EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (dialog.type === 'seeker') {
      const payload = {
        seniorName: form.seniorName.trim(),
        familyContact: form.familyContact.trim(),
        relationship: form.relationship,
        email: form.email.trim() || 'family@example.com',
        phone: form.phone.trim() || '+14155550188',
        careLevel: form.careLevel,
        monthlyBudget: Number(form.budget) || 5500,
        urgency: form.urgency,
        city: form.city.trim() || 'Oakridge',
      };
      if (dialog.id) {
        updateLead(dialog.id, { ...payload, notes: form.notes.trim() || 'Intake logged via Leads & Seekers.' });
      } else {
        addLead({
          ...payload,
          stage: 'New Inquiry',
          sourceName: 'Direct / Web Intake',
          assignedTo: 'Maya Lin',
          notes: form.notes.trim() || 'Intake logged via Leads & Seekers.',
        });
      }
      setTab('pipeline');
    } else if (dialog.type === 'request') {
      const payload = {
        seniorName: form.seniorName.trim(),
        familyContact: form.familyContact.trim(),
        email: form.email.trim() || 'family@example.com',
        phone: form.phone.trim() || '+14155550188',
        careLevel: form.careLevel,
        urgency: form.urgency,
        notes: form.notes.trim() || 'New care request.',
      };
      if (dialog.id) updateRequest(dialog.id, payload);
      else addRequest(payload);
      setTab('requests');
    } else {
      const payload = {
        seniorName: form.seniorName.trim(),
        careLevel: form.careLevel,
        monthlyRate: Number(form.monthlyRate) || 0,
        setupFee: Number(form.setupFee) || 0,
        termMonths: Number(form.termMonths) || 12,
        validUntil: form.validUntil || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        notes: form.notes.trim() || 'Care services proposal.',
      };
      if (dialog.id) updateQuote(dialog.id, payload);
      else addQuote({ ...payload, status: 'Draft' });
      setTab('quotes');
    }
    closeDialog();
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'lead') removeLead(confirmDelete.id);
    else if (confirmDelete.kind === 'request') removeRequest(confirmDelete.id);
    else removeQuote(confirmDelete.id);
    setConfirmDelete(null);
  };

  const advanceStage = (lead: LeadSeeker) => {
    const index = STAGES.indexOf(lead.stage);
    if (index < STAGES.length - 1) updateLeadStage(lead.id, STAGES[index + 1]);
  };

  const handleSendPacket = async (lead: LeadSeeker) => {
    const res = await sendEmailViaResend({
      to: lead.email,
      recipientName: lead.familyContact,
      subject: `Assistify Care Placement Guide for ${lead.seniorName}`,
      body: `We have prepared a personalized ${lead.careLevel} placement packet and curated community tour options for ${lead.seniorName}. Your advisor ${lead.assignedTo} will follow up shortly.`,
      category: 'placement_packet',
    });
    notify(res.simulated ? `Placement packet queued for ${lead.familyContact}` : `Packet emailed to ${lead.email}`);
  };

  const tabs: Array<{ id: LeadTab; label: string; icon: LucideIcon; count: number }> = [
    { id: 'pipeline', label: 'Pipeline', icon: LayoutGrid, count: activeLeads.length },
    { id: 'requests', label: 'Requests', icon: Handshake, count: openRequests },
    { id: 'quotes', label: 'Quotes', icon: FileText, count: quotes.length },
  ];

  return (
    <div className="space-y-5">
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmDelete(null); }}>
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-6 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 className="h-5 w-5" /></span>
              <div>
                <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Delete this record?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]"><strong>{confirmDelete.name}</strong> will be removed. This cannot be undone.</p>
              </div>
              <button type="button" onClick={() => setConfirmDelete(null)} aria-label="Close" className="ml-auto rounded-lg p-1 text-[#9AAEA1] hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
              <button type="button" onClick={handleConfirmDelete} className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700">Delete</button>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Leads &amp; Seekers</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Workspace</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Move families from first inquiry to placement — with requests and quotes in step.</p>
          </div>
        </div>
        <button type="button" onClick={() => openDialog('seeker')} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]">
          <Plus className="h-4 w-4" /> Add care seeker
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={UserCheck} label="Active pipeline" value={String(activeLeads.length)} caption="Seekers in progress" />
        <StatCard icon={BadgeDollarSign} label="Pipeline value" value={`$${pipelineValue.toLocaleString()}`} caption="Estimated monthly revenue" />
        <StatCard icon={Handshake} label="Open requests" value={String(openRequests)} caption="Awaiting first contact" />
        <StatCard icon={FileText} label="Quote activity" value={String(sentQuotes)} caption={`$${acceptedValue.toLocaleString()} accepted value`} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3DC] dark:border-[#283D32]">
        <div className="flex flex-wrap gap-1">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                tab === id
                  ? 'border-[#2F4F3E] text-[#2F4F3E] dark:border-[#9BB7A6] dark:text-white'
                  : 'border-transparent text-[#768A7E] hover:text-[#2F4F3E] dark:text-[#9BB7A6] dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === id ? 'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]' : 'bg-[#F4F6F4] text-[#768A7E] dark:bg-[#21342A]'}`}>{count}</span>
            </button>
          ))}
        </div>
        <p className="pb-2 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Filtered by workspace search when active</p>
      </div>

      {tab === 'pipeline' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-[#768A7E]" aria-hidden="true" />
              {(['All', ...STAGES] as const).map((stage) => (
                <button
                  key={stage}
                  type="button"
                  onClick={() => setStageFilter(stage)}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                    stageFilter === stage
                      ? 'bg-[#2F4F3E] text-white'
                      : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
            <div className="inline-flex rounded-xl border border-[#DCE3DC] bg-white p-0.5 dark:border-[#283D32] dark:bg-[#18261F]">
              <button type="button" onClick={() => setView('board')} aria-label="Board view" className={`rounded-lg p-1.5 transition ${view === 'board' ? 'bg-[#2F4F3E] text-white' : 'text-[#768A7E] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]'}`}>
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setView('table')} aria-label="Table view" className={`rounded-lg p-1.5 transition ${view === 'table' ? 'bg-[#2F4F3E] text-white' : 'text-[#768A7E] hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]'}`}>
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          {visibleLeads.length === 0 ? (
            <EmptyState
              icon={stageFilter === 'All' ? UserCheck : Search}
              title={stageFilter === 'All' ? 'No care seekers yet' : `No seekers in ${stageFilter}`}
              description={stageFilter === 'All' ? 'Add your first care seeker to start tracking the placement pipeline.' : 'Try a different stage or clear the workspace search.'}
              actionLabel={stageFilter === 'All' ? 'Add care seeker' : undefined}
              onAction={stageFilter === 'All' ? () => openDialog('seeker') : undefined}
            />
          ) : view === 'board' ? (
            <div className="grid grid-cols-6 gap-3 overflow-x-auto pb-2">
              {STAGES.map((stage) => {
                const items = visibleLeads.filter((lead) => lead.stage === stage);
                return (
                  <div key={stage} className="min-w-[230px] rounded-2xl border border-[#DCE3DC] bg-[#FAFBF9] p-3 dark:border-[#283D32] dark:bg-[#111B16]">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${STAGE_DOT[stage]}`} />
                        <h4 className="truncate text-[11px] font-bold uppercase tracking-wide text-[#4D6256] dark:text-[#B4C7BC]">{stage}</h4>
                      </div>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#5E7366] dark:bg-[#21342A] dark:text-[#9BB7A6]">{items.length}</span>
                    </div>
                    <div className="space-y-2.5">
                      {items.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-[#DCE3DC] py-6 text-center text-[11px] text-[#9AAEA1] dark:border-[#283D32] dark:text-[#7E9587]">No seekers</p>
                      ) : (
                        items.map((lead) => (
                          <div key={lead.id} className="rounded-xl border border-[#DCE3DC] bg-white p-3 shadow-sm transition hover:border-[#9BB7A6] dark:border-[#283D32] dark:bg-[#18261F]">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">
                                  <UserCheck className="h-4 w-4" />
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{lead.seniorName}</p>
                                  <p className="truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{lead.familyContact}</p>
                                </div>
                              </div>
                              {lead.urgency === 'Immediate' && <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">Urgent</span>}
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-[#F4F6F4] px-2 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">{lead.careLevel}</span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F6F4] px-2 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">
                                <Wallet className="h-3 w-3" /> ${lead.monthlyBudget.toLocaleString()}/mo
                              </span>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF2EE] pt-2.5 dark:border-[#283D32]">
                              <span className="truncate text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{lead.assignedTo} · {lead.city}</span>
                              <div className="flex shrink-0 items-center gap-0.5">
                                <button type="button" onClick={() => advanceStage(lead)} disabled={stage === 'Closed'} title="Move to next stage" className="rounded-lg p-1 text-[#5A7D6A] transition hover:bg-[#E9EFEA] disabled:opacity-30 dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => openDialog('quote', { seniorName: lead.seniorName, careLevel: lead.careLevel, monthlyRate: String(lead.monthlyBudget) })} title="Create quote" className="rounded-lg p-1 text-[#5A7D6A] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                                  <BadgeDollarSign className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => handleSendPacket(lead)} title="Send packet" className="rounded-lg p-1 text-[#5A7D6A] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                                  <Send className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => openEditLead(lead)} title={`Edit ${lead.seniorName}`} className="rounded-lg p-1 text-[#5A7D6A] transition hover:bg-[#E9EFEA] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button type="button" onClick={() => setConfirmDelete({ kind: 'lead', id: lead.id, name: lead.seniorName })} title={`Delete ${lead.seniorName}`} className="rounded-lg p-1 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                            <p className="mt-2 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">Added {lead.createdAt}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-[#E6EBE6] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7366] dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#9BB7A6]">
                  <tr>
                    <th className="px-4 py-3">Senior &amp; family</th>
                    <th className="px-4 py-3">Care level</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Budget</th>
                    <th className="px-4 py-3">Urgency</th>
                    <th className="px-4 py-3">Advisor</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
                  {visibleLeads.map((lead) => (
                    <tr key={lead.id} className="transition hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><UserCheck className="h-4 w-4" /></span>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1D2D24] dark:text-white">{lead.seniorName}</p>
                            <p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{lead.familyContact} ({lead.relationship}) · {lead.city}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><span className="rounded-lg bg-[#E9EFEA] px-2.5 py-1 text-xs font-medium text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{lead.careLevel}</span></td>
                      <td className="px-4 py-3.5">
                        <div className="relative w-fit">
                          <select value={lead.stage} onChange={(e) => updateLeadStage(lead.id, e.target.value as LeadStage)} className={compactSelectClass}>
                            {STAGES.map((stage) => <option key={stage}>{stage}</option>)}
                          </select>
                          <SelectChevron />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#1D2D24] dark:text-white">${lead.monthlyBudget.toLocaleString()}/mo</td>
                      <td className="px-4 py-3.5">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${lead.urgency === 'Immediate' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-[#F4F6F4] text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]'}`}>{lead.urgency}</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4D6256] dark:text-[#B4C7BC]">{lead.assignedTo}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => openDialog('quote', { seniorName: lead.seniorName, careLevel: lead.careLevel, monthlyRate: String(lead.monthlyBudget) })} title="Create quote" className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5A7D6A] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><BadgeDollarSign className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => handleSendPacket(lead)} title="Send packet" className="inline-flex items-center gap-1 rounded-lg border border-[#2F4F3E]/30 px-2.5 py-1 text-xs font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#5A7D6A]/40 dark:text-[#C8DBD0] dark:hover:bg-[#21342A]"><Send className="h-3 w-3" /> Send packet</button>
                          <button type="button" onClick={() => openEditLead(lead)} title={`Edit ${lead.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={() => setConfirmDelete({ kind: 'lead', id: lead.id, name: lead.seniorName })} title={`Delete ${lead.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'requests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-[#768A7E]" aria-hidden="true" />
              {(['All', ...REQUEST_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setRequestFilter(status)}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                    requestFilter === status
                      ? 'bg-[#2F4F3E] text-white'
                      : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => openDialog('request')} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31]">
              <Plus className="h-4 w-4" /> New request
            </button>
          </div>

          {visibleRequests.length === 0 ? (
            <EmptyState
              icon={requestFilter === 'All' ? Inbox : Search}
              title={requestFilter === 'All' ? 'No care requests yet' : `No ${requestFilter.toLowerCase()} requests`}
              description={requestFilter === 'All' ? 'Log an incoming family inquiry, then convert it into a pipeline lead when it qualifies.' : 'Try another status filter or clear the workspace search.'}
              actionLabel={requestFilter === 'All' ? 'Log request' : undefined}
              onAction={requestFilter === 'All' ? () => openDialog('request') : undefined}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visibleRequests.map((request) => (
                <div key={request.id} className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Handshake className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{request.seniorName}</p>
                        <p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{request.familyContact}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${REQUEST_TONE[request.status]}`}>{request.status}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#F4F6F4] px-2 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">{request.careLevel}</span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F6F4] px-2 py-1 text-[10px] font-semibold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]"><Clock className="h-3 w-3" />{request.urgency}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{request.notes}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#EEF2EE] pt-3 dark:border-[#283D32]">
                    <span className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">Received {request.createdAt}</span>
                    <div className="flex items-center gap-1.5">
                      <div className="relative">
                        <select value={request.status} onChange={(e) => updateRequestStatus(request.id, e.target.value as RequestStatus)} className={compactSelectClass}>
                          {REQUEST_STATUSES.map((status) => <option key={status}>{status}</option>)}
                        </select>
                        <SelectChevron />
                      </div>
                      <button type="button" onClick={() => convertRequestToLead(request.id)} disabled={request.status === 'Converted'} title="Convert to pipeline lead" className="inline-flex items-center gap-1 rounded-lg bg-[#2F4F3E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#253F31] disabled:opacity-40">
                        <ArrowUpRight className="h-3 w-3" /> Convert
                      </button>
                      <button type="button" onClick={() => openEditRequest(request)} title={`Edit ${request.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button>
                      <button type="button" onClick={() => setConfirmDelete({ kind: 'request', id: request.id, name: request.seniorName })} title={`Delete ${request.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'quotes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-[#768A7E]" aria-hidden="true" />
              {(['All', ...QUOTE_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setQuoteFilter(status)}
                  className={`rounded-xl px-3 py-1.5 text-[11px] font-semibold transition ${
                    quoteFilter === status
                      ? 'bg-[#2F4F3E] text-white'
                      : 'border border-[#DCE3DC] bg-white text-[#5E7366] hover:bg-[#E9EFEA] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => openDialog('quote')} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31]">
              <Plus className="h-4 w-4" /> New quote
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#DCE3DC] bg-[#FAFBF9] px-4 py-3 text-xs dark:border-[#283D32] dark:bg-[#111B16]">
            <span className="inline-flex items-center gap-1.5 text-[#5E7366] dark:text-[#9BB7A6]"><CircleCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Accepted value <strong className="text-[#1D2D24] dark:text-white">${acceptedValue.toLocaleString()}</strong></span>
            <span className="inline-flex items-center gap-1.5 text-[#5E7366] dark:text-[#9BB7A6]"><Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" /> Awaiting reply <strong className="text-[#1D2D24] dark:text-white">{sentQuotes}</strong></span>
            <span className="inline-flex items-center gap-1.5 text-[#5E7366] dark:text-[#9BB7A6]"><FileText className="h-3.5 w-3.5 text-[#5A7D6A]" /> Total quotes <strong className="text-[#1D2D24] dark:text-white">{quotes.length}</strong></span>
          </div>

          {visibleQuotes.length === 0 ? (
            <EmptyState
              icon={quoteFilter === 'All' ? FileText : Search}
              title={quoteFilter === 'All' ? 'No quotes yet' : `No ${quoteFilter.toLowerCase()} quotes`}
              description={quoteFilter === 'All' ? 'Build a pricing proposal for a care seeker and track it from draft to acceptance.' : 'Try another status filter or clear the workspace search.'}
              actionLabel={quoteFilter === 'All' ? 'New quote' : undefined}
              onAction={quoteFilter === 'All' ? () => openDialog('quote') : undefined}
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-[#E6EBE6] bg-[#FAFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#5E7366] dark:border-[#283D32] dark:bg-[#111B16] dark:text-[#9BB7A6]">
                  <tr>
                    <th className="px-4 py-3">Quote</th>
                    <th className="px-4 py-3">Care seeker</th>
                    <th className="px-4 py-3">Care level</th>
                    <th className="px-4 py-3">Monthly</th>
                    <th className="px-4 py-3">Setup fee</th>
                    <th className="px-4 py-3">Term</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Valid until</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EE] dark:divide-[#283D32]">
                  {visibleQuotes.map((quote) => (
                    <tr key={quote.id} className="transition hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#5A7D6A] dark:text-[#9BB7A6]">QT-{quote.id.slice(-4).toUpperCase()}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#1D2D24] dark:text-white">{quote.seniorName}</td>
                      <td className="px-4 py-3.5"><span className="rounded-lg bg-[#E9EFEA] px-2.5 py-1 text-xs font-medium text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{quote.careLevel}</span></td>
                      <td className="px-4 py-3.5 text-[#4D6256] dark:text-[#B4C7BC]">${quote.monthlyRate.toLocaleString()}/mo</td>
                      <td className="px-4 py-3.5 text-[#4D6256] dark:text-[#B4C7BC]">${quote.setupFee.toLocaleString()}</td>
                      <td className="px-4 py-3.5 text-[#4D6256] dark:text-[#B4C7BC]">{quote.termMonths} mo</td>
                      <td className="px-4 py-3.5 font-bold text-[#1D2D24] dark:text-white">${(quote.monthlyRate * quote.termMonths + quote.setupFee).toLocaleString()}</td>
                      <td className="px-4 py-3.5">
                        <div className="relative w-fit">
                          <select value={quote.status} onChange={(e) => updateQuoteStatus(quote.id, e.target.value as QuoteStatus)} className={compactSelectClass}>
                            {QUOTE_STATUSES.map((status) => <option key={status}>{status}</option>)}
                          </select>
                          <SelectChevron />
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{quote.validUntil}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                        <button type="button" onClick={() => openEditQuote(quote)} title={`Edit quote for ${quote.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6]"><Pencil className="h-3.5 w-3.5" /></button>
                        <button type="button" onClick={() => removeQuote(quote.id)} title="Delete quote" className="rounded-lg p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {dialog?.type === 'seeker' && (
        <Modal title={dialog.id ? 'Edit care seeker' : 'Add care seeker'} description="Capture the senior, the family contact, and the care needs that drive the placement." icon={UserCheck} saveLabel={dialog.id ? 'Save changes' : 'Save seeker'} onClose={closeDialog} onSubmit={handleSubmit} wide>
          <div className="space-y-4">
            <SectionTitle>Care seeker</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Senior full name" htmlFor="lead-name" required error={errors.seniorName}>
                <div className="relative"><InputIcon icon={User} /><input id="lead-name" autoFocus value={form.seniorName} onChange={(e) => patchForm({ seniorName: e.target.value })} placeholder="e.g. Eleanor Whitfield" className={fieldClass(Boolean(errors.seniorName))} /></div>
              </Field>
              <Field label="Family contact" htmlFor="lead-family" required error={errors.familyContact}>
                <div className="relative"><InputIcon icon={Users} /><input id="lead-family" value={form.familyContact} onChange={(e) => patchForm({ familyContact: e.target.value })} placeholder="e.g. Daniel Whitfield" className={fieldClass(Boolean(errors.familyContact))} /></div>
              </Field>
              <Field label="Relationship" htmlFor="lead-relationship">
                <div className="relative"><InputIcon icon={Handshake} /><select id="lead-relationship" value={form.relationship} onChange={(e) => patchForm({ relationship: e.target.value })} className={fieldClass()}>{RELATIONSHIPS.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
              <Field label="Care level" htmlFor="lead-care-level">
                <div className="relative"><InputIcon icon={ClipboardList} /><select id="lead-care-level" value={form.careLevel} onChange={(e) => patchForm({ careLevel: e.target.value as CareLevel })} className={fieldClass()}>{CARE_LEVELS.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
              <Field label="Urgency" htmlFor="lead-urgency">
                <div className="relative"><InputIcon icon={Clock} /><select id="lead-urgency" value={form.urgency} onChange={(e) => patchForm({ urgency: e.target.value as UrgencyLevel })} className={fieldClass()}>{URGENCIES.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
              <Field label="Monthly budget" htmlFor="lead-budget">
                <div className="relative"><InputIcon icon={Wallet} /><input id="lead-budget" type="number" min="0" value={form.budget} onChange={(e) => patchForm({ budget: e.target.value })} className={fieldClass()} /></div>
              </Field>
            </div>
          </div>
          <div className="space-y-4">
            <SectionTitle>Contact &amp; intake</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" htmlFor="lead-email" error={errors.email} hint="Optional — used for follow-up.">
                <div className="relative"><InputIcon icon={Mail} /><input id="lead-email" type="email" value={form.email} onChange={(e) => patchForm({ email: e.target.value })} placeholder="name@example.com" className={fieldClass(Boolean(errors.email))} /></div>
              </Field>
              <Field label="Phone" htmlFor="lead-phone">
                <PhoneInput id="lead-phone" value={form.phone} onChange={(phone) => patchForm({ phone })} />
              </Field>
              <Field label="City" htmlFor="lead-city">
                <div className="relative"><InputIcon icon={MapPin} /><input id="lead-city" value={form.city} onChange={(e) => patchForm({ city: e.target.value })} placeholder="e.g. Oakridge" className={fieldClass()} /></div>
              </Field>
              <Field label="Intake notes" htmlFor="lead-notes">
                <div className="relative"><MessageSquare className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9BB7A6]" aria-hidden="true" /><textarea id="lead-notes" rows={2} value={form.notes} onChange={(e) => patchForm({ notes: e.target.value })} placeholder="Anything the team should know..." className={`${fieldClass()} py-2.5`} /></div>
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {dialog?.type === 'request' && (
        <Modal title={dialog.id ? 'Edit care request' : 'Log care request'} description="Record an incoming family inquiry so it can be qualified and converted into a pipeline lead." icon={Handshake} saveLabel={dialog.id ? 'Save changes' : 'Log request'} onClose={closeDialog} onSubmit={handleSubmit}>
          <div className="space-y-4">
            <SectionTitle>Request details</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Senior full name" htmlFor="request-name" required error={errors.seniorName}>
                <div className="relative"><InputIcon icon={User} /><input id="request-name" autoFocus value={form.seniorName} onChange={(e) => patchForm({ seniorName: e.target.value })} placeholder="e.g. Eleanor Whitfield" className={fieldClass(Boolean(errors.seniorName))} /></div>
              </Field>
              <Field label="Family contact" htmlFor="request-family" required error={errors.familyContact}>
                <div className="relative"><InputIcon icon={Users} /><input id="request-family" value={form.familyContact} onChange={(e) => patchForm({ familyContact: e.target.value })} placeholder="e.g. Daniel Whitfield" className={fieldClass(Boolean(errors.familyContact))} /></div>
              </Field>
              <Field label="Care level" htmlFor="request-care-level">
                <div className="relative"><InputIcon icon={ClipboardList} /><select id="request-care-level" value={form.careLevel} onChange={(e) => patchForm({ careLevel: e.target.value as CareLevel })} className={fieldClass()}>{CARE_LEVELS.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
              <Field label="Urgency" htmlFor="request-urgency">
                <div className="relative"><InputIcon icon={Clock} /><select id="request-urgency" value={form.urgency} onChange={(e) => patchForm({ urgency: e.target.value as UrgencyLevel })} className={fieldClass()}>{URGENCIES.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
            </div>
          </div>
          <div className="space-y-4">
            <SectionTitle>Contact &amp; notes</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" htmlFor="request-email" error={errors.email} hint="Optional — used for follow-up.">
                <div className="relative"><InputIcon icon={Mail} /><input id="request-email" type="email" value={form.email} onChange={(e) => patchForm({ email: e.target.value })} placeholder="name@example.com" className={fieldClass(Boolean(errors.email))} /></div>
              </Field>
              <Field label="Phone" htmlFor="request-phone">
                <PhoneInput id="request-phone" value={form.phone} onChange={(phone) => patchForm({ phone })} />
              </Field>
              <Field label="Request notes" htmlFor="request-notes">
                <div className="relative"><MessageSquare className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9BB7A6]" aria-hidden="true" /><textarea id="request-notes" rows={2} value={form.notes} onChange={(e) => patchForm({ notes: e.target.value })} placeholder="What is the family looking for?" className={`${fieldClass()} py-2.5`} /></div>
              </Field>
            </div>
          </div>
        </Modal>
      )}

      {dialog?.type === 'quote' && (
        <Modal title={dialog.id ? 'Edit quote' : 'Create quote'} description="Put together a care services proposal with pricing, term, and validity." icon={BadgeDollarSign} saveLabel={dialog.id ? 'Save changes' : 'Create quote'} onClose={closeDialog} onSubmit={handleSubmit}>
          <div className="space-y-4">
            <SectionTitle>Quote details</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Care seeker" htmlFor="quote-name" required error={errors.seniorName} hint="Pick an existing seeker or type a name.">
                <div className="relative"><InputIcon icon={User} /><input id="quote-name" list="quote-seeker-options" autoFocus value={form.seniorName} onChange={(e) => patchForm({ seniorName: e.target.value })} placeholder="e.g. Eleanor Whitfield" className={fieldClass(Boolean(errors.seniorName))} />
                  <datalist id="quote-seeker-options">{leads.map((lead) => <option key={lead.id} value={lead.seniorName} />)}</datalist>
                </div>
              </Field>
              <Field label="Care level" htmlFor="quote-care-level">
                <div className="relative"><InputIcon icon={ClipboardList} /><select id="quote-care-level" value={form.careLevel} onChange={(e) => patchForm({ careLevel: e.target.value as CareLevel })} className={fieldClass()}>{CARE_LEVELS.map((item) => <option key={item}>{item}</option>)}</select><SelectChevron /></div>
              </Field>
              <Field label="Valid until" htmlFor="quote-valid-until">
                <div className="relative"><InputIcon icon={CalendarClock} /><input id="quote-valid-until" type="date" value={form.validUntil} onChange={(e) => patchForm({ validUntil: e.target.value })} className={fieldClass()} /></div>
              </Field>
            </div>
          </div>
          <div className="space-y-4">
            <SectionTitle>Pricing</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Monthly rate" htmlFor="quote-rate" required error={errors.monthlyRate}>
                <div className="relative"><InputIcon icon={Wallet} /><input id="quote-rate" type="number" min="0" value={form.monthlyRate} onChange={(e) => patchForm({ monthlyRate: e.target.value })} className={fieldClass(Boolean(errors.monthlyRate))} /></div>
              </Field>
              <Field label="Setup fee" htmlFor="quote-fee">
                <div className="relative"><InputIcon icon={BadgeDollarSign} /><input id="quote-fee" type="number" min="0" value={form.setupFee} onChange={(e) => patchForm({ setupFee: e.target.value })} className={fieldClass()} /></div>
              </Field>
              <Field label="Term (months)" htmlFor="quote-term">
                <div className="relative"><InputIcon icon={CalendarClock} /><input id="quote-term" type="number" min="1" value={form.termMonths} onChange={(e) => patchForm({ termMonths: e.target.value })} className={fieldClass()} /></div>
              </Field>
              <div className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 dark:border-[#283D32] dark:bg-[#111B16]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">Total proposal value</p>
                <p className="mt-1 font-display text-lg font-bold text-[#2F4F3E] dark:text-[#C8DBD0]">
                  ${((Number(form.monthlyRate) || 0) * (Number(form.termMonths) || 0) + (Number(form.setupFee) || 0)).toLocaleString()}
                </p>
              </div>
            </div>
            <Field label="Quote notes" htmlFor="quote-notes">
              <div className="relative"><MessageSquare className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#9BB7A6]" aria-hidden="true" /><textarea id="quote-notes" rows={2} value={form.notes} onChange={(e) => patchForm({ notes: e.target.value })} placeholder="Included services or special terms..." className={`${fieldClass()} py-2.5`} /></div>
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
};
