"use client";
import {giftAssetUrl} from "./giftStorage.mjs";
import {useEffect,useRef,useState} from 'react';
import {extendedGift,giftSound} from './extendedLiveGifts.mjs';
import {pilotOpacity} from './giftMediaPilot.mjs';
import {createGiftAtlasRenderer} from './giftAtlasRenderer.mjs';
import GiftPlaybackWatermark from './GiftPlaybackWatermark.jsx';

// Controlled premium clips are silent video-only media. The existing unlocked audio
// engine remains the sole audio source. Fallback is permitted only before a
// first displayed frame, so a gift and its sound cannot replay after starting.
export default function PilotGiftPlayback({gift,visible,onDone,onPrepared,audioEngineRef,readyToPlay=true,pilot,fallback}){
  const key=gift.animationKey||gift.id, meta=extendedGift(gift.type), sound=giftSound(meta);
  const [asset,setAsset]=useState(null),[prepared,setPrepared]=useState(false),[markVisible,setMarkVisible]=useState(false),[failed,setFailed]=useState(false);
  const videoRef=useRef(null),canvasRef=useRef(null),renderer=useRef(null);
  const initialized=useRef(false),started=useRef(false),ended=useRef(false),fallingBack=useRef(false),playRequested=useRef(false),preparedOnce=useRef(false);
  const watchdog=useRef(null),callback=useRef(null),callbackKind=useRef(null),lastMedia=useRef(-1),audioCancel=useRef(null),download=useRef(null),objectURL=useRef(null);
  const lastProgress=useRef(-1);
  const visibleRef=useRef(visible),readyRef=useRef(readyToPlay),doneRef=useRef(onDone),preparedRef=useRef(onPrepared);
  visibleRef.current=visible;readyRef.current=readyToPlay;doneRef.current=onDone;preparedRef.current=onPrepared;
  function clearCallback(){
    if(callback.current==null)return;
    if(callbackKind.current==='video')videoRef.current?.cancelVideoFrameCallback?.(callback.current);
    else cancelAnimationFrame(callback.current);
    callback.current=null;
  }
  function stopAudio(){audioCancel.current?.();audioCancel.current=null;}
  function cleanupMedia(){
    clearTimeout(watchdog.current);clearCallback();download.current?.abort();
    videoRef.current?.pause();renderer.current?.dispose();renderer.current=null;
    if(objectURL.current){URL.revokeObjectURL(objectURL.current);objectURL.current=null;}
  }
  function finish(){
    if(ended.current||fallingBack.current)return;
    ended.current=true;setMarkVisible(false);stopAudio();cleanupMedia();doneRef.current(key);
  }
  function fail(){
    if(ended.current||fallingBack.current)return;
    if(started.current){finish();return;}
    fallingBack.current=true;cleanupMedia();setFailed(true);
  }
  function armWatchdog(ms){clearTimeout(watchdog.current);watchdog.current=setTimeout(fail,ms);}
  function reportPrepared(){
    const v=videoRef.current;
    if(!initialized.current||fallingBack.current||ended.current||preparedOnce.current||!v)return;
    if(!(v.duration>0&&Number.isFinite(v.duration))||Math.abs(v.duration-meta.duration/1000)>.2||v.videoWidth!==pilot.width*(pilot.mode==='atlas'?2:1)||v.videoHeight!==pilot.height){fail();return;}
    try{
      if(pilot.mode==='atlas')renderer.current=createGiftAtlasRenderer(canvasRef.current,pilot.width,pilot.height);
      else v.style.opacity=String(pilotOpacity(pilot,0,v.duration));
    }catch{fail();return;}
    preparedOnce.current=true;setPrepared(true);armWatchdog(15000);preparedRef.current?.(key);
  }
  function frame(mediaTime,force=false){
    if(fallingBack.current||ended.current)return;
    const v=videoRef.current;if(!v||v.readyState<2||(!force&&mediaTime===lastMedia.current))return;
    try{
      if(pilot.mode==='atlas')renderer.current?.draw(v);
      else v.style.opacity=String(pilotOpacity(pilot,mediaTime,v.duration));
    }catch{fail();return;}
    lastMedia.current=mediaTime;
    if(!started.current){
      started.current=true;setMarkVisible(true);armWatchdog(45000);
      if(visibleRef.current&&sound){try{audioCancel.current=audioEngineRef?.current?.play(gift.type,key,performance.now()-mediaTime*1000);}catch{}}
    }
  }
  function schedule(){
    const v=videoRef.current;if(!v||v.paused||ended.current||fallingBack.current||callback.current!=null)return;
    if(typeof v.requestVideoFrameCallback==='function'){
      callbackKind.current='video';callback.current=v.requestVideoFrameCallback((_,m)=>{callback.current=null;frame(m.mediaTime);schedule();});
    }else{
      callbackKind.current='raf';callback.current=requestAnimationFrame(()=>{callback.current=null;frame(v.currentTime);schedule();});
    }
  }
  function handlePlaying(){
    if(!readyRef.current||fallingBack.current||ended.current)return;
    frame(videoRef.current.currentTime,true);schedule();
  }
  function handleTimeUpdate(){
    // This is an inactivity watchdog, not a playback-length timer.
    // An advancing video may take longer to finish on a slow device.
    const t=videoRef.current?.currentTime??0;
    if(started.current&&t>lastProgress.current){lastProgress.current=t;armWatchdog(45000);}
  }
  useEffect(()=>{
    initialized.current=true;ended.current=false;fallingBack.current=false;started.current=false;playRequested.current=false;preparedOnce.current=false;lastMedia.current=-1;lastProgress.current=-1;
    const canvas=canvasRef.current,contextLost=e=>{e.preventDefault();fail();};
    canvas?.addEventListener('webglcontextlost',contextLost);
    const ctrl=new AbortController();download.current=ctrl;
    if(sound&&visibleRef.current){try{audioEngineRef?.current?.prepare(gift.type);}catch{}}
    if(!videoRef.current?.canPlayType('video/mp4; codecs="avc1.640028"')){fail();canvas?.removeEventListener('webglcontextlost',contextLost);return;}
    armWatchdog(25000);
    (async()=>{
      try{
        const response=await fetch(giftAssetUrl(pilot.file),{cache:'force-cache',signal:ctrl.signal});
        if(!response.ok)throw Error('video download');
        const blob=await response.blob();
        if(!blob.size)throw Error('empty video');
        if(ctrl.signal.aborted||ended.current||fallingBack.current)return;
        objectURL.current=URL.createObjectURL(blob);setAsset(objectURL.current);armWatchdog(15000);
      }catch{if(!ctrl.signal.aborted)fail();}
    })();
    return()=>{initialized.current=false;ended.current=true;canvas?.removeEventListener('webglcontextlost',contextLost);stopAudio();cleanupMedia();};
  },[key]);
  useEffect(()=>{
    if(!readyToPlay||!prepared||!asset||failed||playRequested.current||fallingBack.current||ended.current)return;
    const v=videoRef.current;if(!v)return;
    playRequested.current=true;v.defaultMuted=true;v.muted=true;
    Promise.resolve(v.play()).catch(fail);
  },[readyToPlay,prepared,asset,failed]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  if(failed)return fallback;
  const stageStyle={position:'fixed',inset:0,width:'100vw',height:'100dvh',objectFit:'contain',pointerEvents:'none',zIndex:1050,visibility:readyToPlay&&visible?'visible':'hidden'};
  const smallVideo={position:'fixed',left:0,bottom:0,width:1,height:1,opacity:.001,pointerEvents:'none',zIndex:0};
  return <>
    <video ref={videoRef} src={asset||undefined} preload="auto" playsInline muted aria-hidden="true" disablePictureInPicture
      className={pilot.mode==='native'?'rivyza-premium-gift':undefined}
      style={pilot.mode==='atlas'?smallVideo:{...stageStyle,opacity:0}}
      onLoadedMetadata={reportPrepared} onPlaying={handlePlaying} onTimeUpdate={handleTimeUpdate} onEnded={()=>{if(started.current)finish();else fail();}} onError={fail}/>
    {pilot.mode==='atlas'&&<canvas ref={canvasRef} aria-hidden="true" className="rivyza-premium-gift" style={stageStyle}/>}
    <GiftPlaybackWatermark visible={visible&&markVisible}/>
  </>;
}
