export type NavPageId =
  | 'home'
  | 'account'
  | 'inbox'
  | 'dashboard'
  | 'tasks'
  | 'team-chats'
  | 'training'
  | 'campaigns'
  | 'sources-contacts'
  | 'leads-seekers'
  | 'schedule'
  | 'analytics'
  | 'budgets'
  | 'settings'
  | 'summary-report'
  | 'members'
  | 'user-feedback'
  | 'admin-control';

export type UserRole = 'advisor' | 'ops' | 'admin' | 'founder';

export type CareLevel =
  | 'Assisted Living'
  | 'Memory Care'
  | 'In-Home Caretaker'
  | 'Independent Living'
  | 'Skilled Nursing';

export type LeadStage =
  | 'New Inquiry'
  | 'Assessment'
  | 'Touring'
  | 'Placement Pending'
  | 'Placed'
  | 'Closed';

export type UrgencyLevel = 'Immediate' | '30 Days' | '60-90 Days' | 'Planning';

export interface LeadSeeker {
  id: string;
  seniorName: string;
  familyContact: string;
  relationship: string;
  email: string;
  phone: string;
  careLevel: CareLevel;
  stage: LeadStage;
  monthlyBudget: number;
  urgency: UrgencyLevel;
  sourceName: string;
  assignedTo: string;
  city: string;
  notes: string;
  createdAt: string;
}

export interface SourceContact {
  id: string;
  organization: string;
  contactName: string;
  category:
    | 'Hospital'
    | 'Rehab Center'
    | 'Social Worker'
    | 'Elder Law'
    | 'Senior Community'
    | 'Physician';
  email: string;
  phone: string;
  city: string;
  referralsYtd: number;
  relationshipTier: 'Gold' | 'Silver' | 'New';
  lastTouch: string;
  notes: string;
}

export type RequestStatus = 'New' | 'Contacted' | 'Scheduled' | 'Converted';

export interface CareRequest {
  id: string;
  seniorName: string;
  familyContact: string;
  email: string;
  phone: string;
  careLevel: CareLevel;
  urgency: UrgencyLevel;
  notes: string;
  status: RequestStatus;
  createdAt: string;
}

export type QuoteStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined';

export interface Quote {
  id: string;
  seniorName: string;
  careLevel: CareLevel;
  monthlyRate: number;
  setupFee: number;
  termMonths: number;
  status: QuoteStatus;
  validUntil: string;
  notes: string;
  createdAt: string;
}

export interface TranscriptLine {
  id: string;
  speaker: 'Advisor' | 'Contact';
  text: string;
  timestamp: string;
}

export interface CallLog {
  id: string;
  contactName: string;
  organization: string;
  phone: string;
  kind: 'Contact' | 'Provider' | 'Care seeker';
  date: string;
  time: string;
  durationSeconds: number;
  summary: string;
  actionItems: string[];
  sentiment: 'Positive' | 'Neutral' | 'Follow-up needed';
  transcript: TranscriptLine[];
}

export interface CrmTask {
  id: string;
  title: string;
  category: 'Follow-Up' | 'Assessment' | 'Facility Tour' | 'Paperwork' | 'Caregiver Match';
  priority: 'High' | 'Medium' | 'Low';
  status: 'Todo' | 'In Progress' | 'Completed';
  dueDate: string;
  assignee: string;
  relatedSeeker?: string;
  valueUsd?: number;
}

export interface InboxReply {
  id: string;
  senderName: string;
  body: string;
  sentAt: string;
  direction: 'Outbound' | 'Inbound';
}

export interface InboxMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  channel: 'Email' | 'SMS' | 'Portal' | 'Referral';
  subject: string;
  preview: string;
  body: string;
  unread: boolean;
  starred: boolean;
  seekerTag?: string;
  receivedAt: string;
  replies?: InboxReply[];
}

export interface TeamMessage {
  id: string;
  channel: string;
  authorName: string;
  authorRole: string;
  content: string;
  timestamp: string;
  attachment?: {
    kind: 'image' | 'file' | 'gif' | 'link';
    name: string;
    url: string;
  };
  reactions?: Record<string, string[]>;
  mentions?: string[];
}

export interface TrainingModule {
  id: string;
  title: string;
  track: 'Placement Advisory' | 'Dementia & Memory Care' | 'Compliance & HIPAA' | 'Sales & Empathy';
  duration: string;
  completion: number;
  required: boolean;
  instructor: string;
}

export interface CampaignItem {
  id: string;
  channel?: 'facebook' | 'meta-ads' | 'instagram' | 'google-ads' | 'sms' | 'email';
  name: string;
  audience: string;
  status: 'Active' | 'Scheduled' | 'Draft' | 'Completed';
  sentCount: number;
  openRate: number;
  replyRate: number;
  subject: string;
  body: string;
  formatData?: Record<string, string>;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  eventType: 'Facility Tour' | 'Home Assessment' | 'Family Consult' | 'Caregiver Shift';
  date: string;
  time: string;
  location: string;
  advisor: string;
  seekerName: string;
  status: 'Confirmed' | 'Pending' | 'Completed';
  notes?: string;
}

export interface BudgetLine {
  id: string;
  department: string;
  allocated: number;
  spent: number;
  quarter: string;
  owner: string;
}

export interface BudgetExpense {
  id: string;
  budgetId: string;
  amount: number;
  note: string;
  date: string;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  region: string;
  placementsQtd: number;
  activeSeekers: number;
  status: 'Active' | 'Invited' | 'Paused';
}

export interface FeedbackItem {
  id: string;
  submittedBy: string;
  role: string;
  rating: number;
  category: 'UX & Mobile PWA' | 'Lead Routing' | 'Caregiver Matching' | 'Reporting';
  comment: string;
  status: 'Open' | 'Reviewed' | 'Shipped';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface WorkspaceSettings {
  organizationName: string;
  defaultRegion: string;
  resendFromEmail: string;
  autoAssignLeads: boolean;
  smsReminders: boolean;
  offlineSyncEnabled: boolean;
  hipaaMasking: boolean;
  maintenanceMode: boolean;
}
