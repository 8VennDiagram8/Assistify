import React, { useEffect, useRef, useState } from 'react';
import type { Call as TwilioCall, Device as TwilioDevice } from '@twilio/voice-sdk';
import {
  Award,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Mic,
  Pencil,
  Trash2,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  Sparkles,
  Tag,
  User,
  Users,
  UserCheck,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react';
import { PhoneInput } from '../components/PhoneInput';
import { useCrm } from '../context/CrmContext';
import { fetchTwilioAccessToken, fetchTwilioTranscript } from '../lib/twilio';
import type { CallLog, CareLevel, LeadSeeker, SourceContact, TranscriptLine, UrgencyLevel } from '../types/crm';

type DirectoryFormType = 'care-seeker' | 'contact' | 'provider';

interface DirectoryFormValues {
  name: string;
  secondaryName: string;
  email: string;
  phone: string;
  city: string;
  category: SourceContact['category'];
  careLevel: CareLevel;
  urgency: UrgencyLevel;
  relationship: string;
  relationshipTier: SourceContact['relationshipTier'];
}

const EMPTY_DIRECTORY_FORM: DirectoryFormValues = {
  name: '',
  secondaryName: '',
  email: '',
  phone: '',
  city: 'Oakridge',
  category: 'Hospital',
  careLevel: 'Assisted Living',
  urgency: '30 Days',
  relationship: 'Family',
  relationshipTier: 'New',
};

const SOURCE_CATEGORIES: SourceContact['category'][] = [
  'Hospital',
  'Rehab Center',
  'Social Worker',
  'Elder Law',
  'Senior Community',
  'Physician',
];
const CARE_LEVELS: CareLevel[] = [
  'Assisted Living',
  'Memory Care',
  'In-Home Caretaker',
  'Independent Living',
  'Skilled Nursing',
];
const URGENCY_LEVELS: UrgencyLevel[] = ['Immediate', '30 Days', '60-90 Days', 'Planning'];
const RELATIONSHIPS = ['Family', 'Son / Daughter', 'Spouse', 'Caregiver', 'Friend', 'Other'];
const RELATIONSHIP_TIERS: SourceContact['relationshipTier'][] = ['New', 'Silver', 'Gold'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface DirectoryFormMeta {
  title: string;
  description: string;
  icon: LucideIcon;
  saveLabel: string;
  primaryLabel: string;
  primaryPlaceholder: string;
  secondaryLabel: string;
  secondaryPlaceholder: string;
}

const DIRECTORY_FORM_META: Record<DirectoryFormType, DirectoryFormMeta> = {
  'care-seeker': {
    title: 'Add care seeker',
    description: 'Create a senior profile and connect the family member who will be your main point of contact.',
    icon: UserCheck,
    saveLabel: 'Save care seeker',
    primaryLabel: 'Senior full name',
    primaryPlaceholder: 'e.g. Eleanor Whitfield',
    secondaryLabel: 'Family contact',
    secondaryPlaceholder: 'e.g. Daniel Whitfield (son)',
  },
  contact: {
    title: 'Add contact',
    description: 'Add a person and the organization they belong to so every conversation stays in one place.',
    icon: Users,
    saveLabel: 'Save contact',
    primaryLabel: 'Organization name',
    primaryPlaceholder: 'e.g. Cedar Valley Hospital',
    secondaryLabel: 'Primary contact',
    secondaryPlaceholder: 'e.g. Dana Ruiz, Admissions Director',
  },
  provider: {
    title: 'Add provider',
    description: 'Register a referral partner and start tracking the introductions they send your way.',
    icon: Building2,
    saveLabel: 'Save provider',
    primaryLabel: 'Provider organization',
    primaryPlaceholder: 'e.g. Cedar Valley Hospital',
    secondaryLabel: 'Primary contact',
    secondaryPlaceholder: 'e.g. Dana Ruiz, Admissions Director',
  },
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

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex items-center gap-3">
    <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[#5A7D6A] dark:text-[#9BB7A6]">{children}</span>
    <span className="h-px flex-1 bg-[#EEF2EE] dark:bg-[#283D32]" />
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

interface DirectoryAddDialogProps {
  type: DirectoryFormType;
  isEdit?: boolean;
  values: DirectoryFormValues;
  errors: Record<string, string>;
  onChange: (patch: Partial<DirectoryFormValues>) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

const DirectoryAddDialog: React.FC<DirectoryAddDialogProps> = ({ type, isEdit, values, errors, onChange, onSubmit, onClose }) => {
  const meta = DIRECTORY_FORM_META[type];
  const HeaderIcon = meta.icon;
  const isSeeker = type === 'care-seeker';
  const primaryIcon = isSeeker ? User : Building2;

  return (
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
        aria-labelledby="directory-dialog-title"
        aria-describedby="directory-dialog-description"
        className="relative my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]"
      >
        <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
            <HeaderIcon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id="directory-dialog-title" className="font-display text-lg font-bold leading-tight text-[#1D2D24] dark:text-white">{meta.title}</h3>
            <p id="directory-dialog-description" className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">{meta.description}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:hover:bg-[#21342A] dark:hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] space-y-5 overflow-y-auto px-6 py-5">
          <div className="space-y-4">
            <SectionTitle>{isSeeker ? 'Care seeker' : 'Organization'}</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={meta.primaryLabel} htmlFor="directory-name" required error={errors.name}>
                <div className="relative">
                  <InputIcon icon={primaryIcon} />
                  <input id="directory-name" autoFocus value={values.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={meta.primaryPlaceholder} aria-invalid={Boolean(errors.name)} className={fieldClass(Boolean(errors.name))} />
                </div>
              </Field>
              <Field label={meta.secondaryLabel} htmlFor="directory-secondary" required error={errors.secondaryName}>
                <div className="relative">
                  <InputIcon icon={User} />
                  <input id="directory-secondary" value={values.secondaryName} onChange={(e) => onChange({ secondaryName: e.target.value })} placeholder={meta.secondaryPlaceholder} aria-invalid={Boolean(errors.secondaryName)} className={fieldClass(Boolean(errors.secondaryName))} />
                </div>
              </Field>

              {isSeeker ? (
                <>
                  <Field label="Care level" htmlFor="directory-care-level">
                    <div className="relative">
                      <InputIcon icon={ClipboardList} />
                      <select id="directory-care-level" value={values.careLevel} onChange={(e) => onChange({ careLevel: e.target.value as CareLevel })} className={fieldClass()}>
                        {CARE_LEVELS.map((level) => <option key={level}>{level}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                    </div>
                  </Field>
                  <Field label="Urgency" htmlFor="directory-urgency">
                    <div className="relative">
                      <InputIcon icon={Clock} />
                      <select id="directory-urgency" value={values.urgency} onChange={(e) => onChange({ urgency: e.target.value as UrgencyLevel })} className={fieldClass()}>
                        {URGENCY_LEVELS.map((level) => <option key={level}>{level}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                    </div>
                  </Field>
                  <Field label="Relationship to seeker" htmlFor="directory-relationship">
                    <div className="relative">
                      <InputIcon icon={Users} />
                      <select id="directory-relationship" value={values.relationship} onChange={(e) => onChange({ relationship: e.target.value })} className={fieldClass()}>
                        {RELATIONSHIPS.map((item) => <option key={item}>{item}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                    </div>
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Category" htmlFor="directory-category">
                    <div className="relative">
                      <InputIcon icon={Tag} />
                      <select id="directory-category" value={values.category} onChange={(e) => onChange({ category: e.target.value as SourceContact['category'] })} className={fieldClass()}>
                        {SOURCE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                    </div>
                  </Field>
                  <Field label="Relationship tier" htmlFor="directory-tier">
                    <div className="relative">
                      <InputIcon icon={Award} />
                      <select id="directory-tier" value={values.relationshipTier} onChange={(e) => onChange({ relationshipTier: e.target.value as SourceContact['relationshipTier'] })} className={fieldClass()}>
                        {RELATIONSHIP_TIERS.map((item) => <option key={item}>{item}</option>)}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
                    </div>
                  </Field>
                </>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <SectionTitle>Reach &amp; location</SectionTitle>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" htmlFor="directory-email" error={errors.email} hint="Optional — used for follow-up.">
                <div className="relative">
                  <InputIcon icon={Mail} />
                  <input id="directory-email" type="email" value={values.email} onChange={(e) => onChange({ email: e.target.value })} placeholder="name@example.com" aria-invalid={Boolean(errors.email)} className={fieldClass(Boolean(errors.email))} />
                </div>
              </Field>
              <Field label="Phone" htmlFor="directory-phone">
                <PhoneInput id="directory-phone" value={values.phone} onChange={(phone) => onChange({ phone })} />
              </Field>
              <Field label="City" htmlFor="directory-city" required error={errors.city}>
                <div className="relative">
                  <InputIcon icon={MapPin} />
                  <input id="directory-city" value={values.city} onChange={(e) => onChange({ city: e.target.value })} placeholder="e.g. Oakridge" aria-invalid={Boolean(errors.city)} className={fieldClass(Boolean(errors.city))} />
                </div>
              </Field>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2EE] bg-[#FAFBF9] px-6 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
          <p className="text-[11px] text-[#768A7E] dark:text-[#829B8D]"><span className="text-[#C0695B]">*</span> Required fields</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-[#DCE3DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:bg-[#18261F] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]">
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31] focus:outline-none focus:ring-2 focus:ring-[#2F4F3E]/30">
              <Plus className="h-3.5 w-3.5" /> {isEdit ? 'Save changes' : meta.saveLabel}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

interface CallTarget {
  id: string;
  name: string;
  organization: string;
  phone: string;
  kind: CallLog['kind'];
  category?: SourceContact['category'];
}

type ScriptLine = Pick<TranscriptLine, 'speaker' | 'text'>;

const formatDuration = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const buildScript = (target: CallTarget): ScriptLine[] => {
  const first = target.name.split(' ')[0] || target.name;
  if (target.kind === 'Care seeker') {
    return [
      { speaker: 'Advisor', text: `Hi ${first}, this is Maya Lin from Assistify. How are you and the family doing today?` },
      { speaker: 'Contact', text: 'We are doing okay, thank you. It has been a lot to coordinate.' },
      { speaker: 'Advisor', text: 'I understand. I wanted to go over the care options we discussed and check your timeline.' },
      { speaker: 'Contact', text: 'We would like to find the right place within the next month if possible.' },
      { speaker: 'Advisor', text: 'Absolutely. I can shortlist communities that match the care level and monthly budget, then set up tours.' },
      { speaker: 'Contact', text: 'That would be really helpful. Could you send the details by email as well?' },
      { speaker: 'Advisor', text: 'Of course. I will send the overview today and call tomorrow to confirm tour times.' },
      { speaker: 'Contact', text: 'Thank you, Maya. We really appreciate the help.' },
    ];
  }
  return [
    { speaker: 'Advisor', text: `Hi ${first}, this is Maya Lin from Assistify. Thanks for taking the call.` },
    { speaker: 'Contact', text: 'Happy to help, Maya. What can I do for you?' },
    { speaker: 'Advisor', text: `I am calling about a senior who needs ${target.category ? target.category.toLowerCase() : 'care'} support. I wanted to check your current availability.` },
    { speaker: 'Contact', text: 'We do have openings, though confirming the care level early helps us move faster.' },
    { speaker: 'Advisor', text: 'That makes sense. The family has a budget around five thousand a month and is comparing assisted living and memory care.' },
    { speaker: 'Contact', text: 'That is within our range. I can share our placement criteria and a short list of suitable rooms.' },
    { speaker: 'Advisor', text: 'Perfect. Could you also let me know your next available tour window?' },
    { speaker: 'Contact', text: 'I will check the calendar and send both over this afternoon.' },
    { speaker: 'Advisor', text: 'Great. I will follow up with the family and confirm a time with you tomorrow.' },
    { speaker: 'Contact', text: 'Sounds good. Talk soon, Maya.' },
  ];
};

const buildSummary = (target: CallTarget, lines: TranscriptLine[]) => {
  if (!lines.length) return `Call completed with ${target.name}. No transcript was available (recording may still be processing, or GEMINI_API_KEY is not configured).`;
  return `${target.name} at ${target.organization} discussed current availability, care-level fit, and next steps. The advisor will share placement criteria and arrange a follow-up.`;
};

const buildActionItems = (target: CallTarget) => [
  `Email placement criteria to ${target.name}`,
  `Confirm availability with ${target.organization}`,
  'Schedule a follow-up tour or family consult',
];

interface CallDialogProps {
  targets: CallTarget[];
  initialTargetId?: string;
  onClose: () => void;
  onSave: (log: Omit<CallLog, 'id'>) => void;
}

const CallDialog: React.FC<CallDialogProps> = ({ targets, initialTargetId, onClose, onSave }) => {
  const { user } = useCrm();
  const [selectedId, setSelectedId] = useState(initialTargetId ?? targets[0]?.id ?? '');
  const [phase, setPhase] = useState<'setup' | 'connecting' | 'connected'>('setup');
  const [lines, setLines] = useState<TranscriptLine[]>([]);
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [callMode, setCallMode] = useState<'demo' | 'twilio'>('demo');
  const [callError, setCallError] = useState('');
  const timers = useRef<number[]>([]);
  const deviceRef = useRef<TwilioDevice | null>(null);
  const connectionRef = useRef<TwilioCall | null>(null);
  const savedRef = useRef(false);
  const linesRef = useRef<TranscriptLine[]>([]);
  const secondsRef = useRef(0);
  const callSidRef = useRef<string | null>(null);
  const callModeRef = useRef<'demo' | 'twilio'>('demo');

  useEffect(() => { linesRef.current = lines; }, [lines]);
  useEffect(() => { secondsRef.current = seconds; }, [seconds]);

  const target = targets.find((item) => item.id === selectedId) ?? targets[0];
  const script = target ? buildScript(target) : [];

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      try { connectionRef.current?.disconnect(); } catch { /* ignore */ }
      try { deviceRef.current?.destroy(); } catch { /* ignore */ }
    };
  }, []);

  const startDemoCall = () => {
    callModeRef.current = 'demo';
    setCallMode('demo');
    const connectTimer = window.setTimeout(() => {
      setPhase('connected');
      const tick = window.setInterval(() => setSeconds((value) => value + 1), 1000);
      const stream = window.setInterval(() => {
        setLines((current) => {
          if (current.length >= script.length) {
            window.clearTimeout(stream);
            return current;
          }
          const next = script[current.length];
          return [
            ...current,
            {
              id: `line-${current.length}-${Date.now()}`,
              speaker: next.speaker,
              text: next.text,
              timestamp: formatDuration((current.length + 1) * 7),
            },
          ];
        });
      }, 1200);
      timers.current.push(tick, stream);
    }, 900);
    timers.current.push(connectTimer);
  };

  const startCall = async () => {
    if (!target || !script.length) return;
    setCallError('');
    savedRef.current = false;
    setPhase('connecting');

    const tokenResult = await fetchTwilioAccessToken();
    if (tokenResult.error) {
      setCallError(tokenResult.error);
      setPhase('setup');
      return;
    }
    if (tokenResult.simulated || !tokenResult.token) {
      startDemoCall();
      return;
    }

    try {
      const { Device } = await import('@twilio/voice-sdk');
      const device = new Device(tokenResult.token);
      deviceRef.current = device;
      device.on('error', (error) => {
        clearTimers();
        setCallError(error.message || 'Twilio call failed.');
        setPhase('setup');
      });

      const connection = await device.connect({
        params: {
          to: target.phone,
          contactName: target.name,
          organization: target.organization,
          identity: user?.email || 'assistify-advisor',
        },
      });
      connectionRef.current = connection;
      const captureSid = () => {
        const params = (connection as unknown as { parameters?: Record<string, string> }).parameters || {};
        const next = params.CallSid || params.callSid || params.call_sid || null;
        if (next) callSidRef.current = next;
      };
      connection.on('accept', captureSid);
      connection.on('ringing', captureSid);
      connection.on('mute', (isMuted) => setMuted(isMuted));
      connection.on('error', (error) => {
        clearTimers();
        setCallError(error.message || 'Call was interrupted.');
        setPhase('setup');
      });
      connection.on('disconnect', () => {
        captureSid();
        clearTimers();
        void saveCallLog();
      });

      const readSid = () => {
        const params = (connection as unknown as { parameters?: Record<string, string> }).parameters || {};
        return params.CallSid || params.callSid || params.call_sid || null;
      };
      let sid = readSid();
      callModeRef.current = 'twilio';
      callSidRef.current = sid;
      setCallMode('twilio');
      setPhase('connected');
      // CallSid may be populated shortly after connect; poll briefly.
      if (!sid) {
        const sidPoll = window.setInterval(() => {
          const next = readSid();
          if (next) {
            callSidRef.current = next;
            window.clearInterval(sidPoll);
          }
        }, 500);
        window.setTimeout(() => window.clearInterval(sidPoll), 10000);
        timers.current.push(sidPoll);
      }
      const tick = window.setInterval(() => setSeconds((value) => value + 1), 1000);
      timers.current.push(tick);
      if (sid) {
        const poll = window.setInterval(async () => {
          const transcript = await fetchTwilioTranscript(sid);
          if (!transcript.lines.length) return;
          setLines((current) => {
            const known = new Set(current.map((line) => line.id));
            const fresh = transcript.lines.filter((line) => !known.has(line.id));
            return fresh.length ? [...current, ...fresh] : current;
          });
        }, 5000);
        timers.current.push(poll);
      }
    } catch (error) {
      clearTimers();
      setCallError(error instanceof Error ? error.message : 'Unable to start the call.');
      setPhase('setup');
    }
  };

  const saveCallLog = async () => {
    if (!target || savedRef.current) return;
    savedRef.current = true;
    try {
      let finalLines = linesRef.current;
      let transcriptNote = '';
      const sid = callSidRef.current;
      if (callModeRef.current === 'twilio' && sid) {
        // Recording/transcription can take a moment after hangup; retry briefly.
        for (let attempt = 0; attempt < 6; attempt += 1) {
          const transcript = await fetchTwilioTranscript(sid);
          if (transcript.lines.length) {
            const known = new Set(finalLines.map((line) => line.id));
            finalLines = [...finalLines, ...transcript.lines.filter((line) => !known.has(line.id))];
            transcriptNote = '';
            break;
          }
          transcriptNote = transcript.detail || transcript.message || transcript.reason || transcript.error || transcriptNote;
          if (attempt < 5) await new Promise((resolve) => window.setTimeout(resolve, 3000));
        }
      }
      const now = new Date();
      const summary = finalLines.length
        ? buildSummary(target, finalLines)
        : `Call completed with ${target.name}. No transcript was available${transcriptNote ? ` (${transcriptNote})` : ' (recording may still be processing, or GEMINI_API_KEY may be missing)'}.`;
      onSave({
        contactName: target.name,
        organization: target.organization,
        phone: target.phone,
        kind: target.kind,
        date: now.toISOString().slice(0, 10),
        time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        durationSeconds: Math.max(secondsRef.current, finalLines.length * 7),
        summary,
        actionItems: buildActionItems(target),
        sentiment: finalLines.length ? 'Positive' : 'Neutral',
        transcript: finalLines,
      });
    } catch {
      // Still close the dialog even if transcript/save enrichment fails.
      onClose();
    }
  };

  const endCall = async () => {
    clearTimers();
    const connection = connectionRef.current;
    connectionRef.current = null;
    if (connection) {
      try { connection.disconnect(); } catch { /* ignore */ }
    }
    const device = deviceRef.current;
    deviceRef.current = null;
    try { device?.destroy(); } catch { /* ignore */ }
    await saveCallLog();
  };

  const toggleMute = () => {
    const next = !muted;
    if (connectionRef.current) connectionRef.current.mute(next);
    else setMuted(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#14231B]/70 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && phase === 'setup') onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-labelledby="call-dialog-title" className="relative my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-[#DCE3DC] bg-white shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="flex items-start gap-3 border-b border-[#EEF2EE] bg-[#FAFBF9] px-6 py-5 dark:border-[#283D32] dark:bg-[#111B16]">
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white shadow-sm ${phase === 'connected' ? 'bg-emerald-600' : 'bg-[#2F4F3E]'}`}>
            <PhoneCall className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 id="call-dialog-title" className="font-display text-lg font-bold leading-tight text-[#1D2D24] dark:text-white">Make a call</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]">
              {callMode === 'twilio'
                ? 'Live outbound call via Twilio.'
                : 'Outbound call via Twilio (demo fallback when not configured).'}
            </p>
          </div>
          <button type="button" onClick={phase === 'setup' ? onClose : endCall} aria-label="Close call" className="rounded-lg p-1.5 text-[#768A7E] transition hover:bg-[#E9EFEA] hover:text-[#1D2D24] dark:hover:bg-[#21342A] dark:hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {phase === 'setup' && targets.length === 0 && (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-bold text-[#1D2D24] dark:text-white">No contacts to call yet</p>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">Add a contact, provider, or care seeker first, then start a call.</p>
            <button type="button" onClick={onClose} className="mt-4 rounded-xl bg-[#2F4F3E] px-4 py-2 text-xs font-semibold text-white">Close</button>
          </div>
        )}

        {phase === 'setup' && targets.length > 0 && (
          <div className="space-y-5 px-6 py-5">
            <Field label="Who are you calling?" htmlFor="call-target" required>
              <div className="relative">
                <InputIcon icon={User} />
                <select id="call-target" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className={fieldClass()}>
                  {targets.map((item) => <option key={item.id} value={item.id}>{item.name} — {item.organization} ({item.kind})</option>)}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BB7A6]" aria-hidden="true" />
              </div>
            </Field>
            {target && (
              <div className="flex items-center gap-3 rounded-xl border border-[#DCE3DC] bg-[#FAFBF9] px-4 py-3 dark:border-[#283D32] dark:bg-[#111B16]">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Phone className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-[#1D2D24] dark:text-white">{target.phone}</p>
                  <p className="truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{target.name} · {target.organization}</p>
                </div>
                <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><PhoneCall className="h-3 w-3" /> Twilio call</span>
              </div>
            )}
            {callError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11px] font-medium text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
                {callError}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2EE] pt-4 dark:border-[#283D32]">
              {target && (
                <a href={`tel:${target.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A7D6A] hover:underline dark:text-[#9BB7A6]">
                  <Phone className="h-3 w-3" /> Call from device
                </a>
              )}
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
                <button type="button" onClick={startCall} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#253F31]"><Phone className="h-3.5 w-3.5" /> Start call</button>
              </div>
            </div>
          </div>
        )}

        {phase === 'connecting' && (
          <div className="flex flex-col items-center px-6 py-12">
            <span className="h-12 w-12 animate-spin rounded-full border-2 border-[#DCE3DC] border-t-[#2F4F3E] dark:border-[#283D32] dark:border-t-[#9BB7A6]" />
            <p className="mt-4 font-display text-sm font-bold text-[#1D2D24] dark:text-white">Connecting to {target?.name}...</p>
            <p className="mt-1 text-xs text-[#5E7366] dark:text-[#9BB7A6]">{target?.phone}</p>
            <button type="button" onClick={endCall} className="mt-6 rounded-xl border border-[#DCE3DC] px-4 py-2 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel call</button>
          </div>
        )}

        {phase === 'connected' && target && (
          <div className="bg-[#233B2E] px-6 py-10 text-white dark:bg-[#0F1914]">
            <div className="flex flex-col items-center text-center">
              <div className="relative">
                <span className="absolute inset-0 animate-ping rounded-full bg-white/10" />
                <span className="relative grid h-20 w-20 place-items-center rounded-full bg-[#C8A96A] font-display text-2xl font-bold text-[#1D2D24]">
                  {target.name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')}
                </span>
              </div>
              <p className="font-display mt-5 text-xl font-bold">{target.name}</p>
              <p className="mt-1 font-mono text-xs text-[#D1E0D6]">{target.phone}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#E7D3A3]">
                <Building2 className="h-3 w-3" /> From {target.organization} · {target.kind}
              </p>
              <p className="mt-6 font-mono text-2xl font-bold tracking-wider">{formatDuration(seconds)}</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D1E0D6]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /> Live · {callMode === 'twilio' ? 'Via Twilio' : 'Demo call'}
              </p>
            </div>

            <div className="mt-10 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                className="flex flex-col items-center gap-1.5"
              >
                <span className={`grid h-12 w-12 place-items-center rounded-full border transition ${muted ? 'border-white/40 bg-white text-[#1D2D24]' : 'border-white/15 bg-white/10 text-white hover:bg-white/20'}`}>
                  {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </span>
                <span className="text-[10px] font-semibold text-[#D1E0D6]">{muted ? 'Unmute' : 'Mute'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSpeaker((value) => !value)}
                aria-label={speaker ? 'Mute speaker' : 'Speaker'}
                className="flex flex-col items-center gap-1.5"
              >
                <span className={`grid h-12 w-12 place-items-center rounded-full border transition ${speaker ? 'border-white/40 bg-white text-[#1D2D24]' : 'border-white/15 bg-white/10 text-white hover:bg-white/20'}`}>
                  {speaker ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
                </span>
                <span className="text-[10px] font-semibold text-[#D1E0D6]">Speaker</span>
              </button>
              <button
                type="button"
                onClick={endCall}
                aria-label="End and save call"
                className="flex flex-col items-center gap-1.5"
              >
                <span className="grid h-14 w-14 place-items-center rounded-full bg-rose-600 text-white shadow-lg transition hover:bg-rose-700">
                  <PhoneOff className="h-6 w-6" />
                </span>
                <span className="text-[10px] font-semibold text-[#D1E0D6]">End &amp; save</span>
              </button>
            </div>
            <p className="mt-7 text-center text-[10px] text-[#9BB7A6]">
              {callMode === 'twilio'
                ? 'End & save disconnects both sides of the call. AI transcription will be available in Call Logs after the call.'
                : 'Demo call — AI transcription will be available in Call Logs after the call.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard: React.FC<{ icon: LucideIcon; label: string; value: string; caption: string }> = ({ icon: Icon, label, value, caption }) => (
  <div className="rounded-2xl border border-[#DCE3DC] bg-white p-4 dark:border-[#283D32] dark:bg-[#18261F]">
    <div className="flex items-center justify-between">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Icon className="h-4.5 w-4.5" /></span>
      <Sparkles className="h-3.5 w-3.5 text-[#9BB7A6]" aria-hidden="true" />
    </div>
    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-[#768A7E] dark:text-[#9BB7A6]">{label}</p>
    <p className="mt-0.5 font-display text-xl font-bold text-[#1D2D24] dark:text-white">{value}</p>
    <p className="mt-1 text-[11px] text-[#9AAEA1] dark:text-[#7E9587]">{caption}</p>
  </div>
);

export const SourcesContactsPage: React.FC = () => {
  const {
    leads, sources, callLogs, addLead, updateLead, removeLead,
    addSource, updateSource, removeSource, addCallLog, removeCallLog, globalSearch,
  } = useCrm();
  const [formState, setFormState] = useState<{ type: DirectoryFormType; id?: string } | null>(null);
  const [values, setValues] = useState<DirectoryFormValues>(EMPTY_DIRECTORY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'lead' | 'source'; id: string; name: string } | null>(null);
  const [callDialog, setCallDialog] = useState<{ initialTargetId?: string } | null>(null);
  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  const query = globalSearch.toLowerCase();
  const matches = (value: string) => !query || value.toLowerCase().includes(query);
  const visibleSeekers = leads.filter((lead) => matches(`${lead.seniorName} ${lead.familyContact} ${lead.careLevel} ${lead.stage}`));
  const visibleSources = sources.filter((source) => matches(`${source.organization} ${source.contactName} ${source.category}`));
  const contacts = visibleSources.map((source) => ({ name: source.contactName, organization: source.organization, email: source.email, phone: source.phone }));
  const visibleLogs = callLogs.filter((log) => matches(`${log.contactName} ${log.organization} ${log.summary}`));

  const targets: CallTarget[] = [
    ...sources.map((source) => ({ id: source.id, name: source.contactName, organization: source.organization, phone: source.phone, kind: 'Contact' as const, category: source.category })),
    ...leads.map((lead) => ({ id: lead.id, name: lead.familyContact, organization: `Family of ${lead.seniorName}`, phone: lead.phone, kind: 'Care seeker' as const })),
  ];

  const cardClass = 'rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]';
  const rowClass = 'flex items-center justify-between gap-3 border-b border-[#EEF2EE] py-3 last:border-0 dark:border-[#283D32]';

  const closeForm = () => {
    setFormState(null);
    setErrors({});
  };

  const openForm = (type: DirectoryFormType) => {
    setValues(EMPTY_DIRECTORY_FORM);
    setErrors({});
    setFormState({ type });
  };

  const openEditLead = (lead: LeadSeeker) => {
    setValues({
      name: lead.seniorName,
      secondaryName: lead.familyContact,
      email: lead.email,
      phone: lead.phone,
      city: lead.city,
      category: EMPTY_DIRECTORY_FORM.category,
      careLevel: lead.careLevel,
      urgency: lead.urgency,
      relationship: lead.relationship,
      relationshipTier: EMPTY_DIRECTORY_FORM.relationshipTier,
    });
    setErrors({});
    setFormState({ type: 'care-seeker', id: lead.id });
  };

  const openEditSource = (source: SourceContact) => {
    setValues({
      name: source.organization,
      secondaryName: source.contactName,
      email: source.email,
      phone: source.phone,
      city: source.city,
      category: source.category,
      careLevel: EMPTY_DIRECTORY_FORM.careLevel,
      urgency: EMPTY_DIRECTORY_FORM.urgency,
      relationship: EMPTY_DIRECTORY_FORM.relationship,
      relationshipTier: source.relationshipTier,
    });
    setErrors({});
    setFormState({ type: 'contact', id: source.id });
  };

  useEffect(() => {
    if (!formState && !callDialog && !confirmDelete) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmDelete) setConfirmDelete(null);
      else if (callDialog) setCallDialog(null);
      else closeForm();
    };
    document.addEventListener('keydown', handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [formState, callDialog, confirmDelete]);

  const updateValues = (patch: Partial<DirectoryFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(patch).forEach((key) => delete next[key]);
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState) return;
    const nextErrors: Record<string, string> = {};
    if (!values.name.trim()) nextErrors.name = 'This field is required.';
    if (!values.secondaryName.trim()) nextErrors.secondaryName = 'This field is required.';
    if (!values.city.trim()) nextErrors.city = 'This field is required.';
    if (values.email.trim() && !EMAIL_PATTERN.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    if (formState.type === 'care-seeker') {
      const payload = {
        seniorName: values.name.trim(),
        familyContact: values.secondaryName.trim(),
        relationship: values.relationship,
        email: values.email.trim() || 'family@example.com',
        phone: values.phone.trim() || '+14155550188',
        careLevel: values.careLevel,
        urgency: values.urgency,
        city: values.city.trim(),
      };
      if (formState.id) {
        updateLead(formState.id, payload);
      } else {
        addLead({
          ...payload,
          stage: 'New Inquiry',
          monthlyBudget: 5000,
          sourceName: 'Direct / Web Intake',
          assignedTo: 'Maya Lin',
          notes: 'Added via Sources & Contacts.',
        });
      }
    } else {
      const payload = {
        organization: values.name.trim(),
        contactName: values.secondaryName.trim(),
        category: values.category,
        email: values.email.trim() || 'contact@example.org',
        phone: values.phone.trim() || '+14155550100',
        city: values.city.trim(),
        relationshipTier: values.relationshipTier,
      };
      if (formState.id) {
        updateSource(formState.id, payload);
      } else {
        addSource({
          ...payload,
          referralsYtd: 0,
          notes: `Added as ${formState.type}.`,
        });
      }
    }
    closeForm();
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === 'lead') removeLead(confirmDelete.id);
    else removeSource(confirmDelete.id);
    setConfirmDelete(null);
  };

  const handleCallSaved = (log: Omit<CallLog, 'id'>) => {
    const id = addCallLog(log);
    setCallDialog(null);
    setExpandedLog(id);
  };

  const totalReferrals = sources.reduce((sum, source) => sum + source.referralsYtd, 0);
  const totalCallMinutes = Math.round(callLogs.reduce((sum, log) => sum + log.durationSeconds, 0) / 60);

  return (
    <div className="space-y-5">
      {formState && <DirectoryAddDialog type={formState.type} isEdit={Boolean(formState.id)} values={values} errors={errors} onChange={updateValues} onSubmit={handleSubmit} onClose={closeForm} />}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14231B]/70 p-4 backdrop-blur-sm" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmDelete(null); }}>
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-6 shadow-2xl dark:border-[#283D32] dark:bg-[#18261F]">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"><Trash2 className="h-5 w-5" /></span>
              <div>
                <h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Delete this record?</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5E7366] dark:text-[#9BB7A6]"><strong>{confirmDelete.name}</strong> will be removed from the directory. This cannot be undone.</p>
              </div>
              <button type="button" onClick={() => setConfirmDelete(null)} aria-label="Close" className="ml-auto rounded-lg p-1 text-[#9AAEA1] hover:bg-[#F4F6F4] dark:hover:bg-[#21342A]"><X className="h-4 w-4" /></button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-xs font-semibold text-[#4D6256] dark:border-[#283D32] dark:text-[#B4C7BC]">Cancel</button>
              <button type="button" onClick={handleDelete} className="rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700">Delete</button>
            </div>
          </div>
        </div>
      )}
      {callDialog && <CallDialog targets={targets} initialTargetId={callDialog.initialTargetId} onClose={() => setCallDialog(null)} onSave={handleCallSaved} />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#2F4F3E] text-white shadow-sm">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1D2D24] dark:text-white">Sources &amp; Contacts</h2>
              <span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">Directory</span>
            </div>
            <p className="mt-1 text-sm text-[#5E7366] dark:text-[#9BB7A6]">Care seekers, referral partners, conversations, and AI-transcribed call logs in one place.</p>
          </div>
        </div>
        <button type="button" onClick={() => setCallDialog({})} className="inline-flex items-center gap-1.5 rounded-xl bg-[#2F4F3E] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#253F31]">
          <PhoneCall className="h-4 w-4" /> Make call
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Building2} label="Referral sources" value={String(sources.length)} caption="Partners in the directory" />
        <StatCard icon={Users} label="Contacts" value={String(contacts.length)} caption="Primary points of contact" />
        <StatCard icon={Award} label="Referrals YTD" value={String(totalReferrals)} caption="Introductions received" />
        <StatCard icon={PhoneCall} label="Calls logged" value={String(callLogs.length)} caption={`${totalCallMinutes} min with AI transcripts`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><UserCheck className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Care Seekers</h3><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleSeekers.length}</span></div>
            <button type="button" onClick={() => openForm('care-seeker')} className="inline-flex items-center gap-1 rounded-lg bg-[#2F4F3E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#253F31]"><Plus className="h-3 w-3" /> Add</button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {visibleSeekers.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No care seekers found.</p> : visibleSeekers.map((lead) => (
              <div key={lead.id} className={rowClass}>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{lead.seniorName}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{lead.careLevel} · {lead.city}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[10px] font-semibold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{lead.stage}</span>
                  <button type="button" onClick={() => setCallDialog({ initialTargetId: lead.id })} title={`Call ${lead.familyContact}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#2F4F3E] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Phone className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => openEditLead(lead)} title={`Edit ${lead.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => setConfirmDelete({ kind: 'lead', id: lead.id, name: lead.seniorName })} title={`Delete ${lead.seniorName}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><Users className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Contacts</h3><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{contacts.length}</span></div>
            <button type="button" onClick={() => openForm('contact')} className="inline-flex items-center gap-1 rounded-lg bg-[#2F4F3E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#253F31]"><Plus className="h-3 w-3" /> Add</button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {contacts.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No contacts found.</p> : contacts.map((contact, index) => (
              <div key={`${contact.email}-${contact.name}`} className={rowClass}>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{contact.name}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{contact.organization} · {contact.email}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  <a href={`tel:${contact.phone}`} className="text-xs font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]">{contact.phone}</a>
                  <button type="button" onClick={() => setCallDialog({ initialTargetId: visibleSources[index]?.id })} title={`Call ${contact.name}`} className="rounded-lg bg-[#E9EFEA] p-1.5 text-[#2F4F3E] transition hover:bg-[#DCE3DC] dark:bg-[#21342A] dark:text-[#9BB7A6]"><Phone className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => visibleSources[index] && openEditSource(visibleSources[index])} title={`Edit ${contact.name}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => visibleSources[index] && setConfirmDelete({ kind: 'source', id: visibleSources[index].id, name: contact.name })} title={`Delete ${contact.name}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Providers</h3><span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleSources.length}</span></div>
            <button type="button" onClick={() => openForm('provider')} className="inline-flex items-center gap-1 rounded-lg bg-[#2F4F3E] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#253F31]"><Plus className="h-3 w-3" /> Add</button>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {visibleSources.length === 0 ? <p className="py-8 text-center text-xs text-[#768A7E]">No providers found.</p> : visibleSources.map((source) => (
              <div key={source.id} className={rowClass}>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{source.organization}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{source.category} · {source.city}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]">{source.referralsYtd} referrals</span>
                  <button type="button" onClick={() => setCallDialog({ initialTargetId: source.id })} title={`Call ${source.contactName}`} className="rounded-lg bg-[#E9EFEA] p-1.5 text-[#2F4F3E] transition hover:bg-[#DCE3DC] dark:bg-[#21342A] dark:text-[#9BB7A6]"><Phone className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => openEditSource(source)} title={`Edit ${source.organization}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#5E7366] transition hover:bg-[#E9EFEA] dark:border-[#283D32] dark:text-[#9BB7A6] dark:hover:bg-[#21342A]"><Pencil className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => setConfirmDelete({ kind: 'source', id: source.id, name: source.organization })} title={`Delete ${source.organization}`} className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32]"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><PhoneCall className="h-4 w-4 text-[#2F4F3E] dark:text-[#9BB7A6]" /><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Recent activity</h3></div>
            <span className="rounded-full bg-[#E9EFEA] px-2 py-1 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleSeekers.length + visibleSources.length}</span>
          </div>
          <div className="max-h-72 overflow-y-auto">
            {[...visibleSeekers.map((lead) => ({ name: lead.familyContact, detail: `Care seeker: ${lead.seniorName}`, date: lead.createdAt, status: lead.stage })), ...visibleSources.map((source) => ({ name: source.contactName, detail: `Provider: ${source.organization}`, date: source.lastTouch, status: 'Referral follow-up' }))].slice(0, 8).map((activity, index) => (
              <div key={`${activity.name}-${activity.date}-${index}`} className={rowClass}>
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-[#1D2D24] dark:text-white">{activity.name}</p><p className="truncate text-xs text-[#5E7366] dark:text-[#9BB7A6]">{activity.detail}</p></div>
                <div className="shrink-0 text-right"><p className="text-[11px] font-semibold text-[#2F4F3E] dark:text-[#C8DBD0]">{activity.status}</p><p className="text-[10px] text-[#768A7E]">{activity.date}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCE3DC] bg-white p-5 dark:border-[#283D32] dark:bg-[#18261F]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><Sparkles className="h-4 w-4" /></span>
            <div>
              <div className="flex items-center gap-2"><h3 className="font-display text-base font-bold text-[#1D2D24] dark:text-white">Call Logs</h3><span className="rounded-full bg-[#E9EFEA] px-2 py-0.5 text-[11px] font-bold text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]">{visibleLogs.length}</span></div>
              <p className="text-[11px] text-[#768A7E] dark:text-[#9BB7A6]">Each call includes an AI-generated summary and full transcription.</p>
            </div>
          </div>
          <button type="button" onClick={() => setCallDialog({})} className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3DC] px-3 py-2 text-[11px] font-semibold text-[#4D6256] transition hover:bg-[#F4F6F4] dark:border-[#283D32] dark:text-[#B4C7BC] dark:hover:bg-[#21342A]"><Plus className="h-3.5 w-3.5" /> Log a call</button>
        </div>

        {visibleLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3DC] py-10 text-center dark:border-[#283D32]">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E9EFEA] text-[#5A7D6A] dark:bg-[#21342A] dark:text-[#9BB7A6]"><PhoneCall className="h-5 w-5" /></span>
            <h4 className="mt-3 text-sm font-bold text-[#1D2D24] dark:text-white">No call logs yet</h4>
            <p className="mt-1 max-w-sm text-xs text-[#5E7366] dark:text-[#9BB7A6]">Use “Make call” to start a call and capture an AI transcript automatically.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleLogs.map((log) => {
              const expanded = expandedLog === log.id;
              return (
                <div key={log.id} className="overflow-hidden rounded-xl border border-[#EEF2EE] dark:border-[#283D32]">
                  <button type="button" onClick={() => setExpandedLog(expanded ? null : log.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#FAFBF9] dark:hover:bg-[#111B16]">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E9EFEA] text-[#2F4F3E] dark:bg-[#21342A] dark:text-[#C8DBD0]"><PhoneCall className="h-4 w-4" /></span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#1D2D24] dark:text-white">{log.contactName} <span className="font-normal text-[#9AAEA1]">· {log.kind}</span></p>
                        <p className="truncate text-[11px] text-[#5E7366] dark:text-[#9BB7A6]">{log.organization} · {log.phone}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="hidden text-[11px] text-[#768A7E] dark:text-[#9BB7A6] sm:block">{log.date} · {log.time}</span>
                      <span className="rounded-full bg-[#F4F6F4] px-2 py-0.5 text-[10px] font-bold text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]">{formatDuration(log.durationSeconds)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${log.sentiment === 'Positive' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-[#F4F6F4] text-[#5E7366] dark:bg-[#21342A] dark:text-[#9BB7A6]'}`}>{log.sentiment}</span>
                      <ChevronRight className={`h-4 w-4 text-[#9AAEA1] transition ${expanded ? 'rotate-90' : ''}`} />
                    </div>
                  </button>

                  {expanded && (
                    <div className="space-y-4 border-t border-[#EEF2EE] bg-[#FAFBF9] px-4 py-4 dark:border-[#283D32] dark:bg-[#111B16]">
                      <div className="flex items-start gap-2 rounded-xl border border-[#DCE3DC] bg-white p-3 dark:border-[#283D32] dark:bg-[#18261F]">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#5A7D6A] dark:text-[#9BB7A6]" />
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wide text-[#5A7D6A] dark:text-[#9BB7A6]">AI call summary</p>
                          <p className="mt-1 text-xs leading-relaxed text-[#4D6256] dark:text-[#B4C7BC]">{log.summary}</p>
                        </div>
                      </div>

                      {log.actionItems.length > 0 && (
                        <div>
                          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-[#5A7D6A] dark:text-[#9BB7A6]">Action items</p>
                          <div className="flex flex-wrap gap-1.5">
                            {log.actionItems.map((item, index) => (
                              <span key={`${item}-${index}`} className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#4D6256] dark:bg-[#18261F] dark:text-[#B4C7BC]"><Check className="h-3 w-3 text-[#5A7D6A]" /> {item}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-[#5A7D6A] dark:text-[#9BB7A6]">AI transcription</p>
                          <span className="text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{log.transcript.length} segments · simulated for demo</span>
                        </div>
                        {log.transcript.length === 0 ? (
                          <p className="rounded-xl border border-dashed border-[#DCE3DC] py-6 text-center text-xs text-[#9AAEA1] dark:border-[#283D32] dark:text-[#7E9587]">No transcription captured for this call.</p>
                        ) : (
                          <div className="space-y-2">
                            {log.transcript.map((line) => (
                              <div key={line.id} className="flex gap-2">
                                <span className={`mt-0.5 inline-flex h-5 shrink-0 items-center gap-1 rounded px-1.5 text-[9px] font-bold uppercase tracking-wide ${line.speaker === 'Advisor' ? 'bg-[#2F4F3E] text-white' : 'bg-[#E9EFEA] text-[#4D6256] dark:bg-[#21342A] dark:text-[#B4C7BC]'}`}>
                                  {line.speaker === 'Advisor' ? <User className="h-2.5 w-2.5" /> : <Users className="h-2.5 w-2.5" />} {line.speaker}
                                </span>
                                <p className="text-xs leading-relaxed text-[#4D6256] dark:text-[#B4C7BC]">{line.text}<span className="ml-2 font-mono text-[10px] text-[#9AAEA1] dark:text-[#7E9587]">{line.timestamp}</span></p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end">
                        <button type="button" onClick={() => removeCallLog(log.id)} className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3DC] px-2.5 py-1.5 text-[11px] font-semibold text-[#9AAEA1] transition hover:bg-rose-50 hover:text-rose-600 dark:border-[#283D32] dark:hover:bg-rose-500/10"><Trash2 className="h-3 w-3" /> Delete log</button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
