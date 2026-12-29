-- MANCI AI backend completion & Postgres advisor hardening.
-- Adds progress, plans, AI usage, family links, study rooms, and certificates tables,
-- indexes all foreign keys, wraps auth.uid() in (select auth.uid()), and splits
-- overlapping permissive RLS policies.

-- 1. Additional backend tables matching server/db.mjs
create table if not exists public.learner_progress (
  learner_id uuid primary key references public.profiles (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  revision text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.learner_plans (
  learner_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'student', 'pro', 'career')),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  learner_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default current_date,
  count integer not null default 0 check (count >= 0),
  primary key (learner_id, day)
);

create table if not exists public.parent_invites (
  learner_id uuid primary key references public.profiles (id) on delete cascade,
  code_hash text not null unique,
  expires_at timestamptz not null
);

create table if not exists public.parent_links (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, learner_id)
);

create table if not exists public.study_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  module_id text not null default '',
  locked boolean not null default false,
  focus_ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.study_room_members (
  room_id uuid not null references public.study_rooms (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'reading',
  last_seen timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (room_id, learner_id)
);

create table if not exists public.study_room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.study_rooms (id) on delete cascade,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.issued_certificates (
  id text primary key,
  learner_id uuid not null references public.profiles (id) on delete cascade,
  program_id text not null,
  learner_name text not null,
  title text not null,
  kind text not null,
  issued_at timestamptz not null default now(),
  unique (learner_id, program_id)
);

alter table public.learner_progress enable row level security;
alter table public.learner_plans enable row level security;
alter table public.ai_usage enable row level security;
alter table public.parent_invites enable row level security;
alter table public.parent_links enable row level security;
alter table public.study_rooms enable row level security;
alter table public.study_room_members enable row level security;
alter table public.study_room_messages enable row level security;
alter table public.issued_certificates enable row level security;

-- 2. Covering indexes for all foreign keys (existing + new)
create index if not exists idx_chat_attachments_learner_id on public.chat_attachments (learner_id);
create index if not exists idx_chat_attachments_message_id on public.chat_attachments (message_id);
create index if not exists idx_chat_dms_learner_b on public.chat_dms (learner_b);
create index if not exists idx_chat_group_members_learner_id on public.chat_group_members (learner_id);
create index if not exists idx_chat_groups_owner_id on public.chat_groups (owner_id);
create index if not exists idx_chat_messages_learner_id on public.chat_messages (learner_id);
create index if not exists idx_chat_messages_reply_to_id on public.chat_messages (reply_to_id);
create index if not exists idx_chat_pins_message_id on public.chat_pins (message_id);
create index if not exists idx_chat_pins_pinned_by on public.chat_pins (pinned_by);
create index if not exists idx_chat_reactions_learner_id on public.chat_reactions (learner_id);
create index if not exists idx_tutor_conversations_learner_id on public.tutor_conversations (learner_id);
create index if not exists idx_tutor_messages_conversation_id on public.tutor_messages (conversation_id);
create index if not exists idx_tutor_messages_learner_id on public.tutor_messages (learner_id);

create index if not exists idx_parent_links_learner_id on public.parent_links (learner_id);
create index if not exists idx_study_rooms_owner_id on public.study_rooms (owner_id);
create index if not exists idx_study_room_members_learner_id on public.study_room_members (learner_id);
create index if not exists idx_study_room_messages_room_id on public.study_room_messages (room_id);
create index if not exists idx_study_room_messages_learner_id on public.study_room_messages (learner_id);
create index if not exists idx_issued_certificates_learner_id on public.issued_certificates (learner_id);

-- 3. RLS policies for new tables using (select auth.uid())
create policy learner_progress_select_own_or_parent on public.learner_progress
  for select to authenticated using (
    learner_id = (select auth.uid())
    or exists (
      select 1 from public.parent_links pl
      where pl.parent_id = (select auth.uid()) and pl.learner_id = learner_progress.learner_id
    )
  );
create policy learner_progress_insert_own on public.learner_progress
  for insert to authenticated with check (learner_id = (select auth.uid()));
create policy learner_progress_update_own on public.learner_progress
  for update to authenticated
  using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()));

create policy learner_plans_select_own on public.learner_plans
  for select to authenticated using (learner_id = (select auth.uid()));
create policy learner_plans_insert_own on public.learner_plans
  for insert to authenticated with check (learner_id = (select auth.uid()));
create policy learner_plans_update_own on public.learner_plans
  for update to authenticated
  using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()));

create policy ai_usage_select_own on public.ai_usage
  for select to authenticated using (learner_id = (select auth.uid()));

create policy parent_invites_own on public.parent_invites
  for all to authenticated
  using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()));

create policy parent_links_select_participant on public.parent_links
  for select to authenticated
  using (parent_id = (select auth.uid()) or learner_id = (select auth.uid()));
create policy parent_links_delete_participant on public.parent_links
  for delete to authenticated
  using (parent_id = (select auth.uid()) or learner_id = (select auth.uid()));

create policy study_rooms_select_member on public.study_rooms
  for select to authenticated using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.study_room_members m
      where m.room_id = study_rooms.id and m.learner_id = (select auth.uid())
    )
  );
