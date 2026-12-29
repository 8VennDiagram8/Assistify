import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { DEMO_DATASET } from '../data/demoData';
import { DEFAULT_SETTINGS } from '../data/seedData';
import { supabase } from '../lib/supabase';
import type {
  AuditLogEntry,
  BudgetExpense,
  BudgetLine,
  CampaignItem,
  CareRequest,
  CrmTask,
  FeedbackItem,
  InboxMessage,
  LeadSeeker,
  LeadStage,
  NavPageId,
  Quote,
  QuoteStatus,
  RequestStatus,
  ScheduleEvent,
  CallLog,
  SourceContact,
  TeamMember,
  TeamMessage,
  TrainingModule,
  UserRole,
  WorkspaceSettings,
} from '../types/crm';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isGuest?: boolean;
}

interface StoredLocalUser extends AuthUser {
  password: string;
}

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'success' | 'info' | 'warning';
}

interface CrmContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    role: UserRole
  ) => Promise<{ error?: string }>;
  continueAsGuest: () => void;
  signOut: () => Promise<void>;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  leads: LeadSeeker[];
  addLead: (lead: Omit<LeadSeeker, 'id' | 'createdAt'>) => void;
  updateLead: (id: string, patch: Partial<Omit<LeadSeeker, 'id' | 'createdAt'>>) => void;
  updateLeadStage: (id: string, stage: LeadStage) => void;
  removeLead: (id: string) => void;
  requests: CareRequest[];
  addRequest: (request: Omit<CareRequest, 'id' | 'status' | 'createdAt'>) => void;
  updateRequest: (id: string, patch: Partial<Omit<CareRequest, 'id' | 'status' | 'createdAt'>>) => void;
  updateRequestStatus: (id: string, status: RequestStatus) => void;
  convertRequestToLead: (id: string) => void;
  removeRequest: (id: string) => void;
  quotes: Quote[];
  addQuote: (quote: Omit<Quote, 'id' | 'createdAt'>) => void;
  updateQuote: (id: string, patch: Partial<Omit<Quote, 'id' | 'createdAt'>>) => void;
  updateQuoteStatus: (id: string, status: QuoteStatus) => void;
  removeQuote: (id: string) => void;
  sources: SourceContact[];
  addSource: (source: Omit<SourceContact, 'id' | 'lastTouch'>) => void;
  updateSource: (id: string, patch: Partial<Omit<SourceContact, 'id' | 'lastTouch'>>) => void;
  removeSource: (id: string) => void;
  callLogs: CallLog[];
  addCallLog: (log: Omit<CallLog, 'id'>) => string;
  removeCallLog: (id: string) => void;
  tasks: CrmTask[];
  addTask: (task: Omit<CrmTask, 'id'>) => void;
  removeTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;
  inbox: InboxMessage[];
  markInboxRead: (id: string) => void;
  markInboxUnread: (id: string) => void;
  toggleInboxStar: (id: string) => void;
  markAllInboxRead: () => void;
  addInboxReply: (id: string, replyText: string) => void;
  addInboxMessage: (message: Omit<InboxMessage, 'id' | 'receivedAt' | 'unread' | 'starred' | 'replies'>) => void;
  removeInboxMessage: (id: string) => void;
  teamMessages: TeamMessage[];
  sendTeamMessage: (channel: string, content: string, metadata?: Pick<TeamMessage, 'attachment' | 'mentions'>) => void;
  reactToTeamMessage: (id: string, emoji: string) => void;
  training: TrainingModule[];
  addTrainingModule: (mod: Omit<TrainingModule, 'id' | 'completion'>) => void;
  advanceTraining: (id: string) => void;
  campaigns: CampaignItem[];
  addCampaign: (campaign: Omit<CampaignItem, 'id' | 'sentCount' | 'openRate' | 'replyRate'>) => void;
  launchCampaign: (id: string) => void;
  schedules: ScheduleEvent[];
  addSchedule: (event: Omit<ScheduleEvent, 'id'>) => void;
  updateSchedule: (id: string, patch: Partial<Omit<ScheduleEvent, 'id'>>) => void;
  updateScheduleStatus: (id: string, status: ScheduleEvent['status']) => void;
  removeSchedule: (id: string) => void;
  budgets: BudgetLine[];
  addBudgetLine: (line: Omit<BudgetLine, 'id'>) => void;
  updateBudgetLine: (id: string, patch: Partial<Omit<BudgetLine, 'id'>>) => void;
  updateBudgetSpent: (id: string, spent: number) => void;
  removeBudgetLine: (id: string) => void;
  budgetExpenses: BudgetExpense[];
  addBudgetExpense: (budgetId: string, expense: Omit<BudgetExpense, 'id' | 'budgetId' | 'date'>) => void;
  members: TeamMember[];
  inviteMember: (member: Omit<TeamMember, 'id' | 'placementsQtd' | 'activeSeekers' | 'status'>) => void;
  updateMember: (id: string, patch: Partial<Omit<TeamMember, 'id' | 'placementsQtd' | 'activeSeekers'>>) => void;
  updateMemberRole: (id: string, role: UserRole) => void;
  updateMemberStatus: (id: string, status: TeamMember['status']) => void;
  removeMember: (id: string) => void;
  feedback: FeedbackItem[];
  addFeedback: (item: Omit<FeedbackItem, 'id' | 'status' | 'createdAt'>) => void;
  updateFeedback: (id: string, patch: Partial<Omit<FeedbackItem, 'id' | 'createdAt'>>) => void;
  updateFeedbackStatus: (id: string, status: FeedbackItem['status']) => void;
  removeFeedback: (id: string) => void;
  auditLogs: AuditLogEntry[];
  addAuditLog: (action: string, target: string) => void;
  clearAuditLogs: () => void;
  settings: WorkspaceSettings;
  updateSettings: (patch: Partial<WorkspaceSettings>) => void;
  resetDemoData: () => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

