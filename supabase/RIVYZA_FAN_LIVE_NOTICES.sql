-- Fan and bell LIVE alerts: free, recipient-only, deduplicated per real room.
-- No notification is emitted just by creating a room; the trusted LIVE API calls
-- this after verifying the authenticated host is connected in LiveKit.
alter table public.rivyza_fan_memberships add column if not exists notify_live boolean not null default true;
drop policy if exists rv_membership_update_live_preference on public.rivyza_fan_memberships;
create policy rv_membership_update_live_preference on public.rivyza_fan_memberships
 for update to authenticated
 using (member_id = (select auth.uid()))
 with check (member_id = (select auth.uid()));
-- Existing authenticated access was select/insert/delete; add only this column.
grant update (notify_live) on public.rivyza_fan_memberships to authenticated;

create table if not exists public.rivyza_live_start_notices (
 id uuid primary key default gen_random_uuid(),
 recipient_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid not null references auth.users(id) on delete cascade,
 live_room_id uuid not null references public.rivyza_live_rooms(id) on delete cascade,
 created_at timestamptz not null default now(),
 read_at timestamptz,
 constraint rv_live_notice_no_self check (recipient_id <> actor_id),
 constraint rv_live_notice_once unique (recipient_id, live_room_id)
);
create index if not exists rv_live_notice_recipient_date on public.rivyza_live_start_notices(recipient_id, created_at desc);
alter table public.rivyza_live_start_notices enable row level security;
revoke all on public.rivyza_live_start_notices from public, anon, authenticated;
grant select on public.rivyza_live_start_notices to authenticated;
grant update (read_at) on public.rivyza_live_start_notices to authenticated;
grant all on public.rivyza_live_start_notices to service_role;
drop policy if exists rv_live_notice_read on public.rivyza_live_start_notices;
create policy rv_live_notice_read on public.rivyza_live_start_notices for select to authenticated
 using (recipient_id = (select auth.uid()));
drop policy if exists rv_live_notice_mark_read on public.rivyza_live_start_notices;
create policy rv_live_notice_mark_read on public.rivyza_live_start_notices for update to authenticated
 using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));

create table if not exists public.rivyza_live_start_announced (
 live_room_id uuid primary key references public.rivyza_live_rooms(id) on delete cascade,
 announced_at timestamptz not null default now()
);
alter table public.rivyza_live_start_announced enable row level security;
revoke all on public.rivyza_live_start_announced from public, anon, authenticated;
grant all on public.rivyza_live_start_announced to service_role;
create index if not exists rv_live_alert_creator on public.rivyza_live_alerts(creator_id, subscriber_id);

create or replace function public.rivyza_announce_live_start(p_room_id uuid,p_host_id uuid)
returns integer language plpgsql security invoker set search_path='' as $$
declare
 claimed uuid;
 delivered integer;
begin
 -- Prevent announcement for a fake, ended, or someone else's LIVE. Lock the
 -- live-room row so stop cannot race inserting an announcement.
 perform 1 from public.rivyza_live_rooms r
 where r.id=p_room_id and r.host_id=p_host_id and r.status='live' for share;
 if not found then return 0; end if;
 insert into public.rivyza_live_start_announced(live_room_id)
 values(p_room_id) on conflict do nothing returning live_room_id into claimed;
 if claimed is null then return 0;end if;
 -- Fan memberships and standalone bell subscriptions are independent opt-ins.
 -- UNION deduplicates people who elected both. A private creator can only
 -- notify mutual followers. Honor both directions of blocks and LIVE blocks.
 insert into public.rivyza_live_start_notices(recipient_id,actor_id,live_room_id)
 select targets.recipient_id,p_host_id,p_room_id
 from (
  select m.member_id as recipient_id from public.rivyza_fan_memberships m
  where m.creator_id=p_host_id and m.notify_live
  union
  select a.subscriber_id as recipient_id from public.rivyza_live_alerts a
  where a.creator_id=p_host_id
 ) targets
 where targets.recipient_id<>p_host_id
 and not exists (select 1 from public.rivyza_user_blocks b
  where (b.blocker_id=p_host_id and b.blocked_id=targets.recipient_id)
     or (b.blocked_id=p_host_id and b.blocker_id=targets.recipient_id))
 and not exists (select 1 from public.rivyza_live_blocks b where b.host_id=p_host_id and b.user_id=targets.recipient_id)
 and (
  not exists(select 1 from public.rivyza_account_preferences p where p.user_id=p_host_id and p.is_private)
  or (exists(select 1 from public.follows f where f.follower_id=targets.recipient_id and f.following_id=p_host_id)
      and exists(select 1 from public.follows f where f.follower_id=p_host_id and f.following_id=targets.recipient_id))
 )
 on conflict (recipient_id,live_room_id) do nothing;
 get diagnostics delivered=row_count;
 return delivered;
end; $$;
revoke all on function public.rivyza_announce_live_start(uuid,uuid) from public, anon, authenticated;
grant execute on function public.rivyza_announce_live_start(uuid,uuid) to service_role;
