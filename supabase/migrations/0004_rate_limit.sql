-- Rate limiting for the public lookups (verify membership, track a help case, registration check).
-- Without it, someone who knows a CNIC could try every date of birth until the card (photo, address, phone) opens.

create table public.rate_limits (
  key           text primary key,
  window_start  timestamptz not null default now(),
  hits          int not null default 0
);
alter table public.rate_limits enable row level security;   -- no policies: only the server (service role) can use it

-- Counts one attempt for `p_key`. Returns true while the caller is under the limit, false once they are over it.
-- The window restarts after `p_window`. One atomic statement, so two simultaneous requests cannot both slip through.
create function public.hit_rate_limit(p_key text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.rate_limits as r (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - p_window then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - p_window then now() else r.window_start end
  returning r.hits into n;

  if random() < 0.02 then   -- tidy up old rows now and then
    delete from public.rate_limits where window_start < now() - interval '2 days';
  end if;
  return n <= p_max;
end $$;

revoke execute on function public.hit_rate_limit(text, int, interval) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, int, interval) to service_role;
