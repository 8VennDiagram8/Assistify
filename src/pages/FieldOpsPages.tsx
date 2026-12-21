import React, { useState } from 'react';
import {
  Building2,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Plus,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCrm } from '../context/CrmContext';
import type { SourceContact } from '../types/crm';

export const LegacySourcesContactsPageOriginal: React.FC = () => {
  const { sources, addSource, globalSearch } = useCrm();
  const [showForm, setShowForm] = useState(false);
  const [org, setOrg] = useState('');
  const [contactName, setContactName] = useState('');
  const [category, setCategory] = useState<SourceContact['category']>('Hospital');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Oakridge');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !contactName.trim()) return;
    addSource({
      organization: org.trim(),
      contactName: contactName.trim(),
      category,
      email: email.trim() || 'partner@example.org',
      phone: phone.trim() || '(415) 555-0100',
      city,
      referralsYtd: 1,
      relationshipTier: 'New',
      notes: 'Added via Field Ops.',
    });
    setOrg('');
    setContactName('');
    setEmail('');
    setPhone('');
    setShowForm(false);
  };

  const visible = sources.filter(
    (s) =>
      !globalSearch ||
      s.organization.toLowerCase().includes(globalSearch.toLowerCase()) ||
      s.contactName.toLowerCase().includes(globalSearch.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5E7366]">
          {sources.length} active referral sources ·{' '}
          {sources.reduce((sum, s) => sum + s.referralsYtd, 0)} referrals YTD
        </p>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#253F31]"
        >
          <Plus className="h-4 w-4" /> Add Referral Source
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <input
            type="text"
            value={org}
            onChange={(e) => setOrg(e.target.value)}
            placeholder="Organization (e.g., Cedar Valley Hospital)"
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
            required
          />
          <input
            type="text"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            placeholder="Contact Name & Title"
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
            required
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as SourceContact['category'])}
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          >
            <option>Hospital</option>
            <option>Rehab Center</option>
            <option>Social Worker</option>
            <option>Elder Law</option>
            <option>Senior Community</option>
            <option>Physician</option>
          </select>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone"
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2 text-sm"
          />
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-[#DCE3DC] px-4 py-2 text-xs font-semibold text-[#4D6256]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white"
            >
              Save Partner
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((s) => (
          <div key={s.id} className="rounded-2xl border border-[#DCE3DC] bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E]">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-[#1D2D24]">
                    {s.organization}
                  </h3>
                  <p className="text-xs text-[#5E7366]">{s.contactName}</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  s.relationshipTier === 'Gold'
                    ? 'bg-[#C8A96A]/25 text-[#6D531E]'
                    : 'bg-[#E9EFEA] text-[#2F4F3E]'
                }`}
              >
                {s.relationshipTier}
              </span>
            </div>

            <div className="mt-4 space-y-1.5 text-xs text-[#4D6256]">
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#768A7E]" /> {s.email}
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#768A7E]" /> {s.phone}
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#768A7E]" /> {s.city} · {s.category}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[#EEF2EE] pt-3 text-xs">
              <span className="font-semibold text-[#2F4F3E]">{s.referralsYtd} referrals YTD</span>
              <span className="text-[#768A7E]">Last touch: {s.lastTouch}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const LegacySourcesContactsPage: React.FC = () => {
  const { leads, sources, addSource, globalSearch } = useCrm();
  const [showForm, setShowForm] = useState(false);
  const [org, setOrg] = useState('');
  const [contactName, setContactName] = useState('');
  const [category, setCategory] = useState<SourceContact['category']>('Hospital');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Oakridge');

  const query = globalSearch.toLowerCase();
  const matches = (value: string) => !query || value.toLowerCase().includes(query);
  const visibleSeekers = leads.filter((lead) => matches(`${lead.seniorName} ${lead.familyContact} ${lead.careLevel} ${lead.stage}`));
  const visibleSources = sources.filter((source) => matches(`${source.organization} ${source.contactName} ${source.category}`));
  const contacts = visibleSources.map((source) => ({ name: source.contactName, organization: source.organization, email: source.email, phone: source.phone }));
  const callLogs = [
    ...visibleSeekers.map((lead) => ({ name: lead.familyContact, detail: `Care seeker: ${lead.seniorName}`, date: lead.createdAt, status: lead.stage })),
    ...visibleSources.map((source) => ({ name: source.contactName, detail: `Provider: ${source.organization}`, date: source.lastTouch, status: 'Referral follow-up' })),
  ].slice(0, 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!org.trim() || !contactName.trim()) return;
    addSource({
      organization: org.trim(),
      contactName: contactName.trim(),
      category,
      email: email.trim() || 'partner@example.org',
      phone: phone.trim() || '(415) 555-0100',
      city,
      referralsYtd: 1,
      relationshipTier: 'New',
      notes: 'Added via Sources & Contacts.',
    });
    setOrg('');
    setContactName('');
    setEmail('');
    setPhone('');
    setShowForm(false);
  };

  const cardClass = 'rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]';
  const rowClass = 'flex items-center justify-between gap-3 border-b border-[#EEF2EE] py-3 last:border-0 dark:border-[#283D32]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Sources &amp; Contacts</h2><p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Keep care seekers, referral relationships, providers, and call activity in one place.</p></div>
        <button type="button" onClick={() => setShowForm((current) => !current)} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#253F31]"><Plus className="h-4 w-4" /> Add provider</button>
      </div>
      {showForm && <form onSubmit={handleSubmit} className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F] sm:grid-cols-2 lg:grid-cols-3"><input required value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Provider organization" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><input required value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Primary contact name" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><select value={category} onChange={(e) => setCategory(e.target.value as SourceContact['category'])} className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white"><option>Hospital</option><option>Rehab Center</option><option>Social Worker</option><option>Elder Law</option><option>Senior Community</option><option>Physician</option></select><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-3 py-2.5 text-sm dark:border-[#283D32] dark:bg-[#111B16] dark:text-white" /><div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-[#DCE3DC] px-4 py-2 text-xs font-semibold text-[#4D6256]">Cancel</button><button type="submit" className="rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white">Save provider</button></div></form>}
      <div className="grid gap-5 xl:grid-cols-2">
        <div className={cardClass}><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-[#2F4F3E]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Care Seekers</h3></div><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleSeekers.length}</span></div><div className="max-h-72 overflow-y-auto">{visibleSeekers.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No care seekers found.</p> : visibleSeekers.map((lead) => <div key={lead.id} className={rowClass}><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{lead.seniorName}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{lead.careLevel} · {lead.city}</p></div><span className="shrink-0 rounded-full bg-[#E9EFEA] px-2 py-1 text-[10px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{lead.stage}</span></div>)}</div></div>
        <div className={cardClass}><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Users className="h-4 w-4 text-[#2F4F3E]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Contacts</h3></div><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{contacts.length}</span></div><div className="max-h-72 overflow-y-auto">{contacts.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No contacts found.</p> : contacts.map((contact) => <div key={`${contact.email}-${contact.name}`} className={rowClass}><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{contact.name}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{contact.organization} · {contact.email}</p></div><a href={`tel:${contact.phone}`} className="shrink-0 text-xs font-semibold text-[#2F4F3E]">{contact.phone}</a></div>)}</div></div>
        <div className={cardClass}><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-[#2F4F3E]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Providers</h3></div><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleSources.length}</span></div><div className="max-h-72 overflow-y-auto">{visibleSources.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No providers found.</p> : visibleSources.map((source) => <div key={source.id} className={rowClass}><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{source.organization}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{source.category} · {source.city}</p></div><span className="shrink-0 text-xs font-semibold text-[#2F4F3E]">{source.referralsYtd} referrals</span></div>)}</div></div>
        <div className={cardClass}><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><PhoneCall className="h-4 w-4 text-[#2F4F3E]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Call Logs</h3></div><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{callLogs.length}</span></div><div className="max-h-72 overflow-y-auto">{callLogs.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No call logs yet.</p> : callLogs.map((call, index) => <div key={`${call.name}-${call.date}-${index}`} className={rowClass}><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{call.name}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{call.detail}</p></div><div className="shrink-0 text-right"><p className="text-[11px] font-semibold text-[#2F4F3E]">{call.status}</p><p className="text-[10px] text-[#768A7E]">{call.date}</p></div></div>)}</div></div>
      </div>
    </div>
  );
};
