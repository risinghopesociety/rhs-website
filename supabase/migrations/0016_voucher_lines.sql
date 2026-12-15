-- 0016: voucher screens like an accounts program. A debit voucher can pay several cases / heads in one voucher
-- (lines), and any voucher can carry an Urdu narration and a count of currency notes. Run after 0015.

alter table public.vouchers add column if not exists narration_ur text not null default '';
alter table public.vouchers add column if not exists notes jsonb;
alter table public.vouchers drop constraint if exists vouchers_purpose_check;
alter table public.vouchers add constraint vouchers_purpose_check check (purpose in ('', 'donation', 'refund', 'charity', 'expense', 'mixed'));

create table if not exists public.voucher_lines (
  id             uuid primary key default gen_random_uuid(),
  voucher_id     uuid not null references public.vouchers (id) on delete cascade,
  line_no        int not null default 1,
  grant_id       uuid references public.grant_requests (id) on delete set null,
  head_id        uuid references public.expense_heads (id),
  narration      text not null default '',
  amount         numeric(14, 2) not null check (amount > 0),
  cash_entry_id  uuid references public.cash_entries (id) on delete set null
);
create index if not exists voucher_lines_voucher on public.voucher_lines (voucher_id, line_no);
create index if not exists voucher_lines_head on public.voucher_lines (head_id) where head_id is not null;
alter table public.voucher_lines enable row level security;
drop policy if exists "money staff read voucher lines" on public.voucher_lines;
create policy "money staff read voucher lines" on public.voucher_lines for select using (public.has_module('cashbook') or public.has_module('donations'));
revoke all on public.voucher_lines from anon;
grant select on public.voucher_lines to authenticated;
grant all on public.voucher_lines to service_role;

-- Old single payments become one-line vouchers.
insert into public.voucher_lines (voucher_id, line_no, grant_id, head_id, narration, amount, cash_entry_id)
select v.id, 1, v.grant_id, v.head_id, v.details, v.amount,
       (select e.id from public.cash_entries e where e.voucher_id = v.id and e.entry_type = 'Outflow' order by e.created_at limit 1)
from public.vouchers v
where v.kind = 'payment' and (v.grant_id is not null or v.head_id is not null)
  and not exists (select 1 from public.voucher_lines l where l.voucher_id = v.id);

-- Debit voucher: money out for one or more lines, each a case or an expense head.
-- p_lines = [{"grant": uuid|null, "head": uuid|null, "narration": text, "amount": number}, ...]
create or replace function public.issue_debit(p_account uuid, p_date date, p_party text, p_narration text, p_lines jsonb)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  ln jsonb; n int := 0; total numeric := 0; a numeric; txt text; gid uuid; hid uuid; label text;
  g public.grant_requests; h public.expense_heads;
  vid uuid; vno text; ce uuid; party text := btrim(coalesce(p_party, '')); head_text text := btrim(coalesce(p_narration, ''));
  cases int := 0; heads int := 0; one_g uuid; one_h uuid; one_txt text;
