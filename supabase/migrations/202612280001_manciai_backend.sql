-- MANCI AI backend schema for Supabase Postgres.
-- Apply in the Supabase SQL editor or with the Supabase CLI.
-- Service role stays on the server. Browser clients use the anon key and RLS.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  name text not null,
  grade text not null default '',
  school text not null default '',
  province text not null default '',
  subjects jsonb not null default '[]'::jsonb,
  role text not null default 'learner' check (role in ('learner', 'parent')),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_channels (
  id text primary key,
  name text not null,
  topic text not null default '',
  kind text not null default 'channel' check (kind in ('channel', 'group', 'dm')),
  created_at timestamptz not null default now()
);

create table if not exists public.chat_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_group_members (
  group_id uuid not null references public.chat_groups (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (group_id, learner_id)
);

create table if not exists public.chat_dms (
  id uuid primary key default gen_random_uuid(),
  learner_a uuid not null references public.profiles (id) on delete cascade,
  learner_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (learner_a, learner_b)
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  channel text not null,
  learner_id uuid references public.profiles (id) on delete set null,
  display_name text not null,
  body text not null default '',
  reply_to_id uuid references public.chat_messages (id) on delete set null,
  reply_to_name text,
  reply_to_text text,
  kind text not null default 'user',
  created_at timestamptz not null default now()
);

create table if not exists public.chat_reactions (
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, learner_id, emoji)
);

create table if not exists public.chat_pins (
  channel text not null,
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  pinned_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (channel, message_id)
);

create table if not exists public.chat_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.chat_messages (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  filename text not null,
  mime text not null,
  size integer not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.market_follows (
  learner_id uuid not null references public.profiles (id) on delete cascade,
  source_id text not null,
  created_at timestamptz not null default now(),
  primary key (learner_id, source_id)
);

create table if not exists public.social_posts (
  id text primary key,
  creator_id text,
  creator text not null,
  platform text not null default 'study',
  body text not null default '',
  media_url text,
  link_url text,
  curated boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.social_actions (
  learner_id uuid not null references public.profiles (id) on delete cascade,
  post_id text not null,
  kind text not null check (kind in ('like', 'bookmark', 'share')),
  created_at timestamptz not null default now(),
  primary key (learner_id, post_id, kind)
);

create table if not exists public.tutor_conversations (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'New chat',
  updated_at timestamptz not null default now()
);

create table if not exists public.tutor_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.tutor_conversations (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  body text not null,
  created_at timestamptz not null default now()
);

insert into public.chat_channels (id, name, topic, kind) values
  ('general', 'Study hall', 'Grade 12 work and modern skills', 'channel'),
  ('grade12', 'Grade 12', 'Mathematics, science, languages and papers', 'channel'),
  ('skills', 'Skills', 'Work, money, code and everyday knowledge', 'channel'),
  ('markets', 'Markets', 'Published figures only, not trading advice', 'channel')
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.chat_channels enable row level security;
alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;
alter table public.chat_dms enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_reactions enable row level security;
alter table public.chat_pins enable row level security;
alter table public.chat_attachments enable row level security;
alter table public.market_follows enable row level security;
alter table public.social_posts enable row level security;
alter table public.social_actions enable row level security;
alter table public.tutor_conversations enable row level security;
alter table public.tutor_messages enable row level security;

create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = auth.uid());

create policy chat_channels_read on public.chat_channels
  for select to authenticated using (true);

create policy chat_groups_member_read on public.chat_groups
  for select to authenticated using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.chat_group_members m
      where m.group_id = chat_groups.id and m.learner_id = auth.uid()
    )
  );
create policy chat_group_members_read on public.chat_group_members
  for select to authenticated using (
    learner_id = auth.uid()
    or exists (
      select 1 from public.chat_group_members m
      where m.group_id = chat_group_members.group_id and m.learner_id = auth.uid()
    )
  );

create policy chat_dms_member_read on public.chat_dms
  for select to authenticated using (learner_a = auth.uid() or learner_b = auth.uid());

create policy chat_messages_read on public.chat_messages
  for select to authenticated using (
    channel in ('general', 'grade12', 'skills', 'markets')
    or exists (
      select 1 from public.chat_groups g
      join public.chat_group_members m on m.group_id = g.id
      where g.id::text = chat_messages.channel and m.learner_id = auth.uid()
    )
    or exists (
      select 1 from public.chat_dms d
      where d.id::text = chat_messages.channel
        and (d.learner_a = auth.uid() or d.learner_b = auth.uid())
    )
    or learner_id = auth.uid()
  );
create policy chat_messages_insert_own on public.chat_messages
  for insert to authenticated with check (learner_id = auth.uid());

create policy chat_reactions_read on public.chat_reactions
  for select to authenticated using (true);
create policy chat_reactions_own on public.chat_reactions
  for all to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());

create policy chat_pins_read on public.chat_pins
  for select to authenticated using (true);
create policy chat_pins_insert on public.chat_pins
  for insert to authenticated with check (pinned_by = auth.uid());

create policy chat_attachments_read on public.chat_attachments
  for select to authenticated using (true);
create policy chat_attachments_insert_own on public.chat_attachments
  for insert to authenticated with check (learner_id = auth.uid());

create policy market_follows_own on public.market_follows
  for all to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());

create policy social_posts_read on public.social_posts
  for select to authenticated using (true);

create policy social_actions_read on public.social_actions
  for select to authenticated using (true);
create policy social_actions_own on public.social_actions
  for all to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());

create policy tutor_conversations_own on public.tutor_conversations
  for all to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());
create policy tutor_messages_own on public.tutor_messages
  for all to authenticated using (learner_id = auth.uid()) with check (learner_id = auth.uid());
