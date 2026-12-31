import { useEffect, useRef, useState } from 'react';
import { RoomEvent } from 'livekit-client';

// Only the host coordinates timing. This never changes the confirmed gift,
// recipient, coins, or audio. The confirmed gift queue remains authoritative.
export const GIFT_SYNC_TOPIC='rivyza-gift-sync-v1';
export const HOST_WAIT_MS=6000, VIEWER_WAIT_MS=8000;
const encode=value=>new TextEncoder().encode(JSON.stringify(value));
const bounded=(map,key,value)=>{map.set(key,value);while(map.size>128)map.delete(map.keys().next().value);};
export function giftSyncRequired(gift,hostId,room){
  if(!gift?.id||!gift.senderId||!hostId||!Array.isArray(gift.targets)||!gift.targets.length)return null;
  const ids=[...new Set([hostId,gift.senderId,...gift.targets])];
  // WARX gifts crossing rooms and disconnected participants use normal local playback.
  const local=room?.localParticipant?.identity;
  if(!local||!ids.every(id=>id===local||room.remoteParticipants?.has(id)))return null;
  return ids;
}
export default function useLiveGiftStart({room,hostId,gift,prepared}){
  const key=gift?.animationKey||gift?.id||null,eventId=gift?.id||null;
  const local=room?.localParticipant?.identity;
  const required=giftSyncRequired(gift,hostId,room);
  const sync=!!required;
  const [releasedKey,setReleasedKey]=useState(null);
  const readyById=useRef(new Map()),goById=useRef(new Map()),active=useRef(null);
  active.current={key,eventId,required,prepared,sync};
  const evaluateRef=useRef(null);
  evaluateRef.current=(force=false)=>{
    const a=active.current;
    if(local!==hostId||!a?.sync||!a.prepared||!a.eventId||goById.current.has(a.eventId))return;
    const ready=readyById.current.get(a.eventId)||new Set();
    if(!force&&!a.required.every(id=>ready.has(id)))return;
    bounded(goById.current,a.eventId,true);
    // Broadcast from the verified room host. Start the same announcement on
    // receiving peers, without relying on different phone wall clocks.
    const payload=encode({kind:'go',id:a.eventId});
    try{
      Promise.resolve(room.localParticipant.publishData(payload,{reliable:true,topic:GIFT_SYNC_TOPIC})).catch(()=>{});
    }catch{}
    setReleasedKey(a.key);
  };
  useEffect(()=>{
    if(!room||!local||!hostId)return;
    const receive=(bytes,participant,kind,topic)=>{
      if(topic!==GIFT_SYNC_TOPIC||!participant?.identity)return;
      try{
        const d=JSON.parse(new TextDecoder().decode(bytes));
        if(typeof d.id!=='string'||d.id.length>100)return;
        if(d.kind==='ready'&&local===hostId){
          const a=active.current;
          // Store early readiness, but require the participant identity from LiveKit.
          // Neither the event identity nor money is trusted from client messages.
          let set=readyById.current.get(d.id);
          if(!set){set=new Set();bounded(readyById.current,d.id,set);}
          if(set.size<32)set.add(participant.identity);
          if(a?.eventId===d.id){
            if(goById.current.has(d.id)){
              // A receiver may have missed the first signal; resend only to it.
              room.localParticipant.publishData(encode({kind:'go',id:d.id}),{reliable:true,topic:GIFT_SYNC_TOPIC,destinationIdentities:[participant.identity]}).catch(()=>{});
            }else evaluateRef.current();
          }
        }else if(d.kind==='go'&&participant.identity===hostId){
          bounded(goById.current,d.id,true);
          const a=active.current;
          if(a?.eventId===d.id&&a.prepared)setReleasedKey(a.key);
        }
      }catch{}
    };
    room.on(RoomEvent.DataReceived,receive);
    return()=>{room.off(RoomEvent.DataReceived,receive);readyById.current.clear();goById.current.clear();};
  },[room,hostId,local]);
  useEffect(()=>{
    if(!key||!eventId||!prepared||!sync)return;
    if(goById.current.has(eventId)){setReleasedKey(key);return;}
    if(local===hostId){
      let set=readyById.current.get(eventId);
      if(!set){set=new Set();bounded(readyById.current,eventId,set);}
      set.add(local);
      evaluateRef.current();
      const timer=setTimeout(()=>evaluateRef.current(true),HOST_WAIT_MS);
      return()=>clearTimeout(timer);
    }
    const requiredLocal=required.includes(local);
    const signal=()=>{
      if(!requiredLocal||goById.current.has(eventId))return;
      try{Promise.resolve(room.localParticipant.publishData(encode({kind:'ready',id:eventId}),{reliable:true,topic:GIFT_SYNC_TOPIC,destinationIdentities:[hostId]})).catch(()=>{});}catch{}
    };
    signal();
    const retry=setInterval(signal,750);
    const fallback=setTimeout(()=>{if(!goById.current.has(eventId)){bounded(goById.current,eventId,true);setReleasedKey(key);}},VIEWER_WAIT_MS);
    return()=>{clearInterval(retry);clearTimeout(fallback);};
  },[room,hostId,local,key,eventId,prepared,sync]);
  return !!prepared&&(!sync||releasedKey===key);
}
