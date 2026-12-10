-- Staff work only on the cases assigned to them. The person a case is assigned to may now add its daily costs
-- (the super admin still can for every case). Finance no longer has a general right to post case costs.
create or replace function public.post_case_cost(p_grant uuid, p_date date, p_details text, p_debit numeric, p_credit numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  g public.grant_requests;
  d numeric := coalesce(p_debit, 0);
  c numeric := coalesce(p_credit, 0);
  txt text := btrim(coalesce(p_details, ''));
  ce uuid;
  cid uuid;
begin
  select * into g from public.grant_requests where id = p_grant for update;
  if not found then raise exception 'not allowed'; end if;
  if not (public.current_role_is('super_admin') or (g.assigned_user is not null and g.assigned_user = auth.uid())) then
    raise exception 'not allowed';
  end if;
  if (d > 0) = (c > 0) then raise exception 'enter either a cost or a refund, above zero'; end if;
  if length(txt) < 2 or length(txt) > 200 then raise exception 'write the details (2 to 200 letters)'; end if;
  if p_date is null or p_date > (now() at time zone 'Asia/Karachi')::date then raise exception 'the date cannot be in the future'; end if;
  if g.decision <> 'Approved' or g.status = 'Closed' then raise exception 'costs can only be added while the case is under process'; end if;

  insert into public.cash_entries (entry_type, entry_date, source, amount, note, created_by)
  values (case when d > 0 then 'Outflow' else 'Inflow' end, p_date, 'Case ' || g.crn || ' - ' || txt, greatest(d, c),
          case when d > 0 then 'Case cost' else 'Case refund' end, auth.uid())
  returning id into ce;

  insert into public.case_costs (grant_id, cost_date, details, debit, credit, cash_entry_id, created_by)
  values (p_grant, p_date, txt, d, c, ce, auth.uid())
  returning id into cid;
  return cid;
end $$;

revoke execute on function public.post_case_cost(uuid, date, text, numeric, numeric) from public, anon;
grant execute on function public.post_case_cost(uuid, date, text, numeric, numeric) to authenticated, service_role;
