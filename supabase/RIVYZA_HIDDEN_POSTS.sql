-- Exact-post hides, account-private. Apply before frontend update.
begin;
create table if not exists public.rivyza_hidden_posts (
  viewer_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null,
  hidden_at timestamptz not null default now(),
  primary key (viewer_id, post_id)
);
-- No post FK: avoid disclosing whether an arbitrary private post ID exists.
create index if not exists rivyza_hidden_posts_list_idx on public.rivyza_hidden_posts(viewer_id,hidden_at desc,post_id);
alter table public.rivyza_hidden_posts enable row level security;
revoke all on public.rivyza_hidden_posts from public, anon, authenticated;
grant select,insert,delete on public.rivyza_hidden_posts to authenticated;
drop policy if exists rivyza_hidden_posts_read on public.rivyza_hidden_posts;
create policy rivyza_hidden_posts_read on public.rivyza_hidden_posts for select to authenticated using ((select auth.uid())=viewer_id);
drop policy if exists rivyza_hidden_posts_hide on public.rivyza_hidden_posts;
create policy rivyza_hidden_posts_hide on public.rivyza_hidden_posts for insert to authenticated with check ((select auth.uid())=viewer_id);
drop policy if exists rivyza_hidden_posts_restore on public.rivyza_hidden_posts;
create policy rivyza_hidden_posts_restore on public.rivyza_hidden_posts for delete to authenticated using ((select auth.uid())=viewer_id);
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
    and (case when p_mode='hidden' then exists (select 1 from public.rivyza_hidden_posts h where h.viewer_id=auth.uid() and h.post_id=p.id) else not exists (select 1 from public.rivyza_hidden_posts h where h.viewer_id=auth.uid() and h.post_id=p.id) end)
    and case p_mode
      when 'hidden' then true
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