const STORAGE_KEY = 'assistify_crm_v2';
const AUTH_USERS_KEY = 'assistify_auth_users_v1';
const AUTH_SESSION_KEY = 'assistify_auth_session_v1';
const THEME_KEY = 'assistify_theme_v1';

function storageKey(scope: string, key: string): string {
  return `${STORAGE_KEY}:${scope}:${key}`;
}

function loadSaved<T>(scope: string, key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(storageKey(scope, key));
    if (raw) return JSON.parse(raw) as T;
    // Migration: older builds stored real-user data without a user scope.
    const legacy = localStorage.getItem(`${STORAGE_KEY}:${key}`);
    return legacy ? (JSON.parse(legacy) as T) : fallback;
  } catch {
    return fallback;
  }
}

function loadWorkspace<T>(scope: string, key: string, demoValue: T, fallback: T, isDemo: boolean): T {
  if (!isDemo) return loadSaved(scope, key, fallback);
  return Array.isArray(demoValue) ? ([...demoValue] as T) : demoValue;
}

type WorkspaceSnapshot = {
  leads: LeadSeeker[];
  requests: CareRequest[];
  quotes: Quote[];
  sources: SourceContact[];
  callLogs: CallLog[];
  tasks: CrmTask[];
  inbox: InboxMessage[];
  teamMessages: TeamMessage[];
  training: TrainingModule[];
  campaigns: CampaignItem[];
  schedules: ScheduleEvent[];
  budgets: BudgetLine[];
  budgetExpenses: BudgetExpense[];
  members: TeamMember[];
  feedback: FeedbackItem[];
  auditLogs: AuditLogEntry[];
  settings: WorkspaceSettings;
};

const WORKSPACE_KEYS: Array<keyof WorkspaceSnapshot> = [
  'leads','requests','quotes','sources','callLogs','tasks','inbox','teamMessages','training','campaigns','schedules','budgets','budgetExpenses','members','feedback','auditLogs','settings'
];

function loadLocalSnapshot(scope: string): WorkspaceSnapshot {
  return {
    leads: loadSaved(scope, 'leads', [] as LeadSeeker[]),
    requests: loadSaved(scope, 'requests', [] as CareRequest[]),
    quotes: loadSaved(scope, 'quotes', [] as Quote[]),
    sources: loadSaved(scope, 'sources', [] as SourceContact[]),
    callLogs: loadSaved(scope, 'callLogs', [] as CallLog[]),
    tasks: loadSaved(scope, 'tasks', [] as CrmTask[]),
    inbox: loadSaved(scope, 'inbox', [] as InboxMessage[]),
    teamMessages: loadSaved(scope, 'teamMessages', [] as TeamMessage[]),
    training: loadSaved(scope, 'training', [] as TrainingModule[]),
    campaigns: loadSaved(scope, 'campaigns', [] as CampaignItem[]),
    schedules: loadSaved(scope, 'schedules', [] as ScheduleEvent[]),
    budgets: loadSaved(scope, 'budgets', [] as BudgetLine[]),
    budgetExpenses: loadSaved(scope, 'budgetExpenses', [] as BudgetExpense[]),
    members: loadSaved(scope, 'members', [] as TeamMember[]),
    feedback: loadSaved(scope, 'feedback', [] as FeedbackItem[]),
    auditLogs: loadSaved(scope, 'auditLogs', [] as AuditLogEntry[]),
    settings: loadSaved(scope, 'settings', DEFAULT_SETTINGS),
  };
}

function saveLocalSnapshot(scope: string, snapshot: WorkspaceSnapshot) {
  for (const key of WORKSPACE_KEYS) {
    try { localStorage.setItem(storageKey(scope, key), JSON.stringify(snapshot[key])); } catch { /* ignore */ }
  }
}

const SHARED_WORKSPACE_ID = 'shared';

async function fetchRemoteSnapshot(): Promise<WorkspaceSnapshot | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('workspace_state')
    .select('data')
    .eq('id', SHARED_WORKSPACE_ID)
    .maybeSingle();
  if (error || !data?.data) return null;
  return data.data as WorkspaceSnapshot;
}

