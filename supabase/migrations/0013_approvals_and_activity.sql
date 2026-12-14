-- 1) A staff member with the Members part cannot edit a member directly. They send a change request;
--    the super admin approves it (the change is then applied) or rejects it.
create table if not exists public.member_change_requests (
  id            uuid primary key default gen_random_uuid(),
  member_id     uuid not null references public.members(id) on delete cascade,
  requested_by  uuid not null references auth.users(id),
  requested_at  timestamptz not null default now(),
  changes       jsonb not null,           -- only the fields that change, with their new values
  before        jsonb not null,           -- the same fields as they were
  reason        text not null default '',
  status        text not null default 'Pending' check (status in ('Pending','Approved','Rejected')),
  decided_by    uuid references auth.users(id),
  decided_at    timestamptz,
  decision_note text not null default ''
);
create index if not exists member_change_requests_status on public.member_change_requests (status, requested_at desc);
alter table public.member_change_requests enable row level security;
create policy "see own requests or all as super admin" on public.member_change_requests for select
  using (requested_by = auth.uid() or public.current_role_is('super_admin'));
create policy "members staff sends a request" on public.member_change_requests for insert
  with check (requested_by = auth.uid() and status = 'Pending' and public.has_module('members'));
create policy "super admin decides" on public.member_change_requests for update
  using (public.current_role_is('super_admin')) with check (public.current_role_is('super_admin'));

-- 2) What happened on each charity case and when, so the super admin can follow every step.
create table if not exists public.case_events (
  id          uuid primary key default gen_random_uuid(),
  grant_id    uuid not null references public.grant_requests(id) on delete cascade,
  at          timestamptz not null default now(),
  actor       uuid references auth.users(id),
  actor_name  text not null default '',
  kind        text not null,
  note        text not null default ''
);
create index if not exists case_events_grant on public.case_events (grant_id, at);
create index if not exists case_events_recent on public.case_events (at desc);
alter table public.case_events enable row level security;
create policy "case people read events" on public.case_events for select using (
  public.has_module('help') or exists (select 1 from public.grant_requests g where g.id = grant_id and g.assigned_user = auth.uid())
);
-- no insert / update / delete policies: only the server (service key) writes events.

revoke all on public.member_change_requests, public.case_events from anon;
grant select, insert, update on public.member_change_requests to authenticated;
grant select on public.case_events to authenticated;
grant all on public.member_change_requests, public.case_events to service_role;