create policy study_rooms_insert_owner on public.study_rooms
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy study_rooms_update_owner on public.study_rooms
  for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy study_rooms_delete_owner on public.study_rooms
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy study_room_members_select_member on public.study_room_members
  for select to authenticated using (
    learner_id = (select auth.uid())
    or exists (
      select 1 from public.study_room_members m
      where m.room_id = study_room_members.room_id and m.learner_id = (select auth.uid())
    )
  );
create policy study_room_members_insert_self on public.study_room_members
  for insert to authenticated with check (learner_id = (select auth.uid()));
create policy study_room_members_update_self on public.study_room_members
  for update to authenticated
  using (learner_id = (select auth.uid()))
  with check (learner_id = (select auth.uid()));
create policy study_room_members_delete_self_or_owner on public.study_room_members
  for delete to authenticated using (
    learner_id = (select auth.uid())
    or exists (
      select 1 from public.study_rooms r
      where r.id = study_room_members.room_id and r.owner_id = (select auth.uid())
    )
  );

create policy study_room_messages_select_member on public.study_room_messages
  for select to authenticated using (
    not hidden
    and exists (
      select 1 from public.study_room_members m
      where m.room_id = study_room_messages.room_id and m.learner_id = (select auth.uid())
    )
  );
create policy study_room_messages_insert_member on public.study_room_messages
  for insert to authenticated with check (
    learner_id = (select auth.uid())
    and exists (
      select 1 from public.study_room_members m
      where m.room_id = study_room_messages.room_id and m.learner_id = (select auth.uid())
    )
  );

create policy issued_certificates_select_own_or_parent on public.issued_certificates
  for select to authenticated using (
    learner_id = (select auth.uid())
    or exists (
      select 1 from public.parent_links pl
      where pl.parent_id = (select auth.uid()) and pl.learner_id = issued_certificates.learner_id
    )
  );

-- 4. Optimize existing RLS policies: wrap auth.uid() in (select auth.uid())
--    and eliminate overlapping permissive SELECT policies.
drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists chat_groups_member_read on public.chat_groups;
create policy chat_groups_member_read on public.chat_groups
  for select to authenticated using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.chat_group_members m
      where m.group_id = chat_groups.id and m.learner_id = (select auth.uid())
    )
  );

drop policy if exists chat_group_members_read on public.chat_group_members;
create policy chat_group_members_read on public.chat_group_members
  for select to authenticated using (
    learner_id = (select auth.uid())
    or exists (
      select 1 from public.chat_group_members m
      where m.group_id = chat_group_members.group_id and m.learner_id = (select auth.uid())
    )
  );

drop policy if exists chat_dms_member_read on public.chat_dms;
create policy chat_dms_member_read on public.chat_dms
  for select to authenticated using (learner_a = (select auth.uid()) or learner_b = (select auth.uid()));

drop policy if exists chat_messages_read on public.chat_messages;
drop policy if exists chat_messages_insert_own on public.chat_messages;
create policy chat_messages_read on public.chat_messages
  for select to authenticated using (
    channel in ('general', 'grade12', 'skills', 'markets')
    or exists (
      select 1 from public.chat_groups g
      join public.chat_group_members m on m.group_id = g.id
      where g.id::text = chat_messages.channel and m.learner_id = (select auth.uid())
    )
    or exists (
      select 1 from public.chat_dms d
      where d.id::text = chat_messages.channel
        and (d.learner_a = (select auth.uid()) or d.learner_b = (select auth.uid()))
    )
    or learner_id = (select auth.uid())
  );
create policy chat_messages_insert_own on public.chat_messages
  for insert to authenticated with check (learner_id = (select auth.uid()));

drop policy if exists chat_reactions_own on public.chat_reactions;
create policy chat_reactions_insert_own on public.chat_reactions
  for insert to authenticated with check (learner_id = (select auth.uid()));
create policy chat_reactions_update_own on public.chat_reactions
  for update to authenticated using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
create policy chat_reactions_delete_own on public.chat_reactions
  for delete to authenticated using (learner_id = (select auth.uid()));

drop policy if exists chat_pins_insert on public.chat_pins;
create policy chat_pins_insert on public.chat_pins
  for insert to authenticated with check (pinned_by = (select auth.uid()));

drop policy if exists chat_attachments_insert_own on public.chat_attachments;
create policy chat_attachments_insert_own on public.chat_attachments
  for insert to authenticated with check (learner_id = (select auth.uid()));

drop policy if exists market_follows_own on public.market_follows;
create policy market_follows_own on public.market_follows
  for all to authenticated using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));

drop policy if exists social_actions_own on public.social_actions;
create policy social_actions_insert_own on public.social_actions
  for insert to authenticated with check (learner_id = (select auth.uid()));
create policy social_actions_update_own on public.social_actions
  for update to authenticated using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
create policy social_actions_delete_own on public.social_actions
  for delete to authenticated using (learner_id = (select auth.uid()));

drop policy if exists tutor_conversations_own on public.tutor_conversations;
create policy tutor_conversations_own on public.tutor_conversations
  for all to authenticated using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));

drop policy if exists tutor_messages_own on public.tutor_messages;
create policy tutor_messages_own on public.tutor_messages
  for all to authenticated using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
