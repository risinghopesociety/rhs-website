-- Admin panel support: donation rules, cashbook, atomic donation posting, safer default role.

-- 1) SECURITY: a brand-new account must have NO access. Previously new users defaulted to 'viewer'
--    (which can read members), so anyone able to sign up would have seen private data.
alter table public.profiles alter column role drop not null;
alter table public.profiles alter column role drop default;

-- 2) Donation rules: "donate at least X, membership is valid Y days".
create table public.validation_rules (
  id          uuid primary key default gen_random_uuid(),
  label       text not null default '',
  min_amount  numeric(14, 2) not null check (min_amount >= 0),
  days        int not null check (days > 0),
  created_at  timestamptz not null default now()
);
create unique index validation_rules_min_idx on public.validation_rules (min_amount);

-- 3) Cashbook.
create table public.cash_entries (
  id          uuid primary key default gen_random_uuid(),
  entry_type  text not null check (entry_type in ('Inflow', 'Outflow')),
  entry_date  date not null default current_date,
  source      text not null default '',
  amount      numeric(14, 2) not null check (amount >= 0),
  note        text not null default '',
  created_by  uuid references auth.users (id),
  created_at  timestamptz not null default now()
);
create index cash_entries_date_idx on public.cash_entries (entry_date desc);

alter table public.members add column if not exists last_donation_on date;
alter table public.members add column if not exists last_donation_amount numeric(14, 2);
create index if not exists members_validity_idx on public.members (status, valid_upto);

alter table public.validation_rules enable row level security;
alter table public.cash_entries     enable row level security;

create policy "staff read rules" on public.validation_rules for select
  using (public.current_role_is('super_admin', 'finance', 'editor', 'viewer'));
create policy "finance writes rules" on public.validation_rules for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

create policy "staff read cash" on public.cash_entries for select
  using (public.current_role_is('super_admin', 'finance', 'viewer'));
create policy "finance writes cash" on public.cash_entries for all
  using (public.current_role_is('super_admin', 'finance')) with check (public.current_role_is('super_admin', 'finance'));

-- 4) Post a donation in ONE transaction: donation row + member validity + cashbook entry.
--    Runs with the caller's permissions, so Row Level Security still decides who may do it.
--    Rule used: the rule with the highest min_amount the donation reaches (same as the old site).
create function public.add_donation(
  p_member_id uuid, p_amount numeric, p_date date, p_method text default null,
  p_reference text default null, p_note text default null,
  p_donor_name text default null, p_cnic text default null
) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  m public.members;
  r public.validation_rules;
  today date := (now() at time zone 'Asia/Karachi')::date;
  new_valid date;
  new_status public.member_status;
  reactivated boolean := false;
  below_min boolean := false;
  days_added int := 0;
  donor text := p_donor_name;
  donor_cnic text := p_cnic;
begin
  if p_amount is null or p_amount <= 0 then raise exception 'amount must be above zero'; end if;

  if p_member_id is not null then
    select * into m from public.members where id = p_member_id for update;
    if not found then raise exception 'member not found'; end if;
    donor := m.full_name; donor_cnic := m.cnic;
    new_valid := m.valid_upto; new_status := m.status;

    select * into r from public.validation_rules where p_amount >= min_amount order by min_amount desc limit 1;
    if not found then
      below_min := true;
    else
      days_added := r.days;
      new_valid := p_date + r.days;                                              -- counted from the donation date
      if m.valid_upto is not null and m.valid_upto > new_valid then new_valid := m.valid_upto; end if;  -- never shorten
      if m.status = 'Expired' and new_valid >= today then new_status := 'Active'; reactivated := true; end if;
      update public.members
         set valid_upto = new_valid, status = new_status, expired_on = case when reactivated then null else expired_on end,
             last_donation_on = p_date, last_donation_amount = p_amount
       where id = m.id;
    end if;
  end if;

  insert into public.charity_donations (member_id, cnic, donor_name, amount, donated_on, method, reference, note, valid_upto, days_added, rule_id)
  values (p_member_id, donor_cnic, donor, p_amount, p_date, p_method, p_reference, p_note, new_valid, days_added, r.id::text);

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by)
  values ('Inflow', p_date, 'Charity — ' || coalesce(donor, 'Anonymous') || coalesce(' (' || donor_cnic || ')', ''), p_amount, coalesce(p_method, ''), auth.uid());

  return jsonb_build_object('valid_upto', new_valid, 'days_added', days_added, 'reactivated', reactivated,
                            'below_minimum', below_min, 'status', new_status);
end $$;

-- 5) Mark lapsed members as Expired (the pages also compute this live, this just saves it).
create function public.sync_member_validity() returns int
language plpgsql security invoker set search_path = public as $$
declare n int;
begin
  update public.members set status = 'Expired', expired_on = (now() at time zone 'Asia/Karachi')::date
   where status = 'Active' and valid_upto is not null and valid_upto < (now() at time zone 'Asia/Karachi')::date;
  get diagnostics n = row_count;
  return n;
end $$;

revoke execute on function public.add_donation(uuid, numeric, date, text, text, text, text, text) from public, anon;
revoke execute on function public.sync_member_validity() from public, anon;
grant execute on function public.add_donation(uuid, numeric, date, text, text, text, text, text) to authenticated, service_role;
grant execute on function public.sync_member_validity() to authenticated, service_role;
