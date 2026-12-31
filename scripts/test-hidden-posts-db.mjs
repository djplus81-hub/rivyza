import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const a='10000000-0000-0000-0000-000000000001', b='10000000-0000-0000-0000-000000000002', c='10000000-0000-0000-0000-000000000003', p1='20000000-0000-0000-0000-000000000001', p2='20000000-0000-0000-0000-000000000002', p3='20000000-0000-0000-0000-000000000003';
test('account hides exact post, secure restore preview, no other-viewer access',async()=>{
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;
 create table profiles(id uuid primary key);create table posts(id uuid primary key,user_id uuid,visibility text,media_type text,caption text,created_at timestamptz default now());
 create table rivyza_user_blocks(blocker_id uuid,blocked_id uuid);create table rivyza_account_preferences(user_id uuid,is_private boolean);create table follows(follower_id uuid,following_id uuid);
 grant select on posts to authenticated;
 alter table posts enable row level security;create policy rls on posts for select to authenticated using (visibility='public' or user_id=auth.uid());
 insert into auth.users values ('${a}'),('${b}'),('${c}');insert into profiles values ('${a}'),('${b}'),('${c}');
 insert into posts(id,user_id,visibility,media_type,caption) values ('${p1}','${b}','public','video','#music'),('${p2}','${b}','public','video','#music'),('${p3}','${c}','private','video','#music');
 `);
 await db.exec(readFileSync(new URL('../supabase/RIVYZA_DISCOVERY.sql',import.meta.url),'utf8'));
 const migration=readFileSync(new URL('../supabase/RIVYZA_HIDDEN_POSTS.sql',import.meta.url),'utf8');
 await db.exec(migration);await db.exec(migration);
 async function as(user){await db.exec(`reset role;set role authenticated;select set_config('request.jwt.claim.sub','${user}',false)`);}
 async function ids(mode){return (await db.query(`select id from rivyza_discovery_posts('${mode}','music') order by id`)).rows.map(x=>x.id);}
 await as(a);
 assert.deepEqual(await ids('feed'),[p1,p2]);
 await db.exec(`insert into rivyza_hidden_posts(viewer_id,post_id) values ('${a}','${p1}') on conflict do nothing;`);
 assert.deepEqual(await ids('feed'),[p2]); assert.deepEqual(await ids('video'),[p2]);assert.deepEqual(await ids('tag'),[p2]);assert.deepEqual(await ids('trends'),[p2]);assert.deepEqual(await ids('hidden'),[p1]);
 await assert.rejects(db.exec(`insert into rivyza_hidden_posts(viewer_id,post_id) values ('${c}','${p2}')`),/row-level security/);
 await as(c); assert.deepEqual(await ids('feed'),[p1,p2]);assert.deepEqual(await ids('hidden'),[]);assert.equal((await db.query("select * from rivyza_hidden_posts")).rows.length,0);
 await db.exec(`delete from rivyza_hidden_posts where viewer_id='${a}' and post_id='${p1}';`);
 await as(a);assert.deepEqual(await ids('hidden'),[p1]);
 await db.exec(`reset role;insert into rivyza_user_blocks values ('${b}','${a}');`);await as(a);assert.deepEqual(await ids('hidden'),[]);assert.deepEqual(await ids('feed'),[]);
 assert.equal((await db.query("select * from rivyza_hidden_posts")).rows.length,1);
 await db.exec(`delete from rivyza_hidden_posts where viewer_id='${a}' and post_id='${p1}'`);await db.exec(`reset role;delete from rivyza_user_blocks;insert into rivyza_account_preferences values ('${b}',true);`);await as(a);assert.deepEqual(await ids('feed'),[]);assert.deepEqual(await ids('hidden'),[]);
 await db.exec(`reset role;insert into follows values ('${a}','${b}'),('${b}','${a}');`);await as(a);assert.deepEqual(await ids('feed'),[p1,p2]);
 await db.exec("reset role;set role anon");
 await assert.rejects(db.query("select * from rivyza_hidden_posts"),/permission denied/);await assert.rejects(db.query("select * from rivyza_discovery_posts('hidden')"),/permission denied/);
 await db.close();
});
