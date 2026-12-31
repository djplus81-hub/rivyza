-- Free fan clubs and opt-in linked reaction posts. No accounting, payments, or notifications.
begin;

create schema if not exists rivyza_community_private;
revoke all on schema rivyza_community_private from public, anon;
grant usage on schema rivyza_community_private to authenticated;

-- This private helper is SECURITY DEFINER ONLY to read existing owner-only
-- blocks/preferences. It may evaluate only the authenticated viewer's own relationship.
create or replace function rivyza_community_private.can_access_creator(p_creator uuid)
returns boolean language sql stable security definer set search_path=''
as $$
  select auth.uid() is not null and p_creator is not null and (
    p_creator = auth.uid() or (
      exists(select 1 from public.profiles p where p.id=p_creator)
      and not exists(select 1 from public.rivyza_account_preferences a
                     where a.user_id=p_creator and a.is_private)
      and not exists(select 1 from public.rivyza_user_blocks b
        where (b.blocker_id=auth.uid() and b.blocked_id=p_creator)
           or (b.blocker_id=p_creator and b.blocked_id=auth.uid()))
    )
  );
$$;
revoke all on function rivyza_community_private.can_access_creator(uuid) from public, anon;
grant execute on function rivyza_community_private.can_access_creator(uuid) to authenticated;

