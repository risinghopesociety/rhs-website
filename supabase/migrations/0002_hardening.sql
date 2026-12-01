-- Hardening for the public forms.

-- Only server code (service role) may take numbers; the browser must not be able to burn the counter.
revoke execute on function public.next_number(text) from public, anon, authenticated;
grant execute on function public.next_number(text) to service_role;

-- A person can have only one open help request at a time (closed or rejected ones don't count).
-- This makes the "already registered" check safe even when two submissions arrive together.
create unique index if not exists grant_one_open_per_cnic
  on public.grant_requests (cnic)
  where status <> 'Closed' and decision <> 'Rejected';

-- photo_url holds the private R2 object key (e.g. members/RHS-2026-12-01.jpg), never a public link.
comment on column public.members.photo_url is 'Private Cloudflare R2 object key; admins view it through a signed URL.';
