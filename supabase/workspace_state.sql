-- Shared CRM workspace sync (single global workspace for all signed-in users)
-- Run this in Supabase SQL Editor.

create table if not exists public.workspace_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.workspace_state enable row level security;

drop policy if exists "workspace_state_select_authenticated" on public.workspace_state;
create policy "workspace_state_select_authenticated"
  on public.workspace_state for select
  to authenticated
  using (true);

drop policy if exists "workspace_state_insert_authenticated" on public.workspace_state;
create policy "workspace_state_insert_authenticated"
  on public.workspace_state for insert
  to authenticated
  with check (true);

drop policy if exists "workspace_state_update_authenticated" on public.workspace_state;
create policy "workspace_state_update_authenticated"
  on public.workspace_state for update
  to authenticated
  using (true)
  with check (true);
