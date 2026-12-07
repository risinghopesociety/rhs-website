-- 0007: contact messages remember the visitor's language; indexes for the inbox, the team order and the sitemap.
-- Safe to run more than once.
alter table public.contact_messages add column if not exists lang text check (lang in ('en', 'ur'));
create index if not exists contact_messages_inbox_idx on public.contact_messages (is_read, created_at desc);
create index if not exists team_members_order_idx on public.team_members (is_published, sort_order);
