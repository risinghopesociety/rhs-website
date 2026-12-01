-- Rising Hope Society — initial schema
-- Run in Supabase: SQL Editor > New query > paste > Run.
-- Public visitors never touch the sensitive tables directly. Their forms go through
-- server code (Zod + Turnstile + service role). Direct database access is for signed-in staff only.

create extension if not exists pgcrypto;

-- ───────────────────────── roles ─────────────────────────
create type public.app_role as enum ('super_admin', 'editor', 'finance', 'viewer');

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  role        public.app_role not null default 'viewer',
  created_at  timestamptz not null default now()
);

-- Create a profile for every new auth user (role starts as viewer; a super_admin promotes them).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.current_role_is(variadic roles public.app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = any (roles));
$$;

-- ───────────────────────── editable website content ─────────────────────────
-- One row per editable block: 'site', 'home', and later 'contact', 'donate', 'rules' ...
create table public.site_content (
  key         text primary key,
  data        jsonb not null,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references auth.users (id)
);

create table public.team_members (
  id            uuid primary key default gen_random_uuid(),
  name          jsonb not null,          -- {"en": "...", "ur": "..."}
  role_title    jsonb not null,
  bio           jsonb,
  photo_url     text,
  sort_order    int not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);

create table public.news (
  id            uuid primary key default gen_random_uuid(),
  title         jsonb not null,
  body          jsonb not null,
  image_url     text,
  published_on  date not null default current_date,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);
create index news_published_idx on public.news (is_published, published_on desc);

create table public.stories (
  id            uuid primary key default gen_random_uuid(),
  title         jsonb not null,
  body          jsonb not null,
  image_url     text,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);
create index stories_published_idx on public.stories (is_published, created_at desc);

create table public.works (
  id            uuid primary key default gen_random_uuid(),
  title         jsonb not null,
  summary       jsonb,
  cover_url     text,
  media         jsonb not null default '[]',   -- [{"type":"image|video","url":"..."}]
  happened_on   date,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);
create index works_published_idx on public.works (is_published, happened_on desc);

create table public.bank_accounts (
  id             uuid primary key default gen_random_uuid(),
  bank_name      text not null,
  account_title  text not null,
  account_no     text not null,
  iban           text,
  branch         text,
  sort_order     int not null default 0,
  is_active      boolean not null default true
);

-- ───────────────────────── numbering (RHS-2026-12-01, CRN-2026-12-01) ─────────────────────────
create table public.counters (
  prefix  text primary key,
  last    int not null default 0
);

create function public.next_number(p_prefix text) returns text
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.counters as c (prefix, last) values (p_prefix, 1)
  on conflict (prefix) do update set last = c.last + 1
  returning c.last into n;
  return p_prefix || lpad(n::text, 2, '0');
end $$;

-- ───────────────────────── members ─────────────────────────
create type public.member_status as enum ('Underprocess', 'Active', 'Expired', 'Banned');

create table public.members (
  id                uuid primary key default gen_random_uuid(),
  registration_no   text not null unique,
  cnic              text not null unique,
  dob               date,
  full_name         text not null,
  father_name       text,
  gender            text,
  profession        text,
  email             text,
  mobile            text,
  province          text not null default 'Punjab',
  address           text,
  membership_type   text not null default 'General',
  designation       text,
  status            public.member_status not null default 'Underprocess',
  photo_url         text,
  admin_comments    text not null default '',
  valid_upto        date,
  expired_on        date,
  registered_on     date not null default current_date,
  created_at        timestamptz not null default now()
);
create index members_status_idx on public.members (status);
create index members_created_idx on public.members (created_at desc);

-- ───────────────────────── donations ─────────────────────────
create table public.charity_donations (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid references public.members (id) on delete set null,
  cnic         text,
  donor_name   text,
  amount       numeric(14, 2) not null check (amount >= 0),
  donated_on   date not null default current_date,
  method       text,
  reference    text,
  note         text,
  valid_upto   date,      -- membership validity this donation earned
  days_added   int,
  rule_id      text,
  created_at   timestamptz not null default now()
);
create index donations_member_idx on public.charity_donations (member_id);
create index donations_cnic_idx on public.charity_donations (cnic);
create index donations_date_idx on public.charity_donations (donated_on desc);

