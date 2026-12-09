-- Staff users: phone number, on/off switch, and "case assigned to a staff member".
alter table public.profiles add column if not exists phone text not null default '';
alter table public.profiles add column if not exists is_active boolean not null default true;

-- Which staff account a charity case is assigned to (the name and phone shown to the applicant stay in assigned_to / assigned_contact).
alter table public.grant_requests add column if not exists assigned_user uuid references public.profiles (id) on delete set null;
create index if not exists grant_requests_assigned_user_idx on public.grant_requests (assigned_user) where assigned_user is not null;
