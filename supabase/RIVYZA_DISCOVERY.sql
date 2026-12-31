-- RIVYZA read-only discovery. Deploy as a reviewed migration before the frontend.
-- Existing posts/profiles policies are unchanged. This RPC returns only public
-- content visible to the current caller, including reverse blocks and private
-- accounts (self or mutual followers). No list of who blocked whom is exposed.
begin;
create schema if not exists rivyza_private;
revoke all on schema rivyza_private from public, anon;
grant usage on schema rivyza_private to authenticated;

create or replace function rivyza_private.discovery_can_see_author(p_author uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select auth.uid() is not null and p_author is not null and
    (p_author=auth.uid() or
      (
        not exists (
          select 1 from public.rivyza_user_blocks b
          where (b.blocker_id=auth.uid() and b.blocked_id=p_author)
             or (b.blocker_id=p_author and b.blocked_id=auth.uid())
        )
        and (
          not exists (
            select 1 from public.rivyza_account_preferences a
            where a.user_id=p_author and a.is_private=true
          )
          or (
            exists (select 1 from public.follows f where f.follower_id=auth.uid() and f.following_id=p_author)
            and exists (select 1 from public.follows f where f.follower_id=p_author and f.following_id=auth.uid())
          )
        )
      )
    );
$$;
revoke all on function rivyza_private.discovery_can_see_author(uuid) from public, anon;
grant execute on function rivyza_private.discovery_can_see_author(uuid) to authenticated;

create or replace function public.rivyza_discovery_posts(
  p_mode text, p_query text default '', p_offset integer default 0, p_limit integer default 20, p_author_ids uuid[] default null
)
returns setof public.posts
language sql stable security invoker
set search_path = ''
as $$
  select p.* from public.posts p
  where auth.uid() is not null
    and p.visibility='public'
    and rivyza_private.discovery_can_see_author(p.user_id)
    and (p_author_ids is null or p.user_id=any(p_author_ids))
    and case p_mode
      when 'feed' then true
      when 'video' then p.media_type='video' and length(coalesce(p_query,'')) between 2 and 100
        and strpos(lower(coalesce(p.caption,'')),lower(p_query))>0
      when 'tag' then length(coalesce(p_query,'')) between 1 and 48
        and strpos(lower(coalesce(p.caption,'')), '#'||lower(p_query))>0
      when 'trends' then p.created_at>=now()-interval '7 days'
      when 'post' then p.id::text=p_query
      else false
    end
  order by p.created_at desc,p.id desc
  offset greatest(0,least(coalesce(p_offset,0),1000))
  limit greatest(1,least(coalesce(p_limit,20),case when p_mode='trends' then 200 else 100 end));
$$;
revoke all on function public.rivyza_discovery_posts(text,text,integer,integer,uuid[]) from public, anon;
grant execute on function public.rivyza_discovery_posts(text,text,integer,integer,uuid[]) to authenticated;
commit;
