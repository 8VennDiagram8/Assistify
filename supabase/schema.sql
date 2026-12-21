-- Assistify CRM — Supabase PostgreSQL Schema
-- Run this in your Supabase SQL Editor to provision all tables & RLS policies.

create extension if not exists "pgcrypto";

-- 1. Profiles & Roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('advisor', 'ops', 'admin', 'founder')) default 'advisor',
  region text default 'Greater Metro',
  phone text,
  active boolean default true,
  avatar_initials text,
  created_at timestamptz default now()
);

-- 2. Referral Sources & Community Contacts (Field Ops)
create table if not exists public.sources_contacts (
  id uuid primary key default gen_random_uuid(),
  organization text not null,
  contact_name text not null,
  category text not null check (category in ('Hospital', 'Rehab Center', 'Social Worker', 'Elder Law', 'Senior Community', 'Physician')),
  email text,
  phone text,
  city text,
  referrals_ytd int default 0,
  relationship_tier text check (relationship_tier in ('Gold', 'Silver', 'New')) default 'Silver',
  last_touch timestamptz default now(),
  notes text,
  owner_id uuid references public.profiles(id)
);

-- 3. Leads & Care Seekers (Field Ops)
create table if not exists public.leads_seekers (
  id uuid primary key default gen_random_uuid(),
  senior_name text not null,
  family_contact text not null,
  relationship text default 'Daughter',
  email text,
  phone text,
  care_level text not null check (care_level in ('Assisted Living', 'Memory Care', 'In-Home Caretaker', 'Independent Living', 'Skilled Nursing')),
  stage text not null check (stage in ('New Inquiry', 'Assessment', 'Touring', 'Placement Pending', 'Placed', 'Closed')) default 'New Inquiry',
  monthly_budget numeric(10,2) default 4500,
  urgency text check (urgency in ('Immediate', '30 Days', '60-90 Days', 'Planning')) default '30 Days',
  source_id uuid references public.sources_contacts(id),
  assigned_to text not null,
  city text,
  notes text,
  created_at timestamptz default now()
);

-- 4. Tasks (Internal Ops)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text check (category in ('Follow-Up', 'Assessment', 'Facility Tour', 'Paperwork', 'Caregiver Match')) default 'Follow-Up',
  priority text check (priority in ('High', 'Medium', 'Low')) default 'Medium',
  status text check (status in ('Todo', 'In Progress', 'Completed')) default 'Todo',
  due_date date,
  assignee text not null,
  related_seeker text,
  created_at timestamptz default now()
);

-- 5. Inbox Messages (Unified Family & Partner Comms)
create table if not exists public.inbox_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null,
  sender_email text not null,
  channel text check (channel in ('Email', 'SMS', 'Portal', 'Referral')) default 'Email',
  subject text not null,
  preview text not null,
  body text not null,
  unread boolean default true,
  starred boolean default false,
  seeker_tag text,
  received_at timestamptz default now()
);

-- 6. Team Chat Channels & Messages (Internal Ops)
create table if not exists public.team_messages (
  id uuid primary key default gen_random_uuid(),
  channel text not null default '#placements',
  author_name text not null,
  author_role text not null,
  content text not null,
  created_at timestamptz default now()
);

-- 7. Schedule (Tours, Home Assessments, Caregiver Handoffs)
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_type text check (event_type in ('Facility Tour', 'Home Assessment', 'Family Consult', 'Caregiver Shift')) not null,
  scheduled_at timestamptz not null,
  location text not null,
  advisor text not null,
  seeker_name text,
  status text check (status in ('Confirmed', 'Pending', 'Completed')) default 'Confirmed'
);

-- 8. Campaigns (Resend Outreach)
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  audience text not null,
  status text check (status in ('Active', 'Scheduled', 'Draft', 'Completed')) default 'Draft',
  sent_count int default 0,
  open_rate numeric(5,2) default 0,
  reply_rate numeric(5,2) default 0,
  created_at timestamptz default now()
);

-- 9. Budgets (Admins)
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  allocated numeric(12,2) not null,
  spent numeric(12,2) not null default 0,
  fiscal_quarter text not null default 'Q4 2026'
);

-- 10. User Feedback (Founder)
create table if not exists public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  submitted_by text not null,
  role text not null,
  rating int check (rating between 1 and 5) not null,
  category text not null,
  comment text not null,
  status text check (status in ('Open', 'Reviewed', 'Shipped')) default 'Open',
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.sources_contacts enable row level security;
alter table public.leads_seekers enable row level security;
alter table public.tasks enable row level security;
alter table public.inbox_messages enable row level security;
alter table public.team_messages enable row level security;
alter table public.schedules enable row level security;
alter table public.campaigns enable row level security;
alter table public.budgets enable row level security;
alter table public.user_feedback enable row level security;

-- Authenticated read/write policies (customize per role in production)
create policy "Authenticated access profiles" on public.profiles for all to authenticated using (true) with check (true);
create policy "Authenticated access sources" on public.sources_contacts for all to authenticated using (true) with check (true);
create policy "Authenticated access leads" on public.leads_seekers for all to authenticated using (true) with check (true);
create policy "Authenticated access tasks" on public.tasks for all to authenticated using (true) with check (true);
create policy "Authenticated access inbox" on public.inbox_messages for all to authenticated using (true) with check (true);
create policy "Authenticated access team_messages" on public.team_messages for all to authenticated using (true) with check (true);
create policy "Authenticated access schedules" on public.schedules for all to authenticated using (true) with check (true);
create policy "Authenticated access campaigns" on public.campaigns for all to authenticated using (true) with check (true);
create policy "Authenticated access budgets" on public.budgets for all to authenticated using (true) with check (true);
create policy "Authenticated access feedback" on public.user_feedback for all to authenticated using (true) with check (true);
