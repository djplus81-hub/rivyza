"use client";
import { useEffect, useRef } from 'react';
import { extendedGift, giftSound } from './extendedLiveGifts.mjs';

// One instance per confirmed queue event (not optimistic notices or per-recipient tiles).
export default function ExtendedGiftPlayback({gift,visible,onDone}) {
  const meta=extendedGift(gift.type);
  const imageRef=useRef(null), audioRef=useRef(null), started=useRef(false), ended=useRef(false), initialized=useRef(false);
  const watchdog=useRef(null), timer=useRef(null), fadeFrame=useRef(null), audioEpoch=useRef(0);
  const doneRef=useRef(onDone), visibleRef=useRef(visible);
  doneRef.current=onDone; visibleRef.current=visible;
  const sound=giftSound(meta);
  function stopAudio(){
    audioEpoch.current++;
    if(fadeFrame.current!==null)cancelAnimationFrame(fadeFrame.current);
    fadeFrame.current=null;
    const audio=audioRef.current;
    if(audio){audio.pause();audio.removeAttribute('src');audio.load();}
    audioRef.current=null;
  }
  function finish(){
    if(ended.current)return;
    ended.current=true;
    clearTimeout(timer.current);clearTimeout(watchdog.current);
    stopAudio();
    doneRef.current(gift.animationKey||gift.id);
  }
  function start(){
    if(!initialized.current||started.current||ended.current)return;
    started.current=true;
    clearTimeout(watchdog.current);
    timer.current=setTimeout(finish,meta.duration);
    if(!visibleRef.current||!sound||!audioRef.current)return;
    const audio=audioRef.current,epoch=++audioEpoch.current,at=performance.now();
    // Never change the LIVE audio track. Browser-blocked sound is a silent visual, not a failure.
    audio.volume=0;
    try{
      Promise.resolve(audio.play()).then(()=>{
        if(epoch!==audioEpoch.current||ended.current||!visibleRef.current)return;
        const ms=performance.now()-at;
        if(ms>=meta.duration-350){stopAudio();return;}
        try{audio.currentTime=ms/1000;}catch{}
        const tick=()=>{
          if(epoch!==audioEpoch.current||ended.current||!visibleRef.current)return;
          const elapsed=performance.now()-at;
          if(elapsed>=meta.duration){stopAudio();return;}
          audio.volume=sound.gain*Math.min(1,elapsed/160,Math.max(0,(meta.duration-elapsed)/450));
          fadeFrame.current=requestAnimationFrame(tick);
        };
        tick();
      }).catch(()=>{if(epoch===audioEpoch.current)stopAudio();});
    }catch{stopAudio();}
  }
  useEffect(()=>{
    started.current=false;ended.current=false;initialized.current=true;
    if(sound){const audio=new Audio(sound.src);audio.preload='auto';audioRef.current=audio;audio.load();}
    watchdog.current=setTimeout(finish,20000);
    if(imageRef.current?.complete){if(imageRef.current.naturalWidth)start();else finish();}
    return()=>{
      ended.current=true;initialized.current=false;
      clearTimeout(watchdog.current);clearTimeout(timer.current);stopAudio();
    };
  },[gift.animationKey||gift.id]);
  useEffect(()=>{if(!visible)stopAudio();},[visible]);
  return <img ref={imageRef} alt="" aria-hidden="true"
    src={'/gifts/'+meta.file+'?play='+encodeURIComponent(gift.animationKey||gift.id)}
    onLoad={start} onError={finish}
    style={{visibility:visible?'visible':'hidden',position:'fixed',left:'50%',top:'50%',width:`min(${meta.width}vw,${meta.cap}px)`,height:`min(${meta.height}dvh,${Math.round(meta.cap*16/9)}px)`,transform:'translate(-50%,-50%)',objectFit:'contain',pointerEvents:'none',zIndex:2147481900}}/>;
}