create table if not exists public.rivyza_fan_clubs (
  creator_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.rivyza_fan_memberships (
  creator_id uuid not null references public.rivyza_fan_clubs(creator_id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(creator_id,member_id),
  constraint rv_no_self_fan check (creator_id<>member_id)
);
create index if not exists rv_fan_memberships_member on public.rivyza_fan_memberships(member_id);

alter table public.rivyza_fan_clubs enable row level security;
alter table public.rivyza_fan_memberships enable row level security;
revoke all on public.rivyza_fan_clubs,public.rivyza_fan_memberships from anon,authenticated;
grant select,insert,delete on public.rivyza_fan_clubs,public.rivyza_fan_memberships to authenticated;
drop policy if exists rv_club_select on public.rivyza_fan_clubs;
create policy rv_club_select on public.rivyza_fan_clubs for select to authenticated
  using (rivyza_community_private.can_access_creator(creator_id));
drop policy if exists rv_club_insert on public.rivyza_fan_clubs;
create policy rv_club_insert on public.rivyza_fan_clubs for insert to authenticated
  with check (creator_id=(select auth.uid()) and not exists(
    select 1 from public.rivyza_account_preferences a where a.user_id=creator_id and a.is_private));
drop policy if exists rv_club_delete on public.rivyza_fan_clubs;
create policy rv_club_delete on public.rivyza_fan_clubs for delete to authenticated
  using (creator_id=(select auth.uid()));
drop policy if exists rv_membership_select on public.rivyza_fan_memberships;
create policy rv_membership_select on public.rivyza_fan_memberships for select to authenticated
  using (member_id=(select auth.uid()) or creator_id=(select auth.uid()));
drop policy if exists rv_membership_insert on public.rivyza_fan_memberships;
create policy rv_membership_insert on public.rivyza_fan_memberships for insert to authenticated
  with check (member_id=(select auth.uid()) and member_id<>creator_id
    and rivyza_community_private.can_access_creator(creator_id)
    and exists(select 1 from public.rivyza_fan_clubs c
               where c.creator_id=rivyza_fan_memberships.creator_id));
drop policy if exists rv_membership_delete on public.rivyza_fan_memberships;
create policy rv_membership_delete on public.rivyza_fan_memberships for delete to authenticated
  using (member_id=(select auth.uid()) or creator_id=(select auth.uid()));

-- A reaction references an original video; it never embeds/fetches a copy of its media.
alter table public.posts add column if not exists allow_reactions boolean not null default false;
alter table public.posts add column if not exists reaction_source_id uuid references public.posts(id) on delete set null;
create index if not exists rv_posts_reaction_source on public.posts(reaction_source_id) where reaction_source_id is not null;

create or replace function rivyza_community_private.can_react(p_source uuid)
returns boolean language sql stable security definer set search_path=''
as $$
  select auth.uid() is not null and exists (
    select 1 from public.posts p
    where p.id=p_source and p.visibility='public' and p.media_type='video'
    and p.allow_reactions and p.user_id<>auth.uid() and p.reaction_source_id is null
    and rivyza_community_private.can_access_creator(p.user_id)
  );
$$;
revoke all on function rivyza_community_private.can_react(uuid) from public,anon;
grant execute on function rivyza_community_private.can_react(uuid) to authenticated;
create or replace function public.rivyza_can_react(p_source uuid)
returns boolean language sql stable security invoker set search_path=''
as $$ select rivyza_community_private.can_react(p_source); $$;
revoke all on function public.rivyza_can_react(uuid) from public,anon;
grant execute on function public.rivyza_can_react(uuid) to authenticated;

-- Enforced even if the client bypasses the UI and writes through PostgREST.
create or replace function rivyza_community_private.validate_post_reaction()
returns trigger language plpgsql security invoker set search_path=''
as $$
begin
  if new.allow_reactions and (new.visibility<>'public' or new.media_type<>'video' or new.reaction_source_id is not null) then
    new.allow_reactions:=false;
  end if;
  if new.reaction_source_id is not null then
    -- An already-linked response may edit its caption without re-authorizing.
    if TG_OP='UPDATE' and new.reaction_source_id=old.reaction_source_id
       and new.user_id=old.user_id and new.media_type=old.media_type then
      return new;
    end if;
    if new.user_id is distinct from auth.uid() or new.media_type<>'video'
       or new.reaction_source_id=new.id
       or not rivyza_community_private.can_react(new.reaction_source_id) then
      raise exception 'Original video does not permit this reaction' using errcode='42501';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function rivyza_community_private.validate_post_reaction() from public,anon;
drop trigger if exists rv_validate_post_reaction on public.posts;
create trigger rv_validate_post_reaction before insert or update of reaction_source_id, allow_reactions, media_type, visibility,user_id on public.posts
for each row execute function rivyza_community_private.validate_post_reaction();

-- Validate the original every time a viewer opens the reference, including after
-- opt-out, account privacy changes, deleted originals, or a block in either direction.
-- No raw private data is returned, and caller must be allowed to view reaction itself.
create or replace function rivyza_community_private.reaction_source(p_reaction uuid)
returns uuid language sql stable security definer set search_path=''
as $$
  select s.id from public.posts r join public.posts s on s.id=r.reaction_source_id
  where auth.uid() is not null and r.id=p_reaction
    and (r.visibility='public' or r.user_id=auth.uid())
    and rivyza_community_private.can_access_creator(r.user_id)
    and s.visibility='public' and s.media_type='video' and s.allow_reactions
    and s.reaction_source_id is null
    and rivyza_community_private.can_access_creator(s.user_id)
    and not exists(select 1 from public.rivyza_user_blocks b
        where (b.blocker_id=r.user_id and b.blocked_id=s.user_id)
           or (b.blocker_id=s.user_id and b.blocked_id=r.user_id));
$$;
revoke all on function rivyza_community_private.reaction_source(uuid) from public,anon;
grant execute on function rivyza_community_private.reaction_source(uuid) to authenticated;
create or replace function public.rivyza_reaction_source(p_reaction uuid)
returns uuid language sql stable security invoker set search_path=''
as $$ select rivyza_community_private.reaction_source(p_reaction); $$;
revoke all on function public.rivyza_reaction_source(uuid) from public,anon;
grant execute on function public.rivyza_reaction_source(uuid) to authenticated;

-- Opt-out must not resurrect links if permission is enabled again; unlink responses
-- when the original goes private or owner disables reactions.  We intentionally do
-- not delete the response itself or its creator-owned media.
create or replace function rivyza_community_private.unlink_revoked_reactions()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
  if old.allow_reactions and (not new.allow_reactions or new.visibility<>'public'
      or new.media_type<>'video' or new.reaction_source_id is not null) then
    update public.posts set reaction_source_id=null where reaction_source_id=new.id;
  end if;
  return new;
end;
$$;
revoke all on function rivyza_community_private.unlink_revoked_reactions() from public,anon,authenticated;
drop trigger if exists rv_unlink_revoked_reactions on public.posts;
create trigger rv_unlink_revoked_reactions after update of allow_reactions,visibility,media_type,reaction_source_id on public.posts
for each row execute function rivyza_community_private.unlink_revoked_reactions();
-- Existing linked responses remain dynamically checked for access; no source is copied.

commit;
