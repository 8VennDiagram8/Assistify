import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Inbox as InboxIcon,
  Mail,
  MessageSquare,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import { sendEmailViaResend } from '../lib/supabase';
import type { InboxMessage } from '../types/crm';

type Folder = 'all' | 'unread' | 'starred' | InboxMessage['channel'];

const CHANNELS: InboxMessage['channel'][] = ['Email', 'Referral', 'SMS', 'Portal'];

const CHANNEL_META: Record<InboxMessage['channel'], { icon: LucideIcon; tone: string }> = {
  Email: { icon: Mail, tone: 'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300' },
  Referral: { icon: Users, tone: 'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300' },
  SMS: { icon: MessageSquare, tone: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300' },
  Portal: { icon: InboxIcon, tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' },
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface ComposeState {
  to: string;
  subject: string;
  channel: InboxMessage['channel'];
  seekerTag: string;
  body: string;
}

const EMPTY_COMPOSE: ComposeState = {
  to: '',
  subject: '',
  channel: 'Email',
  seekerTag: '',
  body: '',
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

const inputClass = (hasError?: boolean) =>
  `w-full rounded-xl border bg-[#FAFBF9] px-3 py-2.5 text-sm text-[#1D2D24] transition placeholder:text-[#9AAEA1] focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#111B16] dark:text-white dark:placeholder:text-[#6F8778] dark:focus:bg-[#18261F] ${
    hasError
      ? 'border-[#C0695B] focus:border-[#C0695B] focus:ring-[#C0695B]/15'
      : 'border-[#DCE3DC] focus:border-[#2F4F3E] focus:ring-[#2F4F3E]/15 dark:border-[#283D32]'
  }`;

const StatCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4.5 w-4.5" /></span>
      <ArrowRight className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

const avatarTone = (name: string) => {
  const tones = [
    'bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]',
    'bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300',
    'bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300',
    'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  ];
  const index = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) % tones.length;
  return tones[index];
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

export const InboxPage: React.FC = () => {
  const {
    inbox,
    user,
    globalSearch,
    markInboxRead,
    markInboxUnread,
    toggleInboxStar,
    markAllInboxRead,
    addInboxReply,
    addInboxMessage,
    removeInboxMessage,
    notify,
    setActivePage,
  } = useCrm();

  const [folder, setFolder] = useState<Folder>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [selectedId, setSelectedId] = useState(inbox[0]?.id ?? '');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState<ComposeState>(EMPTY_COMPOSE);
  const [composeErrors, setComposeErrors] = useState<Record<string, string>>({});

  const unreadCount = inbox.filter((message) => message.unread).length;
  const starredCount = inbox.filter((message) => message.starred).length;
  const replyCount = inbox.reduce((sum, message) => sum + (message.replies?.length ?? 0), 0);

  const folders: Array<{ id: Folder; label: string; icon: LucideIcon; count: number }> = [
    { id: 'all', label: 'All messages', icon: InboxIcon, count: inbox.length },
    { id: 'unread', label: 'Unread', icon: Mail, count: unreadCount },
    { id: 'starred', label: 'Starred', icon: Star, count: starredCount },
    ...CHANNELS.map((channel) => ({
      id: channel as Folder,
      label: channel,
      icon: CHANNEL_META[channel].icon,
      count: inbox.filter((message) => message.channel === channel).length,
    })),
  ];

  const query = `${localSearch} ${globalSearch}`.toLowerCase().trim();
  const filtered = inbox.filter((message) => {
    const folderMatch =
      folder === 'all'
        ? true
        : folder === 'unread'
          ? message.unread
          : folder === 'starred'
            ? message.starred
            : message.channel === folder;
    const searchMatch =
      !query ||
      `${message.senderName} ${message.senderEmail} ${message.subject} ${message.preview} ${message.body} ${message.seekerTag ?? ''}`
        .toLowerCase()
        .includes(query);
    return folderMatch && searchMatch;
  });

  const selected: InboxMessage | undefined = filtered.find((message) => message.id === selectedId) ?? filtered[0];
  const SelectedChannelIcon = selected ? CHANNEL_META[selected.channel].icon : Mail;

  const closeCompose = () => {
    setComposeOpen(false);
    setComposeErrors({});
  };

  const openCompose = () => {
    setCompose(EMPTY_COMPOSE);
    setComposeErrors({});
    setComposeOpen(true);
  };

  useEffect(() => {
    if (!composeOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCompose();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [composeOpen]);

  const patchCompose = (patch: Partial<ComposeState>) => {
    setCompose((current) => ({ ...current, ...patch }));
    setComposeErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleSelect = (message: InboxMessage) => {
    setSelectedId(message.id);
    if (message.unread) markInboxRead(message.id);
    setReplyText('');
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSending(true);
    await sendEmailViaResend({
      to: selected.senderEmail,
      subject: `Re: ${selected.subject}`,
      recipientName: selected.senderName,
      body: replyText.trim(),
      category: 'placement_packet',
    });
    addInboxReply(selected.id, replyText.trim());
    setReplyText('');
    setSending(false);
  };

  const handleComposeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!compose.to.trim()) nextErrors.to = 'This field is required.';
    else if (!EMAIL_PATTERN.test(compose.to.trim())) nextErrors.to = 'Enter a valid email address.';
    if (!compose.subject.trim()) nextErrors.subject = 'This field is required.';
    if (!compose.body.trim()) nextErrors.body = 'Write a message first.';
    setComposeErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    await sendEmailViaResend({
      to: compose.to.trim(),
      subject: compose.subject.trim(),
      recipientName: compose.to.trim().split('@')[0],
      body: compose.body.trim(),
      category: 'placement_packet',
    });
    addInboxMessage({
      senderName: compose.to.trim(),
      senderEmail: compose.to.trim(),
      channel: compose.channel,
      subject: compose.subject.trim(),
      preview: `You: ${compose.body.trim().slice(0, 130)}`,
      body: compose.body.trim(),
      seekerTag: compose.seekerTag.trim() || undefined,
    });
    closeCompose();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
            <InboxIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Inbox</h2>
              {unreadCount > 0 && <span className="rounded-full bg-[#2F4F3E] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#5A7D6A]">{unreadCount} unread</span>}
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Family inquiries, referrals, and portal conversations — all in one thread view.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={markAllInboxRead} className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DC] bg-white px-3 py-2.5 text-xs font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
            <Check className="h-3.5 w-3.5" /> Mark all read
          </button>
          <button type="button" onClick={openCompose} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]">
            <Plus className="h-4 w-4" /> Compose
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Mail} label="Unread" value={String(unreadCount)} caption="Need your attention" />
        <StatCard icon={Star} label="Starred" value={String(starredCount)} caption="Flagged conversations" />
        <StatCard icon={Send} label="Replies sent" value={String(replyCount)} caption="Logged to family threads" />
        <StatCard icon={MessageSquare} label="Conversations" value={String(inbox.length)} caption="Across every channel" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[180px_minmax(0,340px)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-3 dark:border-[#283D32] dark:bg-[#18261F]">
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#9AAEA1] dark:text-[#7E9587]">Folders</p>
          <div className="flex flex-wrap gap-1 lg:flex-col">
            {folders.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFolder(id)}
                className={`flex flex-1 items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[11px] font-semibold transition lg:flex-none ${
                  folder === id
                    ? 'bg-[#2F4F3E] text-white'
                    : 'text-[#5E7366] hover:bg-[#F4F6F4] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]'
                }`}
              >
                <span className="flex items-center gap-2"><Icon className="h-3.5 w-3.5" /> <span className="truncate">{label}</span></span>
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${folder === id ? 'bg-white/20' : 'bg-[#F4F6F4] dark:bg-[#21342A]'}`}>{count}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 hidden border-t border-[#EEF2EE] pt-3 lg:block dark:border-[#283D32]">
            <p className="px-2 text-[10px] leading-relaxed text-[#9AAEA1] dark:text-[#7E9587]">Signed in as<br /><strong className="text-[#5E7366] dark:text-[#B4C7BC]">{user?.fullName ?? 'Advisor'}</strong></p>
          </div>
        </div>

        <div className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
          <div className="border-b border-[#EEF2EE] p-3 dark:border-[#283D32]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
              <input value={localSearch} onChange={(e) => setLocalSearch(e.target.value)} placeholder="Search conversations" className="w-full rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] py-2 pl-9 pr-3 text-xs text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
            </div>
            <p className="mt-2 px-1 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{filtered.length} conversation{filtered.length === 1 ? '' : 's'} in view</p>
          </div>
          <div className="max-h-[620px] flex-1 divide-y divide-[#EEF2EE] overflow-y-auto dark:divide-[#283D32]">
            {filtered.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <Search className="mx-auto h-6 w-6 text-[#9BB7A6]" />
                <p className="mt-2 text-xs font-semibold text-[#4D6256] dark:text-[#B4C7BC]">No matching conversations</p>
                <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">Try another folder or search term.</p>
              </div>
            ) : (
              filtered.map((message) => {
                const active = selected?.id === message.id;
                const channel = CHANNEL_META[message.channel];
                const ChannelIcon = channel.icon;
                return (
                  <button
                    key={message.id}
                    type="button"
                    onClick={() => handleSelect(message)}
                    className={`flex w-full gap-2.5 p-3.5 text-left transition ${active ? 'bg-[#E9EFEA]/70 dark:bg-[#21342A]' : 'hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]'}`}
                  >
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${avatarTone(message.senderName)}`}>{initials(message.senderName)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-xs ${message.unread ? 'font-bold text-[#1D2D24] dark:text-white' : 'font-semibold text-[#5E7366] dark:text-[#B4C7BC]'}`}>{message.senderName}</span>
                        <span className="shrink-0 text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{message.receivedAt}</span>
                      </span>
                      <span className={`mt-0.5 block truncate text-[11px] ${message.unread ? 'font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]' : 'text-[#768A7E] dark:text-[#9BB7A6]'}`}>{message.subject}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{message.preview}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${channel.tone}`}><ChannelIcon className="h-2.5 w-2.5" /> {message.channel}</span>
                        {message.seekerTag && <span className="truncate text-[10px] text-[#768A7E] dark:text-[#9BB7A6]">{message.seekerTag}</span>}
                        {message.unread && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-[#2F4F3E] dark:bg-[#9BB7A6]" />}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white dark:border-[#283D32] dark:bg-[#18261F]">
          {selected ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EEF2EE] p-5 dark:border-[#283D32]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${CHANNEL_META[selected.channel].tone}`}>
                      <SelectedChannelIcon className="h-3 w-3" /> {selected.channel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#768A7E] dark:text-[#9BB7A6]"><Clock className="h-3 w-3" /> {selected.receivedAt}</span>
                  </div>
                  <h3 className="font-display mt-2 text-lg font-bold text-[#1D2D24] dark:text-white">{selected.subject}</h3>
                  <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">From <strong className="text-[#1D2D24] dark:text-white">{selected.senderName}</strong> · {selected.senderEmail}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => toggleInboxStar(selected.id)} title="Star conversation" className="rounded-lg border border-[#DCE3DC] p-2 text-[#5E7366] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                    <Star className={`h-4 w-4 ${selected.starred ? 'fill-[#C8A96A] text-[#C8A96A]' : ''}`} />
                  </button>
                  <button type="button" onClick={() => markInboxUnread(selected.id)} title="Mark as unread" className="rounded-lg border border-[#DCE3DC] p-2 text-[#5E7366] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]">
                    <Mail className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => removeInboxMessage(selected.id)} title="Delete conversation" className="rounded-lg border border-[#DCE3DC] p-2 text-[#5E7366] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-rose-500/10">
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button type="button" onClick={() => { notify('Opening Leads & Seekers'); setActivePage('leads-seekers'); }} className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F4F3E] px-3 py-2 text-[11px] font-semibold text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#5A7D6A] dark:text-[#C8DBD0] dark:hover:bg-[#21342A]">
                    <UserCheck className="h-3.5 w-3.5" /> View Seeker
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto bg-[#FAFBF9] p-5 dark:bg-[#111B16]">
                <div className="flex items-start gap-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${avatarTone(selected.senderName)}`}>{initials(selected.senderName)}</span>
                  <div className="min-w-0 max-w-[85%]">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-[#1D2D24] dark:text-white">{selected.senderName}</p>
                      <p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{selected.receivedAt}</p>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line rounded-xl rounded-tl-sm border border-[#DCE3DC] bg-white p-3.5 text-xs leading-relaxed text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]">{selected.body}</p>
                  </div>
                </div>

                {(selected.replies ?? []).map((reply) => (
                  <div key={reply.id} className={`flex items-start gap-3 ${reply.direction === 'Outbound' ? 'justify-end' : ''}`}>
                    {reply.direction === 'Inbound' && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[11px] font-bold ${avatarTone(reply.senderName)}`}>{initials(reply.senderName)}</span>}
                    <div className="max-w-[85%]">
                      <div className={`flex flex-wrap items-center gap-2 ${reply.direction === 'Outbound' ? 'justify-end' : ''}`}>
                        <p className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{reply.sentAt}</p>
                        <p className="text-xs font-bold text-[#1D2D24] dark:text-white">{reply.direction === 'Outbound' ? 'You' : reply.senderName}</p>
                      </div>
                      <p className={`mt-1.5 whitespace-pre-line rounded-xl p-3.5 text-xs leading-relaxed ${reply.direction === 'Outbound' ? 'rounded-tr-sm bg-[#2F4F3E] text-white' : 'rounded-tl-sm border border-[#DCE3DC] bg-white text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]'}`}>{reply.body}</p>
                    </div>
                    {reply.direction === 'Outbound' && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-[11px] font-bold text-white">{initials(user?.fullName ?? 'You')}</span>}
                  </div>
                ))}
              </div>

              <form onSubmit={handleSendReply} className="border-t border-[#EEF2EE] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#4D6256] dark:text-[#B4C7BC]">
                  <Mail className="h-3.5 w-3.5 text-[#2F4F3E] dark:text-[#9BB7A6]" /> Reply via Resend · {selected.senderEmail}
                </div>
                <textarea rows={2} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Write a warm, clear response or attach tour times..." className="w-full resize-none rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] p-3 text-xs text-[#1D2D24] placeholder:text-[#9AAEA1] focus:border-[#2F4F3E] focus:outline-none dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" />
                <div className="mt-2 flex justify-end">
                  <button type="submit" disabled={sending || !replyText.trim()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#253F31] disabled:opacity-50">
                    <Send className="h-3.5 w-3.5" /> {sending ? 'Sending...' : 'Send reply'}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-12 text-center">
              <CheckCircle2 className="h-9 w-9 text-[#5A7D6A]" />
              <p className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">Nothing to show here</p>
              <p className="mt-1 max-w-xs text-xs text-[#5E7366] dark:text-[#9BB7A6]">Select another folder or start a new conversation.</p>
              <button type="button" onClick={openCompose} className="mt-4 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white">Compose message</button>
            </div>
          )}
        </div>
      </div>

      {composeOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14231B]/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeCompose();
          }}
        >
          <form
            noValidate
            onSubmit={handleComposeSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="compose-title"
            className="relative my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]"
          >
            <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm"><Mail className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <h3 id="compose-title" className="font-display text-lg font-bold text-[#1D2D24] dark:text-white">New message</h3>
                <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Send via Resend and keep a copy in the unified inbox.</p>
              </div>
              <button type="button" onClick={closeCompose} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="space-y-4 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="To" htmlFor="compose-to" required error={composeErrors.to}>
                  <input id="compose-to" autoFocus type="email" value={compose.to} onChange={(e) => patchCompose({ to: e.target.value })} placeholder="family@example.com" className={inputClass(Boolean(composeErrors.to))} />
                </Field>
                <Field label="Channel" htmlFor="compose-channel">
                  <div className="relative">
                    <select id="compose-channel" value={compose.channel} onChange={(e) => patchCompose({ channel: e.target.value as InboxMessage['channel'] })} className={`${inputClass()} appearance-none`}>
                      {CHANNELS.map((channel) => <option key={channel}>{channel}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                  </div>
                </Field>
                <Field label="Subject" htmlFor="compose-subject" required error={composeErrors.subject}>
                  <input id="compose-subject" value={compose.subject} onChange={(e) => patchCompose({ subject: e.target.value })} placeholder="Tour options for your family" className={inputClass(Boolean(composeErrors.subject))} />
                </Field>
                <Field label="Seeker tag" htmlFor="compose-seeker" hint="Optional">
                  <input id="compose-seeker" value={compose.seekerTag} onChange={(e) => patchCompose({ seekerTag: e.target.value })} placeholder="e.g. Eleanor Whitfield" className={inputClass()} />
                </Field>
              </div>
              <Field label="Message" htmlFor="compose-body" required error={composeErrors.body}>
                <textarea id="compose-body" rows={5} value={compose.body} onChange={(e) => patchCompose({ body: e.target.value })} placeholder="Write your message..." className={`${inputClass(Boolean(composeErrors.body))} resize-none`} />
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
              <button type="button" onClick={closeCompose} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC]">Cancel</button>
              <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]"><Send className="h-3.5 w-3.5" /> Send message</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
