-- Edit and Remove for every voucher (super admin; staff send a request as before).
--  * change_debit_lines : edit the date, party and each line's narration / amount of a debit voucher (any number of lines).
--  * change_voucher     : now also edits a receipt voucher (date, amount, details) and its donation record.
--  * cancel_voucher     : now also removes a receipt voucher (opposite entry added; the donation record is taken out of the lists).
-- Nothing is erased from the cash book: every change keeps the old values in the voucher history.

create or replace function public.change_debit_lines(p_id uuid, p_date date, p_party text, p_lines jsonb, p_reason text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v public.vouchers; l public.voucher_lines; ln jsonb; a numeric; txt text; label text;
  total numeric := 0; n int := 0; cnt int; bef jsonb; aft jsonb; new_party text;
begin
  if not public.current_role_is('super_admin') then raise exception 'only the super admin can change a voucher'; end if;
  select * into v from public.vouchers where id = p_id for update;
  if not found then raise exception 'voucher not found'; end if;
  if v.status <> 'Active' or v.kind <> 'payment' then raise exception 'only an active debit voucher can be changed here'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  select count(*) into cnt from public.voucher_lines where voucher_id = p_id;
  if p_lines is null or jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) <> cnt then raise exception 'send every line of the voucher'; end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    a := round(coalesce((ln ->> 'amount')::numeric, 0), 2); txt := btrim(coalesce(ln ->> 'narration', ''));
    if a <= 0 then raise exception 'amount must be above zero'; end if;
    if length(txt) < 2 or length(txt) > 200 then raise exception 'write the narration (2 to 200 letters)'; end if;
    perform 1 from public.voucher_lines where voucher_id = p_id and line_no = (ln ->> 'line_no')::int;
    if not found then raise exception 'unknown line'; end if;
    total := total + a;
  end loop;
  if public.account_balance(v.account_id) + v.amount < total then raise exception 'not enough balance in the account'; end if;

  new_party := btrim(coalesce(p_party, v.party));
  bef := jsonb_build_object('date', v.voucher_date, 'amount', v.amount, 'details', v.details, 'party', v.party,
          'lines', (select jsonb_agg(jsonb_build_object('line_no', line_no, 'narration', narration, 'amount', amount) order by line_no) from public.voucher_lines where voucher_id = p_id));

  for ln in select * from jsonb_array_elements(p_lines) loop
    n := (ln ->> 'line_no')::int;
    a := round((ln ->> 'amount')::numeric, 2); txt := btrim(ln ->> 'narration');
    select * into l from public.voucher_lines where voucher_id = p_id and line_no = n;
    label := case when l.grant_id is not null then (select 'Case ' || crn from public.grant_requests where id = l.grant_id) else (select name from public.expense_heads where id = l.head_id) end;
    update public.voucher_lines set narration = txt, amount = a where id = l.id;
    update public.cash_entries set entry_date = p_date, amount = a, source = v.voucher_no || ' - ' || coalesce(label, '') || ' - ' || txt where id = l.cash_entry_id;
    update public.case_costs set cost_date = p_date, details = txt, debit = a where cash_entry_id = l.cash_entry_id and debit > 0;
  end loop;

  update public.vouchers set voucher_date = p_date, party = new_party, amount = total, updated_at = now(),
         details = case when cnt = 1 then btrim(p_lines -> 0 ->> 'narration') else details end
   where id = p_id;
  aft := jsonb_build_object('date', p_date, 'amount', total, 'details', (select details from public.vouchers where id = p_id), 'party', new_party,
          'lines', (select jsonb_agg(jsonb_build_object('line_no', line_no, 'narration', narration, 'amount', amount) order by line_no) from public.voucher_lines where voucher_id = p_id));
  perform public._voucher_log(p_id, 'changed', p_reason, bef, aft);
end $$;

-- change_voucher: transfers (and old single payments) as before, receipts added.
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
  if (select count(*) from public.voucher_lines where voucher_id = p_id) > 1 then raise exception 'use the line editor for a voucher with several lines'; end if;
  if a <= 0 then raise exception 'amount must be above zero'; end if;
  if length(txt) > 200 or (v.kind <> 'receipt' and length(txt) < 2) then raise exception 'write the details (2 to 200 letters)'; end if;
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if p_date is null or p_date > public._today() then raise exception 'the date cannot be in the future'; end if;
  if v.kind = 'receipt' then
    if public.account_balance(v.account_id) - v.amount + a < 0 then raise exception 'this money has already been spent; the amount cannot go that low'; end if;
  elsif public.account_balance(v.account_id) + v.amount < a then raise exception 'not enough balance in the account'; end if;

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
  elsif v.kind = 'receipt' then
    update public.cash_entries set entry_date = p_date, amount = a, note = txt where voucher_id = p_id and entry_type = 'Inflow';
    if v.donation_id is not null then update public.charity_donations set amount = a, donated_on = p_date where id = v.donation_id; end if;
  else
    update public.cash_entries set entry_date = p_date, amount = a, note = txt where voucher_id = p_id;
  end if;
  perform public._voucher_log(p_id, 'changed', p_reason, bef, aft);
end $$;

-- cancel_voucher: receipts allowed.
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
  if length(btrim(coalesce(p_reason, ''))) < 5 then raise exception 'write the reason'; end if;
  if v.kind = 'transfer' and public.account_balance(v.to_account_id) < v.amount then raise exception 'the receiving account has already spent this money'; end if;
  if v.kind = 'receipt' and public.account_balance(v.account_id) < v.amount then raise exception 'this money has already been spent; it cannot be removed'; end if;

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
  -- a removed receipt must not stay in the donation lists, member history or reports; the voucher history keeps who gave what
  if v.kind = 'receipt' and v.donation_id is not null then
    perform public._voucher_log(p_id, 'cancelled', p_reason,
      (select to_jsonb(d) from public.charity_donations d where d.id = v.donation_id), null);
    delete from public.charity_donations where id = v.donation_id;
  else
    perform public._voucher_log(p_id, 'cancelled', p_reason, null, null);
  end if;
  update public.vouchers set status = 'Cancelled', cancelled_at = now(), cancelled_by = auth.uid(), cancel_reason = btrim(p_reason), updated_at = now() where id = p_id;
end $$;

revoke execute on function public.change_debit_lines(uuid, date, text, jsonb, text) from public, anon;
grant execute on function public.change_debit_lines(uuid, date, text, jsonb, text) to authenticated, service_role;
