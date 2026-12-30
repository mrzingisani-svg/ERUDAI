create or replace function public.manci_gemini_claim() returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare d text := 'gemini-day:' || (now() at time zone 'UTC')::date::text;
        m text := 'gemini-minute:' || to_char(now() at time zone 'UTC', 'YYYY-MM-DD-HH24-MI');
        dc integer; mc integer;
begin
  insert into public.manci_market_cache(cache_key) values (d) on conflict do nothing;
  select calls into dc from public.manci_market_cache where cache_key = d for update;
  if dc >= 50 then return false; end if;
  insert into public.manci_market_cache(cache_key) values (m) on conflict do nothing;
  select calls into mc from public.manci_market_cache where cache_key = m for update;
  if mc >= 10 then return false; end if;
  update public.manci_market_cache set calls = calls + 1 where cache_key in (d,m);
  return true;
end $$;
revoke all on function public.manci_gemini_claim() from public, anon, authenticated;
grant execute on function public.manci_gemini_claim() to service_role;
