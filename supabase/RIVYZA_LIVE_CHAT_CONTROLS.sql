-- RIVYZA LIVE room-level moderation controls. Standalone, transaction-safe migration.
-- No sanctions, financial data or user birthdates. Host may only control their own active LIVE.
begin;
create schema if not exists rivyza_chat_private;
revoke all on schema rivyza_chat_private from public, anon, authenticated;
create or replace function rivyza_chat_private.valid_phrases(p text[])
returns boolean language sql immutable set search_path='' as $$
  select p is not null and coalesce(cardinality(p),0) <= 30 and
    not exists(select 1 from unnest(p) v where v is null or char_length(btrim(v)) not between 2 and 60 or v<>btrim(v));
$$;

create table if not exists public.rivyza_live_chat_controls (
  room_id uuid primary key references public.rivyza_live_rooms(id) on delete cascade,
  slow_seconds smallint not null default 0 check (slow_seconds in (0,3,5,10,30)),
  blocked_phrases text[] not null default '{}' check (rivyza_chat_private.valid_phrases(blocked_phrases))
);
alter table public.rivyza_live_chat_controls enable row level security;
revoke all on public.rivyza_live_chat_controls from public, anon, authenticated;
-- Host can read, create and update controls; no viewer access to private filter list.
grant select, insert, update on public.rivyza_live_chat_controls to authenticated;
-- Needed for constraint invocation; schema stays non-exposed and function only validates its inputs.
grant usage on schema rivyza_chat_private to authenticated;
revoke all on function rivyza_chat_private.valid_phrases(text[]) from public, anon;
grant execute on function rivyza_chat_private.valid_phrases(text[]) to authenticated;
drop policy if exists chat_controls_select on public.rivyza_live_chat_controls;
drop policy if exists chat_controls_insert on public.rivyza_live_chat_controls;
drop policy if exists chat_controls_update on public.rivyza_live_chat_controls;
create policy chat_controls_select on public.rivyza_live_chat_controls for select to authenticated
using (exists(select 1 from public.rivyza_live_rooms r where r.id=room_id and r.host_id=(select auth.uid())));
create policy chat_controls_insert on public.rivyza_live_chat_controls for insert to authenticated
with check (exists(select 1 from public.rivyza_live_rooms r where r.id=room_id and r.host_id=(select auth.uid()) and r.status='live'));
create policy chat_controls_update on public.rivyza_live_chat_controls for update to authenticated
using (exists(select 1 from public.rivyza_live_rooms r where r.id=room_id and r.host_id=(select auth.uid()) and r.status='live'))
with check (exists(select 1 from public.rivyza_live_rooms r where r.id=room_id and r.host_id=(select auth.uid()) and r.status='live'));

-- Accent-insensitive literal matching; not language understanding or a global ban.
create or replace function rivyza_chat_private.fold_text(value text)
returns text language sql immutable strict set search_path='' as $$
  select translate(lower(value),'áéíóúüñàèìòùâêîôûäëïöç','aeiouunaeiouaeiouaeioc')
$$;
revoke all on function rivyza_chat_private.fold_text(text) from public, anon, authenticated;

-- This function MUST examine private room controls and host block list; hence narrow
-- SECURITY DEFINER only inside non-exposed schema, invoked by trigger, never as RPC.
-- auth.uid identity and room ownership protections are explicit; fixed search path.
create or replace function rivyza_chat_private.enforce_live_chat()
returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid; room_status text; slow smallint; phrases text[]; latest timestamptz; phrase text;
begin
  if auth.uid() is null or auth.uid() <> new.author_id then
    raise exception using errcode='42501', message='RIVYZA_CHAT_AUTH';
  end if;
  -- Legacy column is text; reject invalid UUIDs with understandable reason.
  if new.room_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception using errcode='P0001', message='RIVYZA_CHAT_ROOM_CLOSED';
  end if;
  new.room_id := (new.room_id::uuid)::text;
  select r.host_id,r.status into owner_id,room_status from public.rivyza_live_rooms r where r.id=new.room_id::uuid;
  if not found or room_status <> 'live' then
    raise exception using errcode='P0001', message='RIVYZA_CHAT_ROOM_CLOSED';
  end if;
  if exists(select 1 from public.rivyza_live_blocks b where b.host_id=owner_id and b.user_id=new.author_id) then
    raise exception using errcode='P0001', message='RIVYZA_CHAT_BLOCKED';
  end if;
  -- Server timestamps never trust caller clocks. Only host may create system events.
  new.created_at := clock_timestamp();
  if new.kind='event' then
    if new.author_id<>owner_id then
      raise exception using errcode='42501', message='RIVYZA_CHAT_AUTH';
    end if;
    return new;
  end if;
  if new.kind<>'message' or char_length(btrim(new.body)) not between 1 and 300 then
    raise exception using errcode='P0001', message='RIVYZA_CHAT_INVALID';
  end if;
  if new.author_id=owner_id then return new; end if;
  select c.slow_seconds,c.blocked_phrases into slow,phrases from public.rivyza_live_chat_controls c where c.room_id=new.room_id::uuid;
  if not found then return new; end if;
  foreach phrase in array phrases loop
    if strpos(rivyza_chat_private.fold_text(new.body),rivyza_chat_private.fold_text(phrase))>0 then
      raise exception using errcode='P0001', message='RIVYZA_CHAT_FILTER';
    end if;
  end loop;
  if slow>0 then
    -- Serialize concurrent posts from the same author in the same room.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.room_id||':'||new.author_id::text,0));
    new.created_at := clock_timestamp();
    select max(m.created_at) into latest from public.rivyza_live_chat m
      where m.room_id=new.room_id and m.author_id=new.author_id and m.kind='message';
    if latest is not null and new.created_at < latest + make_interval(secs=>slow) then
      raise exception using errcode='P0001', message='RIVYZA_CHAT_SLOW_MODE', detail=slow::text;
    end if;
  end if;
  return new;
end $$;
revoke all on function rivyza_chat_private.enforce_live_chat() from public, anon, authenticated;
create index if not exists rivyza_live_chat_moderation_author_idx on public.rivyza_live_chat(room_id,author_id,created_at desc) where kind='message';
drop trigger if exists rivyza_live_chat_moderation on public.rivyza_live_chat;
create trigger rivyza_live_chat_moderation before insert on public.rivyza_live_chat for each row execute function rivyza_chat_private.enforce_live_chat();
commit;
