import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as warx from '../app/warxRoster.mjs';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',C='cccccccc-cccc-4ccc-8ccc-cccccccccccc',D='dddddddd-dddd-4ddd-8ddd-dddddddddddd',E='eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',F='ffffffff-ffff-4fff-8fff-ffffffffffff',VIEWER='99999999-9999-4999-8999-999999999999',OUT='88888888-8888-4888-8888-888888888888';
const RA='11111111-1111-4111-8111-111111111111',RB='22222222-2222-4222-8222-222222222222';
function makeFixture(){
 let now=Date.UTC(2027,0,1,17),sequence=0,lastGrant=null;
 class ClockDate extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
 const clock={get now(){return now},set now(v){now=v}};
 const tables={
  rivyza_live_rooms:[{id:RA,host_id:A,status:'live'},{id:RB,host_id:B,status:'live'}],
  rivyza_live_camera_requests:[{room_id:RA,user_id:C,status:'approved'},{room_id:RA,user_id:D,status:'approved'},{room_id:RB,user_id:E,status:'approved'},{room_id:RB,user_id:F,status:'approved'}],
  rivyza_account_preferences:[{user_id:A,is_private:false},{user_id:B,is_private:false}],
  rivyza_live_blocks:[],rivyza_user_blocks:[],rivyza_warx_battles:[],rivyza_live_test_gifts:[],rivyza_live_permanent_moderators:[],
  profiles:[A,B,C,D,E,F,VIEWER,OUT].map((id,i)=>({id,display_name:'Person '+i,avatar_url:null}))
 };
 const members={
  ['rivyza-'+RA]:[A,C,D,VIEWER].map(identity=>({identity,permission:{canPublish:identity!==VIEWER}})),
  ['rivyza-'+RB]:[B,E,F].map(identity=>({identity,permission:{canPublish:true}}))
 };
 const clone=x=>structuredClone(x);
 class Query{
  constructor(name){this.name=name;this.mode='select';this.conditions=[];this.orderKey=null;this.asc=true;this.limitN=null;this.rangeN=null}
  select(){return this}
  eq(k,v){this.conditions.push(x=>typeof x[k]==='object'?JSON.stringify(x[k])===v:x[k]===v);return this}
  in(k,vs){this.conditions.push(x=>vs.includes(x[k]));return this}
  overlaps(k,vs){this.conditions.push(x=>x[k]?.some(v=>vs.includes(v)));return this}
  contains(k,vs){this.conditions.push(x=>vs.every(v=>x[k]?.includes(v)));return this}
  gt(k,v){this.conditions.push(x=>x[k]>v);return this}
  gte(k,v){this.conditions.push(x=>x[k]>=v);return this}
  lt(k,v){this.conditions.push(x=>x[k]<v);return this}
  order(k,o={}){this.orderKey=k;this.asc=o.ascending!==false;return this}
  limit(n){this.limitN=n;return this}
  range(a,b){this.rangeN=[a,b+1];return this}
  insert(v){this.mode='insert';this.value=v;return this}
  update(v){this.mode='update';this.value=v;return this}
  run(){
   const t=tables[this.name];assert.ok(t,'Unexpected mocked table '+this.name);
   if(this.mode==='insert'){const rows=(Array.isArray(this.value)?this.value:[this.value]).map(x=>({...clone(x),created_at:x.created_at||new ClockDate().toISOString()}));t.push(...rows);return {data:clone(rows),error:null}}
   let rows=t.filter(x=>this.conditions.every(f=>f(x)));
   if(this.mode==='update'){rows.forEach(x=>Object.assign(x,clone(this.value)))}
   if(this.orderKey)rows.sort((a,b)=>a[this.orderKey]===b[this.orderKey]?0:(a[this.orderKey]<b[this.orderKey]?-1:1)*(this.asc?1:-1));
   if(this.limitN!==null)rows=rows.slice(0,this.limitN);if(this.rangeN)rows=rows.slice(...this.rangeN);
   return {data:clone(rows),error:null}
  }
  then(resolve,reject){return Promise.resolve().then(()=>this.run()).then(resolve,reject)}
  async maybeSingle(){const r=this.run();return {data:r.data[0]||null,error:null}}
  async single(){const r=this.run();return {data:r.data[0]||null,error:null}}
 }
 const db={from:n=>new Query(n)};
 const sdk={listParticipants:async n=>clone(members[n]||[])};
 const NextResponse={json:(body,{status})=>({body,status,json:async()=>body})};
 const crypto={randomUUID:()=> (sequence++===0?'0000000f':'00000002')+'-0000-4000-8000-000000000001'};
 class AccessToken{constructor(k,s,o){this.options=o}addGrant(g){lastGrant=g}async toJwt(){return 'test-token'}}
 let src=readFileSync(new URL('../app/api/live/route.js',import.meta.url),'utf8').replace(/^import[^\n]*\n/gm,'').replace(/^export /gm,'');
 const authStart=src.indexOf('async function authenticate(req)'),modStart=src.indexOf('async function isModerator(db,');
 assert.ok(authStart>=0&&modStart>authStart);
 src=src.slice(0,authStart)+"async function authenticate(req){return req.__uid?{user:{id:req.__uid}}:null}\nfunction adminClient(){return fakeDb}\n"+src.slice(modStart);
 const roomStart=src.indexOf('function roomService()'),participantStart=src.indexOf('async function liveParticipant(');
 assert.ok(roomStart>=0&&participantStart>roomStart);
 src=src.slice(0,roomStart)+"function roomService(){return fakeRoomService}\n"+src.slice(participantStart);
 const deps={...warx,NextResponse,crypto,Date:ClockDate,AccessToken,extendedGiftAction:()=>null,canAuthorizeMusicPilot:()=>false,process:{env:{RIVYZA_LIVE_BETA_ENABLED:'true',LIVEKIT_API_KEY:'fake',LIVEKIT_API_SECRET:'fake',LIVEKIT_URL:'wss://example.invalid'}},fakeDb:db,fakeRoomService:sdk};
 const POST=Function(...Object.keys(deps),src+'\nreturn POST;')(...Object.values(deps));
 const call=(uid,roomId,command,extra={})=>POST({__uid:uid,json:async()=>({action:'warx',roomId,command,...extra})});
 const token=(uid,roomId,input)=>POST({__uid:uid,json:async()=>({action:'token',roomId,preview:true,...input})});
 return {call,token,tables,members,clock,get lastGrant(){return lastGrant}};
}
const invite={format:warx.CAPTAIN_GUEST_WARX,teamSize:3,teams:[[A,C,D],[B]]};
test('real POST WARX action with mocked Supabase/LiveKit: 3v3 authorization, ready, weighted score, supporter raw coins, rematch, leave',async()=>{
 const f=makeFixture();
 assert.equal((await f.call(null,RA,'invite',invite)).status,401);
 assert.equal((await f.call(VIEWER,RA,'invite',invite)).status,403);
 assert.equal((await f.call(A,RA,'invite',{...invite,teams:[[A,C],[B,E]]})).status,400);
 assert.equal((await f.call(A,RA,'invite',{...invite,teams:[[A,E],[B]]})).status,409);
 let r=await f.call(A,RA,'invite',invite);assert.equal(r.status,200);let state=r.body.state,id=state.id;
 assert.deepEqual(state.teams,[[A,C,D],[B]]);assert.equal(state.teamSize,3);
 assert.deepEqual(f.tables.rivyza_warx_battles[0].host_ids,[A,B]);assert.deepEqual(f.tables.rivyza_warx_battles[0].room_ids,[RA,RB]);assert.equal(state.boostPlan.factor,2);
 assert.equal((await f.call(B,RB,'answer',{id,accept:true,guestIds:[C]})).status,409);
 r=await f.call(B,RB,'answer',{id,accept:true,guestIds:[E,F]});assert.equal(r.status,200);state=r.body.state;assert.deepEqual(state.teams,[[A,C,D],[B,E,F]]);assert.equal(state.rooms[E],RB);assert.equal(state.rooms[D],RA);assert.equal(state.phase,'ready');
 // The linked preview cannot be used by a random user, and cannot publish anything.
 assert.equal((await f.token(OUT,RB,{sourceRoomId:RA,warxId:id})).status,403);
 assert.equal((await f.token(VIEWER,RB,{sourceRoomId:RA,warxId:'000000ff-0000-4000-8000-000000000001'})).status,403);
 r=await f.token(VIEWER,RB,{sourceRoomId:RA,warxId:id});assert.equal(r.status,200);assert.equal(f.lastGrant.canPublish,false);assert.equal(f.lastGrant.canSubscribe,true);assert.equal(f.lastGrant.hidden,true);
 r=await f.call(A,RA,'ready',{id});assert.equal(r.status,200);
 r=await f.call(B,RB,'ready',{id});assert.equal(r.status,200);state=r.body.state;assert.equal(state.phase,'countdown');const start=state.startAt,w=state.boostWindow;assert.equal(w.factor,2);assert.equal(w.endAt-w.startAt,30000);
 f.clock.now=start;r=await f.call(A,RA,'status');assert.equal(r.body.state.phase,'running');
 const rows=f.tables.rivyza_live_test_gifts;
 const add=(room_id,recipient_id,coins,t,sender=VIEWER)=>rows.push({room_id,recipient_id,coins,sent_at:new Date(t).toISOString(),event_id:sender+':'+String(rows.length).padStart(3,'0')});
 add(RA,A,100,start+1000);add(RA,A,100,w.startAt);add(RA,A,50,w.endAt);add(RA,C,999,w.startAt+1000);add(RB,B,50,start+1000);add(RB,B,50,w.startAt);add(RA,A,100,start-1);
 f.clock.now=w.startAt+15000;r=await f.call(A,RA,'status');assert.deepEqual(r.body.state.scores,[300,150]);assert.equal(r.body.state.supporters[0][0].coins,200);assert.equal(r.body.state.supporters[1][0].coins,100);
 r=await f.call(B,RB,'status');assert.deepEqual(r.body.state.scores,[300,150]); // not multiplied twice on poll
 f.clock.now=w.endAt+1000;r=await f.call(A,RA,'status');assert.deepEqual(r.body.state.scores,[350,150]);
 f.clock.now=start+300001;r=await f.call(A,RA,'status');assert.equal(r.body.state.phase,'done');assert.deepEqual(r.body.state.scores,[350,150]);
 r=await f.call(B,RB,'rematch',{id});assert.equal(r.body.state.phase,'ready');assert.deepEqual(r.body.state.scores,[0,0]);assert.equal(r.body.state.boostWindow,null);assert.equal(r.body.state.boostPlan.factor,3);
 r=await f.call(B,RB,'leave',{id});assert.equal(r.body.state,null);assert.equal(rows.length,7);
});
test('real POST WARX: private captain or blocked roster rejected, legacy 1v1 retained',async()=>{
 const f=makeFixture();
 f.tables.rivyza_account_preferences[1].is_private=true;assert.equal((await f.call(A,RA,'invite',invite)).status,403);
 f.tables.rivyza_account_preferences[1].is_private=false;f.tables.rivyza_user_blocks.push({blocker_id:A,blocked_id:C});assert.equal((await f.call(A,RA,'invite',invite)).status,403);
 f.tables.rivyza_user_blocks.length=0;
 const r=await f.call(A,RA,'invite',{teams:[[A],[B]]});assert.equal(r.status,200);assert.equal(r.body.state.format,undefined);assert.equal(r.body.state.boostPlan,undefined);assert.deepEqual(r.body.state.teams,[[A],[B]]);
});
