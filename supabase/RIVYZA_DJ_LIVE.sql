-- An optional category only for new LIVE sessions; existing sessions stay normal.
begin;
alter table public.rivyza_live_rooms add column if not exists category text not null default 'normal';
alter table public.rivyza_live_rooms add constraint rv_live_category_check check (category in ('normal','dj'));
create index if not exists rv_dj_live_active_idx on public.rivyza_live_rooms(category,created_at desc) where status='live';

-- Only the authenticated server's service role can call this. The server
-- obtains p_viewer exclusively from the verified bearer token. Never expose
-- individual private preferences, blocked identities, or voter identities.
create or replace function public.rivyza_ranked_active_rooms(p_viewer uuid,p_limit integer default 100)
returns table(id uuid,host_id uuid,title text,created_at timestamptz,category text,tap_taps bigint)
language sql stable security invoker set search_path='' as $$
 select r.id,r.host_id,r.title::text,r.created_at,r.category,coalesce(l.likes_count,0)::bigint
 from public.rivyza_live_rooms r
 left join public.rivyza_live_like_totals l on l.room_id=r.id
 where p_viewer is not null and r.status='live'
 and not exists(select 1 from public.rivyza_live_blocks b where b.host_id=r.host_id and b.user_id=p_viewer)
 and not exists(select 1 from public.rivyza_user_blocks b where (b.blocker_id=r.host_id and b.blocked_id=p_viewer) or (b.blocker_id=p_viewer and b.blocked_id=r.host_id))
 and (r.host_id=p_viewer
 or not exists(select 1 from public.rivyza_account_preferences p where p.user_id=r.host_id and p.is_private)
 or (exists(select 1 from public.follows f where f.follower_id=p_viewer and f.following_id=r.host_id)
 and exists(select 1 from public.follows f where f.follower_id=r.host_id and f.following_id=p_viewer)))
 order by coalesce(l.likes_count,0) desc,r.created_at desc,r.id
 limit greatest(1,least(coalesce(p_limit,100),200))
$$;
revoke all on function public.rivyza_ranked_active_rooms(uuid,integer) from public,anon,authenticated;
grant execute on function public.rivyza_ranked_active_rooms(uuid,integer) to service_role;
commit;
