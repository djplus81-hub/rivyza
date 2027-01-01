import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as engine from '../app/liveDominoEngine.mjs';
const require=createRequire(new URL('../package.json',import.meta.url));
const babel=require('next/dist/compiled/babel/core');
const {RoomEvent}=require('livekit-client');
const text=fs.readFileSync(new URL('../app/LiveDomino.jsx',import.meta.url),'utf8');
babel.parseSync(text,{filename:'LiveDomino.jsx',babelrc:false,configFile:false,parserOpts:{plugins:['jsx']}});
const hookSource=text.slice(0,text.indexOf("const teams=")).replace(/^import .*;\s*$/gm,'').replace('export function useDomino','function useDomino');
const engineKeys=['createLobby','claimSeat','beginRound','reconcile','publicView','privateView','applyAction','tileSet','legalSides'];
const makeHook=new Function('useEffect','useRef','useState','RoomEvent',...engineKeys,hookSource+'\nreturn useDomino;');
const packets=[],nodes=new Map(),topic='rivyza-domino-v1';
function createRoom(id,publish,publishData=publish){
  const local={identity:id,sid:'SID-'+id,name:id,permissions:{canPublish:publish,canPublishData:publishData}};
  const handlers=new Map();
  const room={localParticipant:local,remoteParticipants:new Map(),
    on(event,fn){if(!handlers.has(event))handlers.set(event,new Set());handlers.get(event).add(fn);},
    off(event,fn){handlers.get(event)?.delete(fn);},
    emit(event,...args){for(const fn of handlers.get(event)||[])fn(...args);}
  };
  local.publishData=async function(data,options){
    const d=JSON.parse(new TextDecoder().decode(data)),dest=options.destinationIdentities?.slice();
    packets.push({sender:id,d,options:{...options,destinationIdentities:dest}});
    if(d.kind==='hand')assert.deepEqual(dest,[d.recipient],'private packet must target exactly the recipient');
    if(d.kind==='public'&&d.state){assert.ok(!Object.hasOwn(d.state,'hands'));assert.ok(!Object.hasOwn(d.state,'pile'));assert.ok(!Object.hasOwn(d.state,'opening'));}
    for(const [recipient,node] of nodes){if(recipient!==id&&(!dest||dest.includes(recipient)))queueMicrotask(()=>node.room.emit(RoomEvent.DataReceived,data,local,undefined,options.topic));}
  };
  for(const [other,n] of nodes){room.remoteParticipants.set(other,n.room.localParticipant);n.room.remoteParticipants.set(id,local);}
  nodes.set(id,{room});
  for(const [other,n] of nodes)if(other!==id)n.room.emit(RoomEvent.ParticipantConnected,local);
  return room;
}
function attachHook(id){
  const room=nodes.get(id).room,slots=[],effects=[];
  let cursor=0;
  function useState(initial){const n=cursor++;if(!(n in slots))slots[n]=typeof initial==='function'?initial():initial;return [slots[n],value=>{slots[n]=typeof value==='function'?value(slots[n]):value;}];}
  function useRef(value){const n=cursor++;if(!(n in slots))slots[n]={current:value};return slots[n];}
  function useEffect(cb,deps){const n=cursor++,prev=slots[n];if(!prev||deps.some((x,i)=>x!==prev.deps[i])){slots[n]={deps,cleanup:prev?.cleanup};effects.push(()=>{prev?.cleanup?.();slots[n].cleanup=cb();});}}
  const hook=makeHook(useEffect,useRef,useState,RoomEvent,...engineKeys.map(k=>engine[k]));
  const read=()=>{cursor=0;const r=hook(room,'host',true);while(effects.length)effects.shift()();return r;};
  const cleanup=()=>{for(const x of slots)x?.cleanup?.();};
  nodes.get(id).read=read;nodes.get(id).cleanup=cleanup;read();
}
const tick=()=>new Promise(r=>setTimeout(r,0));
const get=id=>nodes.get(id).read(),state=id=>get(id).game,hand=id=>get(id).hand;
function forged(id,recipient,data){return nodes.get(id).room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({protocol:'domino-v1',...data})),{reliable:true,topic,destinationIdentities:[recipient]});}
try{
  for(const [id,publish,publishData] of [['host',true,true],['A',true,true],['B',false,true],['spectator',false,false],['preview-fixture',false,true]])createRoom(id,publish,publishData);
  for(const id of nodes.keys())attachHook(id);
  await tick();get('host').open();await tick();
  assert.equal(state('spectator').status,'lobby');
  get('host').claim(0);await tick();get('A').claim(1);get('B').claim(2);await tick();
  assert.deepEqual(state('host').players.slice(0,3),['host','A','B']);
  assert.equal(nodes.get('B').room.localParticipant.permissions.canPublish,false);
  const before=state('host');
  await forged('spectator','host',{kind:'command',action:'claim',seat:3,gameId:before.id,rev:before.rev,sender:'host'});await tick();
  assert.equal(state('host').players[3],null);
  await forged('preview-fixture','host',{kind:'command',action:'claim',seat:3,gameId:before.id,rev:before.rev});await tick();assert.equal(state('host').players[3],null);
  get('host').start();await tick();
  const g=state('host');assert.equal(g.status,'playing');assert.equal(g.players.filter(Boolean).length,3);
  for(const id of ['host','A','B'])assert.equal(hand(id).length,7);
  assert.deepEqual(hand('spectator'),[]);
  assert.equal(new Set([...hand('host'),...hand('A'),...hand('B')]).size,21);
  const actor=g.players[g.turn],wrong=g.players.find(id=>id&&id!==actor);
  const oldRev=g.rev,oldId=g.id;
  await forged(wrong,'host',{kind:'command',action:'play',tile:hand(actor)[0],side:'right',gameId:oldId,rev:oldRev});await tick();
  assert.equal(state('host').rev,oldRev);
  const actorController=get(actor),tile=actorController.opening;
  assert.ok(actorController.hand.includes(tile));
  actorController.play(tile,'right');await tick();
  assert.equal(state('host').rev,oldRev+1);assert.equal(hand(actor).length,6);
  if(actor!=='host'){await forged(actor,'host',{kind:'command',action:'play',tile,side:'right',gameId:oldId,rev:oldRev});await tick();assert.equal(state('host').rev,oldRev+1);}
  createRoom('late',false);attachHook('late');await tick();assert.deepEqual(state('late').chain,state('host').chain);assert.deepEqual(hand('late'),[]);
  const lateHandBefore=hand('late');await forged('A','late',{kind:'hand',recipient:'late',epoch:'fake',seq:999,gameId:oldId,rev:999,hand:[0,1],opening:null});await tick();assert.deepEqual(hand('late'),lateHandBefore);
  const removed=nodes.get('A').room.localParticipant;
  for(const [id,n] of nodes)if(id!=='A'){n.room.remoteParticipants.delete('A');n.room.emit(RoomEvent.ParticipantDisconnected,removed);}
  await tick();assert.equal(state('host').isPaused,true);assert.equal(state('spectator').isPaused,true);
  for(const [id,n] of nodes)if(id!=='A'){n.room.remoteParticipants.set('A',removed);n.room.emit(RoomEvent.ParticipantConnected,removed);}
  await tick();assert.equal(state('host').isPaused,false);
  get('host').close();await tick();for(const id of nodes.keys()){assert.equal(state(id),null);assert.deepEqual(hand(id),[]);}
  get('host').open();await tick();assert.notEqual(state('host').id,oldId);
  assert.ok(packets.some(p=>p.d.kind==='hand'));
  assert.ok(packets.filter(p=>p.d.kind==='hand').every(p=>p.options.destinationIdentities?.length===1&&p.options.destinationIdentities[0]===p.d.recipient&&p.d.recipient!==p.sender));
  assert.ok(packets.filter(p=>['command','sync'].includes(p.d.kind)).every(p=>p.options.destinationIdentities?.length===1&&p.options.destinationIdentities[0]==='host'));
  console.log('PASS: JSX syntax; real hook with mock LiveKit, seat permission and actual sender validation, stale revision, targeted-only private hands, late join, spectator privacy, disconnect pause/reconnect, close/reset and no leaked state');
}finally{for(const n of nodes.values())n.cleanup?.();}
