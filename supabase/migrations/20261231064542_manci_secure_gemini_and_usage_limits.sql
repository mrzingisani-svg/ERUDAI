create or replace function public.manci_gemini_secret() returns text language sql security definer set search_path = '' as $$ select decrypted_secret from vault.decrypted_secrets where name = 'manci_gemini_api_key' limit 1 $$;
revoke all on function public.manci_gemini_secret() from public, anon, authenticated;
grant execute on function public.manci_gemini_secret() to service_role;
create or replace function public.manci_claim_usage(p_service text, p_client text, p_endpoint text) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare k text; keys text[]; limits integer[]; n integer; i integer; d text := to_char(now() at time zone 'UTC','YYYY-MM-DD'); m text := to_char(now() at time zone 'UTC','YYYY-MM'); t text := to_char(now() at time zone 'UTC','YYYY-MM-DD-HH24-MI');
begin
 if p_service not in ('treg','gemini') or p_client !~ '^[a-zA-Z0-9_-]{1,100}$' or p_endpoint !~ '^[a-zA-Z0-9_.-]{1,100}$' then return false; end if;
 if p_service = 'treg' then
  keys := array['usage:treg:month:'||m,'usage:treg:day:'||d,'usage:treg:client:'||p_client||':'||d,'usage:treg:endpoint:'||p_endpoint||':'||d];
  limits := array[10000,350,30,30];
 else
  keys := array['usage:gemini:day:'||d,'usage:gemini:client:'||p_client||':'||d,'usage:gemini:minute:'||p_client||':'||t];
  limits := array[1000,20,5];
 end if;
 for i in 1..array_length(keys,1) loop
  k := keys[i]; insert into public.manci_market_cache(cache_key) values(k) on conflict do nothing;
  select calls into n from public.manci_market_cache where cache_key=k for update;
  if n >= limits[i] then return false; end if;
 end loop;
 update public.manci_market_cache set calls=calls+1 where cache_key=any(keys);
 return true;
end $$;
revoke all on function public.manci_claim_usage(text,text,text) from public, anon, authenticated;
grant execute on function public.manci_claim_usage(text,text,text) to service_role;