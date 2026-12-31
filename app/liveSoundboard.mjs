export const SOUNDBOARD_TOPIC='rivyza-live-soundboard-v1';
export const LIVE_SOUND_EFFECTS=Object.freeze([
 {id:'laugh',es:'Risas',en:'Laugh',emoji:'😂',color:'#f9c64c',duration:4.8},
 {id:'applause',es:'Aplausos',en:'Applause',emoji:'👏',color:'#ff9f70',duration:4.486},
 {id:'cheer',es:'Ovación',en:'Cheer',emoji:'🎉',color:'#be8bff',duration:5.8},
 {id:'wow',es:'¡Guau!',en:'Wow!',emoji:'😲',color:'#73d8ff',duration:2.48},
 {id:'drumroll',es:'Redoble',en:'Drum roll',emoji:'🥁',color:'#ec77bd',duration:5.6},
 {id:'bell',es:'Campana',en:'Battle bell',emoji:'🔔',color:'#ffd77a',duration:2.65}
].map(Object.freeze));
export const soundEffect=id=>LIVE_SOUND_EFFECTS.find(effect=>effect.id===id);
export function readSoundboardPacket(raw,roomId,hostId,sender,currentHost){
 if(!sender?.identity||sender.identity!==hostId||!currentHost||sender.sid!==currentHost.sid)return null;
 try{
  const p=JSON.parse(new TextDecoder().decode(raw));
  if(p?.type!=='effect'||p.roomId!==roomId||p.session!==sender.sid||!soundEffect(p.effect)||typeof p.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(p.id))return null;
  return {effect:p.effect,id:p.id};
 }catch{return null;}
}
export function createSoundboardAudio({getContext,fetchAudio,onBlocked=()=>{}}){
 const buffers=new Map(),pending=new Map(),played=new Set();let active=null,serial=0,closed=false;
 function prepare(id){
  if(!soundEffect(id)||closed)return Promise.resolve(null);
  const ctx=getContext();if(!ctx||ctx.state==='closed')return Promise.resolve(null);
  if(buffers.has(id))return Promise.resolve(buffers.get(id));
  if(pending.has(id))return pending.get(id).promise;
  const ctrl=new AbortController(),item={ctrl,promise:null};
  item.promise=(async()=>{
   try{
    const res=await fetchAudio('/live-audio-fx/'+(id==='wow'?'wow-v2':id)+'.m4a',{cache:'force-cache',signal:ctrl.signal});
    if(!res.ok||Number(res.headers?.get('content-length'))>512000)return null;
    const data=await res.arrayBuffer();if(data.byteLength>512000||closed||ctrl.signal.aborted)return null;
    const buffer=await ctx.decodeAudioData(data);
    if(closed||ctx!==getContext()||ctrl.signal.aborted||!buffer)return null;
    buffers.set(id,buffer);return buffer;
   }catch{return null;}finally{if(pending.get(id)===item)pending.delete(id);}
  })();pending.set(id,item);return item.promise;
 }
 function preload(){return Promise.all(LIVE_SOUND_EFFECTS.map(x=>prepare(x.id)));}
 function stop(){
  serial++;
  if(active){const a=active;active=null;
   try{const t=a.ctx.currentTime;a.gain.gain.cancelScheduledValues(t);a.gain.gain.setValueAtTime(a.gain.gain.value,t);a.gain.gain.linearRampToValueAtTime(0,t+.04);a.source.stop(t+.045);}catch{}
  }
 }
 async function play(effect,key){
  if(closed||!soundEffect(effect)||typeof key!=='string'||played.has(key))return false;
  played.add(key);if(played.size>128)played.delete(played.values().next().value);
  const ctx=getContext();if(!ctx||ctx.state!=='running'){onBlocked(true);return false;}
  stop();const ticket=serial;const buffer=await prepare(effect);
  if(closed||serial!==ticket||!buffer||ctx!==getContext()||ctx.state!=='running')return false;
  try{
    const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
    source.buffer=buffer;source.loop=false;source.connect(gain);gain.connect(ctx.destination);
    const duration=buffer.duration;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.55,t+Math.min(.025,duration/4));gain.gain.setValueAtTime(.55,t+Math.max(.026,duration-.045));gain.gain.linearRampToValueAtTime(0,t+duration);
    const item={source,gain,ctx};active=item;
    source.onended=()=>{if(active===item)active=null;try{source.disconnect();gain.disconnect();}catch{}};
    source.start(t);return true;
  }catch{return false;}
 }
 function close(){closed=true;stop();for(const x of pending.values())x.ctrl.abort();pending.clear();buffers.clear();played.clear();}
 return {prepare,preload,play,stop,close};
}