begin
  if not public.has_module('cashbook') then raise exception 'not allowed'; end if;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) < 1 then raise exception 'add at least one line'; end if;
  if jsonb_array_length(p_lines) > 30 then raise exception 'a voucher can have at most 30 lines'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  perform 1 from public.fund_accounts where id = p_account and is_active for update;
  if not found then raise exception 'choose an active account'; end if;

  -- check every line first
  for ln in select * from jsonb_array_elements(p_lines) loop
    n := n + 1;
    a := round(coalesce((ln ->> 'amount')::numeric, 0), 2);
    txt := btrim(coalesce(ln ->> 'narration', ''));
    gid := nullif(ln ->> 'grant', '')::uuid; hid := nullif(ln ->> 'head', '')::uuid;
    if (gid is null) = (hid is null) then raise exception 'line %: choose a case or an expense head', n; end if;
    if a <= 0 then raise exception 'line %: amount must be above zero', n; end if;
    if length(txt) < 2 or length(txt) > 200 then raise exception 'line %: write the narration (2 to 200 letters)', n; end if;
    if gid is not null then
      select * into g from public.grant_requests where id = gid;
      if not found then raise exception 'line %: case not found', n; end if;
      if g.decision <> 'Approved' or g.status = 'Closed' then raise exception 'line %: funds can only go to a case that is under process', n; end if;
      cases := cases + 1; one_g := gid;
    else
      perform 1 from public.expense_heads where id = hid and is_active;
      if not found then raise exception 'line %: choose an active expense head', n; end if;
      heads := heads + 1; one_h := hid;
    end if;
    one_txt := txt; total := total + a;
  end loop;
  if public.account_balance(p_account) < total then raise exception 'not enough balance in this account'; end if;

  vno := 'PV-' || lpad(nextval('public.voucher_pv_seq')::text, 6, '0');
  if n = 1 and party = '' and one_g is not null then select name into party from public.grant_requests where id = one_g; end if;
  insert into public.vouchers (voucher_no, kind, purpose, voucher_date, account_id, amount, party, details, grant_id, head_id, created_by)
  values (vno, 'payment', case when heads = 0 then 'charity' when cases = 0 then 'expense' else 'mixed' end, p_date, p_account, total, party,
          case when n = 1 then one_txt when head_text <> '' then head_text else n || ' payments' end,
          case when n = 1 then one_g end, case when n = 1 then one_h end, auth.uid())
  returning id into vid;

  n := 0;
  for ln in select * from jsonb_array_elements(p_lines) loop
    n := n + 1;
    a := round((ln ->> 'amount')::numeric, 2); txt := btrim(ln ->> 'narration');
    gid := nullif(ln ->> 'grant', '')::uuid; hid := nullif(ln ->> 'head', '')::uuid;
    label := case when gid is not null then (select 'Case ' || crn from public.grant_requests where id = gid) else (select name from public.expense_heads where id = hid) end;
    insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id)
    values ('Outflow', p_date, vno || ' - ' || label || ' - ' || txt, a, case when gid is not null then 'Charity fund issued' else 'Expense' end, auth.uid(), p_account, vid)
    returning id into ce;
    insert into public.voucher_lines (voucher_id, line_no, grant_id, head_id, narration, amount, cash_entry_id) values (vid, n, gid, hid, txt, a, ce);
    if gid is not null then
      insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by) values (gid, p_date, txt, a, 0, ce, auth.uid());
    end if;
  end loop;
  return vid;
end $$;

-- the single payment function now just calls the debit voucher
create or replace function public.issue_payment(p_account uuid, p_date date, p_grant uuid, p_head uuid, p_party text, p_details text, p_amount numeric)
returns uuid language sql security definer set search_path = public as $$
  select public.issue_debit(p_account, p_date, p_party, '', jsonb_build_array(jsonb_build_object('grant', p_grant, 'head', p_head, 'narration', p_details, 'amount', p_amount)));
$$;

