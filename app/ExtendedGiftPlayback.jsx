"use client";
import { useEffect, useRef, useState } from 'react';
import { extendedGift, giftSound } from './extendedLiveGifts.mjs';

// One instance per confirmed queue event. Use the browser's native image loader:
// Safari can take too long when we first buffer a large animated WebP into a Blob.
export default function ExtendedGiftPlayback({gift,visible,onDone,audioEngineRef,readyToPlay=true}) {
  const meta=extendedGift(gift.type);
  const key=gift.animationKey||gift.id;
  const url='/gifts/'+meta.file+'?play='+encodeURIComponent(key);
  const [retry,setRetry]=useState(false);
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
      try{cancelAudio.current=audioEngineRef?.current?.play(gift.type,key,performance.now());}catch{}
    }
  }
  function fail(){
    if(ended.current||started.current)return;
    if(!retry){setRetry(true);return;}
    finish();
  }
  useEffect(()=>{
    started.current=false;ended.current=false;initialized.current=true;
    if(sound&&visibleRef.current){try{audioEngineRef?.current?.prepare(gift.type);}catch{}}
    // Prefetch the same native image request during the two-second announcement.
    // The browser does not need to allocate a second in-memory copy of the WebP.
    const link=document.createElement('link');
    link.rel='preload';link.as='image';link.href=url;
    link.setAttribute('fetchpriority','high');document.head.appendChild(link);
    watchdog.current=setTimeout(finish,35000);
    return()=>{
      link.remove();ended.current=true;initialized.current=false;
      clearTimeout(watchdog.current);clearTimeout(timer.current);stopAudio();
    };
  },[key]);
  useEffect(()=>{
    if(readyToPlay&&imageRef.current?.complete){
      if(imageRef.current.naturalWidth)start();else fail();
    }
  },[readyToPlay,retry]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  const style=meta.fullscreen?{position:'fixed',inset:0,width:'100vw',height:'100dvh',objectFit:'contain'}:{position:'fixed',left:'50%',top:'50%',width:`min(${meta.width}vw,${meta.cap}px)`,height:`min(${meta.height}dvh,${Math.round(meta.cap*16/9)}px)`,transform:'translate(-50%,-50%)',objectFit:'contain'};
  if(!readyToPlay)return null;
  return <img key={retry?'retry':'normal'} ref={imageRef} alt="" aria-hidden="true"
    src={retry?url+'&retry=1':url} fetchPriority="high"
    onLoad={start} onError={fail}
    className={meta.fullscreen?'rivyza-premium-gift':undefined}
    style={{...style,visibility:visible?'visible':'hidden',pointerEvents:'none',zIndex:2147481900}}/>;
}
