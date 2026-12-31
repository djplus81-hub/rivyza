"use client";
import { useEffect, useRef, useState } from 'react';
import { extendedGift, giftSound } from './extendedLiveGifts.mjs';

// One instance per confirmed queue event (not optimistic notices or per-recipient tiles).
export default function ExtendedGiftPlayback({gift,visible,onDone,audioEngineRef,readyToPlay=true}) {
  const meta=extendedGift(gift.type);
  const key=gift.animationKey||gift.id;
  const [asset,setAsset]=useState(null);
  const imageRef=useRef(null), started=useRef(false), ended=useRef(false), initialized=useRef(false);
  const watchdog=useRef(null), timer=useRef(null), cancelAudio=useRef(null);
  const doneRef=useRef(onDone), visibleRef=useRef(visible);
  doneRef.current=onDone; visibleRef.current=visible;
  const sound=giftSound(meta);
  function stopAudio(){cancelAudio.current?.();cancelAudio.current=null;}
  function finish(){
    if(ended.current)return;
    ended.current=true;
    clearTimeout(timer.current);clearTimeout(watchdog.current);
    stopAudio();
    doneRef.current(key);
  }
  function start(){
    if(!readyToPlay||!initialized.current||started.current||ended.current)return;
    started.current=true;
    clearTimeout(watchdog.current);
    timer.current=setTimeout(finish,meta.duration);
    if(visibleRef.current&&sound){
      // Audio remains local to the viewer; only confirmed animation start can trigger it.
      cancelAudio.current=audioEngineRef?.current?.play(gift.type,key,performance.now());
    }
  }
  useEffect(()=>{
    const ctrl=new AbortController();let alive=true,objectUrl=null;
    started.current=false;ended.current=false;initialized.current=true;
    if(sound&&visibleRef.current)audioEngineRef?.current?.prepare(gift.type);
    watchdog.current=setTimeout(()=>{ctrl.abort();finish();},20000);
    // Download during the notice, without mounting an animated image yet.
    // Unique object URLs restart once per gift; stable file URLs reuse HTTP cache.
    (async()=>{try{
      const response=await fetch('/gifts/'+meta.file,{cache:'force-cache',signal:ctrl.signal});
      if(!response.ok)throw Error('gift download');
      const blob=await response.blob();
      if(!alive||ended.current)return;
      objectUrl=URL.createObjectURL(blob);
      setAsset(objectUrl);
    }catch{if(alive&&!ctrl.signal.aborted)finish();}})();
    return()=>{
      alive=false;ctrl.abort();ended.current=true;initialized.current=false;
      clearTimeout(watchdog.current);clearTimeout(timer.current);stopAudio();
      if(objectUrl)URL.revokeObjectURL(objectUrl);
    };
  },[key]);
  useEffect(()=>{
    if(readyToPlay&&asset&&imageRef.current?.complete){
      if(imageRef.current.naturalWidth)start();else finish();
    }
  },[readyToPlay,asset]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  const style=meta.fullscreen?{position:'fixed',inset:0,width:'100vw',height:'100dvh',objectFit:'contain'}:{position:'fixed',left:'50%',top:'50%',width:`min(${meta.width}vw,${meta.cap}px)`,height:`min(${meta.height}dvh,${Math.round(meta.cap*16/9)}px)`,transform:'translate(-50%,-50%)',objectFit:'contain'};
  if(!readyToPlay||!asset)return null;
  return <img ref={imageRef} alt="" aria-hidden="true"
    src={asset}
    onLoad={start} onError={finish}
    className={meta.fullscreen?'rivyza-premium-gift':undefined}
    style={{...style,visibility:visible?'visible':'hidden',pointerEvents:'none',zIndex:2147481900}}/>;
}
