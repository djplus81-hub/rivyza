"use client";
import {giftAssetUrl} from "./giftStorage.mjs";
import {useEffect,useRef,useState} from 'react';
import {extendedGift,giftSound} from './extendedLiveGifts.mjs';
import GiftPlaybackWatermark from './GiftPlaybackWatermark.jsx';
import PilotGiftPlayback from './PilotGiftPlayback.jsx';
import {giftMediaPilot} from './giftMediaPilot.mjs';

// Fetch the immutable gift bytes before announcing the event. A fresh object URL
// restarts the animation, while a stable network URL reuses the browser's cache.
function LegacyExtendedGiftPlayback({gift,visible,onDone,onPrepared,audioEngineRef,readyToPlay=true}) {
  const meta=extendedGift(gift.type),key=gift.animationKey||gift.id;
  // Full-screen effects also include the transparent upper-half compositions.
  const needsWatermark=Boolean(meta.fullscreen||meta.type==='libertycertificate');
  const [asset,setAsset]=useState(null),[markVisible,setMarkVisible]=useState(false);
  const imageRef=useRef(null),started=useRef(false),ended=useRef(false),initialized=useRef(false);
  const watchdog=useRef(null),timer=useRef(null),cancelAudio=useRef(null);
  const doneRef=useRef(onDone),preparedRef=useRef(onPrepared),visibleRef=useRef(visible);
  doneRef.current=onDone;preparedRef.current=onPrepared;visibleRef.current=visible;
  const sound=giftSound(meta);
  function stopAudio(){cancelAudio.current?.();cancelAudio.current=null;}
  function finish(){
    if(ended.current)return;
    ended.current=true;setMarkVisible(false);clearTimeout(timer.current);clearTimeout(watchdog.current);stopAudio();doneRef.current(key);
  }
  function start(){
    if(!readyToPlay||!initialized.current||started.current||ended.current)return;
    started.current=true;if(needsWatermark)setMarkVisible(true);clearTimeout(watchdog.current);
    timer.current=setTimeout(finish,meta.duration);
    if(visibleRef.current&&sound){try{cancelAudio.current=audioEngineRef?.current?.play(gift.type,key,performance.now());}catch{}}
  }
  useEffect(()=>{
    const ctrl=new AbortController();let alive=true,objectUrl=null;
    started.current=false;ended.current=false;initialized.current=true;setMarkVisible(false);
    if(sound&&visibleRef.current){try{audioEngineRef?.current?.prepare(gift.type);}catch{}}
    watchdog.current=setTimeout(()=>{ctrl.abort();finish();},45000);
    (async()=>{try{
      const response=await fetch(giftAssetUrl(meta.file),{cache:'force-cache',signal:ctrl.signal});
      if(!response.ok)throw Error('gift download');
      const blob=await response.blob();
      if(!blob.size)throw Error('empty gift');
      if(!alive||ended.current)return;
      objectUrl=URL.createObjectURL(blob);
      setAsset(objectUrl);
      // Report readiness only when the whole animation is local, before any countdown.
      clearTimeout(watchdog.current);
      watchdog.current=setTimeout(finish,12000);
      preparedRef.current?.(key);
    }catch{if(alive&&!ctrl.signal.aborted)finish();}})();
    return()=>{alive=false;ctrl.abort();ended.current=true;initialized.current=false;clearTimeout(watchdog.current);clearTimeout(timer.current);stopAudio();if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[key]);
  useEffect(()=>{
    if(readyToPlay&&asset&&imageRef.current?.complete){
      if(imageRef.current.naturalWidth)start();else finish();
    }
  },[readyToPlay,asset]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  const style=meta.fullscreen?{position:'fixed',inset:0,width:'100vw',height:'100dvh',objectFit:'contain'}:{position:'fixed',left:'50%',top:'50%',width:`min(${meta.width}vw,${meta.cap}px)`,height:`min(${meta.height}dvh,${Math.round(meta.cap*16/9)}px)`,transform:'translate(-50%,-50%)',objectFit:'contain'};
  if(!readyToPlay||!asset)return null;
  return <><img ref={imageRef} alt="" aria-hidden="true" src={asset} onLoad={start} onError={finish}
    className={meta.fullscreen?'rivyza-premium-gift':undefined}
    style={{...style,visibility:visible?'visible':'hidden',pointerEvents:'none',zIndex:1050}}/>
    <GiftPlaybackWatermark visible={visible&&needsWatermark&&markVisible}/></>;
}

// Keep smaller gifts on the unchanged one-shot WebP path. Premium gifts may fall back to their original WebP before playback begins.
export default function ExtendedGiftPlayback(props){
  const pilot=giftMediaPilot(props.gift.type);
  const fallback=<LegacyExtendedGiftPlayback {...props}/>;
  return pilot?<PilotGiftPlayback {...props} pilot={pilot} fallback={fallback}/>:fallback;
}
