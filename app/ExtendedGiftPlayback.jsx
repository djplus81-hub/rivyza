"use client";
import { useEffect, useRef } from 'react';
import { extendedGift, giftSound } from './extendedLiveGifts.mjs';

// One instance per confirmed queue event (not optimistic notices or per-recipient tiles).
export default function ExtendedGiftPlayback({gift,visible,onDone,audioEngineRef}) {
  const meta=extendedGift(gift.type);
  const key=gift.animationKey||gift.id;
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
    if(!initialized.current||started.current||ended.current)return;
    started.current=true;
    clearTimeout(watchdog.current);
    timer.current=setTimeout(finish,meta.duration);
    if(visibleRef.current&&sound){
      // Audio remains local to the viewer; only confirmed animation start can trigger it.
      cancelAudio.current=audioEngineRef?.current?.play(gift.type,key,performance.now());
    }
  }
  useEffect(()=>{
    started.current=false;ended.current=false;initialized.current=true;
    if(sound&&visibleRef.current)audioEngineRef?.current?.prepare(gift.type);
    watchdog.current=setTimeout(finish,20000);
    if(imageRef.current?.complete){if(imageRef.current.naturalWidth)start();else finish();}
    return()=>{
      ended.current=true;initialized.current=false;
      clearTimeout(watchdog.current);clearTimeout(timer.current);stopAudio();
    };
  },[key]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  const style=meta.fullscreen?{position:'fixed',inset:0,width:'100vw',height:'100dvh',objectFit:'contain'}:{position:'fixed',left:'50%',top:'50%',width:`min(${meta.width}vw,${meta.cap}px)`,height:`min(${meta.height}dvh,${Math.round(meta.cap*16/9)}px)`,transform:'translate(-50%,-50%)',objectFit:'contain'};
  return <img ref={imageRef} alt="" aria-hidden="true"
    src={'/gifts/'+meta.file+'?play='+encodeURIComponent(key)}
    onLoad={start} onError={finish}
    className={meta.fullscreen?'rivyza-premium-gift':undefined}
    style={{...style,visibility:visible?'visible':'hidden',pointerEvents:'none',zIndex:2147481900}}/>;
}
