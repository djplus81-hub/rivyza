"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";
import {useEffect,useRef,useState} from 'react';
import {RoomEvent} from 'livekit-client';
import {LIVE_SOUND_EFFECTS,SOUNDBOARD_TOPIC,soundEffect,readSoundboardPacket} from './liveSoundboard.mjs';

export default function LiveSoundboard({room,isHost,hostId,liveRoomId,lang,opened,onClose,geometry,audioEngineRef}) {
 const [active,setActive]=useState(null),[error,setError]=useState(false);
 const triggerTime=useRef(0),remoteTime=useRef(0),clearRef=useRef(null);
 const tx=(es,en)=>uiText(lang,es,en);
 useEffect(()=>{
  triggerTime.current=0;remoteTime.current=0;setActive(null);setError(false);
  const receive=(bytes,sender,_kind,topic)=>{
   if(topic!==SOUNDBOARD_TOPIC||isHost)return;
   const event=readSoundboardPacket(bytes,liveRoomId,hostId,sender,room.remoteParticipants.get(hostId));
   const now=Date.now();if(!event||now-remoteTime.current<250)return;remoteTime.current=now;
   audioEngineRef.current?.playSoundEffect(event.effect,event.id);
  };
  room.on(RoomEvent.DataReceived,receive);
  return()=>{room.off(RoomEvent.DataReceived,receive);clearTimeout(clearRef.current);audioEngineRef.current?.stopSoundEffects();};
 },[room,isHost,hostId,liveRoomId,audioEngineRef]);
 useEffect(()=>{if(opened&&isHost)audioEngineRef.current?.preloadSoundEffects();},[opened,isHost,audioEngineRef]);
 async function trigger(id){
  if(!isHost||!opened||room.state!=='connected'||!soundEffect(id))return;
  const now=Date.now();if(now-triggerTime.current<400)return;triggerTime.current=now;
  const key=crypto.randomUUID(),engine=audioEngineRef.current;setError(false);
  // Start the existing trusted-gesture audio unlock before awaiting the network.
  const unlock=engine?.unlock();
  setActive(id);clearTimeout(clearRef.current);clearRef.current=setTimeout(()=>setActive(null),Math.max(500,soundEffect(id).duration*1000));
  const payload={type:'effect',roomId:liveRoomId,session:room.localParticipant.sid,id:key,effect:id};
  try{
   await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(payload)),{reliable:true,topic:SOUNDBOARD_TOPIC});
   if(await unlock)await engine?.playSoundEffect(id,key);
  }catch{setError(true);setActive(null);}
 }
 if(!isHost||!opened)return null;
 // In a multi-camera LIVE the panel starts immediately beneath the grid. On a full-height
 // camera layout it anchors above the chat controls without covering the toolbar.
 const top=geometry?.h&&geometry?.grid?Math.max(70,Math.min(geometry.grid.y+geometry.grid.h+8,geometry.h-203)):null;
 return <section role="dialog" aria-label={tx('Efectos de audio','Audio effects')} className="rivyza-soundboard-panel" style={{position:'absolute',...(top!==null?{top}:{bottom:118}),left:8,right:8,maxWidth:390,margin:'0 auto',zIndex:1059,background:'linear-gradient(150deg,rgba(25,16,44,.96),rgba(9,17,38,.96))',border:'1px solid #a77aec88',boxShadow:'0 9px 26px #0009, inset 0 1px 0 #ffffff20',borderRadius:15,padding:'7px 8px 8px',pointerEvents:'auto',color:'white',boxSizing:'border-box'}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:6}}>
   <strong style={{fontSize:12,letterSpacing:'.065em',color:'#e4c7ff'}}>♫ {tx("Efectos de audio","Audio effects")}</strong>
   <button type="button" aria-label={tx('Cerrar efectos de audio','Close audio effects')} onClick={onClose} style={{width:25,height:25,borderRadius:9,background:'#ffffff15',color:'#fff',border:'1px solid #ffffff28',fontSize:16,lineHeight:'21px',padding:0}}>×</button>
  </div>
  <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6}}>
   {LIVE_SOUND_EFFECTS.map(x=><button type="button" key={x.id} onClick={()=>trigger(x.id)} aria-label={tx(x.es,x.en)} aria-pressed={active===x.id} style={{minWidth:0,height:53,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:1,borderRadius:10,background:active===x.id?'linear-gradient(150deg,'+x.color+'55,#171124)':'linear-gradient(150deg,'+x.color+'22,#21152e)',border:'1px solid '+(active===x.id?x.color:x.color+'55'),boxShadow:active===x.id?'0 0 15px '+x.color+'aa,inset 0 0 12px '+x.color+'33':'inset 0 1px 0 #ffffff15',color:'#fff',fontWeight:700,cursor:'pointer',touchAction:'manipulation',transition:'box-shadow .15s,border-color .15s',padding:'3px 4px'}}>
    <span aria-hidden="true" style={{fontSize:26,lineHeight:1,filter:'drop-shadow(0 2px 2px #0008)'}}>{x.emoji}</span><span style={{fontSize:10,lineHeight:'13px',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:'100%'}}>{tx(x.es,x.en)}</span>
   </button>)}
  </div>
  {error&&<small role="status" style={{color:'#ffb3bb',fontSize:10}}>{tx('No se pudo enviar el efecto.','Could not send effect.')}</small>}
 </section>;
}
