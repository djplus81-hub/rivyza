"use client";
import {useEffect,useRef,useState} from 'react';
import {oneShotGiftBytes} from './oneShotGiftBytes.mjs';
import GiftPlaybackWatermark from './GiftPlaybackWatermark.jsx';

const BASE='https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-gift-animations/';
const remote=Object.freeze({butterfly:'Butterflv.webp'});
const local=Object.freeze({star:'legacy/star.webp',heart:'legacy/heart.webp',rose:'legacy/rose.webp',diamond:'legacy/diamond.webp',crown:'legacy/crown.webp',rocket:'legacy/rocket.webp',fire:'legacy/fire.webp',rainbow:'legacy/rainbow.webp',trophy:'legacy/trophy.webp',planet:'legacy/planet.webp',lion:'Leon_Dorado.webp',guitar:'Guitarra_Neon.webp',motorcycle:'Motocicleta.webp',dolphin:'Delfin_Cristal.webp',dragon:'Dragon_Esmeralda.webp',earthquake:'terremoto.webp'});
const centered=new Set(['guitar','motorcycle','dolphin','dragon']);

// This component stays mounted for the entire confirmed event. The visual is
// never mounted before loop normalization, and positioning changes do not reload it.
export default function LegacyGiftPlayback({gift,visible,geometry,slots,warxRunning,onDone,onPrepared,readyToPlay=true}) {
  const key=gift.animationKey||gift.id;
  const needsWatermark=gift.type==='earthquake';
  const [asset,setAsset]=useState(null),[markVisible,setMarkVisible]=useState(false);
  const started=useRef(false),finished=useRef(false),timer=useRef(null),watchdog=useRef(null),doneRef=useRef(onDone),preparedRef=useRef(onPrepared);
  doneRef.current=onDone;preparedRef.current=onPrepared;
  function finish(){
    if(finished.current)return;
    finished.current=true;setMarkVisible(false);clearTimeout(timer.current);clearTimeout(watchdog.current);
    doneRef.current(key);
  }
  useEffect(()=>{
    const ctrl=new AbortController();let alive=true,objectUrl=null;
    started.current=false;finished.current=false;setMarkVisible(false);
    watchdog.current=setTimeout(()=>{ctrl.abort();finish();},45000);
    (async()=>{try{
      const name=local[gift.type]||remote[gift.type];if(!name)throw Error('unknown legacy gift');
      const response=await fetch((local[gift.type]?'/gifts/':BASE)+name,{cache:'force-cache',signal:ctrl.signal});
      if(!response.ok)throw Error('gift download');
      const {bytes,duration,mime}=oneShotGiftBytes(await response.arrayBuffer());
      if(!alive||finished.current)return;
      objectUrl=URL.createObjectURL(new Blob([bytes],{type:mime}));
      setAsset({src:objectUrl,duration});
      clearTimeout(watchdog.current);
      watchdog.current=setTimeout(finish,12000);
      preparedRef.current?.(key);
    }catch{if(alive&&!ctrl.signal.aborted)finish();}})();
    return()=>{alive=false;ctrl.abort();clearTimeout(timer.current);clearTimeout(watchdog.current);if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[key]);
  function start(){
    if(!readyToPlay||!asset||started.current||finished.current)return;
    started.current=true;if(needsWatermark)setMarkVisible(true);clearTimeout(watchdog.current);
    timer.current=setTimeout(finish,asset.duration);
  }
  if(!readyToPlay||!asset)return null;
  let show=visible,style;
  if(gift.type==='earthquake'){
    style={position:'fixed',inset:0,width:'100%',height:'100%',objectFit:'fill'};
  }else if(centered.has(gift.type)){
    style={position:'fixed',left:'50%',top:'50%',width:'min(86vw,400px)',height:'min(72dvh,710px)',transform:'translate(-50%,-50%)',objectFit:'contain'};
  }else{
    // Existing measured tile anchor or shared group/WARX anchor. A single event
    // has one visual even when it credits more than one target.
    const gaming=slots===5&&!warxRunning;
    const points=geometry?.tiles?.filter(p=>gift.targets.includes(p.id))||[];
    const rect=geometry?.stage?.getBoundingClientRect();
    const x=gaming?'50%':rect&&points.length?rect.left+points.reduce((sum,p)=>sum+p.x,0)/points.length:0;
    const y=gaming?'50%':rect&&points.length?rect.top+points.reduce((sum,p)=>sum+p.y,0)/points.length:0;
    const multiplier=gift.type==='star'?0.84375:gift.type==='heart'?0.63:gift.type==='rose'?0.65:gift.type==='crown'?0.8:gift.type==='rocket'?0.65:1;
    const size=(geometry?.size||0)*multiplier;
    show=show&&!!geometry&&(gaming||!!(rect&&points.length));
    style={position:'fixed',left:x,top:y,width:size,height:size,transform:'translate(-50%,-50%)',objectFit:'contain'};
  }
  return <><img alt="" aria-hidden="true" src={asset.src} onLoad={start} onError={finish}
    style={{...style,visibility:show?'visible':'hidden',pointerEvents:'none',zIndex:1050,animation:'none'}}/>
    <GiftPlaybackWatermark visible={show&&needsWatermark&&markVisible}/></>;
}

