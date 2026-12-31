create or replace function public.manci_usage_status(p_client text) returns jsonb
language sql security invoker set search_path = '' as $$
 select jsonb_build_object(
  'geminiToday',coalesce((select calls from public.manci_market_cache where cache_key='usage:gemini:client:'||p_client||':'||to_char(now() at time zone 'UTC','YYYY-MM-DD')),0),
  'geminiDailyLimit',20,'geminiPerMinuteLimit',5,
  'tregToday',coalesce((select calls from public.manci_market_cache where cache_key='usage:treg:client:'||p_client||':'||to_char(now() at time zone 'UTC','YYYY-MM-DD')),0),
  'tregDailyLimit',30,
  'tregMonth',coalesce((select calls from public.manci_market_cache where cache_key='usage:treg:month:'||to_char(now() at time zone 'UTC','YYYY-MM')),0),
  'tregMonthlyLimit',10000,'tregTeamDailyLimit',350
 );
$$;
revoke all on function public.manci_usage_status(text) from public, anon, authenticated;
grant execute on function public.manci_usage_status(text) to service_role;