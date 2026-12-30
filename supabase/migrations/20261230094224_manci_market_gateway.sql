create table if not exists public.manci_market_cache (
  cache_key text primary key,
  payload jsonb,
  expires_at timestamptz not null default 'epoch',
  lock_until timestamptz not null default 'epoch',
  calls integer not null default 0
);
alter table public.manci_market_cache enable row level security;
revoke all on public.manci_market_cache from public, anon, authenticated;
grant all on public.manci_market_cache to service_role;

create or replace function public.manci_treg_secret() returns text
language sql security definer set search_path = ''
as $$ select decrypted_secret from vault.decrypted_secrets where name = 'manci_treg_token' limit 1 $$;
revoke all on function public.manci_treg_secret() from public, anon, authenticated;
grant execute on function public.manci_treg_secret() to service_role;

create or replace function public.manci_market_claim(p_key text) returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare r public.manci_market_cache; n integer;
begin
  if p_key !~ '^quote:(AAPL|MSFT|GOOGL|NVDA|SPY)$' then
    raise exception 'Invalid market key';
  end if;
  insert into public.manci_market_cache(cache_key) values (p_key) on conflict do nothing;
  select * into r from public.manci_market_cache where cache_key = p_key for update;
  if r.payload is not null and r.expires_at > now() then
    return jsonb_build_object('state','cached','payload',r.payload);
  end if;
  if r.lock_until > now() then return jsonb_build_object('state','busy'); end if;
  insert into public.manci_market_cache(cache_key) values ('budget:' || (now() at time zone 'UTC')::date::text) on conflict do nothing;
  update public.manci_market_cache set calls = calls + 1
    where cache_key = 'budget:' || (now() at time zone 'UTC')::date::text and calls < 25 returning calls into n;
  if n is null then return jsonb_build_object('state','limited'); end if;
  update public.manci_market_cache set lock_until = now() + interval '30 seconds' where cache_key = p_key;
  return jsonb_build_object('state','claimed');
end $$;
revoke all on function public.manci_market_claim(text) from public, anon, authenticated;
grant execute on function public.manci_market_claim(text) to service_role;

create or replace function public.manci_market_finish(p_key text, p_payload jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if p_key !~ '^quote:(AAPL|MSFT|GOOGL|NVDA|SPY)$' then raise exception 'Invalid market key'; end if;
  update public.manci_market_cache set payload = p_payload,
    expires_at = now() + interval '15 minutes', lock_until = 'epoch'
    where cache_key = p_key;
end $$;
revoke all on function public.manci_market_finish(text,jsonb) from public, anon, authenticated;
grant execute on function public.manci_market_finish(text,jsonb) to service_role;
