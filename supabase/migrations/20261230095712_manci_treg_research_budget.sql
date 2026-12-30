create or replace function public.manci_treg_research_claim() returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare day_key text := 'research-day:' || (now() at time zone 'UTC')::date::text;
        minute_key text := 'research-minute:' || to_char(now() at time zone 'UTC', 'YYYY-MM-DD-HH24-MI');
        day_count integer; minute_count integer;
begin
  insert into public.manci_market_cache(cache_key) values (day_key), (minute_key) on conflict do nothing;
  select calls into day_count from public.manci_market_cache where cache_key = day_key for update;
  select calls into minute_count from public.manci_market_cache where cache_key = minute_key for update;
  if day_count >= 25 or minute_count >= 5 then return false; end if;
  update public.manci_market_cache set calls = calls + 1 where cache_key in (day_key, minute_key);
  return true;
end $$;
revoke all on function public.manci_treg_research_claim() from public, anon, authenticated;
grant execute on function public.manci_treg_research_claim() to service_role;
