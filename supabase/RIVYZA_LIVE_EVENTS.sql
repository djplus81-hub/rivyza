-- LIVE events & reminders (separate from live rooms and test gifts).
-- Additive migration. No cron is enabled and no notifications are sent by this SQL.
begin;
create schema if not exists rivyza_event_private;
revoke all on schema rivyza_event_private from public, anon;
grant usage on schema rivyza_event_private to authenticated, service_role;

-- Account preferences and reverse blocks are protected by owner-only RLS.
-- This narrow helper reveals visibility for the authenticated caller only; no
-- preferences/blocked-account rows or arbitrary viewer identity are returned.
create or replace function rivyza_event_private.live_event_visible(p_host uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select (select auth.uid()) is not null
   and coalesce((select auth.jwt())->>'is_anonymous', 'false') <> 'true'
   and (
     p_host = (select auth.uid())
     or (
       not exists (
         select 1 from public.rivyza_user_blocks b
         where (b.blocker_id=p_host and b.blocked_id=(select auth.uid()))
            or (b.blocked_id=p_host and b.blocker_id=(select auth.uid()))
       )
       and (
         not exists (
           select 1 from public.rivyza_account_preferences p
           where p.user_id=p_host and p.is_private=true
         )
         -- Private profiles are visible only to mutual connections. A one-way
         -- follow can be created without the account owner's approval today.
         or (
           exists(select 1 from public.follows f where f.follower_id=(select auth.uid()) and f.following_id=p_host)
           and exists(select 1 from public.follows f where f.follower_id=p_host and f.following_id=(select auth.uid()))
         )
       )
     )
   )
$$;
revoke all on function rivyza_event_private.live_event_visible(uuid) from public, anon;
grant execute on function rivyza_event_private.live_event_visible(uuid) to authenticated;

create table if not exists public.rivyza_live_events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description)<=500),
  starts_at timestamptz not null,
  status text not null default 'scheduled' check (status in ('scheduled','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists rivyza_live_events_upcoming
  on public.rivyza_live_events(starts_at) where status='scheduled';
create index if not exists rivyza_live_events_host_recent on public.rivyza_live_events(host_id,starts_at desc);
create unique index if not exists rivyza_live_events_no_same_time
  on public.rivyza_live_events(host_id,starts_at) where status='scheduled';
alter table public.rivyza_live_events enable row level security;
revoke all on public.rivyza_live_events from public, anon, authenticated;
grant select on public.rivyza_live_events to authenticated;
grant insert(host_id,title,description,starts_at), update(status) on public.rivyza_live_events to authenticated;
grant select, insert, update, delete on public.rivyza_live_events to service_role;
drop policy if exists rv_live_event_view on public.rivyza_live_events;
create policy rv_live_event_view on public.rivyza_live_events for select to authenticated
using (rivyza_event_private.live_event_visible(host_id) and
       (host_id=(select auth.uid()) or (status='scheduled' and starts_at>now()-interval '1 hour')));
drop policy if exists rv_live_event_create on public.rivyza_live_events;
create policy rv_live_event_create on public.rivyza_live_events for insert to authenticated
with check (
  host_id=(select auth.uid()) and rivyza_event_private.live_event_visible(host_id)
  and status='scheduled'
  and starts_at>=now()+interval '5 minutes'
  and starts_at<=now()+interval '180 days'
);
drop policy if exists rv_live_event_cancel on public.rivyza_live_events;
create policy rv_live_event_cancel on public.rivyza_live_events for update to authenticated
using (host_id=(select auth.uid()) and status='scheduled' and starts_at>now())
with check (host_id=(select auth.uid()) and status='cancelled');

create table if not exists public.rivyza_live_event_registrations (
  event_id uuid not null references public.rivyza_live_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  reminder_requested boolean not null default false,
  reminder_claimed_at timestamptz,
  primary key(event_id,user_id)
);
create index if not exists rivyza_event_registration_owner
  on public.rivyza_live_event_registrations(user_id, event_id);
create index if not exists rivyza_live_event_reminder_pending
  on public.rivyza_live_event_registrations(event_id) where reminder_requested and reminder_claimed_at is null;
alter table public.rivyza_live_event_registrations enable row level security;
revoke all on public.rivyza_live_event_registrations from public, anon, authenticated;
grant select(event_id,user_id,created_at,reminder_requested) on public.rivyza_live_event_registrations to authenticated;
grant insert(event_id,user_id,reminder_requested), delete on public.rivyza_live_event_registrations to authenticated;
grant select, insert, update, delete on public.rivyza_live_event_registrations to service_role;
drop policy if exists rv_event_registration_read on public.rivyza_live_event_registrations;
create policy rv_event_registration_read on public.rivyza_live_event_registrations for select to authenticated
using (user_id=(select auth.uid()));
drop policy if exists rv_event_registration_create on public.rivyza_live_event_registrations;
create policy rv_event_registration_create on public.rivyza_live_event_registrations for insert to authenticated
with check (
  user_id=(select auth.uid()) and coalesce((select auth.jwt())->>'is_anonymous','false') <> 'true'
  and exists (
    select 1 from public.rivyza_live_events e
    where e.id=event_id and e.host_id<>(select auth.uid())
      and e.status='scheduled' and e.starts_at>now()
      and rivyza_event_private.live_event_visible(e.host_id)
  )
);
drop policy if exists rv_event_registration_delete on public.rivyza_live_event_registrations;
create policy rv_event_registration_delete on public.rivyza_live_event_registrations for delete to authenticated
using (user_id=(select auth.uid()));

-- Durable claim record stays even if a viewer cancels and registers again.
create table if not exists rivyza_event_private.reminder_delivery (
  event_id uuid not null references public.rivyza_live_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key(event_id,user_id)
);
alter table rivyza_event_private.reminder_delivery enable row level security;
revoke all on rivyza_event_private.reminder_delivery from public,anon,authenticated;
grant select,insert on rivyza_event_private.reminder_delivery to service_role;

-- Service-role-only, one claim per event/account, with privacy recheck.
-- A crash after a claim can lose an optional push; never replay it automatically.
create or replace function public.rivyza_claim_live_event_reminders(p_limit integer default 25)
returns table(event_id uuid,user_id uuid,title text,starts_at timestamptz)
language sql volatile security invoker
set search_path = ''
as $$
 with due as (
   select r.event_id, r.user_id
   from public.rivyza_live_event_registrations r
   join public.rivyza_live_events e on e.id=r.event_id
   where r.reminder_requested and r.reminder_claimed_at is null
     and not exists(select 1 from rivyza_event_private.reminder_delivery d where d.event_id=r.event_id and d.user_id=r.user_id)
     and e.status='scheduled' and e.starts_at between now() and now()+interval '15 minutes'
     and not exists (
       select 1 from public.rivyza_user_blocks b
       where (b.blocker_id=e.host_id and b.blocked_id=r.user_id)
          or (b.blocked_id=e.host_id and b.blocker_id=r.user_id)
     )
     and (
       not exists(select 1 from public.rivyza_account_preferences p where p.user_id=e.host_id and p.is_private)
       or (
         exists(select 1 from public.follows f where f.follower_id=r.user_id and f.following_id=e.host_id)
         and exists(select 1 from public.follows f where f.follower_id=e.host_id and f.following_id=r.user_id)
       )
     )
     and exists(select 1 from public.rivyza_push_subscriptions ps where ps.user_id=r.user_id)
   order by e.starts_at,r.event_id,r.user_id
   limit greatest(1,least(coalesce(p_limit,25),50))
   for update of r skip locked
 ), claimed as (
   update public.rivyza_live_event_registrations r set reminder_claimed_at=now()
   from due d where r.event_id=d.event_id and r.user_id=d.user_id
   returning r.event_id,r.user_id
 ), dedup as (
   insert into rivyza_event_private.reminder_delivery(event_id,user_id)
   select c.event_id,c.user_id from claimed c
   on conflict (event_id,user_id) do nothing
   returning reminder_delivery.event_id,reminder_delivery.user_id
 )
 select d.event_id,d.user_id,e.title,e.starts_at
 from dedup d join public.rivyza_live_events e on e.id=d.event_id
$$;
revoke all on function public.rivyza_claim_live_event_reminders(integer) from public,anon,authenticated;
grant execute on function public.rivyza_claim_live_event_reminders(integer) to service_role;
commit;
