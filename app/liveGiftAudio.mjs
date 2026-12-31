import { extendedGift, giftSound } from './extendedLiveGifts.mjs';
import {createSoundboardAudio} from './liveSoundboard.mjs';

const MAX_BUFFERS=3, MAX_PCM_BYTES=12*1024*1024, MAX_AUDIO_BYTES=8*1024*1024;
const MAX_PLAYED=256;
const rejectNoop=()=>{};
export function createLiveGiftAudio({
  createContext=()=>new (window.AudioContext||window.webkitAudioContext)(),
  fetchAudio=(url,options)=>fetch(url,options),
  now=()=>performance.now(),
  onBlocked=rejectNoop
}={}){
  let ctx=null,closed=false,pcmBytes=0;
  const buffers=new Map(), pending=new Map(), active=new Map(), played=new Set();
  const board=createSoundboardAudio({getContext:()=>ctx,fetchAudio,onBlocked});
  function markPlayed(key){
    played.add(key);
    if(played.size>MAX_PLAYED)played.delete(played.values().next().value);
  }
  function reportBlocked(blocked){if(!closed)onBlocked(blocked);}
  function unlock(){
    if(closed)return Promise.resolve(false);
    try{
      if(!ctx||ctx.state==='closed')ctx=createContext();
      // This call is synchronous in the actual trusted event callback, before any await.
      if(ctx.state==='running'){reportBlocked(false);return Promise.resolve(true);}
      const context=ctx;
      return Promise.resolve(context.resume()).then(()=>{
        const ok=!closed&&context.state==='running';reportBlocked(!ok);return ok;
      },()=>{reportBlocked(true);return false;});
    }catch{reportBlocked(true);return Promise.resolve(false);}
  }
  function prepare(type){
    const meta=extendedGift(type),sound=giftSound(meta);
    if(!sound||closed||!ctx||ctx.state==='closed')return Promise.resolve(null);
    const url=sound.src;
    if(buffers.has(url)){
      const item=buffers.get(url);buffers.delete(url);buffers.set(url,item);return Promise.resolve(item.buffer);
    }
    if(pending.has(url))return pending.get(url).promise;
    if(pending.size>=2){const [stale,item]=pending.entries().next().value;item.abort.abort();pending.delete(stale);}
    const abort=new AbortController(),context=ctx,entry={abort,promise:null};
    entry.promise=(async()=>{
      try{
        const res=await Promise.resolve().then(()=>fetchAudio(url,{cache:'force-cache',signal:abort.signal}));
        if(!res.ok||Number(res.headers?.get('content-length'))>MAX_AUDIO_BYTES)return null;
        const data=await res.arrayBuffer();
        if(data.byteLength>MAX_AUDIO_BYTES||abort.signal.aborted||closed)return null;
        const buffer=await context.decodeAudioData(data);
        if(abort.signal.aborted||closed||ctx!==context)return null;
        const bytes=buffer.length*buffer.numberOfChannels*4;
        if(bytes<=MAX_PCM_BYTES){
          while(buffers.size>=MAX_BUFFERS||pcmBytes+bytes>MAX_PCM_BYTES){
            const [old,item]=buffers.entries().next().value;buffers.delete(old);pcmBytes-=item.bytes;
          }
          buffers.set(url,{buffer,bytes});pcmBytes+=bytes;
        }
        return buffer;
      }catch{return null;}
      finally{if(pending.get(url)===entry)pending.delete(url);}
    })();
    pending.set(url,entry);return entry.promise;
  }
  function play(type,key,visualStart){
    const meta=extendedGift(type),sound=giftSound(meta);
    if(!sound||closed||typeof key!=='string'||played.has(key))return rejectNoop;
    markPlayed(key);
    if(!ctx||ctx.state!=='running'){reportBlocked(true);return rejectNoop;}
    let cancelled=false,source=null,gain=null,cleaned=false;
    const context=ctx;
    const cleanup=()=>{
      if(cleaned)return;cleaned=true;
      if(active.get(key)===cancel)active.delete(key);
      try{source?.disconnect();}catch{}
      try{gain?.disconnect();}catch{}
    };
    const cancel=(immediate=false)=>{
      if(cancelled)return;cancelled=true;
      if(active.get(key)===cancel)active.delete(key);
      if(source){
        try{
          const t=context.currentTime,until=immediate?t:t+0.06;
          if(gain){gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,until);}
          source.stop(until);if(immediate)cleanup();
        }catch{cleanup();}
      }else cleanup();
    };
    active.set(key,cancel);
    prepare(type).then(buffer=>{
      if(cancelled||closed||!buffer||ctx!==context||context.state!=='running'){if(!cancelled&&!closed&&context.state!=='running')reportBlocked(true);cleanup();return;}
      const elapsed=Math.max(0,(now()-visualStart)/1000),remaining=Math.min(meta.duration/1000-elapsed,buffer.duration-elapsed);
      if(remaining<=0.20){cleanup();return;}
      try{
        source=context.createBufferSource();gain=context.createGain();
        source.buffer=buffer;source.loop=false;source.connect(gain);gain.connect(context.destination);
        const t=context.currentTime,finish=t+remaining,fadeIn=Math.min(.16,remaining/3),fadeOut=Math.min(.45,remaining/3);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(sound.gain,t+fadeIn);
        gain.gain.setValueAtTime(sound.gain,finish-fadeOut);
        gain.gain.linearRampToValueAtTime(0,finish);
        source.onended=cleanup;
        source.start(t,elapsed,remaining);
        source.stop(finish);
        reportBlocked(false);
      }catch{cleanup();}
    }).catch(cleanup);
    return cancel;
  }
  function stopAll(immediate=false){for(const cancel of [...active.values()])cancel(immediate);board.stop();}
  function close(){
    if(closed)return;closed=true;stopAll(true);board.close();
    for(const p of pending.values())p.abort.abort();
    pending.clear();buffers.clear();played.clear();pcmBytes=0;
    try{Promise.resolve(ctx?.close()).catch(rejectNoop);}catch{}
    ctx=null;
  }
  return {unlock,prepare,play,stopAll,close,playSoundEffect:board.play,preloadSoundEffects:board.preload,stopSoundEffects:board.stop};
}

