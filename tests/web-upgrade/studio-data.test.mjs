import test from 'node:test';
import assert from 'node:assert/strict';
import {listHistory,loadDetails,readOffset} from '../../app/api/creator-studio/studio-data.mjs';

const UID='11111111-1111-1111-1111-111111111111',OTHER='22222222-2222-2222-2222-222222222222',ROOM='33333333-3333-3333-3333-333333333333';
const started='2026-12-31T18:00:00.000Z', ended='2026-12-31T18:05:00.000Z';
const endedRoom={id:ROOM,host_id:UID,status:'ended',title:'Fiesta',created_at:started,ended_at:ended};
function fakeDb(respond){
  const calls=[];
  return {calls,from(table){
    const chain={table,filters:[],orders:[],selectArgs:null,rangeArgs:null,limitArg:null};
    calls.push(chain);
    const obj={
      select(...args){chain.selectArgs=args;return obj},eq(...x){chain.filters.push(['eq',...x]);return obj},
      gte(...x){chain.filters.push(['gte',...x]);return obj},in(...x){chain.filters.push(['in',...x]);return obj},
      order(...x){chain.orders.push(x);return obj},range(...x){chain.rangeArgs=x;return obj},limit(x){chain.limitArg=x;return obj},
      maybeSingle(){chain.single=true;return obj},then(a,b){return Promise.resolve(respond(chain)).then(a,b)}
    }; return obj;
  },rpc(name,args){calls.push({rpc:name,args});return Promise.resolve(respond({rpc:name,args}))}};
}
test('history always filters ended owner and does not return stray rows',async()=>{
  const db=fakeDb(()=>({data:[endedRoom,{...endedRoom,host_id:OTHER},{...endedRoom,status:'live'}],error:null}));
  const data=await listHistory(db,UID);
  assert.equal(data.rooms.length,1);assert.equal(data.rooms[0].duration,300);
  assert.deepEqual(db.calls[0].filters,[['eq','host_id',UID],['eq','status','ended']]);
  assert.deepEqual(db.calls[0].rangeArgs,[0,20]);
});
test('detail rejects another user or unfinished live before private reads',async()=>{
  for(const row of [{...endedRoom,host_id:OTHER},{...endedRoom,status:'live'},null]){
    const db=fakeDb(()=>({data:row,error:null}));
    await assert.rejects(loadDetails(db,UID,ROOM),{status:404});
    assert.equal(db.calls.length,1);
    assert.deepEqual(db.calls[0].filters,[['eq','id',ROOM],['eq','host_id',UID],['eq','status','ended']]);
  }
});
test('details scopes owner and room, accurate count, marker threshold; no fake clips',async()=>{
  const db=fakeDb(q=>{
    if(q.table==='rivyza_live_rooms')return {data:endedRoom};
    if(q.table==='rivyza_live_like_totals')return {data:{likes_count:44}};
    if(q.table==='rivyza_live_like_users')return {data:[{user_id:OTHER,likes_count:44}]};
    if(q.rpc)return {data:[{display_name:'Fan',coins:2500}]};
    if(q.table==='profiles')return {data:[{id:OTHER,display_name:'Fan'},{id:UID,display_name:'Host'}]};
    if(q.table==='rivyza_live_test_gifts'&&q.selectArgs[1]?.head)return {data:null,count:1150};
    if(q.table==='rivyza_live_test_gifts')return {data:[
      {event_id:OTHER+':request',recipient_id:UID,coins:1000,sent_at:'2026-12-31T18:00:12.000Z'},
      {event_id:OTHER+':other',recipient_id:OTHER,coins:999,sent_at:'2026-12-31T18:00:13.000Z'}
    ]};
    throw Error('unexpected');
  });
  const data=await loadDetails(db,UID,ROOM);
  assert.equal(data.likes,44);assert.equal(data.giftCount,1150);assert.equal(data.candidates.length,1);assert.equal(data.recordingEnabled,false);
  assert.equal(data.candidates[0].mediaStatus,'not_recorded');assert.equal(data.candidates[0].sender.displayName,'Fan');assert.equal(data.candidates[0].offsetSeconds,12);
  assert.equal(data.candidates[0].recipient.displayName,'Host');
  const count=db.calls.find(q=>q.table==='rivyza_live_test_gifts'&&q.selectArgs[1]?.head);
  assert.deepEqual(count.filters,[['eq','room_id',ROOM],['eq','recipient_id',UID]]);
  const marks=db.calls.find(q=>q.table==='rivyza_live_test_gifts'&&!q.selectArgs[1]?.head);
  assert.deepEqual(marks.filters,[['eq','room_id',ROOM],['gte','coins',1000]]);
});
test('missing metrics are null not misleading zeros',async()=>{
  const db=fakeDb(q=>q.table==='rivyza_live_rooms'?{data:endedRoom}:{error:Error('unavailable')});
  const data=await loadDetails(db,UID,ROOM);
  for(const k of ['likes','giftCount','topTap','topGifts','candidates'])assert.equal(data[k],null);
});
test('offset validation',()=>{assert.equal(readOffset(null),0);assert.equal(readOffset('100'),100);for(const x of ['-1','1e3','10001','x'])assert.throws(()=>readOffset(x),{status:400});});