async function pushRemoteSnapshot(snapshot: WorkspaceSnapshot): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('workspace_state')
    .upsert({ id: SHARED_WORKSPACE_ID, data: snapshot, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  return !error;
}

export const CrmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialSession = (() => {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  })();
  const [user, setUser] = useState<AuthUser | null>(initialSession);
  const isDemo = Boolean(user?.isGuest);
  const initialIsDemo = Boolean(initialSession?.isGuest);
  const initialScope = initialIsDemo ? (initialSession?.id || 'demo') : SHARED_WORKSPACE_ID;
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(supabase));

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [activePage, setActivePage] = useState<NavPageId>('home');
  const [currentRole, setCurrentRole] = useState<UserRole>(user?.role ?? 'advisor');
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [leads, setLeads] = useState<LeadSeeker[]>(() => loadWorkspace(initialScope, 'leads', DEMO_DATASET.leads, [], initialIsDemo));
  const [requests, setRequests] = useState<CareRequest[]>(() => loadWorkspace(initialScope, 'requests', DEMO_DATASET.requests, [], initialIsDemo));
  const [quotes, setQuotes] = useState<Quote[]>(() => loadWorkspace(initialScope, 'quotes', DEMO_DATASET.quotes, [], initialIsDemo));
  const [sources, setSources] = useState<SourceContact[]>(() => loadWorkspace(initialScope, 'sources', DEMO_DATASET.sources, [], initialIsDemo));
  const [callLogs, setCallLogs] = useState<CallLog[]>(() => loadWorkspace(initialScope, 'callLogs', DEMO_DATASET.callLogs, [], initialIsDemo));
  const [tasks, setTasks] = useState<CrmTask[]>(() => loadWorkspace(initialScope, 'tasks', DEMO_DATASET.tasks, [], initialIsDemo));
  const [inbox, setInbox] = useState<InboxMessage[]>(() => loadWorkspace(initialScope, 'inbox', DEMO_DATASET.inbox, [], initialIsDemo));
  const [teamMessages, setTeamMessages] = useState<TeamMessage[]>(() => loadWorkspace(initialScope, 'teamMessages', DEMO_DATASET.teamMessages, [], initialIsDemo));
  const [training, setTraining] = useState<TrainingModule[]>(() => loadWorkspace(initialScope, 'training', DEMO_DATASET.training, [], initialIsDemo));
  const [campaigns, setCampaigns] = useState<CampaignItem[]>(() => loadWorkspace(initialScope, 'campaigns', DEMO_DATASET.campaigns, [], initialIsDemo));
  const [schedules, setSchedules] = useState<ScheduleEvent[]>(() => loadWorkspace(initialScope, 'schedules', DEMO_DATASET.schedules, [], initialIsDemo));
  const [budgets, setBudgets] = useState<BudgetLine[]>(() => loadWorkspace(initialScope, 'budgets', DEMO_DATASET.budgets, [], initialIsDemo));
  const [budgetExpenses, setBudgetExpenses] = useState<BudgetExpense[]>(() => loadWorkspace(initialScope, 'budgetExpenses', DEMO_DATASET.budgetExpenses, [], initialIsDemo));
  const [members, setMembers] = useState<TeamMember[]>(() => loadWorkspace(initialScope, 'members', DEMO_DATASET.members, [], initialIsDemo));
  const [feedback, setFeedback] = useState<FeedbackItem[]>(() => loadWorkspace(initialScope, 'feedback', DEMO_DATASET.feedback, [], initialIsDemo));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => loadWorkspace(initialScope, 'auditLogs', DEMO_DATASET.auditLogs, [], initialIsDemo));
  const [settings, setSettings] = useState<WorkspaceSettings>(() => loadWorkspace(initialScope, 'settings', DEMO_DATASET.settings, DEFAULT_SETTINGS, initialIsDemo));

  const previousUserKey = useRef<string | null>(user ? `${user.id}:${isDemo}` : null);
  const hydrating = useRef(false);

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Sync Supabase auth session if configured
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      const sUser = data.session?.user;
      if (sUser) {
        const meta = (sUser.user_metadata || {}) as { full_name?: string; role?: UserRole };
        const role = meta.role ?? 'advisor';
        setUser({
          id: sUser.id,
          email: sUser.email ?? '',
          fullName: meta.full_name || sUser.email?.split('@')[0] || 'User',
          role,
        });
        setCurrentRole(role);
      }
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const sUser = session?.user;
      if (sUser) {
        const meta = (sUser.user_metadata || {}) as { full_name?: string; role?: UserRole };
        const role = meta.role ?? 'advisor';
        setUser({
          id: sUser.id,
          email: sUser.email ?? '',
          fullName: meta.full_name || sUser.email?.split('@')[0] || 'User',
          role,
        });
        setCurrentRole(role);
      } else {
        setUser(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const remoteLoadedFor = useRef<string | null>(null);
  const remoteSaveTimer = useRef<number | null>(null);

  const applySnapshot = (snapshot: WorkspaceSnapshot) => {
    setLeads(snapshot.leads ?? []);
    setRequests(snapshot.requests ?? []);
    setQuotes(snapshot.quotes ?? []);
    setSources(snapshot.sources ?? []);
    setCallLogs(snapshot.callLogs ?? []);
    setTasks(snapshot.tasks ?? []);
    setInbox(snapshot.inbox ?? []);
    setTeamMessages(snapshot.teamMessages ?? []);
    setTraining(snapshot.training ?? []);
    setCampaigns(snapshot.campaigns ?? []);
    setSchedules(snapshot.schedules ?? []);
    setBudgets(snapshot.budgets ?? []);
    setBudgetExpenses(snapshot.budgetExpenses ?? []);
    setMembers(snapshot.members ?? []);
    setFeedback(snapshot.feedback ?? []);
    setAuditLogs(snapshot.auditLogs ?? []);
    setSettings(snapshot.settings ?? DEFAULT_SETTINGS);
  };

  // Swap datasets on sign-in / sign-out / demo entry so sample data never leaks into accounts.
  useEffect(() => {
    const key = user ? `${isDemo ? 'demo' : 'shared'}:${user.id}` : 'signed-out';
    if (key === previousUserKey.current) return;
    previousUserKey.current = key;
    hydrating.current = true;
    const scope = isDemo ? (user?.id || 'demo') : SHARED_WORKSPACE_ID;
    setLeads(loadWorkspace(scope, 'leads', DEMO_DATASET.leads, [], isDemo));
    setRequests(loadWorkspace(scope, 'requests', DEMO_DATASET.requests, [], isDemo));
    setQuotes(loadWorkspace(scope, 'quotes', DEMO_DATASET.quotes, [], isDemo));
    setSources(loadWorkspace(scope, 'sources', DEMO_DATASET.sources, [], isDemo));
    setCallLogs(loadWorkspace(scope, 'callLogs', DEMO_DATASET.callLogs, [], isDemo));
    setTasks(loadWorkspace(scope, 'tasks', DEMO_DATASET.tasks, [], isDemo));
    setInbox(loadWorkspace(scope, 'inbox', DEMO_DATASET.inbox, [], isDemo));
    setTeamMessages(loadWorkspace(scope, 'teamMessages', DEMO_DATASET.teamMessages, [], isDemo));
    setTraining(loadWorkspace(scope, 'training', DEMO_DATASET.training, [], isDemo));
    setCampaigns(loadWorkspace(scope, 'campaigns', DEMO_DATASET.campaigns, [], isDemo));
    setSchedules(loadWorkspace(scope, 'schedules', DEMO_DATASET.schedules, [], isDemo));
    setBudgets(loadWorkspace(scope, 'budgets', DEMO_DATASET.budgets, [], isDemo));
    setBudgetExpenses(loadWorkspace(scope, 'budgetExpenses', DEMO_DATASET.budgetExpenses, [], isDemo));
    setMembers(loadWorkspace(scope, 'members', DEMO_DATASET.members, [], isDemo));
    setFeedback(loadWorkspace(scope, 'feedback', DEMO_DATASET.feedback, [], isDemo));
    setAuditLogs(loadWorkspace(scope, 'auditLogs', DEMO_DATASET.auditLogs, [], isDemo));
    setSettings(loadWorkspace(scope, 'settings', DEMO_DATASET.settings, DEFAULT_SETTINGS, isDemo));
  }, [user, isDemo]);

  // Cross-device sync: pull shared remote workspace for signed-in real users.
  useEffect(() => {
    if (!supabase || !user || isDemo) return;
    if (remoteLoadedFor.current === SHARED_WORKSPACE_ID) return;
    remoteLoadedFor.current = SHARED_WORKSPACE_ID;
    let cancelled = false;
    (async () => {
      const remote = await fetchRemoteSnapshot();
      if (cancelled) return;
      if (remote) {
        hydrating.current = true;
        applySnapshot(remote);
        saveLocalSnapshot(SHARED_WORKSPACE_ID, remote);
        window.setTimeout(() => { hydrating.current = false; }, 0);
      } else {
        // First sync: push local/device data to Supabase.
        const local = loadLocalSnapshot(SHARED_WORKSPACE_ID);
        await pushRemoteSnapshot(local);
      }
    })();
    return () => { cancelled = true; };
  }, [user, isDemo]);

  useEffect(() => {
    if (isDemo || hydrating.current) {
      hydrating.current = false;
      return;
    }
    const scope = SHARED_WORKSPACE_ID;
    const entries: Array<[string, unknown]> = [
      ['leads', leads],
      ['requests', requests],
      ['quotes', quotes],
      ['sources', sources],
      ['callLogs', callLogs],
      ['tasks', tasks],
      ['inbox', inbox],
      ['teamMessages', teamMessages],
      ['training', training],
      ['campaigns', campaigns],
      ['schedules', schedules],
      ['budgets', budgets],
      ['budgetExpenses', budgetExpenses],
      ['members', members],
      ['feedback', feedback],
      ['auditLogs', auditLogs],
      ['settings', settings],
    ];
    for (const [k, v] of entries) {
      try {
        localStorage.setItem(storageKey(scope, k), JSON.stringify(v));
      } catch {
        // ignore storage quota errors
      }
    }

    // Cross-device sync: debounce push to Supabase for signed-in real users.
    if (supabase && user && !isDemo) {
      if (remoteSaveTimer.current) window.clearTimeout(remoteSaveTimer.current);
      const snapshot = {
        leads, requests, quotes, sources, callLogs, tasks, inbox, teamMessages,
        training, campaigns, schedules, budgets, budgetExpenses, members, feedback, auditLogs, settings,
      } as WorkspaceSnapshot;
      remoteSaveTimer.current = window.setTimeout(() => {
        void pushRemoteSnapshot(snapshot);
      }, 1200);
    }
  }, [
    leads,
    requests,
    quotes,
    sources,
    callLogs,
    tasks,
    inbox,
    teamMessages,
    training,
    campaigns,
    schedules,
    budgets,
    budgetExpenses,
    members,
    feedback,
    auditLogs,
    settings,
    isDemo,
    user,
  ]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return { error: 'Email and password are required.' };

    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) return { error: error.message };
      notify('Signed in to Assistify');
      return {};
    }

    const users = (() => {
      try {
        return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || '[]') as StoredLocalUser[];
      } catch {
        return [];
      }
    })();

    const found = users.find((u) => u.email.toLowerCase() === cleanEmail && u.password === password);
    if (!found) {
      return { error: 'Invalid email or password. Ask your workspace admin for an invitation.' };
    }
    const sessionUser: AuthUser = {
      id: found.id,
      fullName: found.fullName,
      email: found.email,
      role: found.role,
    };
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionUser));
    setUser(sessionUser);
    setCurrentRole(sessionUser.role);
    notify(`Welcome back, ${sessionUser.fullName}`);
    return {};
  };

  const signUp = async (
    fullName: string,
    email: string,
    password: string,
    role: UserRole
  ): Promise<{ error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (!cleanName || !cleanEmail || password.length < 6) {
      return { error: 'Please enter your name, a valid email, and a password (min 6 chars).' };
    }

    if (supabase) {
      const { error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { full_name: cleanName, role } },
      });
      if (error) return { error: error.message };
      notify('Account created! Signed in to Assistify.');
      return {};
    }

    const users = (() => {
      try {
        return JSON.parse(localStorage.getItem(AUTH_USERS_KEY) || '[]') as StoredLocalUser[];
      } catch {
        return [];
      }
    })();

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { error: 'An account with this email already exists.' };
    }

    const newUser: StoredLocalUser = {
      id: `usr-${Date.now()}`,
      fullName: cleanName,
      email: cleanEmail,
      password,
      role,
    };
    localStorage.setItem(AUTH_USERS_KEY, JSON.stringify([...users, newUser]));

    const sessionUser: AuthUser = {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      role: newUser.role,
    };
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sessionUser));
    setUser(sessionUser);
    setCurrentRole(sessionUser.role);
    notify(`Account created for ${sessionUser.fullName}`);
    return {};
  };

  const continueAsGuest = () => {
    const guestUser: AuthUser = {
      id: 'guest',
      fullName: 'Guest',
      email: 'guest@assistify.local',
      role: 'advisor',
      isGuest: true,
    };
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(guestUser));
    setUser(guestUser);
    setCurrentRole('advisor');
    notify('Demo workspace loaded with sample data', 'info');
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(AUTH_SESSION_KEY);
    setUser(null);
    setActivePage('home');
    notify('Signed out', 'info');
  };

  const addAuditLog = (action: string, target: string) => {
    setAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        actor: user ? `${user.fullName} (${user.role})` : 'System',
        action,
        target,
        timestamp: new Date().toLocaleString(),
      },
      ...prev,
    ]);
  };

  const clearAuditLogs = () => {
    setAuditLogs([]);
    notify('Audit log cleared', 'info');
  };

  const addLead = (lead: Omit<LeadSeeker, 'id' | 'createdAt'>) => {
    const newLead: LeadSeeker = {
      ...lead,
      id: `lead-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setLeads((prev) => [newLead, ...prev]);
    addAuditLog('Added new care seeker', newLead.seniorName);
    notify(`Added ${newLead.seniorName} to Leads & Seekers`);
  };

  const updateLead = (id: string, patch: Partial<Omit<LeadSeeker, 'id' | 'createdAt'>>) => {
    setLeads((prev) => prev.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead)));
    addAuditLog('Updated care seeker', patch.seniorName ?? id);
    notify('Care seeker updated', 'info');
  };

  const updateLeadStage = (id: string, stage: LeadStage) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage } : l)));
    notify(`Updated seeker stage to ${stage}`, 'info');
  };

  const removeLead = (id: string) => {
    setLeads((prev) => prev.filter((lead) => lead.id !== id));
    notify('Care seeker removed', 'info');
  };

  const addRequest = (request: Omit<CareRequest, 'id' | 'status' | 'createdAt'>) => {
    const newRequest: CareRequest = {
      ...request,
      id: `req-${Date.now()}`,
      status: 'New',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setRequests((prev) => [newRequest, ...prev]);
    addAuditLog('Received care request', newRequest.seniorName);
    notify(`New care request logged for ${newRequest.seniorName}`);
  };

  const updateRequest = (
    id: string,
    patch: Partial<Omit<CareRequest, 'id' | 'status' | 'createdAt'>>
  ) => {
    setRequests((prev) => prev.map((req) => (req.id === id ? { ...req, ...patch } : req)));
    notify('Care request updated', 'info');
  };

  const updateRequestStatus = (id: string, status: RequestStatus) => {
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    notify(`Request marked ${status}`, 'info');
  };

  const removeRequest = (id: string) => {
    setRequests((prev) => prev.filter((req) => req.id !== id));
    notify('Care request removed', 'info');
  };

  const convertRequestToLead = (id: string) => {
    const request = requests.find((r) => r.id === id);
    if (!request || request.status === 'Converted') return;
    addLead({
      seniorName: request.seniorName,
      familyContact: request.familyContact,
      relationship: 'Family',
      email: request.email || 'family@example.com',
      phone: request.phone || '(415) 555-0188',
      careLevel: request.careLevel,
      stage: 'New Inquiry',
      monthlyBudget: 5500,
      urgency: request.urgency,
      sourceName: 'Care Request',
      assignedTo: user ? user.fullName : 'Maya Lin',
      city: 'Oakridge',
      notes: request.notes || 'Converted from care request.',
    });
    setRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Converted' as RequestStatus } : r))
    );
  };

  const addQuote = (quote: Omit<Quote, 'id' | 'createdAt'>) => {
    const newQuote: Quote = {
      ...quote,
      id: `quote-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setQuotes((prev) => [newQuote, ...prev]);
    addAuditLog('Created care quote', newQuote.seniorName);
    notify(`Quote created for ${newQuote.seniorName}`);
  };

  const updateQuote = (id: string, patch: Partial<Omit<Quote, 'id' | 'createdAt'>>) => {
    setQuotes((prev) => prev.map((quote) => (quote.id === id ? { ...quote, ...patch } : quote)));
    notify('Quote updated', 'info');
  };

  const updateQuoteStatus = (id: string, status: QuoteStatus) => {
    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
    notify(`Quote marked ${status}`, 'info');
  };

  const removeQuote = (id: string) => {
    setQuotes((prev) => prev.filter((q) => q.id !== id));
    notify('Quote removed', 'info');
  };

  const addCallLog = (log: Omit<CallLog, 'id'>) => {
    const id = `call-${Date.now()}`;
    const newLog: CallLog = { ...log, id };
    setCallLogs((prev) => [newLog, ...prev]);
    addAuditLog('Logged call with AI transcript', log.contactName);
    return id;
  };

  const removeCallLog = (id: string) => {
    setCallLogs((prev) => prev.filter((log) => log.id !== id));
    notify('Call log removed', 'info');
  };

  const addSource = (source: Omit<SourceContact, 'id' | 'lastTouch'>) => {
    const newSource: SourceContact = {
      ...source,
      id: `src-${Date.now()}`,
      lastTouch: new Date().toISOString().slice(0, 10),
    };
    setSources((prev) => [newSource, ...prev]);
    notify(`Added referral partner ${newSource.organization}`);
  };

  const updateSource = (
    id: string,
    patch: Partial<Omit<SourceContact, 'id' | 'lastTouch'>>
  ) => {
    setSources((prev) => prev.map((source) => (source.id === id ? { ...source, ...patch } : source)));
    addAuditLog('Updated referral partner', patch.organization ?? id);
    notify('Contact updated', 'info');
  };

  const removeSource = (id: string) => {
    setSources((prev) => prev.filter((source) => source.id !== id));
    notify('Contact removed', 'info');
  };

  const addTask = (task: Omit<CrmTask, 'id'>) => {
    setTasks((prev) => [{ ...task, id: `tsk-${Date.now()}` }, ...prev]);
    notify('Task added to Internal Ops');
  };

  const removeTask = (id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
    notify('Task removed from Internal Ops', 'info');
  };

  const toggleTaskStatus = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next: CrmTask['status'] =
          t.status === 'Todo' ? 'In Progress' : t.status === 'In Progress' ? 'Completed' : 'Todo';
        return { ...t, status: next };
      })
    );
  };

  const markInboxRead = (id: string) => {
    setInbox((prev) => prev.map((m) => (m.id === id ? { ...m, unread: false } : m)));
  };

  const markInboxUnread = (id: string) => {
    setInbox((prev) => prev.map((m) => (m.id === id ? { ...m, unread: true } : m)));
  };

  const toggleInboxStar = (id: string) => {
    setInbox((prev) => prev.map((m) => (m.id === id ? { ...m, starred: !m.starred } : m)));
  };

  const markAllInboxRead = () => {
    setInbox((prev) => prev.map((m) => ({ ...m, unread: false })));
    notify('All conversations marked as read', 'info');
  };

  const addInboxReply = (id: string, replyText: string) => {
    setInbox((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              unread: false,
              replies: [
                ...(m.replies ?? []),
                {
                  id: `reply-${Date.now()}`,
                  senderName: user?.fullName || 'You',
                  body: replyText,
                  sentAt: new Date().toLocaleString(),
                  direction: 'Outbound' as const,
                },
              ],
            }
          : m
      )
    );
    notify('Reply sent & logged to family thread');
  };

  const addInboxMessage = (
    message: Omit<InboxMessage, 'id' | 'receivedAt' | 'unread' | 'starred' | 'replies'>
  ) => {
    const newMessage: InboxMessage = {
      ...message,
      id: `msg-${Date.now()}`,
      receivedAt: new Date().toLocaleString(),
      unread: false,
      starred: false,
      replies: [],
    };
    setInbox((prev) => [newMessage, ...prev]);
    notify(`Message sent to ${message.senderName}`);
  };

  const removeInboxMessage = (id: string) => {
    setInbox((prev) => prev.filter((m) => m.id !== id));
    notify('Conversation removed', 'info');
  };

  const sendTeamMessage = (channel: string, content: string, metadata?: Pick<TeamMessage, 'attachment' | 'mentions'>) => {
    setTeamMessages((prev) => [
      ...prev,
      {
        id: `tc-${Date.now()}`,
        channel,
        authorName: user?.fullName || 'Team Member',
        authorRole: (user?.role || currentRole).toUpperCase(),
        content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        ...metadata,
      },
    ]);
  };

  const reactToTeamMessage = (id: string, emoji: string) => {
    const reactor = user?.email || user?.fullName || 'team-member';
    setTeamMessages((prev) => prev.map((message) => {
      if (message.id !== id) return message;
      const current = message.reactions?.[emoji] || [];
      const next = current.includes(reactor) ? current.filter((item) => item !== reactor) : [...current, reactor];
      return { ...message, reactions: { ...message.reactions, [emoji]: next } };
    }));
  };

  const addTrainingModule = (mod: Omit<TrainingModule, 'id' | 'completion'>) => {
    setTraining((prev) => [
      { ...mod, id: `trn-${Date.now()}`, completion: 0 },
      ...prev,
    ]);
    notify(`Added training module: ${mod.title}`);
  };

  const advanceTraining = (id: string) => {
    setTraining((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, completion: Math.min(100, m.completion + 25) } : m
      )
    );
    notify('Training progress updated');
  };

  const addCampaign = (
    campaign: Omit<CampaignItem, 'id' | 'sentCount' | 'openRate' | 'replyRate'>
  ) => {
    setCampaigns((prev) => [
      {
        ...campaign,
        id: `cmp-${Date.now()}`,
        sentCount: 0,
        openRate: 0,
        replyRate: 0,
      },
      ...prev,
    ]);
    notify(`Campaign "${campaign.name}" created`);
  };

  const launchCampaign = (id: string) => {
    setCampaigns((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'Active' } : c))
    );
    notify('Campaign dispatched via Resend');
  };

  const addSchedule = (event: Omit<ScheduleEvent, 'id'>) => {
    setSchedules((prev) => [{ ...event, id: `sch-${Date.now()}` }, ...prev]);
    addAuditLog('Scheduled appointment', event.title);
    notify(`Scheduled: ${event.title}`);
  };

  const updateSchedule = (id: string, patch: Partial<Omit<ScheduleEvent, 'id'>>) => {
    setSchedules((prev) => prev.map((event) => (event.id === id ? { ...event, ...patch } : event)));
    notify('Appointment updated', 'info');
  };

  const updateScheduleStatus = (id: string, status: ScheduleEvent['status']) => {
    setSchedules((prev) => prev.map((event) => (event.id === id ? { ...event, status } : event)));
    notify(`Appointment marked ${status}`, 'info');
  };

  const removeSchedule = (id: string) => {
    setSchedules((prev) => prev.filter((event) => event.id !== id));
    notify('Appointment removed', 'info');
  };

  const addBudgetLine = (line: Omit<BudgetLine, 'id'>) => {
    setBudgets((prev) => [{ ...line, id: `bdg-${Date.now()}` }, ...prev]);
    addAuditLog('Created budget line', line.department);
    notify(`Added budget line: ${line.department}`);
  };

  const updateBudgetLine = (id: string, patch: Partial<Omit<BudgetLine, 'id'>>) => {
    setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    notify('Budget line updated', 'info');
  };

  const updateBudgetSpent = (id: string, spent: number) => {
    setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, spent } : b)));
    notify('Budget allocation updated', 'info');
  };

  const removeBudgetLine = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    setBudgetExpenses((prev) => prev.filter((expense) => expense.budgetId !== id));
    notify('Budget line removed', 'info');
  };

  const addBudgetExpense = (
    budgetId: string,
    expense: Omit<BudgetExpense, 'id' | 'budgetId' | 'date'>
  ) => {
    const newExpense: BudgetExpense = {
      ...expense,
      id: `exp-${Date.now()}`,
      budgetId,
      date: new Date().toISOString().slice(0, 10),
    };
    setBudgetExpenses((prev) => [newExpense, ...prev]);
    setBudgets((prev) =>
      prev.map((b) => (b.id === budgetId ? { ...b, spent: b.spent + expense.amount } : b))
    );
    addAuditLog('Logged budget expense', expense.note || `$${expense.amount.toLocaleString()}`);
    notify(`Logged $${expense.amount.toLocaleString()} expense`);
  };

  const inviteMember = (
    member: Omit<TeamMember, 'id' | 'placementsQtd' | 'activeSeekers' | 'status'>
  ) => {
    setMembers((prev) => [
      ...prev,
      {
        ...member,
        id: `mem-${Date.now()}`,
        placementsQtd: 0,
        activeSeekers: 0,
        status: 'Invited',
      },
    ]);
    addAuditLog('Invited team member', `${member.fullName} (${member.role})`);
    notify(`Invitation sent to ${member.email}`);
  };

  const updateMember = (
    id: string,
    patch: Partial<Omit<TeamMember, 'id' | 'placementsQtd' | 'activeSeekers'>>
  ) => {
    setMembers((prev) => prev.map((member) => (member.id === id ? { ...member, ...patch } : member)));
    addAuditLog('Updated team member', patch.fullName ?? id);
    notify('Team member updated', 'info');
  };

  const updateMemberRole = (id: string, role: UserRole) => {
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
    addAuditLog('Changed member role', `Member ${id} -> ${role}`);
    notify(`Role updated to ${role}`, 'info');
  };

  const updateMemberStatus = (id: string, status: TeamMember['status']) => {
    setMembers((prev) => prev.map((member) => (member.id === id ? { ...member, status } : member)));
    notify(`Member marked ${status}`, 'info');
  };

  const removeMember = (id: string) => {
    setMembers((prev) => prev.filter((member) => member.id !== id));
    notify('Team member removed', 'info');
  };

  const addFeedback = (item: Omit<FeedbackItem, 'id' | 'status' | 'createdAt'>) => {
    setFeedback((prev) => [
      {
        ...item,
        id: `fb-${Date.now()}`,
        status: 'Open',
        createdAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    notify('Feedback submitted to Founder review');
  };

  const updateFeedback = (id: string, patch: Partial<Omit<FeedbackItem, 'id' | 'createdAt'>>) => {
    setFeedback((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    notify('Feedback updated', 'info');
  };

  const updateFeedbackStatus = (id: string, status: FeedbackItem['status']) => {
    setFeedback((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
    notify(`Feedback marked as ${status}`, 'info');
  };

  const removeFeedback = (id: string) => {
    setFeedback((prev) => prev.filter((item) => item.id !== id));
    notify('Feedback removed', 'info');
  };

  const updateSettings = (patch: Partial<WorkspaceSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    notify('Workspace settings saved');
  };

  const resetDemoData = () => {
    setLeads(isDemo ? [...DEMO_DATASET.leads] : []);
    setRequests(isDemo ? [...DEMO_DATASET.requests] : []);
    setQuotes(isDemo ? [...DEMO_DATASET.quotes] : []);
    setSources(isDemo ? [...DEMO_DATASET.sources] : []);
    setCallLogs(isDemo ? [...DEMO_DATASET.callLogs] : []);
    setTasks(isDemo ? [...DEMO_DATASET.tasks] : []);
    setInbox(isDemo ? [...DEMO_DATASET.inbox] : []);
    setTeamMessages(isDemo ? [...DEMO_DATASET.teamMessages] : []);
    setTraining(isDemo ? [...DEMO_DATASET.training] : []);
    setCampaigns(isDemo ? [...DEMO_DATASET.campaigns] : []);
    setSchedules(isDemo ? [...DEMO_DATASET.schedules] : []);
    setBudgets(isDemo ? [...DEMO_DATASET.budgets] : []);
    setBudgetExpenses(isDemo ? [...DEMO_DATASET.budgetExpenses] : []);
    setMembers(isDemo ? [...DEMO_DATASET.members] : []);
    setFeedback(isDemo ? [...DEMO_DATASET.feedback] : []);
    setAuditLogs(isDemo ? [...DEMO_DATASET.auditLogs] : []);
    setSettings(DEFAULT_SETTINGS);
    notify(isDemo ? 'Sample data restored' : 'Workspace data cleared', 'info');
  };

  return (
    <CrmContext.Provider
      value={{
        user,
        authLoading,
        signIn,
        signUp,
        continueAsGuest,
        signOut,
        theme,
        toggleTheme,
        activePage,
        setActivePage,
        currentRole,
        setCurrentRole,
        globalSearch,
        setGlobalSearch,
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
        sources,
        addSource,
        updateSource,
        removeSource,
        callLogs,
        addCallLog,
        removeCallLog,
        tasks,
        addTask,
        removeTask,
        toggleTaskStatus,
        inbox,
        markInboxRead,
        markInboxUnread,
        toggleInboxStar,
        markAllInboxRead,
        addInboxReply,
        addInboxMessage,
        removeInboxMessage,
        teamMessages,
        sendTeamMessage,
        reactToTeamMessage,
        training,
        addTrainingModule,
        advanceTraining,
        campaigns,
        addCampaign,
        launchCampaign,
        schedules,
        addSchedule,
        updateSchedule,
        updateScheduleStatus,
        removeSchedule,
        budgets,
        addBudgetLine,
        updateBudgetLine,
        updateBudgetSpent,
        removeBudgetLine,
        budgetExpenses,
        addBudgetExpense,
        members,
        inviteMember,
        updateMember,
        updateMemberRole,
        updateMemberStatus,
        removeMember,
        feedback,
        addFeedback,
        updateFeedback,
        updateFeedbackStatus,
        removeFeedback,
        auditLogs,
        addAuditLog,
        clearAuditLogs,
        settings,
        updateSettings,
        resetDemoData,
        toasts,
        notify,
      }}
    >
      {children}
    </CrmContext.Provider>
  );
};

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm must be used inside CrmProvider');
  return ctx;
}