-- change: a one-line voucher keeps its line in step; a voucher with several lines cannot be edited (cancel it and issue again)
create or replace function public.change_voucher(p_id uuid, p_date date, p_details text, p_amount numeric, p_party text, p_reason text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers;
  a numeric := round(coalesce(p_amount, 0), 2);
  txt text := btrim(coalesce(p_details, ''));
  label text; new_party text; bef jsonb; aft jsonb;
begin
  if not public.current_role_is('super_admin') then raise exception 'only the super admin can change a voucher'; end if;
  select * into v from public.vouchers where id = p_id for update;
  if not found then raise exception 'voucher not found'; end if;
  if v.status <> 'Active' then raise exception 'a cancelled voucher cannot be changed'; end if;
  if v.kind = 'receipt' then raise exception 'a receipt voucher cannot be changed here'; end if;
  if (select count(*) from public.voucher_lines where voucher_id = p_id) > 1 then raise exception 'a voucher with several lines cannot be edited: cancel it and issue a new one'; end if;
  if a <= 0 then raise exception 'amount must be above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  if public.account_balance(v.account_id) + v.amount < a then raise exception 'not enough balance in the account'; end if;

  new_party := btrim(coalesce(p_party, v.party));
  bef := jsonb_build_object('date', v.voucher_date, 'amount', v.amount, 'details', v.details, 'party', v.party);
  update public.vouchers set voucher_date = p_date, details = txt, amount = a, party = new_party, updated_at = now() where id = p_id;
  aft := jsonb_build_object('date', p_date, 'amount', a, 'details', txt, 'party', new_party);

  if v.kind = 'payment' then
    label := case when v.grant_id is not null then (select 'Case ' || crn from public.grant_requests where id = v.grant_id)
                  else (select name from public.expense_heads where id = v.head_id) end;
    update public.cash_entries set entry_date = p_date, amount = a, source = v.voucher_no || ' - ' || coalesce(label, '') || ' - ' || txt
      where voucher_id = p_id and entry_type = 'Outflow';
    update public.voucher_lines set narration = txt, amount = a where voucher_id = p_id;
    update public.case_costs set cost_date = p_date, details = txt, debit = a
      where debit > 0 and cash_entry_id in (select id from public.cash_entries where voucher_id = p_id and entry_type = 'Outflow');
  else
    update public.cash_entries set entry_date = p_date, amount = a, note = txt where voucher_id = p_id;
  end if;
  perform public._voucher_log(p_id, 'changed', p_reason, bef, aft);
end $$;

create or replace function public.cancel_voucher(p_id uuid, p_reason text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers; e record; rid uuid; gid uuid;
begin
  if not public.current_role_is('super_admin') then raise exception 'only the super admin can cancel a voucher'; end if;
  select * into v from public.vouchers where id = p_id for update;
  if not found then raise exception 'voucher not found'; end if;
  if v.status <> 'Active' then raise exception 'this voucher is already cancelled'; end if;
  if v.kind = 'receipt' then raise exception 'a receipt voucher cannot be cancelled here'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if v.kind = 'transfer' and public.account_balance(v.to_account_id) < v.amount then raise exception 'the receiving account has already spent this money'; end if;

  for e in select * from public.cash_entries where voucher_id = p_id and source not like 'Reversal of %' loop
    insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by, account_id, voucher_id, kind)
    values (case when e.entry_type = 'Outflow' then 'Inflow' else 'Outflow' end, public._today(), 'Reversal of ' || e.source, e.amount, 'Cancelled: ' || btrim(p_reason), auth.uid(), e.account_id, p_id, e.kind)
    returning id into rid;
    if e.entry_type = 'Outflow' then
      select coalesce((select l.grant_id from public.voucher_lines l where l.cash_entry_id = e.id limit 1), v.grant_id) into gid;
      if gid is not null then
        insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
        values (gid, public._today(), 'Cancelled ' || v.voucher_no || ' - ' || btrim(p_reason), 0, e.amount, rid, auth.uid());
      end if;
    end if;
  end loop;
  update public.vouchers set status = 'Cancelled', cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = btrim(p_reason), updated_at = now() where id = p_id;
  perform public._voucher_log(p_id, 'cancelled', p_reason, null, null);
end $$;

revoke execute on function public.issue_debit(uuid, date, text, text, jsonb), public.issue_payment(uuid, date, uuid, uuid, text, text, numeric),
  public.change_voucher(uuid, date, text, numeric, text, text), public.cancel_voucher(uuid, text) from public, anon;
grant execute on function public.issue_debit(uuid, date, text, text, jsonb), public.issue_payment(uuid, date, uuid, uuid, text, text, numeric),
  public.change_voucher(uuid, date, text, numeric, text, text), public.cancel_voucher(uuid, text) to authenticated, service_role;