-- ───────────────────────── help requests ─────────────────────────
create table public.grant_requests (
  id                    uuid primary key default gen_random_uuid(),
  crn                   text not null unique,
  cnic                  text not null,
  dob                   date,
  name                  text not null,
  father_name           text,
  gender                text,
  email                 text,
  mobile                text,
  address               text,
  help_type             text,
  amount_required       numeric(14, 2) not null default 0,
  amount_approved       numeric(14, 2),
  status                text not null default 'New',
  decision              text not null default '',
  decision_note         text not null default '',
  verification_status   text not null default '',
  verification_note     text not null default '',
  assigned_to           text not null default '',
  assigned_contact      text not null default '',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index grants_cnic_idx on public.grant_requests (cnic);
create index grants_status_idx on public.grant_requests (status);

create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text,
  phone       text,
  message     text not null,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ───────────────────────── android app + audit ─────────────────────────
create table public.app_versions (
  id             uuid primary key default gen_random_uuid(),
  version_name   text not null,
  version_code   int not null unique,
  apk_url        text not null,
  release_notes  jsonb,
  is_current     boolean not null default false,
  created_at     timestamptz not null default now()
);
create unique index app_versions_one_current on public.app_versions (is_current) where is_current;

create table public.audit_log (
  id          bigint generated always as identity primary key,
  actor_id    uuid references auth.users (id),
  action      text not null,       -- e.g. 'update', 'delete'
  entity      text not null,       -- table name
  entity_id   text,
  details     jsonb,
  created_at  timestamptz not null default now()
);
create index audit_created_idx on public.audit_log (created_at desc);

-- ───────────────────────── Row Level Security ─────────────────────────
alter table public.profiles          enable row level security;
alter table public.site_content      enable row level security;
alter table public.team_members      enable row level security;
alter table public.news              enable row level security;
alter table public.stories           enable row level security;
alter table public.works             enable row level security;
alter table public.bank_accounts     enable row level security;
alter table public.counters          enable row level security;
alter table public.members           enable row level security;
alter table public.charity_donations enable row level security;
alter table public.grant_requests    enable row level security;
alter table public.contact_messages  enable row level security;
alter table public.app_versions      enable row level security;
alter table public.audit_log         enable row level security;

-- profiles: everyone reads their own; only super_admin changes roles
create policy "own profile" on public.profiles for select using (id = auth.uid() or public.current_role_is('super_admin'));
create policy "super admin manages profiles" on public.profiles for all
  using (public.current_role_is('super_admin')) with check (public.current_role_is('super_admin'));

-- public website content: anyone reads published rows, editors write
create policy "public reads content" on public.site_content for select using (true);
create policy "editors write content" on public.site_content for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

create policy "public reads team" on public.team_members for select using (is_published or public.current_role_is('super_admin', 'editor'));
create policy "editors write team" on public.team_members for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

create policy "public reads news" on public.news for select using (is_published or public.current_role_is('super_admin', 'editor'));
create policy "editors write news" on public.news for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

create policy "public reads stories" on public.stories for select using (is_published or public.current_role_is('super_admin', 'editor'));
create policy "editors write stories" on public.stories for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

create policy "public reads works" on public.works for select using (is_published or public.current_role_is('super_admin', 'editor'));
create policy "editors write works" on public.works for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

create policy "public reads banks" on public.bank_accounts for select using (is_active or public.current_role_is('super_admin', 'finance'));
create policy "finance writes banks" on public.bank_accounts for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

create policy "public reads current app" on public.app_versions for select using (true);
create policy "editors write app versions" on public.app_versions for all
  using (public.current_role_is('super_admin', 'editor')) with check (public.current_role_is('super_admin', 'editor'));

-- sensitive data: staff only. Public forms use the server (service role), never the browser.
create policy "staff reads members" on public.members for select using (public.current_role_is('super_admin', 'editor', 'finance', 'viewer'));
create policy "staff writes members" on public.members for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

create policy "staff reads donations" on public.charity_donations for select using (public.current_role_is('super_admin', 'finance', 'viewer'));
create policy "finance writes donations" on public.charity_donations for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

create policy "staff reads grants" on public.grant_requests for select using (public.current_role_is('super_admin', 'finance', 'viewer'));
create policy "finance writes grants" on public.grant_requests for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

create policy "staff reads messages" on public.contact_messages for select using (public.current_role_is('super_admin', 'editor', 'finance'));
create policy "staff updates messages" on public.contact_messages for update
  using (public.current_role_is('super_admin', 'editor', 'finance')) with check (public.current_role_is('super_admin', 'editor', 'finance'));

create policy "super admin reads audit" on public.audit_log for select using (public.current_role_is('super_admin'));
-- counters, audit inserts: server (service role) only; no policy means no browser access.

-- ───────────────────────── storage-free seed: nothing to import (old data was test data) ─────────────────────────
