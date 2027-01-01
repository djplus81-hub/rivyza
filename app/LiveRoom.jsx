"use client";
import {GIFT_ASSET_BASE} from "./giftStorage.mjs";
import {giftDisplayName,giftSendNotice} from "./giftLocale.mjs";
import {giftTraySceneAspect,giftTrayContainAspect} from './giftTrayArtwork.mjs';
import {uiText,uiCopy,localeFormat,loadLocaleCatalog,uiTemplate} from "./rivyzaLocale.mjs";
import {readAppLanguage,publicLanguage,getLanguageDefinition} from "./rivyzaLocale.mjs";
import {heartRipple} from "./heartRipple";
import {liveStartOptions} from './liveLaunchIntent.mjs';
import LiveChatSafetyPanel from './LiveChatSafetyPanel';
import {moderationReason,getVerifiedChatMessage,isChatId} from './LiveChatSafety.mjs';

import {useCheckers,CheckersBoard} from './LiveCheckers';
import {useDomino,DominoBoard} from './LiveDomino';
import {useChess,ChessBoard} from './LiveChess';
import useLiveLayout from './useLiveLayout';
import useScreenWakeLock from './useScreenWakeLock';
import { useCallback, useEffect, useState, useRef } from 'react';
import { LIVE_DEEPAR_EFFECTS } from './liveDeepAREffects';
import LiveStickers from './LiveStickers';
import LiveParticipation from './LiveParticipation';
import LiveVoiceEffects from './LiveVoiceEffects';
import {isMusicPilotOwner,useDirectMixedCapture,directAudioMode,directCaptureOptions,DIRECT_MIX_CAPTURE,CONVERSATION_MIX_CAPTURE,DIRECT_MIX_BITRATE,inspectDirectMixedCapture} from './directAudioPilot.mjs';
import {DirectAudioLobbyChoice,DirectAudioLiveControl} from './DirectAudioPilotControl.jsx';
import LiveCreatorShell from './LiveCreatorShell.jsx';
import {makeAudioTrialRecord,readAudioTrialRecord,writeAudioTrialRecord,readMusicSenderStats,accumulateMusicSenderStats,classifyMusicDeviceFailure} from './directAudioTrialDiagnostics.mjs';
import { createPortal } from 'react-dom';
import { LiveKitRoom, RoomAudioRenderer, VideoTrack, useTracks, useLocalParticipant, useParticipants, useRoomContext } from '@livekit/components-react';
import { Track, RoomEvent, DisconnectReason, Room } from 'livekit-client';
import '@livekit/components-styles';
import {extendedGift,extendedGiftAt,LIVE_GIFT_GRID} from './extendedLiveGifts.mjs';
import ExtendedGiftPlayback from './ExtendedGiftPlayback';
import LegacyGiftPlayback from './LegacyGiftPlayback';
import {createLiveGiftAudio} from './liveGiftAudio.mjs';
import {CAPTAIN_GUEST_WARX,isCaptainGuestWarx} from './warxRoster.mjs';
import {WarxTeamArena,WarxLobby,WarxAcceptDialog,WarxPending} from './WarxArena.jsx';

const CENTER_GIFT_FILES=Object.freeze({
 guitar:'Guitarra_Neon.webp', motorcycle:'Motocicleta.webp',
 dolphin:'Delfin_Cristal.webp', dragon:'Dragon_Esmeralda.webp'
});
const isCenterGift=type=>Object.hasOwn(CENTER_GIFT_FILES,type)||!!extendedGift(type);


function WarxRemoteTile({id,roomId,supabase,muted,name,onMute,es,lang=es?"es":"en",avatar,accent}){
 const video=useRef(null),audio=useRef(null);const [status,setStatus]=useState('connecting');const [hasVideo,setHasVideo]=useState(false);const [photo,setPhoto]=useState(avatar||'');useEffect(()=>{let alive=true;setPhoto(avatar||'');supabase.from('profiles').select('avatar_url').eq('id',id).maybeSingle().then(({data})=>{if(alive&&data?.avatar_url)setPhoto(data.avatar_url);});return()=>{alive=false;};},[id,avatar,supabase]);
 useEffect(()=>{let alive=true;const remote=new Room({adaptiveStream:true,dynacast:true});const attach=(track,pub,p)=>{if(!alive||p.identity!==id)return;const el=track.kind==='video'?video.current:audio.current;if(el){track.attach(el);el.play().catch(()=>{});if(track.kind==='video')setHasVideo(!pub.isMuted);}};const detach=(track)=>{track.detach();if(track.kind==='video')setHasVideo(false);};const subscribe=(pub,p)=>{if(p.identity===id&&(pub.kind==='video'||pub.kind==='audio'))pub.setSubscribed(true);};
 remote.on(RoomEvent.TrackSubscribed,attach).on(RoomEvent.TrackUnsubscribed,detach).on(RoomEvent.TrackPublished,subscribe).on(RoomEvent.TrackMuted,(pub,p)=>{if(p.identity===id&&pub.kind==='video')setHasVideo(false);}).on(RoomEvent.TrackUnmuted,(pub,p)=>{if(p.identity===id&&pub.kind==='video'&&pub.track)setHasVideo(true);});
 (async()=>{try{const {data:{session}}=await supabase.auth.getSession();if(!session||!roomId)throw Error('Missing room');const res=await fetch('/api/live',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action:'token',roomId,preview:true})});const d=await res.json();if(!res.ok)throw Error(d.error);if(!alive)return;await remote.connect(d.serverUrl,d.token,{autoSubscribe:false});if(!alive){remote.disconnect();return;}remote.remoteParticipants.forEach(p=>p.trackPublications.forEach(pub=>subscribe(pub,p)));setStatus('connected');}catch{if(alive)setStatus('error');}})();return()=>{alive=false;remote.disconnect();};},[id,roomId,supabase]);
 return <div data-gift-recipient={id} style={{position:'relative',background:'#161323',minWidth:0,overflow:'hidden',aspectRatio:'3 / 4',boxSizing:'border-box',border:'2px solid '+accent,borderRadius:12,boxShadow:'inset 0 0 10px '+accent}}><video ref={video} autoPlay playsInline muted style={{width:'100%',height:'100%',objectFit:'cover'}}/><audio ref={audio} autoPlay muted={muted}/>{!hasVideo&&<div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#161323'}}>{photo?<img src={photo} alt="" style={{width:'45%',aspectRatio:1,borderRadius:'50%',objectFit:'cover'}}/>:<span style={{fontSize:32,color:'white'}}>👤</span>}</div>}{status!=='connected'&&<span style={{position:'absolute',top:'45%',left:0,right:0,textAlign:'center',color:'white'}}>{status==='error'?(uiText(lang,'Sin conexión','Connection failed')):(uiText(lang,'Conectando…','Connecting…'))}</span>}<span style={{position:'absolute',top:8,right:8,color:'white',zIndex:2,background:'#0009',padding:'2px 4px',borderRadius:6,fontSize:10,lineHeight:'14px',maxWidth:'calc(100% - 50px)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{name}</span>{onMute&&<button aria-label={muted?uiText(lang,'Activar micrófono del oponente','Unmute opponent'):uiText(lang,'Silenciar micrófono del oponente','Mute opponent')} onClick={onMute} style={{position:'absolute',bottom:'30%',right:8,border:0,borderRadius:20,width:34,height:34,padding:0,margin:0,display:'grid',placeItems:'center',boxSizing:'border-box',lineHeight:1,color:'white',background:muted?'#d9234e':'#0009'}}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/>{muted?<path d="m16 9 6 6m0-6-6 6"/>:<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>}</svg></button>}</div>;
}
const translations = {
  es: { options:'Opciones', microphone:'Micrófono', unmute:'Activar micrófono', camera:'Cámara', cameraOn:'Activar cámara', rearrange:'Mover cámaras', finishMove:'Terminar movimiento', end:'Terminar LIVE', confirm:'¿Quieres terminar el LIVE para todos?', yes:'Sí, terminar LIVE', no:'No', close:'Cerrar bandeja', slots:'Cámaras visibles', leaveCamera:'Bajar a escuchar', leaveLive:'Salir del LIVE', request:'Solicitar subir a cámara', guest:'Invitado', you:'Tú', pending:'Solicitud enviada. Espera la aprobación del anfitrión.', accept:'Aceptar', reject:'Rechazar', requests:'Solicitudes para subir', noRequests:'Sin solicitudes pendientes', requestError:'No se pudo cargar la solicitud', activateAudio:'Activar sonido', soundReady:'Sonido activado', moveHint:'Toca una cámara y después su destino'  },
  en: { options:'Options', microphone:'Microphone', unmute:'Unmute microphone', camera:'Camera', cameraOn:'Turn on camera', rearrange:'Rearrange cameras', finishMove:'Finish rearranging', end:'End LIVE', confirm:'Do you want to end LIVE for everyone?', yes:'Yes, end LIVE', no:'No', close:'Close panel', slots:'Visible cameras', leaveCamera:'Leave Camera', leaveLive:'Leave LIVE', request:'Request to join camera', guest:'Guest', you:'You', pending:'Request sent. Wait for host approval.', accept:'Accept', reject:'Decline', requests:'Camera requests', noRequests:'No pending requests', requestError:'Could not load request', activateAudio:'Enable sound', soundReady:'Sound enabled', moveHint:'Tap a camera and then its destination'  }
};
function getLanguage() {
  if (typeof window === 'undefined') return 'es';
  try{return readAppLanguage(window.localStorage);}catch{return 'es';}
}
// RIVYZA: unified LIVE audio with echo cancellation for every publisher.
const LIVE_AUDIO_CAPTURE = {
  sampleRate: 48000,
  channelCount: 2,
  echoCancellation: true,
  noiseSuppression: false,
  autoGainControl: false,
};
const LIVE_VIDEO_CAPTURE = {resolution:{width:1280,height:720,frameRate:30}};
const LIVE_CAMERA_CONSTRAINTS = {width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30,max:30}};
function liveCanvasSize(width,height){
  const scale=Math.min(1,1280/Math.max(width,height),720/Math.min(width,height));
  return [Math.max(2,Math.round(width*scale/2)*2),Math.max(2,Math.round(height*scale/2)*2)];
}
const LIVE_AUDIO_ROOM_OPTIONS = {
  adaptiveStream:true,
  dynacast:true,
  videoCaptureDefaults:LIVE_VIDEO_CAPTURE,
  audioCaptureDefaults: LIVE_AUDIO_CAPTURE,
  publishDefaults: {
    simulcast:true,
    videoEncoding:{maxBitrate:1800000,maxFramerate:30},
    audioPreset: { maxBitrate: 128000 },
    forceStereo: true,
    dtx: false,
    red: true,
  },
};

const LIVE_DIRECT_AUDIO_ROOM_OPTIONS = {...LIVE_AUDIO_ROOM_OPTIONS,audioCaptureDefaults:DIRECT_MIX_CAPTURE,publishDefaults:{...LIVE_AUDIO_ROOM_OPTIONS.publishDefaults,audioPreset:{maxBitrate:DIRECT_MIX_BITRATE}}};
const LIVE_CONVERSATION_AUDIO_ROOM_OPTIONS = {...LIVE_DIRECT_AUDIO_ROOM_OPTIONS,audioCaptureDefaults:CONVERSATION_MIX_CAPTURE};

const liveSlotMemory = new Map();

const LIVE_LEVEL_XP=[0,1,10,25,50,100,150,220,300,400,500,750,1100,1600,2200,3000,4200,6000,8500,11500,15000,21000,30000,42000,57000,75000,100000,135000,185000,250000,350000,450000,570000,710000,850000,1000000,1300000,1700000,2200000,2600000,3000000,3900000,5100000,6500000,8100000,10000000,13000000,17000000,21000000,25000000,30000000];
const LIVE_LEVEL_GROUPS=[[1,9,'Bronce','Bronze','#c58b61'],[10,19,'Plata','Silver','#c6d3e5'],[20,29,'Oro','Gold','#ffd16b'],[30,39,'Platino','Platinum','#9ce6dd'],[40,49,'Diamante','Diamond','#8db8ff'],[50,50,'Leyenda','Legend','#df9aff']];
function liveLevel(xp){return LIVE_LEVEL_XP.reduce((n,v,i)=>Number(xp)>=v?i:n,0)}
function LiveLevelBadge({level,size=28,lang="es"}){const c=LIVE_LEVEL_GROUPS.find(g=>level>=g[0]&&level<=g[1])?.[4]||'#aaa';return <svg aria-label={uiText(lang,'Nivel ','Level ')+level} width={size} height={size*.75} viewBox="0 0 100 75" style={{verticalAlign:'middle',flexShrink:0}}><path d="M30 20L2 7L12 35L30 48H70L88 35L98 7L70 20" fill={c}/><path d="M50 2L77 18L72 46L50 67L28 46L23 18Z" fill="#21182d" stroke={c} strokeWidth="4"/><text x="50" y="43" fontSize="29" fontWeight="bold" textAnchor="middle" fill={c}>{level}</text></svg>}
function LaserOverlay({room}){
 const frame=useRef(null),pending=useRef([]),ready=useRef(false);
 useEffect(()=>{const flush=()=>{if(!ready.current||!frame.current?.contentWindow)return;for(const d of pending.current.splice(0))frame.current.contentWindow.postMessage(d,location.origin);};
 const onMessage=e=>{if(e.origin===location.origin&&e.source===frame.current?.contentWindow&&e.data?.type==='rivyza-laser-ready'){ready.current=true;flush();}};
 const receive=(bytes,p,k,t)=>{if(p||t!=='rivyza-laser-crown')return;try{const d=JSON.parse(new TextDecoder().decode(bytes));if(d.type==='rivyza-laser'&&[1,30,100].includes(d.v)){pending.current.push(d);flush();}}catch{}};
 window.addEventListener('message',onMessage);room.on(RoomEvent.DataReceived,receive);return()=>{window.removeEventListener('message',onMessage);room.off(RoomEvent.DataReceived,receive);};
 },[room]);
 return createPortal(<iframe ref={frame} title="RIVYZA Laser" onLoad={()=>{ready.current=true;for(const d of pending.current.splice(0))frame.current?.contentWindow?.postMessage(d,location.origin);}} src="/rivyza-laser.html?obs=1" style={{position:'fixed',top:'35%',left:'50%',transform:'translate(-50%,-50%)',width:'min(90vw,480px)',aspectRatio:'900/760',border:0,background:'transparent',pointerEvents:'none',zIndex:2147481902}}/>,document.body);
}
function CameraGrid({ publish, isHost, hostId, isModerator, moderatorIds, onModerate, onStop, onLeaveCamera, onLeaveLive, onError, onViewProfile, onBlocked, blockedUsers, onUnblock, onRequest, onRefreshBlocked, requests, requestsOpen, setRequestsOpen, onRequestDecision, requestNames, requestStatus, supabase, onCancelRequest, lang, user, liveRoomId, welcomeMessage, welcomeVisit, privateVisitId, confirmStop, setConfirmStop, musicPilot=false, directAudio=false, directMode=null, audioModeBusy=false, onChangeDirectAudio, lastAudioTrial, onDirectDiagnostic, onClearAudioTrial }) {
  const tr = uiCopy(lang,translations.es,translations.en);
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: false }]);
  const participants = useParticipants();
  const room = useRoomContext();
  const captureOptions=directAudio?directCaptureOptions(directMode):LIVE_AUDIO_CAPTURE;
  const [directCaptureCheck,setDirectCaptureCheck]=useState(null);
  const directChangeRef=useRef(onChangeDirectAudio),directRejectedRef=useRef(false);directChangeRef.current=onChangeDirectAudio;
  const diagnosticRef=useRef(onDirectDiagnostic);diagnosticRef.current=onDirectDiagnostic;
  // Report the real device input (the SDK mediaStreamTrack might be a processed destination).
  // No audio samples, IDs or device names are captured or reported.
  useEffect(() => {
    let retryTimer=null,alive=true,sampling=false,lastCaptureFingerprint='',samplerState=null,lastPoll=-Infinity;
    const started=performance.now();
    const returnToNormal=(reason,code)=>{
      if(!alive||directRejectedRef.current)return;
      directRejectedRef.current=true;
      diagnosticRef.current?.({state:'returned-normal',reason:code||'capture-error'});
      const why=reason||uiText(lang,"No se verificó el audio directo en este navegador. Se restaura el audio normal.","Direct audio could not be verified on this browser. Restoring normal audio.");
      // Silence the uncertain combined input immediately before reconnecting.
      void room.localParticipant.setMicrophoneEnabled(false).catch(()=>{}).finally(()=>{if(alive)directChangeRef.current?.(false,why,code||'capture-error');});
    };
    const check=(publication,final=false)=>{
      if(!alive||directRejectedRef.current||publication?.source!==Track.Source.Microphone)return;
      const inspected=inspectDirectMixedCapture(publication,directMode);
      lastCaptureFingerprint=JSON.stringify(inspected);
      const settings=inspected.settings;
      console.info('[RIVYZA audio] capture', {
        sampleRate:settings.sampleRate, channelCount:settings.channelCount,
        echoCancellation:settings.echoCancellation, noiseSuppression:settings.noiseSuppression, autoGainControl:settings.autoGainControl,
        requestedMaxBitrate:directAudio?DIRECT_MIX_BITRATE:128000,
      });
      if(!directAudio)return;
      setDirectCaptureCheck(inspected);
      diagnosticRef.current?.({state:inspected.status==='pending'?'requested':inspected.status,captureStatus:inspected.status,settings:inspected.settings,processorActive:inspected.processorActive,inputHint:inspected.inputHint,reason:inspected.reason});
      if(inspected.status==='rejected'||(final&&inspected.status==='unverified')){returnToNormal(undefined,inspected.reason);return;}
      if(inspected.status==='unverified'){
        clearTimeout(retryTimer);retryTimer=setTimeout(()=>check(room.localParticipant.getTrackPublication(Track.Source.Microphone),true),1200);
      }
    };
    const report=publication=>check(publication);
    const refresh = () => report(room.localParticipant.getTrackPublication(Track.Source.Microphone));
    const suspendTrial=()=>{if(directAudio){diagnosticRef.current?.({issueSource:'transport-reconnect'});setDirectCaptureCheck({status:'pending',settings:{}});void room.localParticipant.setMicrophoneEnabled(false).catch(()=>{});}};
    const resumed=()=>{if(directAudio)returnToNormal(uiText(lang,"Conexión recuperada. La prueba directa se desactivó por seguridad.","Connection recovered. The direct test was disabled for safety."),'reconnect');else refresh();};
    // Sample only the opted-in owner's outbound RTP summary; never audio samples,
    // raw stats, stream IDs, IP addresses or device labels. Local record only.
    const sampleStats=async()=>{
      if(!directAudio||!musicPilot||!alive||directRejectedRef.current||sampling)return;
      const elapsed=performance.now()-started;
      if(elapsed>12000&&elapsed-lastPoll<2900)return;
      const publication=room.localParticipant.getTrackPublication(Track.Source.Microphone),track=publication?.track;
      if(!track)return;sampling=true;lastPoll=elapsed;
      try{
        const fingerprint=JSON.stringify(inspectDirectMixedCapture(publication,directMode));
        if(fingerprint!==lastCaptureFingerprint)check(publication);
        const report=await track.getRTCStatsReport?.();
        if(alive&&!directRejectedRef.current){
          const stats=readMusicSenderStats(track,report);
          if(Object.keys(stats).length){
            const result=accumulateMusicSenderStats(samplerState,stats,Math.round(elapsed),!track.isMuted&&track.mediaStreamTrack?.enabled!==false);
            samplerState=result.state;diagnosticRef.current?.(result.patch);
          }
        }
      }catch{}finally{sampling=false;}
    };
    const statsTimer=directAudio&&musicPilot?setInterval(sampleStats,1000):null;
    room.on(RoomEvent.LocalTrackPublished, report);
    room.on(RoomEvent.Reconnecting, suspendTrial);
    room.on(RoomEvent.Reconnected, resumed);
    refresh();
    return () => {
      alive=false;clearTimeout(retryTimer);clearInterval(statsTimer);
      room.off(RoomEvent.LocalTrackPublished, report);
      room.off(RoomEvent.Reconnecting, suspendTrial);
      room.off(RoomEvent.Reconnected, resumed);
    };
  }, [room,directAudio,directMode,musicPilot,lang]);

  const [officialWarning,setOfficialWarning]=useState(null);
  useEffect(()=>{
    let timer;
    const receive=(bytes,participant,kind,topic)=>{
      if(participant||topic!=='rivyza-official-warning-v1')return;
      try{const d=JSON.parse(new TextDecoder().decode(bytes));if(typeof d.message!=='string'||d.message.length>400||!Number.isFinite(d.expiresAt)||d.expiresAt<=Date.now())return;
      clearTimeout(timer);setOfficialWarning(d.message);timer=setTimeout(()=>setOfficialWarning(null),Math.min(30000,d.expiresAt-Date.now()));}catch{}
    };
    room.on(RoomEvent.DataReceived,receive);return()=>{clearTimeout(timer);room.off(RoomEvent.DataReceived,receive);};
  },[room]);
  const [profiles, setProfiles] = useState({});
  // v3.64: Supabase is the authoritative counter for every LIVE participant.
  // LiveKit is only a fast notification channel, never the source of truth.
  const [liveLikes, setLiveLikes] = useState(0);
  const likesRef = useRef(0);
  const [floatingLikes, setFloatingLikes] = useState([]);
  const likeSerial = useRef(0);
  const lastTapAt = useRef(0);
  const pendingLikes = useRef(0);
  const likeBatchTimer = useRef(null);
  const sendingLikes = useRef(false);
  const likesFormat = value => value >= 1000000 ? `${(value / 1000000).toFixed(1).replace(/\.0$/, '')}M` : value >= 1000 ? `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(value);
  const acceptLikes = useCallback(value => {
    const count = Math.max(0, Math.floor(Number(value) || 0));
    // A delayed poll or packet must never make the LIVE count go backwards.
    if (count > likesRef.current) {
      likesRef.current = count;
      setLiveLikes(count);
    }
  }, []);
  const showFloatingLikes = useCallback((amount = 1) => {
    const entries = Array.from({length: Math.min(amount, 4)}, () => ({id: ++likeSerial.current, left: 12 + Math.random() * 65}));
    setFloatingLikes(previous => [...previous.slice(-15), ...entries]);
    entries.forEach(entry => setTimeout(() => setFloatingLikes(previous => previous.filter(item => item.id !== entry.id)), 1450));
  }, []);
  const likeApi = useCallback(async (method, body) => {
    const {data:{session}} = await supabase.auth.getSession();
    if (!session?.access_token) throw new Error('Inicia sesión para dar likes');
    const response = await fetch(method === 'GET'
      ? `/api/live?mode=likes&room=${encodeURIComponent(liveRoomId)}`
      : '/api/live', {
      method,
      headers:{Authorization:`Bearer ${session.access_token}`, ...(method === 'POST' ? {'Content-Type':'application/json'} : {})},
      cache:'no-store',
      ...(method === 'POST' ? {body:JSON.stringify(body)} : {})
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Error al sincronizar likes');
    return result;
  }, [supabase, liveRoomId]);
  const notifyLikes = useCallback((count,amount) => {
    if (room.state !== 'connected') return;
    room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify({type:'count',roomId:liveRoomId,count,amount})),
      {reliable:true,topic:'rivyza-live-likes-v364'}
    ).catch(() => {});
  }, [room,liveRoomId]);
  const flushLikes = useCallback(async () => {
    if (sendingLikes.current || !pendingLikes.current) return;
    sendingLikes.current = true;
    const amount = pendingLikes.current;
    pendingLikes.current = 0;
    const requestId = crypto.randomUUID();
    try {
      // Retrying this requestId is safe: the SQL function deduplicates it.
      let result;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { result = await likeApi('POST', {action:'like',roomId:liveRoomId,amount,requestId}); break; }
        catch (error) { if (attempt === 2) throw error; await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1))); }
      }
      acceptLikes(result.count);
      notifyLikes(result.count,amount);
    } catch (error) {
      console.warn('LIVE likes were not saved:',error);
      onError?.('No se pudieron guardar los likes. Revisa la conexión o instala el SQL v3.64.');
    } finally {
      sendingLikes.current = false;
      if (pendingLikes.current) likeBatchTimer.current = setTimeout(() => { likeBatchTimer.current = null; flushLikes(); }, 250);
    }
  }, [likeApi, liveRoomId, acceptLikes, notifyLikes, onError]);
  useEffect(() => {
    likesRef.current = 0;
    setLiveLikes(0);
    pendingLikes.current = 0;
    return () => { if (likeBatchTimer.current) clearTimeout(likeBatchTimer.current); };
  }, [liveRoomId]);
  useEffect(() => {
    let active = true;
    let busy = false;
    let initialized = false;
    let lastDirectHeart = 0;
    let fallbackTimer = null;
    const refresh = async () => {
      if (busy || sendingLikes.current) return;
      busy = true;
      try {
        const result = await likeApi('GET');
        if (active && !sendingLikes.current) {
          const delta=Math.max(0,Math.floor(Number(result.count)||0)-likesRef.current);
          if(initialized && delta && Date.now()-lastDirectHeart>2000){let remaining=Math.min(delta,30);const tick=()=>{if(!active||!remaining||Date.now()-lastDirectHeart<2000)return;remaining--;showFloatingLikes(1);fallbackTimer=setTimeout(tick,80);};clearTimeout(fallbackTimer);tick();}
          acceptLikes(result.count);
          initialized=true;
        }
      } catch (error) { console.warn('LIVE likes refresh:', error); }
      finally { busy = false; }
    };
    const receive = (payload, sender, _kind, topic) => {
      if (topic !== 'rivyza-live-likes-v364' || !sender?.identity) return;
      try {
        const data = JSON.parse(new TextDecoder().decode(payload));
        if(data?.type==='heart' && data.roomId===liveRoomId && sender.identity!==room.localParticipant.identity){lastDirectHeart=Date.now();clearTimeout(fallbackTimer);showFloatingLikes(1);return;}
        if (data?.type === 'count' && data.roomId === liveRoomId) {
          const delta=Math.max(0,Math.floor(Number(data.count)||0)-likesRef.current);
          acceptLikes(data.count);
          if(sender.identity!==room.localParticipant.identity && delta && Date.now()-lastDirectHeart>2000){let remaining=Math.min(delta,30);const tick=()=>{if(!active||!remaining||Date.now()-lastDirectHeart<2000)return;remaining--;showFloatingLikes(1);fallbackTimer=setTimeout(tick,80);};clearTimeout(fallbackTimer);tick();}
          refresh();
        }
      } catch {}
    };
    room.on(RoomEvent.DataReceived, receive);
    room.on(RoomEvent.Reconnected, refresh);
    refresh();
    const timer = setInterval(refresh, 1000);
    return () => {
      active = false;
      clearInterval(timer);
      clearTimeout(fallbackTimer);
      room.off(RoomEvent.DataReceived, receive);
      room.off(RoomEvent.Reconnected, refresh);
    };
  }, [room, liveRoomId, likeApi, acceptLikes, showFloatingLikes]);
  const giveLike = useCallback(() => {
    const now = Date.now();
    if (now - lastTapAt.current < 75) return;
    lastTapAt.current = now;
    showFloatingLikes();
    if(room.state==='connected')room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({type:'heart',roomId:liveRoomId})),{reliable:true,topic:'rivyza-live-likes-v364'}).catch(()=>{});
    pendingLikes.current += 1;
    if (!likeBatchTimer.current) {
      likeBatchTimer.current = setTimeout(() => {
        likeBatchTimer.current = null;
        flushLikes();
      }, 250);
    }
  }, [flushLikes, showFloatingLikes, room, liveRoomId]);
  // v3.65: public Top 8 for all LIVE participants.
  const [likesTopOpen, setLikesTopOpen] = useState(false);
  const [likesTop, setLikesTop] = useState([]);
  const [likesTopLoading, setLikesTopLoading] = useState(false);
  const refreshLikesTop = useCallback(async () => {
    if (!liveRoomId) return;
    try {
      const {data:{session}} = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const response = await fetch(`/api/live?mode=likes_top&room=${encodeURIComponent(liveRoomId)}`, {
        headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store'
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo cargar el Top 8');
      setLikesTop(Array.isArray(result.top) ? result.top.slice(0,8) : []);
    } catch (error) { console.warn('LIVE likes Top 8:',error); onError?.('No se pudo cargar el Top 8: ' + (error?.message || 'Comprueba el SQL de likes.')); }
    finally { setLikesTopLoading(false); }
  }, [liveRoomId,supabase,onError]);
  useEffect(() => {
    if (!likesTopOpen) return;
    setLikesTopLoading(true);
    refreshLikesTop();
    const timer = setInterval(refreshLikesTop, 1800);
    return () => clearInterval(timer);
  }, [likesTopOpen,refreshLikesTop]);
  useEffect(() => { setLikesTopOpen(false); setLikesTop([]); }, [liveRoomId]);
  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewerSelected, setViewerSelected] = useState(null);
  const [incomingInvite, setIncomingInvite] = useState(null);
  const [inviteStatus, setInviteStatus] = useState('');
  const inviteConfirmationTimer = useRef(null);
  const inviteConfirmationDeadline = useRef(0);
  const clearInviteConfirmation = useCallback(() => {
    clearTimeout(inviteConfirmationTimer.current);
    inviteConfirmationTimer.current = null;
    inviteConfirmationDeadline.current = 0;
    setInviteStatus('');
  }, []);
  const showInviteConfirmation = useCallback((message) => {
    clearTimeout(inviteConfirmationTimer.current);
    inviteConfirmationDeadline.current = Date.now() + 5000;
    setInviteStatus(message);
    inviteConfirmationTimer.current = setTimeout(clearInviteConfirmation, 5000);
  }, [clearInviteConfirmation]);
  useEffect(() => {
    const check = () => {
      if (inviteConfirmationDeadline.current && Date.now() >= inviteConfirmationDeadline.current) clearInviteConfirmation();
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearTimeout(inviteConfirmationTimer.current);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [clearInviteConfirmation]);
  const [requestTab,setRequestTab]=useState('requests');
  const [inviteSlot,setInviteSlot]=useState(null);
  useEffect(()=>{if(!requestsOpen)setInviteSlot(null)},[requestsOpen]);
  const [inviteBusy,setInviteBusy]=useState(false);
  // The authenticated server is authoritative; delivery does not depend on WebRTC data.
  useEffect(() => {
    if (publish || !user?.id || !liveRoomId) { setIncomingInvite(null); return; }
    let active = true, busy = false;
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const {data:{session}} = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const response = await fetch(`/api/live?mode=incoming_invite&room=${encodeURIComponent(liveRoomId)}`, {
          headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store'
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Invitation lookup failed');
        if (active) setIncomingInvite(previous => previous?.inviteId === result.invite?.inviteId ? previous : result.invite || null);
      } catch (e) { console.warn('LIVE invitation lookup:',e); }
      finally { busy = false; }
    };
    const receive = (_payload,_sender,_kind,topic) => { if (topic === 'rivyza-live-invite') refresh(); };
    room.on(RoomEvent.DataReceived,receive);
    refresh();
    const timer = setInterval(refresh,2000);
    return () => { active=false; clearInterval(timer); room.off(RoomEvent.DataReceived,receive); };
  }, [room,liveRoomId,publish,user?.id,supabase]);
  async function inviteViewer(id) {
    if (!(isHost || isModerator) || !id || id === room.localParticipant.identity) return;
    clearInviteConfirmation();
    try {
      const result = await onModerate('invite_create',{guestId:id,slot:inviteSlot});
      setViewerSelected(null);
      setRequestsOpen(false);setInviteSlot(null);
      showInviteConfirmation(uiText(lang,"Invitación enviada","Invitation sent"));
      // Optional fast notification only. The saved invitation remains deliverable.
      try {
        const data = new TextEncoder().encode(JSON.stringify({type:'camera-invite',to:id,roomId:liveRoomId,inviteId:result.inviteId}));
        room.localParticipant.publishData(data,{reliable:true,destinationIdentities:[id],topic:'rivyza-live-invite'}).catch(e=>console.warn('LIVE invite fast notification:',e));
      } catch (e) { console.warn('LIVE invite fast notification:',e); }
    } catch (e) { const message=(uiText(lang,'No se pudo enviar la invitación: ','Could not send invitation: '))+(e.message || 'Error'); clearInviteConfirmation();setInviteStatus(message);onError?.(message); }
  }

  // Preview connections are media-only: never counted as LIVE attendees.
  const [previewIds,setPreviewIds]=useState([]);
  const previewIdsRef=useRef(new Set());
  const [presenceRevision,setPresenceRevision]=useState(0);
  // A welcome is acknowledged by the viewer, not merely by publishData resolving.
  const welcomeSent=useRef(new Set());
   const welcomeReceived=welcomeVisit;
  const welcomeLastAttempt=useRef(new Map());
  const markPreview=useCallback(id=>{
    if(!id)return;
    previewIdsRef.current.add(id);
    setPreviewIds([...previewIdsRef.current]);
  },[]);
  useEffect(()=>{
    const receive=(payload,sender,_kind,topic)=>{
      if(topic!=='rivyza-preview-presence'||!sender?.identity)return;
      markPreview(sender.identity);
    };
    const disconnect=p=>{
      previewIdsRef.current.delete(p.identity);
      setPreviewIds([...previewIdsRef.current]);
    };
    room.on(RoomEvent.DataReceived,receive);
    room.on(RoomEvent.ParticipantDisconnected,disconnect);
    return()=>{room.off(RoomEvent.DataReceived,receive);room.off(RoomEvent.ParticipantDisconnected,disconnect)};
  },[room,markPreview]);
  const realParticipants=participants.filter(p=>!p.identity.startsWith('preview-')&&!previewIds.includes(p.identity));
  // The host is not a viewer, regardless of camera or publishing status.
  const visibleViewers = realParticipants.filter(p => p.identity !== hostId && !(isHost && p.identity === room.localParticipant.identity)).sort((a,b) =>
    (profiles[a.identity]?.display_name || a.name || '').localeCompare(profiles[b.identity]?.display_name || b.name || '')
  );

  const recentEntries = useRef(new Map());
  const activityNames = useRef(new Map());
  const activityPending = useRef(new Map());
  const latestProfiles = useRef(profiles);
  latestProfiles.current = profiles;
  const validActivityName = value => {
    const name = typeof value === 'string' ? value.trim() : '';
    return name && !/^(usuario|user|guest|invitado|unknown)$/i.test(name) ? name : '';
  };
  async function resolveActivityName(id, hint) {
    const cached = activityNames.current.get(id);
    if (cached) return cached;
    for (let attempt = 0; attempt < 6; attempt++) {
      const profile = latestProfiles.current[id];
      let name = validActivityName(profile?.display_name) || validActivityName(profile?.username);
      if (!name) {
        try {
          const {data} = await supabase.from('profiles').select('display_name,username').eq('id',id).maybeSingle();
          name = validActivityName(data?.display_name) || validActivityName(data?.username);
        } catch {}
      }
      name = name || validActivityName(room.remoteParticipants.get(id)?.name) || validActivityName(hint);
      if (name) { activityNames.current.set(id,name); return name; }
      if (attempt < 5) await new Promise(resolve => setTimeout(resolve,500 * (attempt+1)));
    }
    return '';
  }
  function registerActivityJoin(id, hint) {
    if (!id || id.startsWith('preview-') || previewIdsRef.current.has(id)) return Promise.resolve('');
    if (recentEntries.current.has(id)) return Promise.resolve(recentEntries.current.get(id));
    if (activityPending.current.has(id)) return activityPending.current.get(id).promise;
    const visit = {at:Date.now(),leftAt:0,promise:null};
    activityPending.current.set(id,visit);
    visit.promise = (async () => {
      const name = await resolveActivityName(id,hint);
      if (activityPending.current.get(id) !== visit) return '';
      activityPending.current.delete(id);
      if (!name || previewIdsRef.current.has(id)) return '';
      publishActivity({id:crypto.randomUUID(),name:'LIVE',activityId:id,text:`${name} entró al LIVE`,system:true,at:visit.at});
      if (visit.leftAt) publishActivity({id:crypto.randomUUID(),name:'LIVE',activityId:id,text:`${name} salió del LIVE`,system:true,at:visit.leftAt});
      else recentEntries.current.set(id,name);
      return name;
    })();
    return visit.promise;
  }
  function registerActivityLeave(id) {
    const pending = activityPending.current.get(id);
    if (pending) { pending.leftAt = pending.leftAt || Date.now(); return; }
    const name = recentEntries.current.get(id);
    if (!name) return;
    recentEntries.current.delete(id);
    publishActivity({id:crypto.randomUUID(),name:'LIVE',activityId:id,text:`${name} salió del LIVE`,system:true,at:Date.now()});
  }
  useEffect(() => () => {
    activityPending.current.clear();
    activityNames.current.clear();
    recentEntries.current.clear();
  }, [liveRoomId]);
  const [speakers, setSpeakers] = useState([]);
  // v3.23: Persistent chat by LIVE room, with local reading-position memory.
  const historyKey = `rivyza-live-chat-v323:${liveRoomId}:${user?.id || 'viewer'}`;
  const scrollKey = `${historyKey}:scroll`;
  const chatRef = useRef(null);
  const gridRef = useRef(null);
  const cameraTap=useRef(null);
  useEffect(()=>()=>{clearTimeout(cameraTap.current?.timer);cameraTap.current=null;},[liveRoomId]);
  function cameraLikeTap(e,action){
    const now=Date.now(),last=cameraTap.current;
    if(last&&now-last.time<320&&Math.hypot(e.clientX-last.x,e.clientY-last.y)<55){
      clearTimeout(last.timer);cameraTap.current=null;
      heartRipple(e.clientX,e.clientY);giveLike();return;
    }
    if(last){clearTimeout(last.timer);last.action?.();}
    const next={time:now,x:e.clientX,y:e.clientY,action};
    next.timer=setTimeout(()=>{if(cameraTap.current===next){cameraTap.current=null;action?.();}},320);
    cameraTap.current=next;
  }
  const [chatBoundary, setChatBoundary] = useState(null);
  const [chatReadingOld, setChatReadingOld] = useState(false);
  const readingOld = useRef(false);
  const restoringChat = useRef(true);
  const [chat, setChat] = useState(() => {
    try { const rows = JSON.parse(localStorage.getItem(historyKey) || '[]'); return Array.isArray(rows) ? rows.filter(m=>!m.privateWelcome) : []; }
    catch { return []; }
  });
  const [chatNotice, setChatNotice] = useState('');
  const [chatSafetyOpen,setChatSafetyOpen]=useState(false);
  useEffect(()=>setChatSafetyOpen(false),[liveRoomId]);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(true);
  const previousHeight = useRef(null);
  const chatBusy = useRef(false);
  const appendChat = useCallback(entry => {
    setChat(items => {
      if (items.some(m => m.id === entry.id)) return items;
      return [...items, {...entry, at:entry.at || Date.now()}]
        .sort((a,b) => (a.at || 0) - (b.at || 0) || String(a.id).localeCompare(String(b.id))).slice(-5000);
    });
  }, []);
  useEffect(() => {
    try { localStorage.setItem(historyKey, JSON.stringify(chat.filter(m=>!m.privateWelcome).slice(-500))); } catch {}
  }, [chat, historyKey]);
  useEffect(() => {
    const node = chatRef.current;
    if (!node) return;
    if (previousHeight.current !== null) {
      node.scrollTop += node.scrollHeight - previousHeight.current;
      previousHeight.current = null;
      return;
    }
    if (restoringChat.current) {
      restoringChat.current = false;
      try {
        const saved = JSON.parse(localStorage.getItem(scrollKey) || 'null');
        if (saved?.atBottom === false) {
          node.scrollTop = Math.max(0, saved.top || 0);
          readingOld.current = true;
          setChatReadingOld(true);
        } else node.scrollTop = node.scrollHeight;
      } catch { node.scrollTop = node.scrollHeight; }
    } else if (!readingOld.current) node.scrollTop = node.scrollHeight;
  }, [chat, scrollKey]);
  // El chat puede desplazarse en TODOS los modos; solo el modo 14 recorta
  // la parte que invadiría la rejilla. Se mide la rejilla real, no valores fijos.
  const onChatScroll = () => {
    const el = chatRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight <= 28;
    readingOld.current = !bottom;
    setChatReadingOld(!bottom);
    try { localStorage.setItem(scrollKey, JSON.stringify({atBottom:bottom, top:el.scrollTop})); } catch {}
  };
  // LIVE activity is stored as regular chat events so it remains in history.
  const eventDetails = (entry) => {
    if (!entry.system) return null;
    const body = String(entry.text || '');
    const entering = body.endsWith(' entró al LIVE');
    const leaving = body.endsWith(' salió del LIVE');
    if (!entering && !leaving) return null;
    return { entering, person: body.slice(0, -(entering ? ' entró al LIVE' : ' salió del LIVE').length),
      action: entering ? (uiText(lang,"entró al LIVE","joined LIVE")) : (uiText(lang,"salió del LIVE","left LIVE")) };
  };
  const eventTime = (at) => {
    const d = new Date(at || Date.now());
    return Number.isFinite(d.getTime()) ? d.toLocaleTimeString(localeFormat(lang), {hour:'numeric',minute:'2-digit',hour12:true}) : '';
  };
  const mapSaved = row => ({id:row.client_id, name:row.kind==='event'?'LIVE':row.author_name, authorId:row.author_id, activityId:row.kind==='event'&&String(row.author_name||'').startsWith('LIVE:')?row.author_name.slice(5):undefined,
    text:row.body, system:row.kind === 'event', at:new Date(row.created_at).getTime()});
  const mergeSaved = rows => setChat(items => {
    const byId = new Map(items.map(m => [m.id, m]));
    for (const row of rows) byId.set(row.client_id, mapSaved(row));
    return [...byId.values()].sort((a,b) => (a.at || 0) - (b.at || 0) || String(a.id).localeCompare(String(b.id))).slice(-5000);
  });
  const saveEntry = async (entry, kind='message') => {
    if (!user?.id || !liveRoomId) return false;
    const {error} = await supabase.from('rivyza_live_chat').insert({
      room_id:liveRoomId, client_id:entry.id, author_id:user.id,
      author_name:(kind==='event'&&entry.activityId?'LIVE:'+entry.activityId:(entry.name || room.localParticipant.name || 'Usuario')).slice(0,100),
      body:entry.text.slice(0,300),kind
    });
    if (error) { if(kind==='message')setChatNotice(moderationReason(error,lang)); return false; }
    if(kind==='message')setChatNotice(''); return true;
  };
  // The table is the cross-device source of truth; LiveKit packets remain the low-latency path.
  useEffect(() => {
    if (!supabase || !liveRoomId || !user?.id) return;
    let alive = true;
    const refresh = async () => {
      if (chatBusy.current) return;
      chatBusy.current = true;
      try {
        const {data,error} = await supabase.from('rivyza_live_chat')
          .select('client_id,author_id,author_name,body,kind,created_at')
          .eq('room_id',liveRoomId).order('created_at',{ascending:false}).limit(500);
        if (error) throw error;
        if (alive) { mergeSaved([...(data || [])].reverse()); setHasOlder((data || []).length === 500); }
      } catch (e) {
        if (alive) setChatNotice('No se pudo recuperar el historial. Verifica el SQL v3.23 y la conexión.');
      } finally { chatBusy.current = false; }
    };
    refresh(); const timer = setInterval(refresh, 4500);
    return () => { alive = false; clearInterval(timer); };
  }, [supabase, liveRoomId, user?.id]);
  const loadOlder = async () => {
    if (loadingOlder || !chat.length) return;
    setLoadingOlder(true);
    try {
      const oldest = new Date(Math.min(...chat.map(m => m.at || Date.now()))).toISOString();
      const {data,error} = await supabase.from('rivyza_live_chat')
        .select('client_id,author_id,author_name,body,kind,created_at')
        .eq('room_id',liveRoomId).lt('created_at',oldest)
        .order('created_at',{ascending:false}).limit(250);
      if (error) throw error;
      if (chatRef.current) previousHeight.current = chatRef.current.scrollHeight;
      if (!data?.length) { previousHeight.current = null; setHasOlder(false); }
      else mergeSaved(data);
      if ((data || []).length < 250) setHasOlder(false);
    } catch(e) { previousHeight.current = null; setChatNotice('No se pudieron cargar mensajes anteriores.'); }
    finally { setLoadingOlder(false); }
  };
  // Viewers announce that their chat is ready. LiveKit can connect a viewer
  // before the host's ParticipantConnected handler or the viewer's data listener
  // is ready, so this handshake is retried until the welcome is received.
  useEffect(()=>{
    if(isHost || !user?.id || !liveRoomId)return;

    const request=()=>{
      try{
        if(welcomeReceived.current || room.state!=='connected')return;
        const host=room.remoteParticipants.get(hostId);
        if(!host)return;
        room.localParticipant.publishData(
          new TextEncoder().encode(JSON.stringify({type:'welcome-ready',roomId:liveRoomId})),
          {reliable:true,topic:'rivyza-welcome-ready',destinationIdentities:[hostId]}
        ).catch(()=>{});
      }catch(e){console.warn('Welcome ready request:',e);}
    };
    room.on(RoomEvent.Connected,request);
    room.on(RoomEvent.Reconnected,request);
    room.on(RoomEvent.ParticipantConnected,request);
    request();
    const timer=setInterval(request,2500);
    return()=>{
      clearInterval(timer);
      room.off(RoomEvent.Connected,request);
      room.off(RoomEvent.Reconnected,request);
      room.off(RoomEvent.ParticipantConnected,request);
    };
  },[room,isHost,hostId,liveRoomId,user?.id]);
  useEffect(()=>{
    const receive=(payload,_sender,_kind,topic)=>{
      if(topic!=='rivyza-private-welcome' || _sender?.identity!==hostId || isHost)return;
      try{
        const data=JSON.parse(new TextDecoder().decode(payload));
        if(data.type!=='welcome'||data.roomId!==liveRoomId||!data.text)return;

        if(welcomeReceived.current)return;
        appendChat({id:crypto.randomUUID(),name:'💗 Bienvenida',text:data.text,privateWelcome:true,at:Date.now()});
        welcomeReceived.current=true;
      }catch(e){console.warn('Welcome message',e)}
    };
    room.on(RoomEvent.DataReceived,receive);
    return()=>room.off(RoomEvent.DataReceived,receive);
  },[room,liveRoomId,user?.id,appendChat,isHost,hostId,welcomeReceived]);
  // V20: Supabase Realtime fallback for LIVE presence and private welcomes.
  // Works even if LiveKit's WebRTC data-channel PC manager is closed.
  const welcomeChannelRef = useRef(null);
  useEffect(() => {
    if (!supabase || !liveRoomId || !user?.id) return;
    let active = true;
    let subscribed = false;
    const channel = supabase.channel(`rivyza-live-social-v20:${liveRoomId}`, {
      config: {broadcast: {self: false}}
    });
    welcomeChannelRef.current = channel;
    const announce = (event = 'join') => {
      if (!subscribed || !active || isHost) return;
      channel.send({type:'broadcast',event:'presence',payload:{
        roomId:liveRoomId,userId:user.id,event,visitId:privateVisitId.current,
        name:latestProfiles.current[user.id]?.display_name || latestProfiles.current[user.id]?.username || room.localParticipant.name || ''
      }}).catch(e => console.warn('LIVE presence fallback:',e));
    };
    channel.on('broadcast',{event:'presence'},async ({payload}) => {
      if (!active || !payload || payload.roomId !== liveRoomId || !payload.userId || payload.userId === user.id) return;
      const id = payload.userId;
      if (payload.event === 'join' && room.remoteParticipants.has(id) && previewIdsRef.current.delete(id)) setPreviewIds([...previewIdsRef.current]);
      if (!isHost || previewIdsRef.current.has(id) || (payload.event==='join' && !room.remoteParticipants.has(id))) return;
      if (payload.event === 'join') {
        const name = await registerActivityJoin(id,payload.name);
        const text=(welcomeMessage||'').trim();
        if(active && name && text && payload.visitId && room.remoteParticipants.has(id)) {
          const {error}=await supabase.from('rivyza_live_private_welcome').insert({room_id:liveRoomId,sender_id:user.id,recipient_id:id,visit_id:payload.visitId,body:`${text}\n¡Bienvenido/a, ${name}! ❤️`});
          if(error && error.code!=='23505') console.warn('Private welcome storage:',error);
        }
      } else if (payload.event === 'leave') {
        if (!room.remoteParticipants.has(id)) registerActivityLeave(id);
      }
    });
    channel.subscribe(status => {
      subscribed = status === 'SUBSCRIBED';
      if (subscribed) announce();
    });
    const timer = setInterval(() => {
      if (isHost || !subscribed) return;

      // Keep requesting only until the private welcome arrives; presence remains
      // tracked via the original LiveKit participant events.
      try {announce();} catch {}
    }, 3500);
    const onUnload = () => announce('leave');
    window.addEventListener('pagehide',onUnload);
    return () => {
      if (!isHost) announce('leave');
      active = false;
      clearInterval(timer);
      window.removeEventListener('pagehide',onUnload);
      if (welcomeChannelRef.current === channel) welcomeChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  },[supabase,liveRoomId,user?.id,isHost,welcomeMessage,room,appendChat]);
  // Recipient-only database delivery; never place private welcomes in public chat storage.
  const [mediaRequest,setMediaRequest]=useState(null);
  const mediaSeen=useRef(new Set());
  const mediaCooldown=useRef(new Map());
  useEffect(()=>{
    if(!user?.id || !liveRoomId)return;
    let active=true,busy=false;
    const refresh=async()=>{
      if(busy || room.state!=='connected')return;
      busy=true;
      try{
        if(!isHost && !welcomeReceived.current){
          const {data,error}=await supabase.from('rivyza_live_private_welcome').select('body').eq('room_id',liveRoomId).eq('sender_id',hostId).eq('recipient_id',user.id).eq('visit_id',privateVisitId.current).maybeSingle();
          if(error)throw error;
          if(active && data?.body && !welcomeReceived.current){
            welcomeReceived.current=true;
            appendChat({id:crypto.randomUUID(),name:uiText(lang,"💗 Bienvenida","💗 Welcome"),text:data.body,privateWelcome:true,at:Date.now()});
          }
        }
      }catch(e){console.warn('Private welcome poll:',e);}
      finally{busy=false;}
    };
    refresh();const timer=setInterval(refresh,2000);
    return()=>{active=false;clearInterval(timer);};
  },[supabase,liveRoomId,user?.id,hostId,isHost,room,appendChat,lang]);
  // Authenticated database delivery; LiveKit is not required for signaling.
  useEffect(()=>{
    if(!publish || isHost || !user?.id || !liveRoomId){setMediaRequest(null);return;}
    let active=true,busy=false;
    const refresh=async()=>{
      if(busy)return;busy=true;
      try{
        const {data:{session}}=await supabase.auth.getSession();
        if(!session?.access_token)return;
        const response=await fetch(`/api/live?mode=media_requests&room=${encodeURIComponent(liveRoomId)}`,{headers:{Authorization:`Bearer ${session.access_token}`},cache:'no-store'});
        const result=await response.json();if(!response.ok)throw new Error(result.error);
        if(!active)return;
        const pending=(result.requests||[]).filter(m=>!mediaSeen.current.has(m.id) && !(m.kind==='mic'?room.localParticipant.isMicrophoneEnabled:room.localParticipant.isCameraEnabled));
        setMediaRequest(previous=>pending.find(m=>m.id===previous?.id)||pending[0]||null);
      }catch(e){console.warn('Media request lookup:',e);}finally{busy=false;}
    };
    refresh();const timer=setInterval(refresh,2000);
    return()=>{active=false;clearInterval(timer);};
  },[room,publish,isHost,liveRoomId,user?.id,supabase]);
  async function askMedia(id,kind){
    if(!(isHost||isModerator) || id===hostId || !id)return;
    const key=id+':'+kind,now=Date.now();
    if(now-(mediaCooldown.current.get(key)||0)<15000){onError?.(uiText(lang,"Espera 15 segundos antes de repetir la solicitud.","Wait 15 seconds before requesting again."));return;}
    mediaCooldown.current.set(key,now);
    try{await onModerate('media_request_create',{guestId:id,kind});setTarget(null);}
    catch(e){mediaCooldown.current.delete(key);onError?.((uiText(lang,'No se pudo enviar la solicitud: ','Could not send request: '))+e.message);}
  }
  async function respondMedia(accept){
    const request=mediaRequest;if(!request || mediaSeen.current.has(request.id))return;
    mediaSeen.current.add(request.id);setMediaRequest(null);
    try{
      await onModerate('media_request_resolve',{requestId:request.id,accept});
      if(accept && publish){if(request.kind==='mic')await room.localParticipant.setMicrophoneEnabled(true, captureOptions);else if(!room.localParticipant.isCameraEnabled)await openCameraPreview();}
    }catch(e){onError?.(e.message);}
  }
  const [comment, setComment] = useState('');
  const commentSendingRef = useRef(false);
  const [chatPeople,setChatPeople]=useState({});
  const chatIds=[...new Set(chat.filter(m=>!m.privateWelcome&&(m.system?m.activityId:m.authorId)).map(m=>m.system?m.activityId:m.authorId))].sort().join(',');
  useEffect(()=>{let active=true; const ids=chatIds.split(',').filter(Boolean); (async()=>{for(let i=0;i<ids.length;i+=100){const {data}=await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id',ids.slice(i,i+100));if(active&&data)setChatPeople(old=>({...old,...Object.fromEntries(data.map(p=>[p.id,p]))}));}})();return()=>{active=false};},[chatIds,supabase]);
  const [quickId,setQuickId]=useState(null);
  const [levelRows,setLevelRows]=useState({});
  const [levelPrefs,setLevelPrefs]=useState({});
  const [levelSheet,setLevelSheet]=useState(false);
  const [levelSaving,setLevelSaving]=useState(false);
  const [levelError,setLevelError]=useState('');
  const levelIds=[...new Set([user.id,quickId,...chatIds.split(',')].filter(Boolean))].sort().join(',');
  useEffect(()=>{let active=true;async function refresh(){const ids=levelIds.split(',').filter(Boolean);for(let i=0;i<ids.length;i+=100){const batch=ids.slice(i,i+100);const [a,b]=await Promise.all([supabase.from('rivyza_level_progress').select('user_id,xp').in('user_id',batch),supabase.from('rivyza_level_preferences').select('user_id,show_chat').in('user_id',batch)]);if(!active)return;if(!a.error)setLevelRows(old=>({...old,...Object.fromEntries(batch.map(id=>[id,Number(a.data?.find(v=>v.user_id===id)?.xp||0)]))}));if(!b.error)setLevelPrefs(old=>({...old,...Object.fromEntries(batch.map(id=>[id,b.data?.find(v=>v.user_id===id)?.show_chat!==false]))}));}}refresh();const timer=setInterval(refresh,5000);return()=>{active=false;clearInterval(timer)}},[levelIds,supabase]);
  useEffect(()=>{setLevelSheet(false)},[quickId]);
  async function toggleChatLevel(){if(levelSaving)return;setLevelSaving(true);setLevelError('');try{const next=levelPrefs[user.id]===false;const {error}=await supabase.from('rivyza_level_preferences').upsert({user_id:user.id,show_chat:next});if(error)throw error;setLevelPrefs(old=>({...old,[user.id]:next}));}catch(e){setLevelError(uiText(lang,"No se pudo guardar.","Could not save."))}finally{setLevelSaving(false)}}

  const [quickData,setQuickData]=useState(null);
  const [quickMenu,setQuickMenu]=useState(false);
  const [quickReport,setQuickReport]=useState(false);
  const [quickReason,setQuickReason]=useState('harassment');
  const [quickBusy,setQuickBusy]=useState(false);
  const [quickError,setQuickError]=useState('');
  const es=lang==='es';
  useEffect(()=>{let active=true;setQuickData(null);setQuickMenu(false);setQuickReport(false);setQuickError('');if(!quickId)return; (async()=>{try{const [p,a,b,f,block]=await Promise.all([supabase.from('profiles').select('id,display_name,username,avatar_url,bio').eq('id',quickId).single(),supabase.from('follows').select('*',{count:'exact',head:true}).eq('following_id',quickId),supabase.from('follows').select('*',{count:'exact',head:true}).eq('follower_id',quickId),supabase.from('follows').select('following_id').eq('follower_id',user.id).eq('following_id',quickId).maybeSingle(),supabase.from('rivyza_user_blocks').select('blocked_id').eq('blocker_id',user.id).eq('blocked_id',quickId).maybeSingle()]);if([p,a,b,f,block].some(x=>x.error))throw Error('Profile lookup failed');if(active)setQuickData({...p.data,followers:a.count,following:b.count,followed:!!f.data,blocked:!!block.data});}catch(e){if(active)setQuickError(uiText(lang,"No se pudo cargar el perfil.","Could not load profile."));}})();return()=>{active=false};},[quickId,supabase,user.id,es]);
  async function quickAction(action){if(!quickData||quickBusy||quickId===user.id)return;setQuickBusy(true);setQuickError('');try{let result;if(action==='follow'){if(quickData.blocked)return;result=quickData.followed?await supabase.from('follows').delete().eq('follower_id',user.id).eq('following_id',quickId):await supabase.from('follows').insert({follower_id:user.id,following_id:quickId});if(result.error)throw result.error;setQuickData(d=>({...d,followed:!d.followed,followers:Math.max(0,d.followers+(d.followed?-1:1))}));}else if(action==='block'){if(!window.confirm(uiText(lang,"¿Cambiar bloqueo de esta cuenta?","Change block status for this account?")))return;result=quickData.blocked?await supabase.from('rivyza_user_blocks').delete().eq('blocker_id',user.id).eq('blocked_id',quickId):await supabase.from('rivyza_user_blocks').insert({blocker_id:user.id,blocked_id:quickId});if(result.error)throw result.error;setQuickData(d=>({...d,blocked:!d.blocked}));setQuickMenu(false);}else{result=await supabase.from('rivyza_reports').insert({reporter_id:user.id,target_type:'user',target_id:quickId,reason:quickReason,details:''});if(result.error)throw result.error;setQuickReport(false);setQuickMenu(false);setQuickError(uiText(lang,"Reporte recibido.","Report received."));}}catch(e){setQuickError(e.message||'Error');}finally{setQuickBusy(false);}}
  function chatAvatar(p,name){return p?.avatar_url?<img src={p.avatar_url} alt="" onError={e=>{e.currentTarget.style.display='none';}}/>:<span>{(name||'?').slice(0,1).toUpperCase()}</span>;}

  const [flipping, setFlipping] = useState(false);
  // Mirror is a display preference synchronized with all LIVE participants.
  const [mirrorStates, setMirrorStates] = useState({});
  const mirrorStatesRef = useRef({});
  const mirrorEnabled = mirrorStates[room.localParticipant.identity] === true;
  const [mirrorBusy, setMirrorBusy] = useState(false);
  const updateMirrorState = useCallback((identity, enabled) => {
    if (!identity) return;
    mirrorStatesRef.current = {...mirrorStatesRef.current, [identity]: enabled};
    setMirrorStates(mirrorStatesRef.current);
  }, []);
  useEffect(() => {
    mirrorStatesRef.current = {};
    setMirrorStates({});
    const sendState = (destination) => room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify({type:'mirror-state',enabled:mirrorStatesRef.current[room.localParticipant.identity] === true})),
      {reliable:true,topic:'rivyza-camera-mirror',...(destination ? {destinationIdentities:[destination]} : {})}
    );
    const receiveMirror = (payload, sender, _kind, topic) => {
      if (topic !== 'rivyza-camera-mirror' || !sender?.identity) return;
      try {
        const data = JSON.parse(new TextDecoder().decode(payload));
        if (data?.type === 'mirror-state' && typeof data.enabled === 'boolean')
          updateMirrorState(sender.identity, data.enabled);
        else if (data?.type === 'mirror-request') sendState(sender.identity).catch(() => {});
      } catch {}
    };
    const onConnected = p => { if (p?.identity) sendState(p.identity).catch(() => {}); };
    const onDisconnected = p => {
      const next = {...mirrorStatesRef.current}; delete next[p.identity];
      mirrorStatesRef.current = next; setMirrorStates(next);
    };
    const requestStates = () => room.localParticipant.publishData(
      new TextEncoder().encode(JSON.stringify({type:'mirror-request'})),
      {reliable:true,topic:'rivyza-camera-mirror'}
    ).catch(() => {});
    room.on(RoomEvent.DataReceived, receiveMirror);
    room.on(RoomEvent.ParticipantConnected, onConnected);
    room.on(RoomEvent.ParticipantDisconnected, onDisconnected);
    room.on(RoomEvent.Reconnected, requestStates);
    if (room.state === 'connected') requestStates();
    return () => {
      room.off(RoomEvent.DataReceived, receiveMirror);
      room.off(RoomEvent.ParticipantConnected, onConnected);
      room.off(RoomEvent.ParticipantDisconnected, onDisconnected);
      room.off(RoomEvent.Reconnected, requestStates);
    };
  }, [room, updateMirrorState]);
  // v3.71: Independent Supabase Broadcast path for mirror states. This is
  // intentionally separate from the LiveKit peer-connection data channel:
  // guests can update the host even when LiveKit reports "PC manager is closed".
  const mirrorChannelRef = useRef(null);
  useEffect(() => {
    if (!supabase || !liveRoomId) return;
    const channel = supabase.channel(`rivyza-mirror-v371:${liveRoomId}`, {
      config: {broadcast: {self: false}}
    });
    mirrorChannelRef.current = channel;
    const sendOwn = () => {
      const identity = room.localParticipant.identity;
      if (!identity) return;
      channel.send({type:'broadcast',event:'mirror-state',payload:{
        identity, enabled:mirrorStatesRef.current[identity] === true
      }}).catch(() => {});
    };
    channel.on('broadcast',{event:'mirror-state'},({payload}) => {
      const identity = payload?.identity;
      if (!identity || typeof payload.enabled !== 'boolean') return;
      // Only accept states from people currently connected to this LIVE.
      if (identity !== room.localParticipant.identity && !room.remoteParticipants.has(identity)) return;
      updateMirrorState(identity,payload.enabled);
    });
    channel.on('broadcast',{event:'mirror-request'},sendOwn);
    channel.subscribe(status => {
      if (status === 'SUBSCRIBED') {
        sendOwn();
        channel.send({type:'broadcast',event:'mirror-request',payload:{}}).catch(() => {});
      }
    });
    const timer = setInterval(sendOwn,2500);
    return () => {
      clearInterval(timer);
      if (mirrorChannelRef.current === channel) mirrorChannelRef.current = null;
      supabase.removeChannel(channel);
    };
  },[supabase,liveRoomId,room,updateMirrorState]);
  const broadcastMirrorFallback = useCallback(() => {
    const identity = room.localParticipant.identity;
    if (!identity || !mirrorChannelRef.current) return;
    mirrorChannelRef.current.send({type:'broadcast',event:'mirror-state',payload:{
      identity,enabled:mirrorStatesRef.current[identity] === true
    }}).catch(error => console.warn('Mirror Supabase broadcast:',error));
  },[room]);
  // Keep the mirror visible locally even when LiveKit's data channel is temporarily closed.
  const pendingMirrorRef = useRef(false);
  const sendMirrorState = useCallback(async () => {
    if (room.state !== 'connected') return false;
    const identity = room.localParticipant.identity;
    if (!identity) return false;
    try {
      await room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify({type:'mirror-state',enabled:mirrorStatesRef.current[identity] === true})),
        {reliable:true,topic:'rivyza-camera-mirror'}
      );
      pendingMirrorRef.current = false;
      return true;
    } catch (error) {
      pendingMirrorRef.current = true;
      console.warn('Mirror Camera: synchronization deferred until LiveKit reconnects', error);
      return false;
    }
  }, [room]);
  useEffect(() => {
    const retry = () => { if (pendingMirrorRef.current) void sendMirrorState(); };
    room.on(RoomEvent.Connected, retry);
    room.on(RoomEvent.Reconnected, retry);
    return () => { room.off(RoomEvent.Connected, retry); room.off(RoomEvent.Reconnected, retry); };
  }, [room, sendMirrorState]);
  // v3.70: Periodic state reconciliation for guests/hosts whose LiveKit data
  // channel was not ready at the moment Mirror Camera was toggled.
  // Every client advertises its own state, including OFF, so a missed packet
  // does not leave other participants showing an outdated orientation.
  useEffect(() => {
    const sync = () => {
      if (room.state === 'connected' && room.localParticipant.identity) {
        void sendMirrorState();
      }
    };
    const timer = setInterval(sync, 2500);
    room.on(RoomEvent.Connected, sync);
    room.on(RoomEvent.Reconnected, sync);
    sync();
    return () => {
      clearInterval(timer);
      room.off(RoomEvent.Connected, sync);
      room.off(RoomEvent.Reconnected, sync);
    };
  }, [room, sendMirrorState]);
  async function toggleMirrorCamera() {
    if (mirrorBusy || !room.localParticipant.identity) return;
    const identity = room.localParticipant.identity;
    const enabled = mirrorStatesRef.current[identity] !== true;
    // Local effect must never depend on the data channel being open.
    updateMirrorState(identity, enabled);
    pendingMirrorRef.current = true;
    broadcastMirrorFallback();
    setMirrorBusy(true);
    try { await sendMirrorState(); }
    finally { setMirrorBusy(false); }
  }

  const [facing, setFacing] = useState('user');
  const peopleIds = [...new Set([...participants.map(p => p.identity), user?.id, hostId].filter(Boolean))].sort().join(',');
  useEffect(() => {
    let active = true;
    if (peopleIds) supabase.from('profiles').select('id,display_name,username,avatar_url').in('id', peopleIds.split(',')).then(({data}) => {
      if (active) setProfiles(Object.fromEntries((data || []).map(p => [p.id,p])));
    });
    return () => { active = false; };
  }, [peopleIds, supabase]);
  // The LIVE avatar must come exclusively from the RIVYZA profile.
  // Never use the Google/OAuth avatar or LiveKit metadata as a substitute.
  const [ownRivyzaAvatar, setOwnRivyzaAvatar] = useState('');
  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    supabase.from('profiles').select('avatar_url').eq('id', user.id).maybeSingle()
      .then(({ data }) => { if (active) setOwnRivyzaAvatar(data?.avatar_url || ''); });
    return () => { active = false; };
  }, [supabase, user?.id]);
  const avatarFor = (t) =>
    profiles[t.identity]?.avatar_url ||
    (t.identity === user?.id || t.isLocal ? ownRivyzaAvatar : '') || '';

  const publishActivity = (entry) => {
    appendChat(entry);
    // LiveKit delivers the event immediately; Supabase persists it for reconnects.
    try {
      room.localParticipant.publishData(
        new TextEncoder().encode(JSON.stringify({id:entry.id,text:entry.text,at:entry.at,system:true,activityId:entry.activityId})),
        {reliable:true,topic:'rivyza-chat'}
      ).catch(e => console.warn('LIVE activity broadcast',e));
    } catch(e) { console.warn('LIVE activity broadcast',e); }
    saveEntry(entry,'event');
  };
  useEffect(() => {
    const timers = new Set();
    const entered = p => {
      if (!isHost) return;
      // Allow the preview-only player to identify itself before counting/logging.
      const timer = setTimeout(async()=>{
        if(previewIdsRef.current.has(p.identity) || !room.remoteParticipants.has(p.identity))return;
        const name = await registerActivityJoin(p.identity,p.name);
        if (!name || !room.remoteParticipants.has(p.identity)) return;
        const text=(welcomeMessage||'').trim();
        if(!text || welcomeSent.current.has(p.identity))return;
        const now=Date.now();
        if(now-(welcomeLastAttempt.current.get(p.identity)||0)<2000)return;
        welcomeLastAttempt.current.set(p.identity,now);
        const data={type:'welcome',roomId:liveRoomId,text:`${text}\n¡Bienvenido/a, ${name}! ❤️`};
        try{await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(data)),{reliable:true,topic:'rivyza-private-welcome',destinationIdentities:[p.identity]});}
        catch(e){welcomeLastAttempt.current.delete(p.identity);console.warn('Welcome delivery deferred:',e);}
      },1800);
      timers.add(timer);
    };
    let chatPacketActive=true;
    const pendingChatVerify=new Set(), chatVerifyCooldown=new Map();
    const receive = (bytes, sender, kind, topic) => {
      if (topic !== 'rivyza-chat' || !sender || bytes.byteLength>4096) return;
      try {
        const m = JSON.parse(new TextDecoder().decode(bytes));
        if(!isChatId(m.id)||!isChatId(sender.identity))return;
        // Existing system events are only trusted when sent by the real host.
        if(m.system===true){
          if(sender.identity===hostId && typeof m.text==='string' && m.text.trim())
            appendChat({id:m.id,authorId:sender.identity,activityId:m.activityId,name:'LIVE',text:m.text.slice(0,300),system:true,at:m.at||Date.now()});
          return;
        }
        // The database trigger and RLS are authoritative. LiveKit is only the
        // fast notification path, not a way to bypass filters or forge chat.
        if(pendingChatVerify.has(m.id)||pendingChatVerify.size>=100 ||
           Date.now()-(chatVerifyCooldown.get(sender.identity)||0)<200)return;
        chatVerifyCooldown.set(sender.identity,Date.now());
        pendingChatVerify.add(m.id);
        getVerifiedChatMessage(supabase,liveRoomId,sender.identity,m.id)
          .then(row=>{if(chatPacketActive&&row)appendChat(row);})
          .catch(()=>{}).finally(()=>pendingChatVerify.delete(m.id));
      } catch {}
    };
    const departed = p => {
      welcomeLastAttempt.current.delete(p.identity);
      if (!isHost || previewIdsRef.current.has(p.identity)) return;
       registerActivityLeave(p.identity);
    };
    // Also welcome viewers already connected when the host listener becomes ready.
    // This covers the initial join and the async loading of saved welcome settings.
    if (isHost) {
      room.remoteParticipants.forEach(entered);
    }
    const welcomeReady=(bytes,sender,_kind,topic)=>{
      if(!isHost || topic!=='rivyza-welcome-ready' || !sender?.identity)return;
      try{
        const data=JSON.parse(new TextDecoder().decode(bytes));
        if(data?.type!=='welcome-ready' || data.roomId!==liveRoomId)return;
        if(!room.remoteParticipants.has(sender.identity))return;
        entered(sender);
      }catch(e){console.warn('Welcome ready packet:',e);}
    };
    room.on(RoomEvent.DataReceived,welcomeReady);
    room.on(RoomEvent.ParticipantConnected, entered);
    room.on(RoomEvent.ParticipantDisconnected, departed);
    room.on(RoomEvent.DataReceived, receive);
    return () => {
      chatPacketActive=false;pendingChatVerify.clear();chatVerifyCooldown.clear();
      timers.forEach(clearTimeout);
      room.off(RoomEvent.DataReceived,welcomeReady);
      room.off(RoomEvent.ParticipantConnected, entered);
      room.off(RoomEvent.ParticipantDisconnected, departed);
      room.off(RoomEvent.DataReceived, receive);
    };
  }, [room, appendChat, isHost, hostId, liveRoomId, user?.id, welcomeMessage, supabase]);
  async function sendComment(e) {
    e.preventDefault();
    const draft = comment;
    const text = draft.trim().slice(0,300);
    if (!text || commentSendingRef.current) return;
    commentSendingRef.current = true;
    commentInputRef.current?.blur();
    setTyping(false);
    try {
      const entry = {id:crypto.randomUUID(), authorId:user.id, name:room.localParticipant.name || 'Tú',text,at:Date.now()};
      const saved = await saveEntry(entry);
      if (!saved) return;
      appendChat(entry);
      setComment(current => current === draft ? '' : current);
      if (room.state === 'connected') {
        try {
          await room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({id:entry.id,text,at:entry.at})), {reliable:true,topic:'rivyza-chat'});
        } catch (err) {
          console.warn('LIVE chat: LiveKit unavailable; message persisted in Supabase.', err);
        }
      }
    } catch(err) { onError?.('No se pudo guardar el mensaje. Revisa la conexión con Supabase.'); }
    finally { commentSendingRef.current = false; }
  }
  async function flipCamera() {
    if (flipping || previewBusy || deepARBusy) return;
    setFlipping(true);
    let nextStream = null;
    try {
      const state = effectSession.current;
      const publication = room.localParticipant.getTrackPublication(Track.Source.Camera);
      const track = publication?.track;
      const current = facing;
      const next = current === 'user' ? 'environment' : 'user';

      if (state?.previewSource) {
        // The LIVE publishes a canvas track, not the physical camera track.
        // Switching that canvas track via restartTrack() does NOT flip its input.
        // Acquire the replacement camera first, then feed it to the SAME video
        // element. This preserves the published LiveKit track and its effects.
        nextStream = await navigator.mediaDevices.getUserMedia({
          video: {...LIVE_CAMERA_CONSTRAINTS,facingMode: {ideal: next}}, audio: false
        });
        const nextTrack = nextStream.getVideoTracks()[0];
        const actual = nextTrack?.getSettings?.().facingMode;
        if (actual && actual !== next) throw new Error('Este dispositivo no cambió a la cámara solicitada.');
        const video = state.video;
        if (!video) throw new Error('No se encontró la cámara del procesador.');
        const previousStream = previewStreamRef.current;
        const previousVideoStream = video.srcObject;
        video.srcObject = nextStream;
        try {
          await video.play();
          if (video.readyState < 2 || !video.videoWidth) {
            await new Promise((resolve,reject) => {
              const timeout = setTimeout(() => {cleanup();reject(new Error('La nueva cámara no produjo imagen.'));},5000);
              const ready = () => {if(video.videoWidth && video.readyState >= 2){cleanup();resolve();}};
              const cleanup = () => {clearTimeout(timeout);video.removeEventListener('loadeddata',ready);};
              video.addEventListener('loadeddata',ready);ready();
            });
          }
          // DeepAR reads from this same video element. Re-bind it after the
          // stream change so the SDK refreshes its camera input on iOS.
          const engine = previewEngineRef.current;
          if (engine) engine.setVideoElement(video,true);
        } catch (error) {
          video.srcObject = previousVideoStream;
          await video.play().catch(() => {});
          throw error;
        }
        previewStreamRef.current = nextStream;
        setPreviewStream(nextStream);
        previousStream?.getTracks().forEach(t => t.stop());
        nextStream = null;
      } else if (state) {
        // Older canvas-filter sessions use a cloned input camera track.
        // Avoid restarting the published canvas (which cannot switch lenses).
        throw new Error('Apaga y vuelve a encender la cámara para cambiar de lente en este modo de filtro.');
      } else if (track) {
        await track.restartTrack({...LIVE_VIDEO_CAPTURE,facingMode:{ideal:next}});
        const actual = track.mediaStreamTrack?.getSettings?.().facingMode;
        if (actual && actual !== next) throw new Error('Este dispositivo no cambió a la cámara solicitada.');
      } else {
        await room.localParticipant.setCameraEnabled(true,{...LIVE_VIDEO_CAPTURE,facingMode:{ideal:next}});
      }
      setFacing(next);
    } catch(e) {
      onError?.('No se pudo voltear la cámara: ' + (e?.message || 'Comprueba los permisos y las cámaras disponibles.'));
    } finally {
      nextStream?.getTracks().forEach(t => t.stop());
      setFlipping(false);
    }
  }
  const premiumAudioEngine=useRef(null);
  const [premiumSoundBlocked,setPremiumSoundBlocked]=useState(false);
  useEffect(()=>{
    const engine=createLiveGiftAudio({onBlocked:setPremiumSoundBlocked});
    premiumAudioEngine.current=engine;
    const unlock=event=>{
      if(event.isTrusted&&(!('repeat' in event)||!event.repeat))engine.unlock();
    };
    const visibility=()=>{if(document.hidden)engine.stopAll(true);};
    const events=['pointerup','touchend','click','keydown'];
    events.forEach(name=>document.addEventListener(name,unlock,true));
    document.addEventListener('visibilitychange',visibility);
    return()=>{
      events.forEach(name=>document.removeEventListener(name,unlock,true));
      document.removeEventListener('visibilitychange',visibility);
      premiumAudioEngine.current=null;engine.close();
    };
  },[room]);
  useEffect(()=>{
    const unlock=()=>{if(room.canPlaybackAudio!==true)room.startAudio().catch(()=>{});};
    document.addEventListener('click',unlock,true);
    document.addEventListener('touchend',unlock,true);
    unlock();
    return()=>{document.removeEventListener('click',unlock,true);document.removeEventListener('touchend',unlock,true);};
  },[room]);
  useEffect(() => {
    const speaking = list => setSpeakers(list.map(p=>p.identity));
    room.on(RoomEvent.ActiveSpeakersChanged, speaking);
    return () => room.off(RoomEvent.ActiveSpeakersChanged,speaking);
  }, [room]);
  const [slots, setSlots] = useState(10);
  const cameraCount = slots === 5 ? 4 : slots === 3 ? 7 : slots;
  const domino=useDomino(room,hostId,slots===5);
  const chess=useChess(room,hostId,slots===5);
  const checkers=useCheckers(room,hostId,slots===5,async command=>{const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error('Sign in again');const res=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'checkers_command',roomId:liveRoomId,command})});const result=await res.json();if(!res.ok)throw Error(result.error||'Game connection error');return result;});
  const [layoutReady,setLayoutReady]=useState(false);
  const [, refreshCapacity] = useState(0);
  useEffect(() => {
    const refresh = () => refreshCapacity(n => n + 1);
    room.on(RoomEvent.ParticipantPermissionsChanged, refresh);
    room.on(RoomEvent.ParticipantConnected, refresh);
    room.on(RoomEvent.ParticipantDisconnected, refresh);
    const timer = setInterval(refresh, 2000);
    return () => {
      clearInterval(timer);
      room.off(RoomEvent.ParticipantPermissionsChanged, refresh);
      room.off(RoomEvent.ParticipantConnected, refresh);
      room.off(RoomEvent.ParticipantDisconnected, refresh);
    };
  }, [room]);
  const occupiedCameraIds = new Set(participants.filter(p => p.permissions?.canPublish).map(p => p.identity));
  occupiedCameraIds.add(hostId);
  if (publish) occupiedCameraIds.add(room.localParticipant.identity);
  const camerasFull = occupiedCameraIds.size >= cameraCount;
  const fullMessage = uiText(lang,"Todas las cámaras están ocupadas. Tu solicitud seguirá pendiente hasta que se libere un espacio.","All camera slots are full. Your request will remain pending until a slot opens.");
  useEffect(() => {
    if (slots !== 14) { setChatBoundary(null); return; }
    const grid = gridRef.current;
    if (!grid) return;
    const update = () => setChatBoundary(Math.max(0,grid.getBoundingClientRect().bottom-(chatRef.current?.getBoundingClientRect().top ?? grid.getBoundingClientRect().bottom)));
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(grid);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {observer?.disconnect();window.removeEventListener('resize', update);window.removeEventListener('orientationchange', update);};
  }, [slots]);
  const goToLatest = () => {
    const el = chatRef.current;
    if (!el) return;
    readingOld.current = false;
    setChatReadingOld(false);
    el.scrollTo({top:el.scrollHeight,behavior:'smooth'});
    try { localStorage.setItem(scrollKey,JSON.stringify({atBottom:true,top:el.scrollHeight})); } catch {}
  };

  const [target, setTarget] = useState(null);
  const [expelling, setExpelling] = useState(false);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [reason, setReason] = useState('Insultos o lenguaje ofensivo');
  const [details, setDetails] = useState('');
  const [moveTarget, setMoveTarget] = useState(null);
  // Filtros LIVE: se procesan ANTES de publicar en LiveKit, no como overlay local.
  // Etapa de prueba segura: filtros de color. DeepAR se integrará tras validar su salida WebRTC.
  const [liveEffect, setLiveEffect] = useState('original');
  const [filterIntensity, setFilterIntensity] = useState(100);
  const intensityRef = useRef(100);
  const [cameraPreviewOpen, setCameraPreviewOpen] = useState(false);
  const [previewStream, setPreviewStream] = useState(null);
  const previewVideoRef = useRef(null);
  const [previewError, setPreviewError] = useState('');
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewFilter, setPreviewFilter] = useState('original');
  const [previewIntensity, setPreviewIntensity] = useState(100);
  const [previewTab, setPreviewTab] = useState('filters');

  // Cada participante administra su propio procesador DeepAR; nunca se aplica a otras cámaras.
  const [selectedDeepAR,setSelectedDeepAR]=useState(null);
  const [previewDeepAR,setPreviewDeepAR]=useState(null);
  const [deepARBusy,setDeepARBusy]=useState(false);
  const [deepARError,setDeepARError]=useState('');
  const deepAREngineRef=useRef(null);
  const deepARHolderRef=useRef(null);
  const previewARHolderRef=useRef(null);
  const previewEngineRef=useRef(null);
  const [deepARCategory,setDeepARCategory]=useState('fun');
  const deeparCategories=[['fun','Divertidos'],['beauty','Belleza'],['face','Rostro'],['accessories','Accesorios']];
  async function shutdownDeepAR(ref){const engine=ref.current;ref.current=null;if(engine){try{await engine.shutdown();}catch(_){}}}
   // v3.72: Preserve source proportions when copying a DeepAR WebGL frame.
   // Fit the entire AR frame without introducing a second crop.
   function drawARWithoutDistortion(ctx,source,width,height){
     const sw=source.videoWidth||source.width;
     const sh=source.videoHeight||source.height;
     if(!sw||!sh)return;
     const scale=Math.min(width/sw,height/sh);
     const dw=sw*scale,dh=sh*scale;
     ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
     ctx.drawImage(source,(width-dw)/2,(height-dh)/2,dw,dh);
   }
  async function makeDeepAREngine(holder,video){
    const license=process.env.NEXT_PUBLIC_DEEPAR_LICENSE_KEY;
    if(!license)throw new Error('Falta NEXT_PUBLIC_DEEPAR_LICENSE_KEY en Vercel.');
    if(!holder||!video)throw new Error('La cámara no está lista.');
     // DeepAR's render target must have the same aspect ratio as its input.
     // The old 240x320 target could squeeze a wider camera into 3:4.
     const sourceWidth=video.videoWidth||video.srcObject?.getVideoTracks?.()[0]?.getSettings?.().width||480;
     const sourceHeight=video.videoHeight||video.srcObject?.getVideoTracks?.()[0]?.getSettings?.().height||640;
     const [width,height]=liveCanvasSize(sourceWidth,sourceHeight);
     holder.style.width=`${width}px`;
     holder.style.height=`${height}px`;
     if(holder===previewARHolderRef.current){
       holder.style.inset='auto';
       holder.style.left='50%';
       holder.style.top='50%';
       const parent=holder.parentElement;
       const scale=Math.max((parent?.clientWidth||width)/width,(parent?.clientHeight||height)/height);
       holder.style.transform=`translate(-50%, -50%) scale(${scale})`;
     }
    const deepar=await import('deepar');
    const engine=await deepar.initialize({licenseKey:license,previewElement:holder,additionalOptions:{cameraConfig:{disableDefaultCamera:true}}});
    engine.setVideoElement(video,true);
    return engine;
  }
  async function selectPreviewDeepAR(effect){
    if(deepARBusy||!previewStreamRef.current)return;
    setDeepARBusy(true);setDeepARError('');
    try{
      if(!effect){await shutdownDeepAR(previewEngineRef);setPreviewDeepAR(null);return;}
      if(!previewEngineRef.current)previewEngineRef.current=await makeDeepAREngine(previewARHolderRef.current,previewVideoRef.current);
      await previewEngineRef.current.switchEffect(effect.url);
      setPreviewDeepAR(effect);
    }catch(e){setDeepARError(e?.message||(uiText(lang,"No se pudo cargar el efecto DeepAR.","Could not load the DeepAR effect.")));}
    finally{setDeepARBusy(false);}
  }
  async function selectLiveDeepAR(effect){
    if(deepARBusy||!publish||!room.localParticipant.isCameraEnabled)return;
    setDeepARBusy(true);setDeepARError('');
    try{
      if(!effect){await shutdownDeepAR(deepAREngineRef);if(effectSession.current)effectSession.current.deepAR=null;setSelectedDeepAR(null);return;}
      // El procesador Canvas existente publica el resultado por LiveKit, no un overlay local.
      if(!effectSession.current){
        const old=intensityRef.current;
        try { intensityRef.current=0; await chooseLiveEffect('vivid'); }
        finally { intensityRef.current=old; }
      }
      const state=effectSession.current;
      if(!state || state.stream?.getVideoTracks?.()[0]?.readyState!=='live')throw new Error('No se pudo iniciar el video procesado.');
      state.intensity=liveEffect==='original'?0:intensityRef.current;
      if(!deepAREngineRef.current)deepAREngineRef.current=await makeDeepAREngine(deepARHolderRef.current,state.video);
      await deepAREngineRef.current.switchEffect(effect.url);
      state.deepAR=deepAREngineRef.current;
      setSelectedDeepAR(effect);
    }catch(e){await shutdownDeepAR(deepAREngineRef);if(effectSession.current)effectSession.current.deepAR=null;setDeepARError(e?.message||(uiText(lang,"No se pudo aplicar DeepAR.","Could not apply DeepAR.")));}
    finally{setDeepARBusy(false);}
  }
  useEffect(()=>()=>{shutdownDeepAR(previewEngineRef);shutdownDeepAR(deepAREngineRef);},[]);

  const previewStreamRef = useRef(null);
  const closePreview = useCallback(() => {
    shutdownDeepAR(previewEngineRef);setPreviewDeepAR(null);
    previewStreamRef.current?.getTracks().forEach(track=>track.stop());
    previewStreamRef.current=null;
    setPreviewStream(null);
    setCameraPreviewOpen(false);
    setPreviewError('');
  }, []);
  useEffect(()=>()=>{previewStreamRef.current?.getTracks().forEach(track=>track.stop());},[]);
  useEffect(()=>{
    if(previewVideoRef.current && previewStream){
      previewVideoRef.current.srcObject=previewStream;
      previewVideoRef.current.play().catch(()=>{});
    }
  },[previewStream,cameraPreviewOpen]);
  async function openCameraPreview(){
    setPreviewError('');setPreviewFilter(liveEffect);setPreviewIntensity(filterIntensity);
    setCameraPreviewOpen(true);
    try {
      const stream=await navigator.mediaDevices.getUserMedia({video:{...LIVE_CAMERA_CONSTRAINTS,facingMode:'user'},audio:false});
      previewStreamRef.current=stream;
      setPreviewStream(stream);
    } catch(e){setPreviewError((uiText(lang,"No se pudo abrir la vista previa. Revisa el permiso de cámara.","Could not open preview. Check camera permission.")));}
  }
  // Publish the SAME preview processor rather than restarting camera + DeepAR.
  // The preview DOM stays mounted (visually hidden) while the LIVE is active.
  async function confirmCameraPreview(){
    if(previewBusy||!previewStreamRef.current)return;
    setPreviewBusy(true);setDeepARError('');
    let outputStream=null;
    try {
      const inputVideo=previewVideoRef.current;
      if(!inputVideo || inputVideo.readyState<2)throw new Error('La vista previa todavía no tiene imagen.');
      if(typeof HTMLCanvasElement.prototype.captureStream!=='function')throw new Error('Safari no permite transmitir este video procesado.');
      const canvas=document.createElement('canvas');
      [canvas.width,canvas.height]=liveCanvasSize(inputVideo.videoWidth||480,inputVideo.videoHeight||640);
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      if(!ctx)throw new Error('No se pudo crear el procesador de cámara.');
      outputStream=canvas.captureStream(30);
      const outputTrack=outputStream.getVideoTracks()[0];
      if(!outputTrack)throw new Error('No se pudo crear el video para LIVE.');
      const state={
        stream:outputStream,video:inputVideo,frame:0,filter:previewFilter,
        intensity:previewIntensity,previewSource:true,
        original:null,inputTrack:null,publication:null
      };
      const draw=()=>{
        if(effectSession.current!==state)return;
        const now=performance.now();
        if(state.lastDraw!=null && now-state.lastDraw<30){state.frame=requestAnimationFrame(draw);return;}
        state.lastDraw=now;
        try {
          if(inputVideo.readyState>=2){
            ctx.drawImage(inputVideo,0,0,canvas.width,canvas.height);
            if(previewEngineRef.current){
              const arCanvas=previewEngineRef.current.getCanvas?.()||previewARHolderRef.current?.querySelector('canvas');
              if(arCanvas?.width>0&&arCanvas?.height>0){
                // Keep camera as fallback if Safari does not expose readable WebGL pixels.
                try {
                  if(!state.probe){state.probe=document.createElement('canvas');state.probe.width=16;state.probe.height=16;state.probeCtx=state.probe.getContext('2d',{willReadFrequently:true});}
                  state.probeCtx.clearRect(0,0,16,16);
                  state.probeCtx.drawImage(arCanvas,0,0,16,16);
                  const px=state.probeCtx.getImageData(0,0,16,16).data;
                  let nonblack=0;
                  for(let i=0;i<px.length;i+=4)if(px[i+3]>100&&(px[i]+px[i+1]+px[i+2])>30)nonblack++;
                  if(nonblack>8){
                    // Cache the last usable AR frame. A momentary empty WebGL
                    // frame must not flash the unfiltered camera in LIVE.
                    if(!state.lastARFrame){
                      state.lastARFrame=document.createElement('canvas');
                      state.lastARFrame.width=canvas.width;
                      state.lastARFrame.height=canvas.height;
                      state.lastARContext=state.lastARFrame.getContext('2d');
                    }
                    if(state.lastARContext)drawARWithoutDistortion(state.lastARContext,arCanvas,canvas.width,canvas.height);
                    state.lastARAt=performance.now();
                  }
                }catch(e){if(!state.warned){console.warn('DeepAR canvas capture:',e);state.warned=true;}}
              }
              // Hold only short WebGL interruptions; avoid freezing a face
              // indefinitely if DeepAR genuinely stops producing frames.
              if(state.lastARFrame && performance.now()-state.lastARAt<500)
                ctx.drawImage(state.lastARFrame,0,0,canvas.width,canvas.height);
            }
            if(state.filter!=='original'&&state.intensity>0){
              const frame=ctx.getImageData(0,0,canvas.width,canvas.height),px=frame.data;
              const blend=Math.max(0,Math.min(1,state.intensity/100));
              for(let i=0;i<px.length;i+=4){
                const r=px[i],g=px[i+1],b=px[i+2];
                let nr=r,ng=g,nb=b;
                if(state.filter==='bw'){nr=ng=nb=.2126*r+.7152*g+.0722*b;}
                else if(state.filter==='warm'){nr=Math.min(255,r*1.09+9);ng=Math.min(255,g*1.015+2);nb=b*.85;}
                else if(state.filter==='cool'){nr=r*.9;ng=Math.min(255,g*1.025+2);nb=Math.min(255,b*1.12+7);}
                else if(state.filter==='vivid'){const gray=.2126*r+.7152*g+.0722*b;nr=Math.max(0,Math.min(255,(r-gray)*1.48+gray));ng=Math.max(0,Math.min(255,(g-gray)*1.48+gray));nb=Math.max(0,Math.min(255,(b-gray)*1.48+gray));}
                px[i]=r*(1-blend)+nr*blend;px[i+1]=g*(1-blend)+ng*blend;px[i+2]=b*(1-blend)+nb*blend;
              }
              ctx.putImageData(frame,0,0);
            }
          }
        }catch(e){if(!state.drawWarned){console.warn('RIVYZA preview to LIVE:',e);state.drawWarned=true;}}
        state.frame=requestAnimationFrame(draw);
      };
      effectSession.current=state;
      draw();
      // Do not start a second getUserMedia camera through setCameraEnabled(true).
      const existing=room.localParticipant.getTrackPublication(Track.Source.Camera);
      if(existing?.track)await room.localParticipant.unpublishTrack(existing.track);
      const publication=await room.localParticipant.publishTrack(outputTrack,{source:Track.Source.Camera,name:previewDeepAR?'RIVYZA DeepAR':'RIVYZA Camera'});
      state.publication=publication;
      intensityRef.current=previewIntensity;
      setFilterIntensity(previewIntensity);
      setLiveEffect(previewFilter);
      setSelectedDeepAR(previewDeepAR);
      setCameraPreviewOpen(false);
    }catch(e){
      if(effectSession.current?.previewSource){
        cancelAnimationFrame(effectSession.current.frame);
        effectSession.current=null;
      }
      outputStream?.getTracks().forEach(t=>t.stop());
      onError?.(e?.message||'No se pudo encender la cámara procesada.');
    }finally{setPreviewBusy(false);}
  }

  const [effectsOpen, setEffectsOpen] = useState(false);
  const [effectBusy, setEffectBusy] = useState(false);
  const effectSession = useRef(null);
  const effectOptions = [
    ['original','Sin efecto','none'],
    ['warm','Cálido','sepia(.28) saturate(1.2)'],
    ['cool','Frío','hue-rotate(13deg) saturate(1.12)'],
    ['vivid','Vivo','saturate(1.5) contrast(1.08)'],
    ['bw','Blanco y negro','grayscale(1)']
  ];
  const restoreEffect = useCallback(async () => {
    const state = effectSession.current;
    if (!state) return;
    effectSession.current = null;
    cancelAnimationFrame(state.frame);
    try {
      if (state.previewSource) {
        if(state.publication?.track)await room.localParticipant.unpublishTrack(state.publication.track);
      } else if (state.publication?.track && state.original?.readyState === 'live') {
        await state.publication.track.replaceTrack(state.original, true);
      }
    } finally {
      state.stream.getTracks().forEach(t=>t.stop());
      if(!state.previewSource){state.video.pause();state.video.srcObject=null;}
      state.inputTrack?.stop();
    }
  }, [room]);
  useEffect(() => () => {
    const state = effectSession.current;
    if (!state) return;
    effectSession.current = null;
    cancelAnimationFrame(state.frame);
    // On unmount the LiveKit room is also leaving; don't republish a stopped track.
    state.stream.getTracks().forEach(t=>t.stop());
    state.video.pause();
    state.video.srcObject = null;
      state.inputTrack?.stop();
  }, []);
  async function chooseLiveEffect(id) {
    if (effectBusy || !publish) return;
    setEffectBusy(true);
    try {
      if (id === 'original') {
        if(effectSession.current?.deepAR){
          effectSession.current.filter='original';
          effectSession.current.intensity=0;
        }else{
          await restoreEffect();
        }
        setLiveEffect('original');
        return;
      }
      if (!effectOptions.some(option=>option[0]===id)) throw new Error('Filtro desconocido');
      if (effectSession.current) {
        effectSession.current.filter = id;
        effectSession.current.intensity = intensityRef.current;
        setLiveEffect(id);
        return;
      }
      const publication = room.localParticipant.getTrackPublication(Track.Source.Camera);
      const localTrack = publication?.track;
      const original = localTrack?.mediaStreamTrack;
      if (!original || original.readyState !== 'live') throw new Error('Enciende tu cámara antes de aplicar el filtro.');
      if (typeof HTMLCanvasElement.prototype.captureStream !== 'function') throw new Error('Este navegador no permite transmitir filtros de video.');
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      const inputTrack = original.clone();
      video.srcObject = new MediaStream([inputTrack]);
      try { await video.play(); } catch(error) { inputTrack.stop(); throw error; }
      const settings = original.getSettings?.() || {};
      const canvas = document.createElement('canvas');
      [canvas.width,canvas.height]=liveCanvasSize(video.videoWidth||settings.width||480,video.videoHeight||settings.height||640);
      const ctx = canvas.getContext('2d', {alpha:false});
      if (!ctx) throw new Error('No se pudo iniciar el procesador de video.');
      const stream = canvas.captureStream(30);
      const processed = stream.getVideoTracks()[0];
      if (!processed) {stream.getTracks().forEach(t=>t.stop());throw new Error('No se pudo crear la cámara procesada.');}
      const state = {publication, original, inputTrack, video, stream, frame:0, filter:id, intensity:intensityRef.current};
      effectSession.current = state;
      const draw = () => {
        if (effectSession.current !== state) return;
        const now=performance.now();
        if(state.lastDraw!=null && now-state.lastDraw<30){state.frame=requestAnimationFrame(draw);return;}
        state.lastDraw=now;
        if (video.readyState >= 2) {
          // Safari iOS does not reliably support CanvasRenderingContext2D.filter.
          // Process pixels explicitly so the effect is baked into the transmitted track.
          // Always draw the real camera first. DeepAR may expose a canvas
          // before its WebGL output has rendered a usable frame (notably iOS).
          ctx.drawImage(video,0,0,canvas.width,canvas.height);
          // Copy the DeepAR output into the already published LiveKit canvas.
          const arCanvas=state.deepAR?.getCanvas?.() || deepARHolderRef.current?.querySelector('canvas');
          if(state.deepAR && arCanvas?.width > 0 && arCanvas?.height > 0){
            try {
              // Do not replace the real camera with an unrendered black WebGL frame.
              // Probe a small sample before copying; if Safari blocks readback,
              // retain the camera rather than publishing black video.
              if (!state.arProbe) {
                state.arProbe=document.createElement('canvas');
                state.arProbe.width=24;state.arProbe.height=24;
                state.arProbeCtx=state.arProbe.getContext('2d',{willReadFrequently:true});
              }
              const probe=state.arProbeCtx;
              if(probe){
                probe.clearRect(0,0,24,24);
                probe.drawImage(arCanvas,0,0,24,24);
                const pixels=probe.getImageData(0,0,24,24).data;
                let visible=0;
                for(let i=0;i<pixels.length;i+=4){
                  if(pixels[i+3]>160 && pixels[i]+pixels[i+1]+pixels[i+2]>45)visible++;
                }
                if(visible>32)drawARWithoutDistortion(ctx,arCanvas,canvas.width,canvas.height);
                else if(!state.arEmptyWarned){
                  console.warn('DeepAR LIVE returned an empty/black canvas; camera fallback active.');
                  state.arEmptyWarned=true;
                }
              }
            }
            catch(error){
              if(!state.arDrawWarned){
                console.warn('DeepAR LIVE canvas copy failed:',error);
                state.arDrawWarned=true;
              }
            }
          }
          if (state.filter !== 'none' && state.filter !== 'original' && state.intensity > 0) {
            const frame = ctx.getImageData(0,0,canvas.width,canvas.height);
            const pixels = frame.data;
            for (let i=0;i<pixels.length;i+=4) {
              let r=pixels[i],g=pixels[i+1],b=pixels[i+2];
              if (state.filter === 'bw') {
                const gray=Math.round(.2126*r+.7152*g+.0722*b);
                r=g=b=gray;
              } else if (state.filter === 'warm') {
                r=Math.min(255,r*1.09+9);g=Math.min(255,g*1.015+2);b=Math.max(0,b*.85);
              } else if (state.filter === 'cool') {
                r=Math.max(0,r*.9);g=Math.min(255,g*1.025+2);b=Math.min(255,b*1.12+7);
              } else if (state.filter === 'vivid') {
                const gray=.2126*r+.7152*g+.0722*b;
                r=Math.max(0,Math.min(255,(r-gray)*1.48+gray));
                g=Math.max(0,Math.min(255,(g-gray)*1.48+gray));
                b=Math.max(0,Math.min(255,(b-gray)*1.48+gray));
              }
              const blend=Math.max(0,Math.min(1,(state.intensity??100)/100));
              pixels[i]=Math.round(pixels[i]*(1-blend)+r*blend);
              pixels[i+1]=Math.round(pixels[i+1]*(1-blend)+g*blend);
              pixels[i+2]=Math.round(pixels[i+2]*(1-blend)+b*blend);
            }
            ctx.putImageData(frame,0,0);
          }
        }
        state.frame = requestAnimationFrame(draw);
      };
      // Wait for the camera to supply a frame before replacing its LIVE track.
      if(video.readyState<2 || !video.videoWidth){
        await new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>{cleanup();reject(new Error('La cámara todavía no produce imagen.'));},4000);
          const ready=()=>{if(video.videoWidth){cleanup();resolve();}};
          const cleanup=()=>{clearTimeout(timeout);video.removeEventListener('loadeddata',ready);};
          video.addEventListener('loadeddata',ready);
          ready();
        });
      }
      draw();
      try {await localTrack.replaceTrack(processed, true);}
      catch (error) {await restoreEffect().catch(()=>{});throw error;}
      setLiveEffect(id);
    } catch (error) {
      onError?.('Filtro LIVE: '+(error?.message || 'No se pudo aplicar.'));
      setLiveEffect('original');
    } finally {setEffectBusy(false);}
  }
  const { localParticipant, isMicrophoneEnabled: mic, isCameraEnabled: cam } = useLocalParticipant();
  useEffect(()=>{
    if(isHost || publish)return;
    const stopLocalMedia=async()=>{
      await Promise.allSettled([localParticipant.setMicrophoneEnabled(false),localParticipant.setCameraEnabled(false)]);
    };
    void stopLocalMedia();
  },[isHost,publish,localParticipant]);
  async function toggleMic() {
    try { await localParticipant.setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled, captureOptions); }
    catch (e) { onError(e?.message || 'No se pudo cambiar el micrófono'); }
  }
  async function toggleCam() {
    if(!localParticipant.isCameraEnabled){await openCameraPreview();return;}
    setEffectsOpen(false);
    await shutdownDeepAR(deepAREngineRef);setSelectedDeepAR(null);
    try {
      if(effectSession.current?.previewSource){
        await restoreEffect();
        closePreview();
        setLiveEffect('original');
      }else{
        if(effectSession.current){await restoreEffect();setLiveEffect('original');}
        await localParticipant.setCameraEnabled(false);
      }
    }
    catch (e) { onError(e?.message || 'No se pudo encender la cámara. Comprueba los permisos del navegador.'); }
  }
  // v3.35: invitations inside RIVYZA use existing follows, profiles and messages.
  const [internalShareOpen,setInternalShareOpen]=useState(false);
  const [internalPeople,setInternalPeople]=useState([]);
  const [internalSearch,setInternalSearch]=useState('');
  const [internalSelected,setInternalSelected]=useState([]);
  const [internalBusy,setInternalBusy]=useState(false);
  const [internalError,setInternalError]=useState('');
  const [internalFollowing,setInternalFollowing]=useState([]);
  async function openInternalShare(){
    setDrawer(false);setInternalShareOpen(true);setInternalSearch('');setInternalSelected([]);setInternalError('');
    setInternalBusy(true);
    try {
      const {data:links,error}=await supabase.from('follows').select('following_id').eq('follower_id',user.id);
      if(error)throw error;
      const ids=[...new Set((links||[]).map(x=>x.following_id).filter(id=>id&&id!==user.id))];
      setInternalFollowing(ids);
      if(!ids.length){setInternalPeople([]);return;}
      const {data:people,error:pe}=await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',ids.slice(0,500));
      if(pe)throw pe;
      setInternalPeople((people||[]).sort((a,b)=>(a.display_name||a.username||'').localeCompare(b.display_name||b.username||'')));
    }catch(e){setInternalError(e.message||(uiText(lang,"No se pudieron cargar los usuarios.","Could not load users.")));}
    finally{setInternalBusy(false);}
  }
  useEffect(()=>{
    if(!internalShareOpen||!internalSearch.trim()||!supabase)return;
    let active=true;const timer=setTimeout(async()=>{
      const q=internalSearch.trim().replace(/^@/,'').replace(/[%,()]/g,'').slice(0,60);
      if(!q)return;
      const {data,error}=await supabase.from('profiles').select('id,username,display_name,avatar_url')
        .or(`username.ilike.%${q}%,display_name.ilike.%${q}%`).limit(40);
      if(active){if(error)setInternalError(error.message);else setInternalPeople((data||[]).filter(p=>p.id!==user.id));}
    },300);
    return()=>{active=false;clearTimeout(timer)};
  },[internalShareOpen,internalSearch,supabase,user?.id]);
  async function sendInternalInvites(){
    if(!internalSelected.length||internalBusy)return;
    setInternalBusy(true);setInternalError('');
    try{
      const link=`${window.location.origin}/?live=${encodeURIComponent(liveRoomId)}`;
      // Always identify the actual room owner, even when a moderator shares it.
      if (!hostId) throw new Error('No se pudo identificar al dueño del LIVE.');
      const {data:owner,error:ownerError}=await supabase.from('profiles')
        .select('display_name,username').eq('id',hostId).maybeSingle();
      if(ownerError)throw ownerError;
      const ownerName=(owner?.display_name||owner?.username||'').trim();
      if(!ownerName)throw new Error('No se pudo obtener el nombre del dueño del LIVE.');
      const rows=internalSelected.map(id=>({sender_id:user.id,recipient_id:id,
        body:`🎥 Invitación a RIVYZA LIVE\n👑 ${ownerName} te invita a su LIVE.\nEntra como espectador para ver y escuchar la transmisión.\n${link}`}));
      const {error}=await supabase.from('rivyza_messages').insert(rows);
      if(error)throw error;
      setInternalShareOpen(false);setInviteStatus('');
    }catch(e){setInternalError((uiText(lang,"No se pudo enviar: ","Could not send: "))+(e.message||'Error'));}
    finally{setInternalBusy(false);}
  }
  // v3.56: LIVE-only backgrounds. Never saved to user preferences.
  const backgroundOptions = [
    ['neon','✦','RIVYZA original'], ['original','👑','RIVYZA clásico'], ['hearts','❤️','Corazones pequeños'],
    ['stars','⭐','Estrellas brillantes'], ['butterflies','🦋','Mariposas luminosas'],
    ['petals','🌸','Pétalos flotantes'], ['black','⚫','Negro dorado'],
    ['blue','🔵','Azul profundo'], ['purple','🟣','Rosa púrpura']
  ];
  const allowedBackgrounds = new Set(backgroundOptions.map(option => option[0]));
  const [liveBackground,setLiveBackground] = useState('neon');
  const [backgroundPickerOpen,setBackgroundPickerOpen] = useState(false);

  // v3.61: apply static backgrounds directly to the LIVE stage.
  // This bypasses older !important CSS rules that were hiding theme changes.
  useEffect(() => {
    const stage = document.querySelector('.rivyza-live-stage');
    if (!stage) return;
    if (liveBackground === 'neon') return;
    const themes = {
      black: [
        'linear-gradient(145deg, transparent 39%, rgba(255,192,69,.76) 39.2%, transparent 39.5%)',
        'linear-gradient(32deg, transparent 58%, rgba(231,157,38,.55) 58.2%, transparent 58.5%)',
        'radial-gradient(ellipse at 86% 25%, rgba(130,84,18,.36), transparent 42%)',
        'linear-gradient(145deg,#020204 0%,#1b1613 48%,#050406 100%)'
      ],
      blue: [
        'radial-gradient(ellipse at 92% 76%,rgba(0,136,255,.8),transparent 45%)',
        'radial-gradient(ellipse at 7% 20%,rgba(12,70,201,.65),transparent 46%)',
        'linear-gradient(145deg,transparent 46%,rgba(55,169,255,.55) 46.2%,transparent 46.5%)',
        'linear-gradient(165deg,#01040e,#071b49 58%,#020615)'
      ],
      purple: [
        'radial-gradient(ellipse at 90% 76%,rgba(255,30,153,.8),transparent 45%)',
        'radial-gradient(ellipse at 8% 18%,rgba(128,39,228,.72),transparent 46%)',
        'linear-gradient(34deg,transparent 52%,rgba(251,79,198,.55) 52.2%,transparent 52.5%)',
        'linear-gradient(150deg,#090315,#3d115b 54%,#17051e)'
      ]
    };
    const layers = themes[liveBackground];
    if (!layers) return; // The original and animated presets retain their existing styles.
    const brand = 'url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20280%20350%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%221%22%20x2%3D%221%22%20y2%3D%220%22%3E%3Cstop%20stop-color%3D%22%231b65f4%22%2F%3E%3Cstop%20offset%3D%22.5%22%20stop-color%3D%22%237131c3%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%23e3269d%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Cpath%20fill%3D%22url%28%23g%29%22%20opacity%3D%22.34%22%20d%3D%22M56%2076%2039%2022l51%2025L140%205l50%2042%2051-25-17%2054-84%2013z%22%2F%3E%3Cpath%20fill%3D%22url%28%23g%29%22%20opacity%3D%22.28%22%20d%3D%22M72%20109h100c53%200%2079%2026%2079%2068%200%2033-17%2055-47%2065l54%2093h-73l-48-83h-4v83H72zm61%2054v44h35c15%200%2023-8%2023-22s-8-22-23-22z%22%2F%3E%3C%2Fsvg%3E")';
    stage.style.setProperty('background-image', [brand,...layers].join(','), 'important');
    stage.style.setProperty('background-size', ['min(58vw,240px) auto',...layers.map(()=> '100% 100%')].join(','), 'important');
    stage.style.setProperty('background-position', ['center 53%',...layers.map(()=> 'center')].join(','), 'important');
    stage.style.setProperty('background-repeat', 'no-repeat', 'important');
    return () => {
      ['background-image','background-size','background-position','background-repeat'].forEach(p=>stage.style.removeProperty(p));
    };
  }, [liveBackground]);

  const backgroundRef = useRef('neon');
  const sendBackground = useCallback(async (type, value, destination) => {
    const payload = new TextEncoder().encode(JSON.stringify({type,roomId:liveRoomId,background:value}));
    await room.localParticipant.publishData(payload,{
      reliable:true,topic:'rivyza-live-background-v356',
      ...(destination ? {destinationIdentities:[destination]} : {})
    });
  },[room,liveRoomId]);
  useEffect(() => {
    backgroundRef.current='neon';
    setLiveBackground('neon');
  },[liveRoomId]);
  useEffect(() => {
    const receive = (payload,sender,_kind,topic) => {
      if(topic!=='rivyza-live-background-v356') return;
      let data;
      try {data=JSON.parse(new TextDecoder().decode(payload));}catch{return;}
      if(data?.roomId!==liveRoomId) return;
      if(data.type==='request' && isHost && sender?.identity) {
        sendBackground('state',backgroundRef.current,sender.identity).catch(()=>{});
      } else if(data.type==='state' && !isHost && sender?.identity===hostId && allowedBackgrounds.has(data.background)) {
        backgroundRef.current=data.background;
        setLiveBackground(data.background);
      }
    };
    const onJoined = p => {
      if(isHost && p?.identity) sendBackground('state',backgroundRef.current,p.identity).catch(()=>{});
    };
    room.on(RoomEvent.DataReceived,receive);
    room.on(RoomEvent.ParticipantConnected,onJoined);
    if(!isHost) sendBackground('request','original').catch(()=>{});
    return () => {room.off(RoomEvent.DataReceived,receive);room.off(RoomEvent.ParticipantConnected,onJoined);};
  },[room,liveRoomId,isHost,hostId,sendBackground]);
  async function chooseBackground(value) {
    if(!isHost || !allowedBackgrounds.has(value)) return;
    backgroundRef.current=value;
    setLiveBackground(value);
    setBackgroundPickerOpen(false);
    try {await sendBackground('state',value);await onModerate('background',{background:value});} catch(e) {onError('No se pudo sincronizar el fondo: '+(e?.message||'Error'));}
  }
  const [drawer, setDrawer] = useState(false);
  const [liveParticipationOpen,setLiveParticipationOpen]=useState(false);
  useEffect(()=>setLiveParticipationOpen(false),[liveRoomId]);
  const [bulkBusy,setBulkBusy]=useState(false);
  const bulkLock=useRef(false);
  const [giftsOpen, setGiftsOpen] = useState(false);
  const [giftQueue,setGiftQueue]=useState([]);
  const activeGift=giftQueue[0]||null;
  const activeGiftKey=activeGift?.animationKey||null;
  const giftPreludeMs=2000, giftNoticeFadeAt=4000;
  const [giftAssetReadyKey,setGiftAssetReadyKey]=useState(null);
  const markGiftAssetReady=useCallback(key=>setGiftAssetReadyKey(key),[]);
  const [giftPlaybackKey,setGiftPlaybackKey]=useState(null);
  const [giftNoticeDoneKey,setGiftNoticeDoneKey]=useState(null);
  const giftPlaying=!!activeGiftKey&&giftPlaybackKey===activeGiftKey;
  const giftPrepared=!!activeGiftKey&&giftAssetReadyKey===activeGiftKey;
  const testGift=activeGift&&giftPrepared&&giftNoticeDoneKey!==activeGiftKey?activeGift:null;
  const [pendingGiftCount,setPendingGiftCount]=useState(0);
  const giftSendingRef=useRef(false);
  // Only announce after the queue head's media is available locally.
  // The notice then has exactly two seconds before visual playback is enabled.
  useEffect(()=>{
    if(!activeGiftKey||!giftPrepared)return;
    const playTimer=setTimeout(()=>setGiftPlaybackKey(activeGiftKey),giftPreludeMs);
    const noticeTimer=setTimeout(()=>setGiftNoticeDoneKey(activeGiftKey),giftNoticeFadeAt+300);
    return()=>{clearTimeout(playTimer);clearTimeout(noticeTimer);};
  },[activeGiftKey,giftPrepared,giftPreludeMs,giftNoticeFadeAt]);
  const acceptTestGift=useCallback(event=>{
    if(!event?.id)return;
    if(['running','done'].includes(warxRef.current?.phase)){
      if(!event.targets?.includes(hostId))return;
      event={...event,targets:[hostId]};
    }
    const selected=new Set(event.targets||[]);
    const orderedIds=Array.from(gridRef.current?.querySelectorAll('[data-gift-recipient]')||[]).map(el=>el.dataset.giftRecipient).filter(id=>selected.has(id));
    const targets=[...new Set([...orderedIds,...selected])];
    if(targets.length)setGiftQueue(q=>[...q,{...event,targets,animationKey:event.id+':fullscreen',noticeId:event.id,count:1}]);
  },[hostId]);
  const completeExtendedGift=useCallback(key=>setGiftQueue(q=>(q[0]?.animationKey||q[0]?.id)===key?q.slice(1):q),[]);
  const [giftGeometry,setGiftGeometry]=useState(null);
  useEffect(()=>{
    if(!testGift&&!activeGift){setGiftGeometry(null);return;}
    const grid=gridRef.current,stage=grid?.closest('.rivyza-live-stage');
    if(!grid||!stage)return;
    const measure=()=>{
      const base=stage.getBoundingClientRect(),g=grid.getBoundingClientRect(),chatBox=chatRef.current?.getBoundingClientRect();
      const tiles=Array.from(grid.querySelectorAll('[data-gift-recipient]')).filter(el=>(activeGift?.targets||[]).includes(el.dataset.giftRecipient)).map(el=>{
        const r=el.getBoundingClientRect();
        const solo=grid.classList.contains('rivyza-live-solo');
        return {id:el.dataset.giftRecipient,x:r.left-base.left+r.width*(grid.dataset.warxGrid ? .5 : solo ? .68 : .76),y:r.top-base.top+r.height*(grid.dataset.warxGrid ? .5 : solo ? .37 : .76)};
      });
      const soloLayout=grid.classList.contains('rivyza-live-solo');
      const upperTiles=Array.from(grid.querySelectorAll('.rivyza-live-tile')).slice(0,2).map(el=>el.getBoundingClientRect());
      if(grid.dataset.warxGrid&&activeGift?.targets?.length){
        const top=Array.from(grid.querySelectorAll('[data-gift-recipient]')).slice(0,2).map(el=>el.getBoundingClientRect());
        if(top.length===2)tiles.splice(0,tiles.length,{id:activeGift.targets[0],x:(top[0].right+top[1].left)/2-base.left,y:(top[0].top+top[0].bottom)/2-base.top});
      }
      if(!grid.dataset.warxGrid&&!soloLayout&&tiles.length&&upperTiles.length===2){
        const [a,b]=upperTiles;
        const x=(a.right+b.left)/2-base.left;
        const y=(Math.max(a.top,b.top)+Math.min(a.bottom,b.bottom))/2-base.top;
        tiles.splice(0,tiles.length,{id:tiles[0].id,x,y});
      }
      setGiftGeometry({stage,tiles,size:grid.dataset.warxGrid?Math.min(g.width*1.2,650):grid.classList.contains('rivyza-live-solo')?Math.min(base.width*.72,340):Math.min(base.width*1.25,520),noticeY:Math.min(window.innerHeight-110,Math.max(0,slots===5?Math.max(g.bottom+76,window.innerHeight*.5+Math.min(base.width*1.25,520)/2+12):soloLayout?Math.max(g.top+12,Math.min(g.top+g.height*.52+48,(chatBox?.top??g.bottom)-60)):g.bottom+56)),noticeX:g.left+4});
    };
    measure();const observer=new ResizeObserver(measure);observer.observe(grid);observer.observe(stage);if(chatRef.current)observer.observe(chatRef.current);
    const mutation=new MutationObserver(measure);mutation.observe(grid,{subtree:true,childList:true,attributes:true,attributeFilter:['data-gift-recipient','class']});
    window.addEventListener('resize',measure);
    return()=>{observer.disconnect();mutation.disconnect();window.removeEventListener('resize',measure);};
  },[testGift,activeGift,slots]);
  const [receivedGiftCoins,setReceivedGiftCoins]=useState({});
  const [warx,setWarx]=useState(null),[warxOpen,setWarxOpen]=useState(false),[warxMode,setWarxMode]=useState(1),[warxTeams,setWarxTeams]=useState([[],[]]),[warxNow,setWarxNow]=useState(Date.now());
  const [warxHosts,setWarxHosts]=useState([]);
  const [warxInviteGuests,setWarxInviteGuests]=useState([]);
  const [warxCommandBusy,setWarxCommandBusy]=useState(false);
  const warxCommandLock=useRef(false),warxClockOffset=useRef(0);
  const warxGuestCandidates=participants.filter(p=>p.identity!==hostId&&p.permissions?.canPublish&&/^[0-9a-f-]{36}$/i.test(p.identity)).map(p=>({identity:p.identity,name:profiles[p.identity]?.display_name||p.name||uiText(lang,'Invitado','Guest'),avatar:avatarFor(p)}));
  useEffect(()=>{setWarxInviteGuests([]);},[warx?.id]);
  useEffect(()=>{if(!isHost||!warxOpen)return;let active=true;async function refresh(){try{const {data:{session}}=await supabase.auth.getSession();if(!session)return;const res=await fetch('/api/live',{headers:{Authorization:'Bearer '+session.access_token}});if(!res.ok)return;const data=await res.json();if(active)setWarxHosts((data.rooms||[]).filter(r=>r.host_id!==hostId&&r.id!==liveRoomId&&!r.obs).map(r=>({identity:r.host_id,name:r.host_name,avatar:r.host_avatar,roomId:r.id})));}catch{}}refresh();const t=setInterval(refresh,3000);return()=>{active=false;clearInterval(t);};},[isHost,warxOpen,supabase,hostId,liveRoomId]);
  const [warxInviteProfiles,setWarxInviteProfiles]=useState({});
  useEffect(()=>{if(warx?.phase!=='invite')return;let alive=true;const ids=warx.teams.flat();supabase.from('profiles').select('id,display_name,avatar_url').in('id',ids).then(({data})=>{if(alive&&data)setWarxInviteProfiles(Object.fromEntries(data.map(p=>[p.id,p])));});return()=>{alive=false;};},[warx?.id,warx?.phase,supabase]);
  const warxRef=useRef(null);
  const warxTotals=useRef({});
  useEffect(()=>{warxTotals.current=receivedGiftCoins;},[receivedGiftCoins]);
  const warxApply=useCallback(state=>{if(isCaptainGuestWarx(state)&&Number.isFinite(state.serverNow)){warxClockOffset.current=Date.now()-state.serverNow;setWarxNow(state.serverNow);}else if(!state||!isCaptainGuestWarx(state)){warxClockOffset.current=0;}warxRef.current=state;setWarx(state);},[]);
  const warxApi=useCallback(async(command,extra={})=>{const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error('Sign in again');const res=await fetch('/api/live',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action:'warx',roomId:liveRoomId,command,...extra})});const data=await res.json();if(!res.ok)throw Error(data.error||'WARX error');return data.state;},[supabase,liveRoomId]);
  const warxLocal=useCallback(state=>{warxApply(state);if(isHost)room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({type:'state',state,roomId:liveRoomId})),{reliable:true,topic:'rivyza-warx-v1'}).catch(()=>{});},[room,liveRoomId,isHost,warxApply]);
  const warxSend=useCallback(async(type,state)=>{if(!isHost||warxCommandLock.current)return;warxCommandLock.current=true;setWarxCommandBusy(true);try{warxLocal(await warxApi(type,state||{}));}catch(e){window.alert(e.message);}finally{warxCommandLock.current=false;setWarxCommandBusy(false);}},[isHost,warxApi,warxLocal]);
  const warxBroadcast=useCallback(()=>{if(warxRef.current)warxSend('leave',{id:warxRef.current.id});},[warxSend]);
  useEffect(()=>{let active=true,busy=false;const receive=(bytes,sender,kind,topic)=>{if(isHost||topic!=='rivyza-warx-v1'||sender?.identity!==hostId)return;try{const d=JSON.parse(new TextDecoder().decode(bytes));if(d.roomId===liveRoomId&&d.type==='state')warxApply(d.state);}catch{}};room.on(RoomEvent.DataReceived,receive);
    async function tick(){setWarxNow(Date.now()-warxClockOffset.current);if(!isHost||busy)return;busy=true;try{const state=await warxApi('status');if(active){if(JSON.stringify(state)!==JSON.stringify(warxRef.current))warxLocal(state);}}catch{}finally{busy=false;}}
    const timer=setInterval(tick,1000);tick();const joined=()=>{if(isHost)warxLocal(warxRef.current);};room.on(RoomEvent.ParticipantConnected,joined);return()=>{active=false;clearInterval(timer);room.off(RoomEvent.DataReceived,receive);room.off(RoomEvent.ParticipantConnected,joined);};
  },[room,liveRoomId,isHost,hostId,warxApi,warxLocal,warxApply]);
  async function startWarx(){
    if(!isHost||warxCommandLock.current||warxTeams[0]?.[0]!==hostId||warxTeams[0].length>warxMode||warxTeams[1]?.length!==1||new Set(warxTeams.flat()).size!==warxTeams.flat().length)return;
    if(!warxHosts.some(p=>p.identity===warxTeams[1][0])||warxTeams[0].slice(1).some(id=>!warxGuestCandidates.some(p=>p.identity===id)))return;
    warxCommandLock.current=true;setWarxCommandBusy(true);
    try{warxLocal(await warxApi('invite',{format:CAPTAIN_GUEST_WARX,teamSize:warxMode,teams:warxTeams}));setWarxOpen(false);}catch(e){window.alert(e.message);}finally{warxCommandLock.current=false;setWarxCommandBusy(false);}
  }
  const [giftHistory,setGiftHistory]=useState(null);
  const [giftHistoryRows,setGiftHistoryRows]=useState(null);
  const [giftHistoryError,setGiftHistoryError]=useState(false);
  useEffect(()=>{
    if(!giftHistory)return;
    let alive=true,busy=false;
    setGiftHistoryRows(null);setGiftHistoryError(false);
    async function refreshHistory(){
      if(busy)return;busy=true;
      try{
        const {data:{session}}=await supabase.auth.getSession();
        if(!session)throw new Error('Session');
        const res=await fetch('/api/live?mode=gift_senders&room='+encodeURIComponent(liveRoomId)+'&recipient='+encodeURIComponent(giftHistory.id),{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store'});
        if(!res.ok)throw new Error('History');
        const data=await res.json();
        if(alive){setGiftHistoryRows(data.senders||[]);setGiftHistoryError(false);}
      }catch{if(alive)setGiftHistoryError(true);}finally{busy=false;}
    }
    refreshHistory();const timer=setInterval(refreshHistory,2000);
    return()=>{alive=false;clearInterval(timer);};
  },[giftHistory,liveRoomId,supabase]);

  const animatedGiftIds=useRef(new Set());
  const mergeGiftTotals=useCallback(totals=>{
    if(!totals||typeof totals!=='object')return;
    setReceivedGiftCoins(previous=>{
      const next={...previous};
      for(const [id,value] of Object.entries(totals))if(Number.isSafeInteger(value)&&value>=0)next[id]=Math.max(next[id]||0,value);
      return next;
    });
  },[]);
  useEffect(()=>{
    let active=true;
    async function refresh(){
      try{
        const {data:{session}}=await supabase.auth.getSession();
        if(!session)return;
        const response=await fetch('/api/live?mode=gift_totals&room='+encodeURIComponent(liveRoomId),{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store'});
        if(response.ok){const data=await response.json();if(active)mergeGiftTotals(data.totals);}
      }catch{}
    }
    setReceivedGiftCoins({});
    refresh();
    const timer=setInterval(refresh,3000);
    room.on(RoomEvent.Reconnected,refresh);
    return()=>{active=false;clearInterval(timer);room.off(RoomEvent.Reconnected,refresh);};
  },[liveRoomId,room,supabase,mergeGiftTotals]);
  const receiveConfirmedGift=useCallback(event=>{
    mergeGiftTotals(event?.totals);
    if(!event?.id||animatedGiftIds.current.has(event.id))return;
    animatedGiftIds.current.add(event.id);
    acceptTestGift(event);
  },[acceptTestGift,mergeGiftTotals]);
  useEffect(()=>{
    const receive=(bytes,participant,kind,topic)=>{
      if(topic!=='rivyza-test-gift-server-v1'||participant)return;
      try{
        const d=JSON.parse(new TextDecoder().decode(bytes));
        if((!extendedGift(d.type)&&!['star','heart','rose','diamond','crown','rocket','fire','rainbow','trophy','planet','butterfly','earthquake','lion','guitar','motorcycle','dolphin','dragon'].includes(d.type))||!Array.isArray(d.targets)||d.targets.length>14||!d.targets.every(x=>typeof x==='string'))return;
        receiveConfirmedGift({...d,sender:d.sender||'Usuario'});
      }catch{}
    };
    room.on(RoomEvent.DataReceived,receive);
    return()=>room.off(RoomEvent.DataReceived,receive);
  },[room]);
  const [giftRecipientsOpen,setGiftRecipientsOpen]=useState(false);
  const [giftRecipientIds,setGiftRecipientIds]=useState(null);
  const [rechargeOpen,setRechargeOpen]=useState(false);
  const [coinPack,setCoinPack]=useState(2);
  const [customCoins,setCustomCoins]=useState('');
  const [voiceEffectsOpen,setVoiceEffectsOpen]=useState(false);
  const canUseVoiceEffects = !directAudio && Boolean(publish || isHost || localParticipant.permissions?.canPublish);
  
  async function shareLive() {
    const url = new URL(window.location.href);
    url.searchParams.set('live', liveRoomId);
    const link = url.toString();
    try {
      if (navigator.share) await navigator.share({title:'RIVYZA LIVE',text:'¡Únete a este LIVE en RIVYZA!',url:link});
      else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(link); clearInviteConfirmation();setInviteStatus('Enlace del LIVE copiado'); }
      else window.prompt('Copia el enlace del LIVE', link);
      setDrawer(false);
    } catch (e) { if (e?.name !== 'AbortError') onError('No se pudo compartir el LIVE: ' + (e?.message || 'Error')); }
  }
  const [typing, setTyping] = useState(false);
  const commentInputRef = useRef(null);
  const [keyboardLift, setKeyboardLift] = useState(0);
  // Keep the LIVE tiles in their normal position; lift only the typing bar.
  useEffect(() => {
    if (!typing) { setKeyboardLift(0); return; }
    const viewport = window.visualViewport;
    if (!viewport) return;
    const adjust = () => {
      const hidden = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardLift(hidden > 90 ? Math.round(hidden) : 0);
    };
    adjust();
    viewport.addEventListener('resize', adjust);
    viewport.addEventListener('scroll', adjust);
    return () => {
      viewport.removeEventListener('resize', adjust);
      viewport.removeEventListener('scroll', adjust);
    };
  }, [typing]);
  const [moveMode, setMoveMode] = useState(false);
  const [selected, setSelected] = useState(null);
  const [positions, setPositions] = useState({});
  useLiveLayout(room,supabase,liveRoomId,layout=>{
    setSlots(layout.slots);
    setLayoutReady(true);
    setPositions(previous=>JSON.stringify(previous)===JSON.stringify(layout.positions||{})?previous:layout.positions||{});
  });
  async function broadcastLayout(nextPositions, nextSlots = slots) {
    const normalized = {}, used = new Set();
    const capacity = nextSlots === 5 ? 4 : nextSlots === 3 ? 7 : nextSlots;
    if((nextSlots===3||nextSlots===5) && hostId){normalized[hostId]=0;used.add(0);}
    const candidates = {...stableSlotsRef.current.slots,...positions,...nextPositions};
    const ids = [...new Set([...Object.keys(nextPositions),hostId,...ordered.filter(Boolean).map(p=>p.identity),...Object.keys(candidates)])].filter(Boolean);
    for(const id of ids){const n=candidates[id];if(normalized[id]===undefined&&Number.isInteger(n)&&n>=0&&n<capacity&&!used.has(n)){normalized[id]=n;used.add(n);}}
    for(const id of ids){if(normalized[id]!==undefined)continue;const n=Array.from({length:capacity},(_,i)=>i).find(i=>!used.has(i));if(n!==undefined){normalized[id]=n;used.add(n);}}
    try { const result=await onModerate('layout', {positions:normalized, slots:nextSlots}); if(result?.layout){setSlots(result.layout.slots);setPositions(result.layout.positions);setLayoutReady(true);} }
    catch(e) { onError(e.message); }
  }
  // Keep a participant's camera slot reserved during temporary disconnects.
  // In particular, slot 1 belongs to the host even while LiveKit cannot see them.
  // Never compact the remaining guests into an absent participant's position.
  const stableSlotsRef = useRef({roomId:liveRoomId, slots:liveSlotMemory.get(liveRoomId) || {}});
  if (stableSlotsRef.current.roomId !== liveRoomId) {
    stableSlotsRef.current = {roomId:liveRoomId, slots:liveSlotMemory.get(liveRoomId) || {}};
  }
  useEffect(()=>{
    if(!isHost||warx?.phase!=='running')return;
    const allowed=new Set(warx.teams.flat());
    for(const p of participants){if(p.identity!==hostId&&p.permissions?.canPublish&&!allowed.has(p.identity))onModerate('lower_guest',{guestId:p.identity}).catch(e=>onError(e.message));}
  },[isHost,warx?.id,warx?.phase,participants]);
  const shown = [...participants].filter(p => (p.identity === hostId || p.permissions?.canPublish) && (warx?.phase!=='running'||warx.teams.flat().includes(p.identity)))
    .sort((a,b) => (a.identity === hostId ? -1 : b.identity === hostId ? 1 : a.identity.localeCompare(b.identity)));
  const ordered = Array(cameraCount).fill(null);
  const trackById = new Map(tracks.map(t => [t.participant.identity, t]));
  const remembered = layoutReady ? {...positions} : stableSlotsRef.current.slots;
  stableSlotsRef.current.slots=remembered;
  liveSlotMemory.set(liveRoomId, remembered);
  if (liveSlotMemory.size > 30) liveSlotMemory.delete(liveSlotMemory.keys().next().value);
  // Metadata positions take priority, including host/guest movements made by moderators.
  // Keep disconnected identities in the reservation map, not just active LiveKit participants.
  for (const [id, index] of Object.entries(positions)) {
    if (Number.isInteger(index) && index >= 0 && index < cameraCount) {
      for (const other of Object.keys(remembered)) if (other !== id && remembered[other] === index && positions[other] !== index) delete remembered[other];
      remembered[id] = index;
    }
  }
  if (hostId && (slots===3 || remembered[hostId] === undefined)) { if(slots===3) for(const id of Object.keys(remembered)) if(id!==hostId&&remembered[id]===0) delete remembered[id]; remembered[hostId] = 0; }
  const placed = new Set();
  const occupied = new Set();
  for (const t of shown) {
    const index = remembered[t.identity];
    if (Number.isInteger(index) && index >= 0 && index < cameraCount && !occupied.has(index)) {
      ordered[index] = t;
      occupied.add(index);
      placed.add(t.identity);
    }
  }
  // Reserve every remembered slot, even when its occupant is temporarily absent.
  const reserved = new Set(Object.entries(remembered)
    .filter(([id,index]) => Number.isInteger(index) && index >= 0 && index < cameraCount && !shown.some(p => p.identity === id))
    .map(([,index]) => index));
  for (const t of shown) {
    if (placed.has(t.identity)) continue;
    const free = ordered.findIndex((x,i) => !x && !reserved.has(i));
    if (free >= 0) {
      ordered[free] = t;
      remembered[t.identity] = free;
      occupied.add(free);
    }
  }
  const warxRunning=['ready','countdown','running','done'].includes(warx?.phase);
  const warxCaptainFormat=isCaptainGuestWarx(warx);
  const warxSide=warx?.teams?.[1]?.includes(hostId)?1:0;
  const warxOrder=[warxSide,1-warxSide];
  const warxDisplayIds=warx&&!warxCaptainFormat?Array.from({length:warx.teams[0].length},(_,i)=>warxOrder.map(side=>{const team=warx.teams[side];const ordered=side===warxSide?[hostId,...team.filter(id=>id!==hostId)]:team;return ordered[i];})).flat():[];
  const warxColor=side=>side===0?'#287aff':'#ff365e';
  const warxName=id=>warx?.names?.[id]||profiles[id]?.display_name||participants.find(p=>p.identity===id)?.name||'Host';
  const [warxMuted,setWarxMuted]=useState({});
  useEffect(()=>{setWarxMuted({});},[warx?.id]);
  useEffect(()=>{if(isHost&&warxRunning)room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({type:'warx-mute',muted:warxMuted,id:warx.id})),{reliable:true,topic:'rivyza-warx-mute'}).catch(()=>{});},[isHost,warxRunning,warxMuted,room,warx?.id]);
  useEffect(()=>{const receive=(bytes,p,k,topic)=>{if(isHost||p?.identity!==hostId||topic!=='rivyza-warx-mute')return;try{const d=JSON.parse(new TextDecoder().decode(bytes));if(d.id===warxRef.current?.id)setWarxMuted(d.muted||{});}catch{}};room.on(RoomEvent.DataReceived,receive);return()=>room.off(RoomEvent.DataReceived,receive);},[room,isHost,hostId]);
  useEffect(()=>{if(warxRunning){setGiftRecipientsOpen(false);setGiftRecipientIds(null);}},[warxRunning]);
  const giftPeople=ordered.filter(p=>p && p.identity!==room.localParticipant.identity && (!warxRunning||p.identity===hostId));
  const giftSelected=giftPeople.filter(p=>giftRecipientIds===null?p.identity===hostId:giftRecipientIds.includes(p.identity));
  const giftAll=giftPeople.length>0 && giftSelected.length===giftPeople.length;
  // Reuse the same gift panel and its existing recipient validation.
  function openGiftPickerFor(recipientId=null){
    if(recipientId!==null&&!giftPeople.some(person=>person.identity===recipientId))return;
    setTarget(null);setExpelling(false);setDrawer(false);setRequestsOpen(false);
    setGiftRecipientsOpen(false);setRechargeOpen(false);
    setGiftRecipientIds(recipientId===null?null:[recipientId]);
    setGiftsOpen(true);
  }
  async function sendTestStar(type='star'){
    if(giftSendingRef.current)return;
    const activeBattle=warxRef.current?.phase==='running';
    const targets=activeBattle?(hostId&&hostId!==room.localParticipant.identity?[hostId]:[]):giftSelected.map(p=>p.identity);
    if(!targets.length)return;
    const requestId=crypto.randomUUID();
    giftSendingRef.current=true;
    setPendingGiftCount(1);
    try{
      const result=await likeApi('POST',{action:isCenterGift(type)?'test_'+type:type==='lion'?'test_lion':type==='earthquake'?'test_earthquake':type==='butterfly'?'test_butterfly':type==='planet'?'test_planet':type==='trophy'?'test_trophy':type==='rainbow'?'test_rainbow':type==='fire'?'test_fire':type==='rocket'?'test_rocket':type==='crown'?'test_crown':type==='diamond'?'test_diamond':type==='rose'?'test_rose':type==='heart'?'test_heart':'test_star',roomId:liveRoomId,targets,requestId});
      if(!result?.event?.id)throw new Error(uiText(lang,"Envío no confirmado","Send not confirmed"));
      // Close only after the server confirms the send. Errors leave the panel available.
      setGiftsOpen(false);setRechargeOpen(false);setGiftRecipientsOpen(false);
      receiveConfirmedGift(result.event);
    }catch(e){
      onError((uiText(lang,'No se pudo enviar el regalo: ','Could not send gift: '))+(e?.message||'Error'));
    }finally{giftSendingRef.current=false;setPendingGiftCount(0);}
  }
  function swap(index) {
    if (!(isHost || isModerator) || !moveMode) return;
    if (selected === null) { setSelected(index); return; }
    if (selected === index) { setSelected(null); return; }
    const from = ordered[selected], to = ordered[index];
    const next = { ...positions };
    if (!isHost && (from?.identity === hostId || to?.identity === hostId || selected === (remembered[hostId] ?? 0) || index === (remembered[hostId] ?? 0))) { setSelected(null); return; }
    if (from) next[from.identity] = index;
    if (to) next[to.identity] = selected;
    broadcastLayout(next);
    setSelected(null);
  }
  function openSlotInvite(i){if(!(isHost||isModerator)||reserved.has(i))return;setInviteSlot(i);setRequestTab('invite');setRequestsOpen(true);}
  function chooseTile(t, i) {
    if (moveTarget) {
      if (!isHost && t?.identity === hostId) return;
      if (!isHost && (ordered[i]?.identity === hostId || i === (remembered[hostId] ?? 0))) return;
      const fromIndex = ordered.findIndex(p => p?.identity === moveTarget);
      if (fromIndex < 0) { setMoveTarget(null); return; }
      const from = ordered[fromIndex], to = ordered[i];
      const next = {...positions, [from.identity]: i};
      if (to) next[to.identity] = fromIndex;
      broadcastLayout(next); setMoveTarget(null); return;
    }
    if (t) { setTarget(t); setExpelling(false); }
  }
  async function moderateAll(lower){
    if(!isHost || bulkLock.current)return;
    if(lower && !window.confirm(uiText(lang,"¿Bajar a todos los invitados? Permanecerán como espectadores.","Remove all guests from cameras? They will remain viewers.")))return;
    bulkLock.current=true;setBulkBusy(true);
    try{
      const result=await onModerate(lower?'lower_all_guests':'mute_all_guests',{});
      if(result?.failed)onError?.((uiText(lang,'No se pudo administrar a todos los invitados: ','Could not moderate all guests: '))+result.failed);
      else setDrawer(false);
    }catch(e){onError?.(e.message);}
    finally{bulkLock.current=false;setBulkBusy(false);}
  }
  async function applyModeration(kind, extra = {}) {
    if (!target) return;
    try { await onModerate(kind, {guestId:target.identity, ...extra}); setTarget(null); setExpelling(false); }
    catch(e) { onError(e.message); }
  }
  return <>
    {quickId && createPortal(<div className="rv-quick-backdrop" onClick={()=>{if(!quickBusy)setQuickId(null)}}><section className="rv-quick-sheet" role="dialog" aria-modal="true" aria-label={uiText(lang,"Perfil rápido","Quick profile")} onClick={e=>e.stopPropagation()}><div className="rv-quick-handle"/><button className="rv-quick-close" onClick={()=>setQuickId(null)} disabled={quickBusy} aria-label={uiText(lang,"Cerrar","Close")}>×</button>{quickData?<><div className="rv-quick-head"><button className="rv-chat-avatar rv-quick-avatar" disabled={quickBusy} aria-label={uiText(lang,"Abrir perfil","Open profile")} onClick={()=>{setQuickId(null);onViewProfile?.(quickId)}}>{chatAvatar(quickData,quickData.display_name)}</button><div className="rv-quick-name notranslate" translate="no"><strong>{quickData.display_name||quickData.username}</strong><small>@{quickData.username}</small></div>{quickId!==user.id&&<button className="rv-quick-more" onClick={()=>setQuickMenu(v=>!v)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/></svg></button>}</div><div className="rv-quick-stats"><strong>{quickData.followers} {uiText(lang,"Seguidores","Followers")}</strong><strong>{quickData.following} {uiText(lang,"Seguidos","Following")}</strong></div><div className="notranslate" translate="no">{quickData.bio}</div><button type="button" onClick={()=>setLevelSheet(true)} style={{display:'flex',flexDirection:'column',alignItems:'flex-start',gap:4,background:'#ede5fa',color:'#6541a2',border:0,borderRadius:12,padding:12,minWidth:110,marginTop:10}}><LiveLevelBadge lang={lang} level={liveLevel(levelRows[quickId]||0)} size={48}/><strong>{uiText(lang,"Nv.","Lv.")}{liveLevel(levelRows[quickId]||0)} ›</strong></button>{levelSheet&&<div role="dialog" aria-modal="true" style={{position:'fixed',bottom:0,left:0,right:0,maxHeight:'75dvh',overflowY:'auto',background:'linear-gradient(160deg,#35215d,#0c0b20 55%)',color:'#fff',borderRadius:'22px 22px 0 0',padding:'20px 16px calc(20px + env(safe-area-inset-bottom))',boxSizing:'border-box',zIndex:2147483000}}><style>{`.rv-level-avatar img{width:40px!important;height:40px!important;max-width:40px!important;max-height:40px!important;object-fit:cover!important;border-radius:50%!important;display:block!important}`}</style><button type="button" onClick={()=>setLevelSheet(false)} style={{float:'right',background:'transparent',color:'white',border:0,fontSize:24}}>×</button><div style={{display:'flex',alignItems:'center',gap:12}}><span style={{display:'flex',width:40,height:40,minWidth:40,maxWidth:40,flex:'0 0 40px',borderRadius:'50%',overflow:'hidden',alignItems:'center',justifyContent:'center'}} className="rv-level-avatar">{chatAvatar(quickData,quickData.display_name)}</span><div><strong>{quickData.display_name||quickData.username}</strong><div><LiveLevelBadge lang={lang} level={liveLevel(levelRows[quickId]||0)} size={36}/></div></div></div><div style={{display:'flex',justifyContent:'space-between',margin:'20px 0'}}>{LIVE_LEVEL_GROUPS.map(g=><LiveLevelBadge key={g[0]} level={g[0]} size={36}/>)}</div><div style={{display:'flex',overflowX:'auto',scrollSnapType:'x mandatory',gap:12}}>{LIVE_LEVEL_GROUPS.map((g,i)=>{const xp=levelRows[quickId]||0,lv=liveLevel(xp),next=LIVE_LEVEL_XP[Math.min(50,Math.max(g[0],lv+1))],current=lv>=g[0]&&lv<=g[1]||lv===0&&i===0;return <div key={g[0]} ref={el=>{if(el&&current&&!el.dataset.positioned){el.dataset.positioned='1';el.parentElement.scrollLeft=el.offsetLeft-el.parentElement.offsetLeft}}} style={{flex:'0 0 88%',scrollSnapAlign:'start',background:'linear-gradient(130deg,#5037ad,#252052)',borderRadius:18,padding:16,boxSizing:'border-box'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div><h2>{['I','II','III','IV','V','VI'][i]}</h2>{uiText(lang,g[2],g[3])} · {g[0]}–{g[1]}</div><LiveLevelBadge lang={lang} level={current?lv:g[0]} size={100}/></div><strong>{xp.toLocaleString()} / {next.toLocaleString()} XP</strong><div style={{height:7,background:'#ffffff35',borderRadius:8,margin:'8px 0'}}><div style={{height:7,width:Math.min(100,xp/Math.max(1,next)*100)+'%',background:g[4],borderRadius:8}}/></div><small>{lv===50?(uiText(lang,"Nivel máximo","Maximum level")):(uiText(lang,'Faltan ','Remaining '))+Math.max(0,next-xp).toLocaleString()+' XP'}</small></div>})}</div><h3>{uiText(lang,"Recompensas","Rewards")}</h3>{LIVE_LEVEL_GROUPS.map(g=><div key={g[0]} style={{display:'flex',alignItems:'center',gap:12,padding:10,marginBottom:6,background:'#ffffff12',borderRadius:10}}><LiveLevelBadge lang={lang} level={g[0]} size={40}/><span>{uiText(lang,"Insignia","Badge")} {uiText(lang,g[2],g[3])}</span><span style={{marginLeft:'auto'}}>{liveLevel(levelRows[quickId]||0)>=g[0]?'✓':'🔒'}</span></div>)}</div>}{quickMenu&&<div className="rv-quick-actions"><button disabled={quickBusy} onClick={()=>setQuickReport(v=>!v)}>{uiText(lang,"Reportar usuario","Report user")}</button><button disabled={quickBusy} onClick={()=>quickAction('block')}>{quickData.blocked?(uiText(lang,"Desbloquear","Unblock")):(uiText(lang,"Bloquear","Block"))}</button></div>}{quickReport&&<div className="rv-quick-actions"><select value={quickReason} onChange={e=>setQuickReason(e.target.value)}>{[['harassment','Acoso','Harassment'],['threats','Amenazas','Threats'],['spam','Spam','Spam'],['hate','Odio','Hate'],['other','Otro','Other']].map(([v,s,n])=><option key={v} value={v}>{uiText(lang,s,n)}</option>)}</select><button disabled={quickBusy} onClick={()=>quickAction('report')}>{uiText(lang,"Enviar reporte","Send report")}</button></div>}{quickId!==user.id&&<div className="rv-quick-footer"><button onClick={()=>{setComment(v=>(v+' @'+quickData.username+' ').trimStart());setQuickId(null)}}>@</button><button className="rv-quick-follow" disabled={quickBusy||quickData.blocked} onClick={()=>quickAction('follow')}>{quickData.followed?(uiText(lang,"Siguiendo","Following")):(uiText(lang,"+ Seguir","+ Follow"))}</button></div>}</>:!quickError?<p>{uiText(lang,"Cargando…","Loading…")}</p>:null}{quickError&&<p role="status">{quickError}</p>}</section></div>,document.body)}
    <style>{`.rivyza-live-stage .rivyza-live-tile > .rivyza-gift-coin-counter {position:absolute!important;top:4px!important;right:4px!important;bottom:auto!important;left:auto!important;transform:none!important;translate:none!important;margin:0!important;width:max-content!important;height:auto!important;max-width:calc(100% - 8px)!important;align-self:start!important;justify-self:end!important;z-index:30!important;display:inline-flex!important;pointer-events:auto!important;touch-action:manipulation;}
.rivyza-live-stage .rivyza-live-tile video.rivyza-camera-mirrored { transform: scaleX(-1) !important; -webkit-transform: scaleX(-1) !important; }

/* Option 3: host plus four square guests, chat above host only. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 {display:grid!important;width:100%!important;max-width:none!important;height:auto!important;min-height:0!important;max-height:none!important;grid-template-columns:repeat(30,minmax(0,1fr))!important;column-gap:0!important;grid-template-rows:repeat(3,minmax(0,1fr)) minmax(0,1fr)!important;aspect-ratio:auto!important;height:min(128vw,calc(100dvh - 245px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)))!important;gap:3px!important;align-content:stretch!important;flex-shrink:0!important;overflow:hidden!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(n) {position:relative!important;inset:auto!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;grid-column:2!important;grid-row:auto!important;align-self:stretch!important;justify-self:stretch!important;overflow:hidden!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:first-child {grid-column:1 / 22!important;grid-row:1 / 4!important;z-index:0!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 {position:relative!important;isolation:isolate;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(2) {grid-column:22 / 31!important;grid-row:1!important;z-index:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(3) {grid-column:22 / 31!important;grid-row:2!important;z-index:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(4) {grid-column:22 / 31!important;grid-row:3!important;z-index:2!important;}

.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(5) {grid-column:1 / 11!important;grid-row:4!important;z-index:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(6) {grid-column:11 / 21!important;grid-row:4!important;z-index:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square:nth-child(7) {grid-column:21 / 31!important;grid-row:4!important;z-index:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square video {width:100%!important;height:100%!important;object-fit:cover!important;}
.rivyza-live-stage:has(.rivyza-live-layout-3) .rivyza-v314-chat {left:8px!important;width:calc(75% - 16px)!important;max-width:none!important;}
.rivyza-live-stage:has(.rivyza-live-layout-3) .rivyza-v314-chat > div {background:transparent!important;text-shadow:0 1px 4px #000,0 1px 8px #000!important;}
.rivyza-live-stage:has(.rivyza-live-layout-3) .rivyza-v314-chat .rivyza-private-welcome {background:rgba(96,44,105,.85)!important;}

.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-3 > .rivyza-live-tile.rivyza-live-square.rivyza-v314-speaking::after {inset:0!important;width:auto!important;height:auto!important;background:none!important;box-sizing:border-box!important;z-index:3!important;}

/* Four-camera mode: equal square tiles in two full-width rows. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-4:not(.rivyza-live-solo) {
  display: grid !important;
  width: 100% !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  grid-template-rows: repeat(2, auto) !important;
  grid-auto-flow: row !important;
  align-content: start !important;
  gap: 3px !important;
  box-sizing: border-box !important;
  flex-shrink: 0 !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-4 > .rivyza-live-tile.rivyza-live-square:nth-child(n) {
  position: relative !important;
  width: 100% !important;
  height: auto !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: 1 / 1 !important;
  grid-column: auto !important;
  grid-row: auto !important;
  justify-self: stretch !important;
  align-self: start !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-4 > .rivyza-live-tile.rivyza-live-square video {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}

/* RIVYZA 13: full-screen main camera, six overlays on each side. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 {display:grid!important;position:relative!important;isolation:isolate; width:100%!important;max-width:none!important;height:calc(100dvh - 175px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;max-height:100%!important;min-height:0!important; margin:0!important;padding:0!important;gap:0!important;grid-template-columns: minmax(0,19%) minmax(0,62%) minmax(0,19%)!important;grid-template-rows:repeat(6,minmax(0,1fr))!important;align-content:stretch!important;overflow:hidden!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(n) {position:relative!important;inset:auto!important;display:block!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;margin:0!important;align-self:stretch!important;justify-self:stretch!important;overflow:hidden!important;box-sizing:border-box!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:first-child {grid-column:1 / -1!important;grid-row:1 / -1!important;z-index:0!important;border-radius:0!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:not(:first-child) {z-index:2!important;width:calc(100% - 6px)!important;height:calc(100% - 10px)!important;align-self:center!important;justify-self:center!important;border:1px solid #ffffff80!important;border-radius:7px!important;background:#241a30!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square video {object-fit:cover!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:not(:first-child) .rivyza-live-camera-name {font-size:10px!important;max-width:100%!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.rivyza-live-stage:has(.rivyza-live-layout-13) .rivyza-v314-chat {left:24%!important;width:52%!important;font-size:13px!important;}
.rivyza-live-stage:has(.rivyza-live-layout-13) .rivyza-v344-like-zone {right:24%!important;}
.rivyza-live-stage:has(.rivyza-live-layout-13) div:has(> button[data-rv-live-tools-toggle]) {right:24%!important;bottom:calc(96px + env(safe-area-inset-bottom,0px))!important;}
.rivyza-live-stage:has(.rivyza-live-layout-13) .rivyza-live-grid {flex-shrink:0!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(2) {grid-column:1!important;grid-row:1!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(3) {grid-column:1!important;grid-row:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(4) {grid-column:1!important;grid-row:3!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(5) {grid-column:1!important;grid-row:4!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(6) {grid-column:1!important;grid-row:5!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(7) {grid-column:1!important;grid-row:6!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(8) {grid-column:3!important;grid-row:1!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(9) {grid-column:3!important;grid-row:2!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(10) {grid-column:3!important;grid-row:3!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(11) {grid-column:3!important;grid-row:4!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(12) {grid-column:3!important;grid-row:5!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-13 > .rivyza-live-tile.rivyza-live-square:nth-child(13) {grid-column:3!important;grid-row:6!important;}

/* v3.50: Override legacy square-camera layout ONLY for nine slots. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9:not(.rivyza-live-solo) {
  display: grid !important;
  width: 100% !important;
  max-width: 100% !important;
  height: min(44dvh, 480px) !important;
  min-height: 0 !important;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) !important;
  grid-template-rows: repeat(4, minmax(0, 1fr)) !important;
  grid-auto-rows: minmax(0, 1fr) !important;
  grid-auto-flow: row !important;
  align-content: stretch !important;
  justify-content: stretch !important;
  gap: 3px !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square {
  position: relative !important;
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: auto !important;
  grid-column: auto !important;
  grid-row: auto !important;
  justify-self: stretch !important;
  align-self: stretch !important;
  overflow: hidden !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:first-child {
  grid-column: 1 / 2 !important;
  grid-row: 1 / 5 !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(2) { grid-column: 2 !important; grid-row: 1 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(3) { grid-column: 3 !important; grid-row: 1 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(4) { grid-column: 2 !important; grid-row: 2 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(5) { grid-column: 3 !important; grid-row: 2 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(6) { grid-column: 2 !important; grid-row: 3 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(7) { grid-column: 3 !important; grid-row: 3 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(8) { grid-column: 2 !important; grid-row: 4 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square:nth-child(9) { grid-column: 3 !important; grid-row: 4 !important; }
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-9 > .rivyza-live-tile.rivyza-live-square video {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}
/* RIVYZA surprise layout: choosing 9 opens 14 total camera slots.
   Existing 1–10 layouts are intentionally untouched. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-14 {
  display: grid !important;
  width: 100% !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 0 !important;
  grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  grid-template-rows: none !important;
  grid-auto-rows: max-content !important;
  align-content: start !important;
  grid-auto-flow: row !important;
  gap: 3px !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-14 > .rivyza-live-tile.rivyza-live-square {
  position: relative !important;
  display: block !important;
  width: 100% !important;
  height: auto !important;
  min-width: 0 !important;
  min-height: 0 !important;
  max-width: none !important;
  max-height: none !important;
  aspect-ratio: 1 / 1 !important;
  grid-column: auto !important;
  grid-row: auto !important;
  justify-self: stretch !important;
  align-self: start !important;
  overflow: hidden !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-14 > .rivyza-live-tile.rivyza-live-square:nth-child(1) {
  grid-column: 1 / 3 !important;
  grid-row: 1 !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-14 > .rivyza-live-tile.rivyza-live-square:nth-child(2) {
  grid-column: 3 / 5 !important;
  grid-row: 1 !important;
}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-14 > .rivyza-live-tile.rivyza-live-square video {
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
}
`}</style>
    {typeof document !== 'undefined' && document.querySelector('.rivyza-live-stage') && liveBackground !== 'original' && liveBackground !== 'neon' && createPortal(
      <div className={`rivyza-v358-art rivyza-v358-art-${liveBackground}`} aria-hidden="true">
        {['hearts','stars','butterflies','petals'].includes(liveBackground) && Array.from({length:liveBackground==='stars'?95:liveBackground==='hearts'?39:liveBackground==='butterflies'?22:37},(_,i)=>{
          // Stable, non-grid low-discrepancy placement, with per-particle offsets.
          const fract=n=>n-Math.floor(n);
          const x=2+fract((i+1)*0.61803398875+0.137)*96;
          const y=2+fract((i+1)*0.75487766625+0.283)*96;
          const duration=liveBackground==='stars'?2.1+fract(i*0.317)*5.9:liveBackground==='hearts'?8+fract(i*.414)*11:liveBackground==='butterflies'?9+fract(i*.571)*12:8+fract(i*.419)*12;
          const symbol=liveBackground==='hearts'?(i%4===0?'♥':'❤'):liveBackground==='stars'?(i%7===0?'✦':i%3===0?'✧':'•'):liveBackground==='butterflies'?'🦋':(i%3===0?'🌸':'❀');
          const size=liveBackground==='hearts'?13+fract(i*.363)*16:liveBackground==='stars'?3+fract(i*.583)*12:liveBackground==='butterflies'?14+fract(i*.473)*14:10+fract(i*.391)*12;
          return <span key={i} className="rivyza-v358-particle" style={{left:`${x}%`,top:`${y}%`,fontSize:`${size}px`,animationDuration:`${duration}s`,animationDelay:`-${fract(i*.731)*duration}s`,opacity:.5+fract(i*.293)*.48}}>{symbol}</span>;
        })}
      </div>,document.querySelector('.rivyza-live-stage'))}
    <LaserOverlay room={room}/>
    {warxCaptainFormat&&warx?.phase==='invite'&&isHost&&warx.captains.includes(hostId)&&!warx.accepted.includes(hostId)&&createPortal(<WarxAcceptDialog warx={warx} lang={lang} guests={warxGuestCandidates} selected={warxInviteGuests} onSelected={setWarxInviteGuests} busy={warxCommandBusy} onAccept={()=>warxSend('answer',{id:warx.id,accept:true,guestIds:warxInviteGuests})} onDecline={()=>warxSend('answer',{id:warx.id,accept:false})}/>,document.body)}
    {warxCaptainFormat&&warx?.phase==='invite'&&isHost&&warx.accepted.includes(hostId)&&<WarxPending warx={warx} lang={lang} onCancel={()=>warxBroadcast(null)}/>}
    {!warxCaptainFormat&&warx?.phase==='invite'&&warx.teams.flat().includes(localParticipant.identity)&&!warx.accepted.includes(localParticipant.identity)&&createPortal(<div style={{position:'fixed',inset:0,zIndex:2147483000,background:'#0009',display:'grid',placeItems:'center'}}><div style={{position:'relative',width:'min(90vw,420px,72dvh)',aspectRatio:'1169 / 1279',color:'white'}}><img src="https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-warx/warx-invitation.webp" alt={uiText(lang,"Invitación WARX","WARX invitation")} style={{width:'100%',height:'100%',display:'block'}}/>{[warx.teams[0][0],localParticipant.identity].map((id,i)=>{const p=warxInviteProfiles[id]||profiles[id];const avatar=p?.avatar_url||avatarFor({identity:id,isLocal:id===localParticipant.identity});return <div key={i}><div style={{position:'absolute',left:i?'63.2%':'15.8%',top:'40%',width:'21%',aspectRatio:1,borderRadius:'50%',overflow:'hidden',background:'#151022'}}>{avatar&&<img src={avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>}</div><div style={{position:'absolute',left:i?'64%':'16%',top:'58.4%',width:'20%',textAlign:'center',fontSize:'clamp(9px,2.8vw,15px)',fontWeight:800,overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{p?.display_name||warx.names?.[id]||participants.find(x=>x.identity===id)?.name||'R'}</div></div>})}<div style={{position:'absolute',left:'40%',top:'60.3%',width:'20%',height:'5%',background:'#30104b',borderRadius:20,display:'grid',placeItems:'center',fontWeight:900}}>{warx.teams[0].length} VS {warx.teams[1].length}</div><span style={{position:'absolute',left:'75%',top:'68%',background:'#180d30',color:'#ffd447',fontWeight:800,fontSize:'clamp(10px,3vw,16px)'}}>{warx.teams[0].length} vs {warx.teams[1].length}</span>{[{x:9,y:75,w:40,h:10,accept:false,label:uiText(lang,"Rechazar","Decline")},{x:52,y:75,w:40,h:10,accept:true,label:uiText(lang,"Aceptar","Accept")},{x:23,y:86,w:54,h:7,accept:false,label:uiText(lang,"Seguir en mi LIVE","Stay in LIVE")},{x:87,y:7,w:10,h:8,accept:false,label:uiText(lang,"Cerrar","Close")}].map(b=><button key={b.label} aria-label={b.label} onClick={()=>warxSend('answer',{id:warx.id,accept:b.accept},hostId).catch(()=>{})} style={{position:'absolute',left:b.x+'%',top:b.y+'%',width:b.w+'%',height:b.h+'%',background:'transparent',border:0,cursor:'pointer'}}/>)}</div></div>,document.body)}
    {!warxCaptainFormat&&warx&&warx.phase!=='cancelled'&&<div style={{position:'absolute',top:32,left:'5%',width:'90%',zIndex:1051,background:'transparent',color:'#fff',padding:8,borderRadius:12,boxSizing:'border-box',textAlign:'center'}}>
      <strong>RIVYZA WARX · {warx.teams[0].length} VS {warx.teams[1].length}</strong>
      {warx.phase==='invite'?<div>{uiText(lang,"Esperando aceptación","Waiting for acceptance")} ({warx.accepted.length}/{warx.teams.flat().length}) {warx.teams.flat().includes(user?.id)&&!warx.accepted.includes(user?.id)&&<><button onClick={()=>warxSend('answer',{id:warx.id,accept:true},hostId).catch(()=>{})}>{uiText(lang,"Aceptar","Accept")}</button><button onClick={()=>warxSend('answer',{id:warx.id,accept:false},hostId).catch(()=>{})}>{uiText(lang,"Rechazar","Decline")}</button></>}</div>:<><div>{warx.phase==='ready'?(uiText(lang,"Preparando batalla","Get ready")):warx.phase==='countdown'?(Math.max(0,Math.ceil((warx.startAt-warxNow)/1000)-1)||'GO!'):warx.phase==='done'?(warx.scores[0]===warx.scores[1]?(uiText(lang,"Empate","Tie")):(warx.scores[0]>warx.scores[1]?(uiText(lang,"Ganó azul","Blue wins")):(uiText(lang,"Ganó rojo","Red wins")))):(()=>{const t=Math.max(0,Math.ceil((warx.end-warxNow)/1000));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')})()}</div><div style={{display:'flex',justifyContent:'space-between',fontSize:10,gap:6}}>{warxOrder.map(side=><span key={side} style={{color:warxColor(side),fontWeight:700,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>👑 {warx.teams[side].map(warxName).join(' + ')} · {warx.scores[side]}</span>)}</div><style>{'@keyframes warxElectric{0%{background-position:0 0}100%{background-position:40px 0}} @keyframes warxCrown{50%{transform:scale(1.12);filter:drop-shadow(0 0 16px gold)}} @media(prefers-reduced-motion:reduce){.warx-energy,.warx-champion{animation:none!important}}'}</style><div style={{display:'flex',height:14,borderRadius:8,overflow:'hidden',position:'relative',boxShadow:'0 0 10px #b278ff88'}}>{warxOrder.map((side,i)=><div key={side} className="warx-energy" style={{width:(warx.scores[0]+warx.scores[1]?100*warx.scores[side]/(warx.scores[0]+warx.scores[1]):50)+'%',flexShrink:0,transition:'width .45s ease',backgroundColor:warxColor(side),backgroundImage:'repeating-linear-gradient(115deg,transparent 0px,#ffffff88 3px,transparent 7px,transparent 20px)',backgroundSize:'40px 100%',animation:'warxElectric .7s linear infinite',boxShadow:'inset 0 0 5px white'}}/>)}</div>{warx.phase==='done'&&warx.scores[0]!==warx.scores[1]&&<div className="warx-champion" style={{padding:8,color:'#ffdc62',fontWeight:900,animation:'warxCrown 1.2s ease-in-out infinite'}}>👑 WARX CHAMPION · {warx.teams[warx.scores[0]>warx.scores[1]?0:1].map(warxName).join(' + ')}</div>}</>}
      {isHost&&(warx.phase==='invite'||warx.phase==='done')&&<button onClick={()=>{if(warx.phase==='done')warxSend('rematch',{id:warx.id});else warxBroadcast(null);}}>{warx.phase==='done'?(uiText(lang,"Revancha","Rematch")):(uiText(lang,"Cancelar","Cancel"))}</button>}
      {warx.phase!=='invite'&&warx.teams.flat().includes(localParticipant.identity)&&<button type="button" style={{margin:'2px 4px',padding:'4px 10px',fontSize:11,borderRadius:12,border:'1px solid #f35b83',background:'transparent',color:'#fff'}} onClick={()=>{if(!window.confirm(uiText(lang,"¿Salir de WARX y continuar en el LIVE?","Leave WARX and continue the LIVE?")))return;if(isHost)warxBroadcast(null);else warxSend('leave',{id:warx.id},hostId).catch(()=>{});}}>{uiText(lang,"Salir de la batalla","Leave battle")}</button>}
    </div>}
    {isHost&&<div aria-hidden="true" style={{position:'absolute',width:1,height:1,overflow:'hidden',opacity:0,pointerEvents:'none'}}>{['warx-v2-logo.webp','warx-v2-red-platform.webp','warx-v2-blue-platform.webp','warx-v2-vs.webp','warx-icon.webp'].map(name=><img key={name} src={'https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-warx/'+name} alt="" loading="eager" decoding="async"/>)}</div>}
    {isHost&&warxOpen&&createPortal(<WarxLobby lang={lang} hostId={hostId} hostName={warxName(hostId)} hostAvatar={avatarFor({identity:hostId,isLocal:true})} mode={warxMode} teams={warxTeams} guests={warxGuestCandidates} hosts={warxHosts} busy={warxCommandBusy||['ready','countdown','running','invite'].includes(warx?.phase)} onMode={n=>{setWarxMode(n);setWarxTeams([[hostId],[]]);}} onTeams={setWarxTeams} onSubmit={startWarx} onClose={()=>setWarxOpen(false)}/>,document.body)}

    {activeGift&&!extendedGift(activeGift.type)&&<LegacyGiftPlayback onPrepared={markGiftAssetReady} readyToPlay={giftPlaying} key={activeGift.animationKey||activeGift.id} gift={activeGift} visible={!warxRunning||activeGift.targets.includes(hostId)} geometry={giftGeometry} slots={slots} warxRunning={warxRunning} onDone={completeExtendedGift}/>}
    <style>{`/* All gifts start at 2s. Fade the sender notice at 4s, preserving the animation. */
      @keyframes rivyzaGiftNoticeFade {from { opacity:1; } to { opacity:0; }}
      /* Portrait full-screen only; no stretching on desktop. */
      @media (orientation:portrait) and (max-width: 600px) { .rivyza-premium-gift { object-fit: cover !important; } }
    `}</style>
    {premiumSoundBlocked&&createPortal(<button type="button" onClick={e=>{if(e.nativeEvent.isTrusted)premiumAudioEngine.current?.unlock();}} aria-label={uiText(lang,"Activar sonido de regalos","Enable gift sound")} style={{position:'fixed',right:12,top:'calc(72px + env(safe-area-inset-top))',padding:'5px 10px',borderRadius:18,border:'1px solid #dcafff',background:'#27193ee8',color:'#fff',fontSize:11,zIndex:2147481902}}>{uiText(lang,"🔊 Activar sonido","🔊 Enable sound")}</button>,document.body)}
    {activeGift&&extendedGift(activeGift.type)&&<ExtendedGiftPlayback onPrepared={markGiftAssetReady} readyToPlay={giftPlaying} key={activeGift.animationKey||activeGift.id} gift={activeGift} visible={!warxRunning||activeGift.targets.includes(hostId)} onDone={completeExtendedGift} audioEngineRef={premiumAudioEngine}/>}
    {giftPlaying&&activeGift&&(extendedGift(activeGift.type)?.fullscreen||activeGift.type==='earthquake')&&!giftsOpen&&!target&&(!warxRunning||activeGift.targets.includes(hostId))&&<button type="button" aria-label={uiText(lang,"Abrir regalos durante la animación","Open gifts during animation")} title={uiText(lang,"Regalos","Gifts")} onClick={()=>openGiftPickerFor()} style={{position:'fixed',right:12,bottom:'calc(12px + env(safe-area-inset-bottom))',zIndex:1055,width:44,height:44,borderRadius:22,border:'1px solid #f2b5ed',background:'linear-gradient(150deg,#3e2258,#b0247d)',color:'#fff',boxShadow:'0 2px 12px #0009',display:'grid',placeItems:'center',padding:0,pointerEvents:'auto',touchAction:'manipulation'}}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/></svg></button>}
    {testGift&&giftGeometry&&(!warxRunning||(testGift.targets.includes(hostId)))&&createPortal(<div key={testGift.noticeId} role="status" style={{animation:`rivyzaGiftNoticeFade 300ms linear ${giftNoticeFadeAt}ms forwards`,position:'fixed',zIndex:2147481901,pointerEvents:'none',top:giftGeometry.noticeY,left:giftGeometry.noticeX,display:'flex',alignItems:'center',gap:8,maxWidth:'85%',background:'#21152de8',color:'#fff',borderRadius:22,padding:'5px 12px',fontSize:13}}><img src={extendedGift(testGift.type)?GIFT_ASSET_BASE+extendedGift(testGift.type).icon:testGift.type==='guitar'?GIFT_ASSET_BASE+"13_guitarra_200.png":testGift.type==='motorcycle'?GIFT_ASSET_BASE+"14_motocicleta_250.png":testGift.type==='dolphin'?GIFT_ASSET_BASE+"15_delfin_300.png":testGift.type==='dragon'?GIFT_ASSET_BASE+"16_dragon_350.png":testGift.type==='lion'?GIFT_ASSET_BASE+"12_leon_150.png":testGift.type==='earthquake'?GIFT_ASSET_BASE+"17_terremoto_400.png":testGift.type==='butterfly'?GIFT_ASSET_BASE+"11_mariposa_100.png":testGift.type==='planet'?GIFT_ASSET_BASE+"10_planeta_30.png":testGift.type==='trophy'?GIFT_ASSET_BASE+"09_trofeo_25.png":testGift.type==='rainbow'?GIFT_ASSET_BASE+"08_arcoiris_20.png":testGift.type==='fire'?GIFT_ASSET_BASE+"07_fuego_18.png":testGift.type==='rocket'?GIFT_ASSET_BASE+"06_cohete_15.png":testGift.type==='crown'?GIFT_ASSET_BASE+"05_corona_10.png":testGift.type==='diamond'?GIFT_ASSET_BASE+"04_diamante_7.png":testGift.type==='rose'?GIFT_ASSET_BASE+"03_rosas_5.png":testGift.type==='heart'?GIFT_ASSET_BASE+"02_corazon_3.png":GIFT_ASSET_BASE+"01_estrella_1.png"} alt="" style={{width:42,height:42,objectFit:'contain'}}/><span>{testGift.sender} {extendedGift(testGift.type)?(giftSendNotice(lang,extendedGift(testGift.type))):testGift.type==='guitar'?(uiText(lang,"envió una Guitarra neón","sent a Neon Guitar")):testGift.type==='motorcycle'?(uiText(lang,"envió una Motocicleta","sent a Motorcycle")):testGift.type==='dolphin'?(uiText(lang,"envió un Delfín de cristal","sent a Crystal Dolphin")):testGift.type==='dragon'?(uiText(lang,"envió un Dragón esmeralda","sent an Emerald Dragon")):testGift.type==='lion'?(uiText(lang,"envió un León dorado","sent a Golden Lion")):testGift.type==='earthquake'?(uiText(lang,"envió un Terremoto","sent an Earthquake")):testGift.type==='butterfly'?(uiText(lang,"envió una Mariposa","sent a Butterfly")):testGift.type==='planet'?(uiText(lang,"envió un Planeta R","sent an R Planet")):testGift.type==='trophy'?(uiText(lang,"envió un Trofeo R","sent an R Trophy")):testGift.type==='rainbow'?(uiText(lang,"envió un Arcoíris R","sent an R Rainbow")):testGift.type==='fire'?(uiText(lang,"envió un Fuego R","sent an R Fire")):testGift.type==='rocket'?(uiText(lang,"envió un Cohete R","sent an R Rocket")):testGift.type==='crown'?(uiText(lang,"envió una Corona VIP","sent a VIP Crown")):testGift.type==='diamond'?(uiText(lang,"envió un Diamante R","sent an R Diamond")):testGift.type==='rose'?(uiText(lang,"envió un Ramo de Rosas","sent a Rose Bouquet")):testGift.type==='heart'?(uiText(lang,"envió un Corazón Real","sent a Royal Heart")):(uiText(lang,"envió una Estrella R","sent an R Star"))} <strong style={{color:'#ffcf55',whiteSpace:'nowrap'}}>X{testGift.count}</strong></span></div>,document.body)}
    <LiveStickers room={room} isHost={isHost} hostId={hostId} liveRoomId={liveRoomId} supabase={supabase} lang={lang} audioEngineRef={premiumAudioEngine} />
    <LiveParticipation room={room} isHost={isHost} hostId={hostId} liveRoomId={liveRoomId} userId={user?.id} lang={lang} open={liveParticipationOpen} onOpen={()=>setLiveParticipationOpen(true)} onClose={()=>setLiveParticipationOpen(false)} hideChip={giftsOpen||drawer||!!activeGift||warxRunning} />
    {warxRunning&&warxCaptainFormat&&<WarxTeamArena warx={warx} serverNow={warxNow} hostId={hostId} liveRoomId={liveRoomId} supabase={supabase} lang={lang} isHost={isHost} gridRef={gridRef} nameFor={warxName} avatarForId={id=>avatarFor({identity:id,isLocal:id===localParticipant.identity})||warxHosts.find(p=>p.identity===id)?.avatar} localVideoFor={id=>{const p=participants.find(x=>x.identity===id),t=trackById.get(id);return (id===localParticipant.identity?cam:p?.isCameraEnabled)&&t&&!t.publication?.isMuted?<VideoTrack trackRef={t} className="warx-pro-camera-video" style={{width:'100%',height:'100%',objectFit:'cover',transform:mirrorStates[id]===true?'scaleX(-1)':'scaleX(1)'}}/>:null}} muted={warxMuted} onMute={id=>setWarxMuted(m=>({...m,[id]:!m[id]}))} onReady={()=>warxSend('ready',{id:warx.id})} onRematch={()=>warxSend('rematch',{id:warx.id})} onLeave={()=>{if(window.confirm(uiText(lang,'¿Salir de WARX y continuar en el LIVE?','Leave WARX and continue the LIVE?')))warxBroadcast(null)}}/>}
    {warxRunning&&!warxCaptainFormat&&<div style={{position:"relative",width:"100%"}}><div ref={gridRef} data-warx-grid="true" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:3,width:'100%',paddingTop:110}}>{warxDisplayIds.map((id,index)=>id===hostId?<div key={id} data-gift-recipient={id} style={{position:'relative',aspectRatio:'3 / 4',background:'#171323',overflow:'hidden',boxSizing:'border-box',border:'2px solid '+(index%2?'#28aaff':'#ff365e'),borderRadius:12,boxShadow:'inset 0 0 10px '+(index%2?'#28aaff':'#ff365e')}}>{(id===localParticipant.identity?cam:participants.find(p=>p.identity===id)?.isCameraEnabled)&&trackById.has(id)&&!trackById.get(id)?.publication?.isMuted?<VideoTrack trackRef={trackById.get(id)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<div style={{display:'grid',placeItems:'center',height:'100%'}}>{avatarFor({identity:id,isLocal:id===localParticipant.identity})?<img src={avatarFor({identity:id,isLocal:id===localParticipant.identity})} alt="" style={{width:'45%',aspectRatio:1,borderRadius:'50%',objectFit:'cover'}}/>:'👤'}</div>}<span style={{position:'absolute',top:8,left:8,color:'white',zIndex:2,background:'#0009',fontSize:10,lineHeight:'14px',padding:'2px 4px',borderRadius:6,maxWidth:'calc(100% - 16px)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>👑 {warx.names?.[id]||profiles[id]?.display_name||'Host'}</span></div>:<WarxRemoteTile accent={index%2?'#28aaff':'#ff365e'} key={id} id={id} roomId={warx.rooms?.[id]} avatar={profiles[id]?.avatar_url||warxHosts.find(p=>p.identity===id)?.avatar} supabase={supabase} name={'👑 '+(warx.names?.[id]||profiles[id]?.display_name||'Host')} muted={!!warxMuted[id]} es={es} lang={lang} onMute={isHost?()=>setWarxMuted(m=>({...m,[id]:!m[id]})):null}/>)}</div>
    <style>{'@keyframes warxRise{from{background-position:0 0}to{background-position:0 -48px}} @media(prefers-reduced-motion:reduce){.warx-center-energy{animation:none!important}}'}</style>
    <div aria-hidden="true" className="warx-center-energy" style={{position:'absolute',top:110,bottom:0,left:'50%',transform:'translateX(-50%)',width:5,zIndex:4,pointerEvents:'none',borderRadius:3,backgroundColor:'#e9edff',backgroundImage:'repeating-linear-gradient(0deg,#ffffff 0px,#ffffff 3px,#a5baff 8px,#d9eaff 18px,#ffffff 24px)',backgroundSize:'100% 48px',boxShadow:'-3px 0 8px #ff285e,3px 0 8px #168cff,0 0 4px #fff',animation:'warxRise .85s linear infinite'}}/>
    {['ready','countdown'].includes(warx.phase)&&<div style={{position:'absolute',top:'43%',left:'50%',transform:'translate(-50%,-50%)',zIndex:15,width:'min(66%,260px)',boxSizing:'border-box',background:'transparent',border:0,boxShadow:'none',padding:4,textShadow:'0 1px 4px #000,0 1px 8px #000',textAlign:'center',color:'white'}}>{warx.phase==='countdown'?<strong style={{fontSize:48,color:'#ffd65a'}}>{Math.max(0,Math.ceil((warx.startAt-warxNow)/1000)-1)||'GO!'}</strong>:<><strong style={{fontSize:12,letterSpacing:3}}>WARX · {uiText(lang,"PREPÁRATE","GET READY")}</strong><div style={{display:'flex',alignItems:'center',gap:8,margin:'4px 0'}}>{warxOrder.map(side=><div key={side} style={{flex:1,minWidth:0,display:'flex',justifyContent:'center',gap:4}}>{warx.teams[side].map(id=>{const ready=warx.ready?.includes(id);const avatar=avatarFor({identity:id,isLocal:id===localParticipant.identity})||warxHosts.find(p=>p.identity===id)?.avatar;return <div key={id} style={{flex:1,minWidth:0,textAlign:'center'}}><div style={{width:32,maxWidth:'100%',aspectRatio:1,borderRadius:'50%',margin:'auto',overflow:'hidden',border:'2px solid '+(ready?'#49ef90':warxColor(side)),background:'#171323',display:'grid',placeItems:'center'}}>{avatar?<img src={avatar} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:'👤'}</div><div style={{fontSize:10,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{warxName(id)}</div><div style={{fontSize:9,color:ready?'#49ef90':'#ddd'}}>{ready?(uiText(lang,"LISTO ✓","READY ✓")):(uiText(lang,"Esperando","Waiting"))}</div></div>})}</div>)}<img src="https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-warx/warx-v2-vs.webp" alt="VS" style={{position:'absolute',left:'50%',top:23,transform:'translateX(-50%)',width:32,pointerEvents:'none'}}/></div>{isHost&&<button disabled={warx.ready?.includes(hostId)} onClick={()=>warxSend('ready',{id:warx.id})} style={{border:'1px solid #e8c5ff',borderRadius:12,padding:'6px 20px',fontWeight:900,color:'white',boxShadow:'0 0 12px #a65cff88',background:warx.ready?.includes(hostId)?'#19864c':'linear-gradient(100deg,#e13370,#8039df,#2279f4)'}}>{warx.ready?.includes(hostId)?(uiText(lang,"LISTO ✓","READY ✓")):(uiText(lang,"LISTO","READY"))}</button>}</>}</div>}
    <div aria-label={uiText(lang,"Top 3 de apoyo WARX","WARX Top 3 Supporters")} style={{position:'absolute',bottom:0,left:'50%',transform:'translate(-50%,55%)',width:'100%',aspectRatio:'3 / 1',maxHeight:110,zIndex:5,pointerEvents:'none'}}><img src="https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-warx/warx-top3-supporters.webp" alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'fill'}}/>{warxOrder.flatMap((side,column)=>(column===0?[2,1,0]:[0,1,2]).map((rank,i)=>{const p=warx.supporters?.[side]?.[rank];const x=[13,23.7,35.5,64.5,76.3,87][column*3+i];return p?.avatar?<img key={side+'-'+rank} src={p.avatar} alt={p.name} title={p.name+' · '+p.coins} style={{position:'absolute',left:x+'%',top:'55%',height:rank===0?'36%':'28%',aspectRatio:1,borderRadius:'50%',objectFit:'cover',transform:'translate(-50%,-50%)',pointerEvents:'auto'}}/>:null}))}</div></div>}
    {!warxRunning&&<div ref={gridRef} style={!layoutReady?{visibility:"hidden"}:undefined} className={`rivyza-live-grid rivyza-live-grid-square rivyza-live-layout-${slots===5?"gaming":slots} ${slots === 1 ? "rivyza-live-solo" : ""} rivyza-v356-bg-${liveBackground}`}>
      {slots===5&&checkers.game&&<CheckersBoard controller={checkers} identity={room.localParticipant.identity} host={isHost} es={es} lang={lang}/>}
      {slots===5&&!checkers.game&&domino.game&&<DominoBoard controller={domino} identity={room.localParticipant.identity} host={isHost} es={es} lang={lang}/>}
      {slots===5&&!checkers.game&&!domino.game&&chess.game&&<ChessBoard controller={chess} identity={room.localParticipant.identity} host={isHost} es={es} lang={lang}/>}
      {slots===5&&!checkers.game&&!domino.game&&!chess.game&&<section className="rivyza-gaming-board"><strong>RIVYZA GAMING</strong><span>{uiText(lang,"Arena de juegos","Gaming Arena")}</span><div className="rv-game-catalog">{[{id:'checkers',name:uiText(lang,"Damas","Checkers"),c:'#25bfff',symbol:'◉'},{id:'parcheesi',name:'Parchís',c:'#ff42b5',symbol:'⚄'},{id:'chess',name:uiText(lang,"Ajedrez","Chess"),c:'#b77aff',symbol:'♞'},{id:'tic',name:uiText(lang,"Tres en raya","Tic Tac Toe"),c:'#28e2ce',symbol:'×'},{id:'domino',name:uiText(lang,"Dominó","Dominoes"),c:'#ffb54d',symbol:'⚅'},{id:'dots',name:uiText(lang,"Puntos y Cuadros","Dots and Boxes"),c:'#70a4ff',symbol:'▦'}].map(g=><article key={g.id} onClick={()=>{if(!isHost)return;if(g.id==="domino")domino.open();else if(g.id==="chess")chess.open();else checkers.open(g.id);}} className="rv-game-cover" style={{'--game-accent':g.c}}><svg viewBox="0 0 160 78" aria-hidden="true"><g transform="translate(80 39) scale(1 .65) rotate(-18)"><rect x="-36" y="-36" width="72" height="72" rx="5" fill="#10162d" stroke={g.c} strokeWidth="2"/>{Array.from({length:g.id==='tic'?9:64},(_,i)=>{const n=g.id==='tic'?3:8,w=72/n;return <rect key={i} x={-36+i%n*w} y={-36+Math.floor(i/n)*w} width={w} height={w} fill={g.id==='parcheesi'?['#e73e9a','#269fff','#efbd43','#37cba2'][Math.floor(i/32)*2+(i%8>=4?1:0)]:(i%n+Math.floor(i/n))%2?g.c:'#20213e'} opacity=".65"/>})}</g><text x="80" y="53" textAnchor="middle" fontSize="49" fontWeight="900" fill="white" stroke={g.c} strokeWidth="1" style={{filter:'drop-shadow(0 0 6px '+g.c+')'}}>{g.symbol}</text></svg><strong>{g.name}</strong><small>{g.id==='domino'?'2–4':g.id==='parcheesi'?4:2} {uiText(lang,"jugadores","players")} · {uiText(lang,"Jugar","Play")}</small></article>)}</div></section>}
      {ordered.map((t, i) => <div key={i} data-gift-recipient={t?.identity||undefined}
        className={`rivyza-live-tile rivyza-live-square ${!t ? 'rivyza-live-vacant' : ''} ${selected === i ? 'rivyza-live-picked' : ''} `}
        onClick={e => {if(t&&!moveMode&&!moveTarget&&e.detail!==0){cameraLikeTap(e,()=>chooseTile(t,i));return;} if(moveMode)swap(i);else if(t||moveTarget)chooseTile(t,i);else if(isHost||isModerator)openSlotInvite(i);else if(!publish)onRequest?.();}} role='button'
        tabIndex={0}
        onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') ) { e.preventDefault(); if(moveMode) swap(i); else if(t||moveTarget) chooseTile(t,i);else if(isHost||isModerator)openSlotInvite(i);else if(!publish)onRequest?.(); } }}>
        {t ? <>{t.isCameraEnabled && trackById.has(t.identity) ? <VideoTrack trackRef={trackById.get(t.identity)} className={`rivyza-v318-video ${trackById.get(t.identity)?.publication?.trackName === "RIVYZA DeepAR" ? "rivyza-ar-full-frame" : ""} ${mirrorStates[t.identity] === true ? "rivyza-camera-mirrored" : ""}`} style={{transform: mirrorStates[t.identity] === true ? "scaleX(-1)" : "scaleX(1)", WebkitTransform: mirrorStates[t.identity] === true ? "scaleX(-1)" : "scaleX(1)"}} /> : <div className="rivyza-live-avatar-fallback" data-voice={t.isMicrophoneEnabled&&speakers.includes(t.identity)?'speaking':'silent'}>{avatarFor(t) ? <><img src={avatarFor(t)} alt={t.name || (uiText(lang,"Perfil","Profile"))} onError={e=>{e.currentTarget.style.display='none';const next=e.currentTarget.nextElementSibling;if(next)next.style.display='flex';}} style={{width:'min(80px, 76%)',height:'auto',aspectRatio:'1 / 1',maxHeight:'76%',flexShrink:0,borderRadius:'50%',objectFit:'cover'}}/><span style={{display:'none'}}>{(t.name || 'U').slice(0,1).toUpperCase()}</span></> : <span>{(t.name || 'U').slice(0,1).toUpperCase()}</span>}</div>}{!t.isMicrophoneEnabled && <span className="rivyza-v317-mic-off" role="img" aria-label={(uiText(lang,"Micrófono silenciado","Microphone muted"))}><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 9v3a3 3 0 0 0 5.1 2.1"/><path d="M15 9V5a3 3 0 0 0-5.8-1"/><path d="M5 10v2a7 7 0 0 0 12 4.9"/><path d="M19 10v2c0 .7-.1 1.4-.3 2"/><path d="M12 19v3"/><path d="M8 22h8"/><path d="M3 3l18 18"/></svg></span>}<button type="button" onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();setGiftHistory({id:t.identity,name:t.name||tr.guest});}} className="rivyza-gift-coin-counter" aria-label={(uiText(lang,'Monedas recibidas: ','Received coins: '))+(receivedGiftCoins[t.identity]||0)} style={{position:'absolute',top:4,right:4,zIndex:12,display:'inline-flex',alignItems:'center',gap:3,padding:'2px 5px',borderRadius:10,background:'#17131dcc',color:'#ffd15c',fontSize:11,fontWeight:700,lineHeight:1.2,fontVariantNumeric:'tabular-nums',pointerEvents:'auto',border:0,cursor:'pointer'}}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" style={{flexShrink:0}}><circle cx="12" cy="12" r="10" fill="#c88716" stroke="#ffdf75" strokeWidth="1.5"/><circle cx="12" cy="11" r="7.5" fill="#ffd45a" stroke="#e3a52a" strokeWidth="1.2"/><path d="M9 16V7h3.5a2.5 2.5 0 0 1 0 5H9m3 0 3.5 4" fill="none" stroke="#9b5b08" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>{(receivedGiftCoins[t.identity]||0).toLocaleString()}</button><span className="rivyza-live-camera-name">{t.identity === hostId ? '👑 ' : moderatorIds?.includes(t.identity) ? '🛡️ ' : ''}{t.name || tr.guest}</span></> : <>{(isHost||isModerator)&&!reserved.has(i)&&<span aria-hidden="true" style={{position:"absolute",inset:0,display:"grid",placeItems:"center",fontSize:32,color:"white",pointerEvents:"none"}}>+</span>}<span className="rivyza-live-camera-name">+ {tr.camera} {i + 1}</span></>}
      </div>)}
    </div>}
    {giftHistory&&typeof document!=='undefined'&&createPortal(<div onClick={()=>setGiftHistory(null)} style={{position:'fixed',inset:0,zIndex:2147482100,background:'rgba(3,5,13,.66)',backdropFilter:'blur(4px)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}><section role="dialog" aria-modal="true" aria-label={uiText(lang,"Monedas recibidas","Received coins")} onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:520,maxHeight:'72dvh',overflow:'hidden',display:'flex',flexDirection:'column',background:'linear-gradient(160deg,#141b30 0%,#101320 48%,#1b1227 100%)',color:'#f8faff',border:'1px solid #35415b',borderTop:'2px solid #c84c9e',borderRadius:'26px 26px 0 0',padding:'12px 16px calc(16px + env(safe-area-inset-bottom))',boxSizing:'border-box',boxShadow:'0 -12px 48px #0007'}}>
      <div style={{width:38,height:4,borderRadius:8,background:'#677087',margin:'0 auto 14px',flexShrink:0}}/>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,flexShrink:0}}><div style={{minWidth:0}}><div style={{fontSize:10,fontWeight:800,letterSpacing:2,color:'#7ddcff'}}>RIVYZA LIVE</div><div style={{fontSize:19,fontWeight:750,marginTop:3}}>{uiText(lang,"Monedas recibidas","Received coins")}</div></div><button type="button" onClick={()=>setGiftHistory(null)} aria-label={uiText(lang,"Cerrar","Close")} style={{color:'#fff',background:'#ffffff0d',border:'1px solid #ffffff20',borderRadius:18,width:36,height:36,fontSize:24,flexShrink:0}}>×</button></div>
      <div style={{position:'relative',display:'flex',alignItems:'center',gap:13,margin:'15px 0',padding:'15px 14px',borderRadius:18,background:'linear-gradient(115deg,#183552,#25233f 55%,#48213e)',border:'1px solid #ffffff24',flexShrink:0}}><svg aria-hidden="true" width="45" height="45" viewBox="0 0 48 48" style={{flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#c88b22" stroke="#ffe18b" strokeWidth="2"/><circle cx="24" cy="23" r="16" fill="#ffd66c" stroke="#e6aa35" strokeWidth="2"/><path d="M18 33V14h7a5 5 0 0 1 0 10h-7m7 0 7 9" fill="none" stroke="#925709" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg><div style={{minWidth:0,flex:1}}><div style={{fontSize:12,color:'#d5dced',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{giftHistory.name}</div><div style={{color:'#ffdb7d',fontSize:30,fontWeight:800,lineHeight:1.15,fontVariantNumeric:'tabular-nums'}}>{(receivedGiftCoins[giftHistory.id]||0).toLocaleString()}</div><div style={{fontSize:11,color:'#b9c4d8'}}>{uiText(lang,"Total de monedas","Total coins")}</div></div></div>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',margin:'0 2px 9px',flexShrink:0}}><strong style={{fontSize:13}}>{uiText(lang,"Personas que enviaron regalos","Gift senders")}</strong><span style={{fontSize:10,color:'#9eabc3'}}>{uiText(lang,"Más recientes","Most recent")}</span></div>
      <div style={{overflowY:'auto',minHeight:0,overscrollBehavior:'contain'}}>{giftHistoryError?<p style={{fontSize:13,color:'#ffb4ce'}}>{uiText(lang,"No se pudo actualizar la lista. Reintentando…","Could not refresh. Retrying…")}</p>:giftHistoryRows===null?<p style={{color:'#b9c4d8',fontSize:13}}>{uiText(lang,"Cargando…","Loading…")}</p>:!giftHistoryRows.length?<p style={{color:'#b9c4d8',fontSize:13,padding:'12px 0'}}>{uiText(lang,"Todavía no ha recibido regalos.","No gifts received yet.")}</p>:null}{(giftHistoryRows||[]).map(p=><button type="button" key={p.sender_id} onClick={()=>{setGiftHistory(null);onViewProfile?.(p.sender_id);}} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 9px',marginBottom:6,border:'1px solid #ffffff0d',borderRadius:14,width:'100%',background:'#ffffff05',color:'#fff',textAlign:'left',cursor:'pointer'}}><div style={{width:44,height:44,padding:2,boxSizing:'border-box',borderRadius:'50%',background:'linear-gradient(135deg,#45c7ff,#ed4da4)',flexShrink:0}}>{p.avatar_url&&<img src={p.avatar_url} onError={e=>{e.currentTarget.style.display='none';e.currentTarget.nextElementSibling.style.display='grid';}} alt="" style={{width:'100%',height:'100%',borderRadius:'50%',objectFit:'cover'}}/>}<span style={{width:'100%',height:'100%',borderRadius:'50%',background:'#20283b',display:p.avatar_url?'none':'grid',placeItems:'center',fontWeight:700}}>{(p.display_name||'U')[0]}</span></div><strong style={{flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontSize:14}}>{p.display_name}</strong><span style={{display:'flex',alignItems:'center',gap:5,color:'#ffdb7d',fontWeight:750,fontSize:14,whiteSpace:'nowrap',fontVariantNumeric:'tabular-nums'}}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#d59b2c" stroke="#ffe18b"/><circle cx="12" cy="12" r="7.5" fill="#ffd66c"/><path d="M9 16V7h3.5a2.5 2.5 0 0 1 0 5H9m3 0 3.5 4" fill="none" stroke="#925709" strokeWidth="1.5"/></svg>{Number(p.coins).toLocaleString()}</span><svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" style={{color:'#8490a7',flexShrink:0}}><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg></button>)}</div></section></div>,document.body)}
    {!typing && !target && !viewersOpen && <div className="rivyza-v344-like-zone" role="button" tabIndex={0} aria-label={(uiText(lang,"Dar Likes al LIVE","Like the LIVE"))} onPointerDown={e => {e.preventDefault(); heartRipple(e.clientX,e.clientY);giveLike();}} onKeyDown={e => {if(e.key === 'Enter' || e.key === ' ') {e.preventDefault();giveLike();}}}><span className="rivyza-v344-like-hint"><span className="rivyza-v344-like-heart" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" fill="currentColor"/></svg></span><span>{uiText(lang,"Me gusta","Likes")}</span></span></div>}
    {typeof document !== 'undefined' && createPortal(<div className="rivyza-v344-floating" aria-hidden="true" style={{position:"fixed",right:8,bottom:"calc(235px + env(safe-area-inset-bottom))",width:130,height:180,zIndex:2147481900,pointerEvents:"none",overflow:"visible"}}>{floatingLikes.map(item => <svg key={item.id} className="rivyza-v344-float-heart" style={{left:`${item.left}%`,position:"absolute",bottom:0,width:24,height:24,animation:"rivyza-v344-rise 1.4s ease-out forwards"}} viewBox="0 0 24 24"><defs><linearGradient id={`rivyza-like-${item.id}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor="#ff4da9"/><stop offset="100%" stopColor="#963cff"/></linearGradient></defs><path d="M12 21s-9-5.7-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.3-9 12-9 12Z" fill={`url(#rivyza-like-${item.id})`}/></svg>)}</div>,document.body)}
    {typeof document !== 'undefined' && document.querySelector('.rivyza-live-top') && createPortal(<div className="rivyza-v368-counters" aria-label={(uiText(lang,"Likes y espectadores del LIVE","LIVE likes and viewers"))}><button type="button" className="rivyza-v368-like-trigger" aria-label={(uiText(lang,"Ver Top 8 de likes","View top 8 likes"))} aria-expanded={likesTopOpen} onClick={e => {e.preventDefault();e.stopPropagation();setLikesTopOpen(open => !open);}} style={{cursor:"pointer",touchAction:"manipulation",pointerEvents:"auto",position:"relative",zIndex:1000,background:"transparent",border:0,padding:"4px 6px",minHeight:32,margin:0,opacity:1,WebkitAppearance:"none"}}><svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><defs><linearGradient id="rivyza-like-counter-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor="#ff4da9"/><stop offset="100%" stopColor="#963cff"/></linearGradient></defs><path d="M12 21s-9-5.7-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.3-9 12-9 12Z" fill="url(#rivyza-like-counter-gradient)"/></svg><span>{likesFormat(liveLikes)}</span></button><button type="button" onClick={() => setViewersOpen(true)} className="rivyza-v368-viewers" style={{position:"static",top:"auto",right:"auto",zIndex:"auto",display:"inline-flex",alignItems:"center",gap:"5px",marginLeft:"0px",verticalAlign:"middle",padding:"3px 5px",fontSize:"11px",lineHeight:"18px",whiteSpace:"nowrap",background:"rgba(57,43,73,.9)",borderRadius:"999px"}} aria-label={(uiText(lang,"Ver personas conectadas al LIVE","View people connected to LIVE"))} aria-expanded={viewersOpen}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>{visibleViewers.length}</span></button></div>, document.querySelector('.rivyza-live-top'))}
    {likesTopOpen && typeof document !== 'undefined' && createPortal(
      <div onClick={() => setLikesTopOpen(false)} role="presentation" style={{position:'fixed',inset:0,zIndex:2147483005,background:'rgba(0,0,0,.38)',display:'flex',justifyContent:'center',alignItems:'flex-start',padding:'calc(90px + env(safe-area-inset-top)) 12px 12px',boxSizing:'border-box'}}>
        <section role="dialog" aria-modal="true" aria-label={(uiText(lang,"Top 8 de likes","Top 8 likes"))} onClick={e => e.stopPropagation()} style={{width:'100%',maxWidth:350,background:'#201629',color:'#fff',border:'1px solid #70457f',borderRadius:17,padding:'13px 14px',boxShadow:'0 12px 36px #0009',maxHeight:'min(75dvh,510px)',overflowY:'auto',boxSizing:'border-box'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,marginBottom:5}}><strong style={{fontSize:15}}>{(uiText(lang,"💗 Top 8 de Likes","💗 Top 8 likes"))}</strong><span style={{fontSize:10,color:'#c8b7d3'}}>{(uiText(lang,"Visible para todos","Visible to everyone"))}</span></div>
          <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#c8b7d3',marginBottom:10}}><span>{uiText(lang,"Los que más apoyan el LIVE","Top LIVE supporters")}</span><span>{likesFormat(liveLikes)} ❤️</span></div>
          {likesTopLoading && !likesTop.length ? <p style={{fontSize:12,textAlign:'center',color:'#d6c5df'}}>{(uiText(lang,"Cargando likes…","Loading likes…"))}</p> : likesTop.length === 0 ? <p style={{fontSize:12,textAlign:'center',color:'#d6c5df'}}>{uiText(lang,"Todavía no hay likes en este LIVE.","No likes in this LIVE yet.")}</p> : likesTop.map((person,index) => (
            <div key={person.user_id} style={{display:'flex',alignItems:'center',gap:9,padding:'7px 0',borderTop:'1px solid #ffffff17'}}>
              <span style={{width:23,textAlign:'center',fontSize:13,color:index===0?'#ffd365':'#c7b7d2'}}>{index===0?'🏆':index+1}</span>
              <button type="button" onClick={() => {setLikesTopOpen(false);onViewProfile?.(person.user_id);}} style={{display:'flex',alignItems:'center',gap:8,flex:1,minWidth:0,border:0,padding:0,background:'none',color:'#fff',textAlign:'left',cursor:'pointer'}}>
                {person.avatar_url ? <img src={person.avatar_url} alt="" style={{width:30,height:30,objectFit:'cover',borderRadius:'50%'}}/> : <span style={{width:30,height:30,borderRadius:'50%',background:'#483251',display:'grid',placeItems:'center'}}>👤</span>}
                <span style={{fontSize:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{person.display_name || person.username || (uiText(lang,"Usuario","User"))}</span>
              </button>
              <span style={{fontSize:12,fontWeight:700,color:'#ff89ae',whiteSpace:'nowrap'}}>{Number(person.likes_count).toLocaleString()} ❤️</span>
            </div>
          ))}
          <div style={{fontSize:10,color:'#b7a6c2',textAlign:'center',marginTop:10}}>{(uiText(lang,"Toca fuera de la ventana para cerrar","Tap outside the window to close"))}</div>
        </section>
      </div>,document.body)}
    {(moveMode || moveTarget) && <p className="rivyza-live-hint">{moveTarget || selected !== null ? (uiText(lang,"Selecciona la posición de destino","Select the destination position")) : tr.moveHint}<button onClick={()=>{setMoveTarget(null);setMoveMode(false);setSelected(null)}}>{(uiText(lang,"Cancelar","Cancel"))}</button></p>}

    {viewersOpen && typeof document !== 'undefined' && createPortal(
      <div role="presentation" onClick={() => {setViewersOpen(false);setViewerSelected(null);}}
        style={{position:'fixed',inset:0,zIndex:2147483000,background:'rgba(0,0,0,.70)',display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
        <section role="dialog" aria-modal="true" aria-label={(uiText(lang,"Personas en la sala","People in room"))} onClick={e=>e.stopPropagation()}
          style={{background:'#201829',color:'#fff',borderRadius:'18px 18px 0 0',width:'100%',maxWidth:520,maxHeight:'min(66dvh,550px)',display:'flex',flexDirection:'column',padding:'16px 16px calc(18px + env(safe-area-inset-bottom))',boxSizing:'border-box'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
            <strong>{uiText(lang,"Personas en la sala","People in the room")} ({visibleViewers.length})</strong>
            <button type="button" aria-label={(uiText(lang,"Cerrar","Close"))} onClick={()=>setViewersOpen(false)} style={{background:'none',border:0,color:'#fff',fontSize:24,padding:'2px 10px'}}>×</button>
          </div>
          <div style={{overflowY:'auto',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch'}}>
            {visibleViewers.map(p=>{
              const profile=profiles[p.identity];
              const name=profile?.display_name || profile?.username || p.name || 'Usuario';
              const avatar=avatarFor(p);
              return <button key={p.identity} type="button" onClick={() => {setViewerSelected(p.identity);setInviteStatus('');}}
                style={{display:'flex',alignItems:'center',gap:12,width:'100%',padding:'10px 4px',background:'none',border:0,borderBottom:'1px solid #ffffff18',color:'#fff',textAlign:'left',cursor:'pointer'}}>
                {avatar ? <img src={avatar} alt="" style={{width:43,height:43,borderRadius:'50%',objectFit:'cover'}}/> : <span style={{width:43,height:43,borderRadius:'50%',display:'grid',placeItems:'center',background:'#49365c'}}>{name.slice(0,1).toUpperCase()}</span>}
                <span style={{flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{name}{p.identity===hostId ? ' 👑' : ''}</span>
                <span style={{fontSize:12,color:'#d6b6fa'}}>{uiText(lang,"Opciones ›","Options ›")}</span>
              </button>;
            })}
            {viewerSelected && (() => {
              const person = participants.find(p => p.identity === viewerSelected);
              if (!person) return null;
              const name=profiles[person.identity]?.display_name || person.name || 'Usuario';
              return <div role="group" aria-label={name} style={{padding:'12px 5px',borderTop:'1px solid #ffffff30'}}>
                <strong style={{display:'block',marginBottom:9}}>{name}</strong>
                <div style={{display:'flex',gap:8}}>
                  <button type="button" onClick={()=>{setViewerSelected(null);setViewersOpen(false);onViewProfile?.(person.identity);}}
                    style={{flex:1,padding:12,borderRadius:10,border:'1px solid #6c527e',background:'#49315b',color:'#fff'}}>👤 {uiText(lang,"Ver perfil","View profile")}</button>

                </div>
              </div>;
            })()}
            {!visibleViewers.length && <p style={{color:'#d4c7df'}}>{uiText(lang,"No hay participantes conectados.","No participants connected.")}</p>}
          </div>
        </section>
      </div>, document.body)}
    {inviteStatus && <div role="status" style={{position:'fixed',left:16,right:16,bottom:'calc(90px + env(safe-area-inset-bottom))',zIndex:95,padding:'8px 12px',background:'#35213f',color:'white',borderRadius:12}} onClick={clearInviteConfirmation}>{inviteStatus}</div>}
    {incomingInvite && !publish && <div role="dialog" aria-label={(uiText(lang,"Invitación al LIVE","LIVE invitation"))} style={{position:'fixed',inset:0,zIndex:2147483000,display:'grid',placeItems:'center',background:'#000a',padding:16}}>
      <div style={{width:'100%',maxWidth:360,background:'#261a33',color:'white',borderRadius:16,padding:20}}>
        <strong>{incomingInvite.from} {uiText(lang,"te invita a subir al LIVE","invites you to join LIVE")}</strong>
        <p style={{fontSize:13}}>{uiText(lang,"Si aceptas, subirás directamente al LIVE si hay espacio.","Accept to join directly if a slot is available.")}</p>
        <div style={{display:'flex',gap:10,marginTop:16}}>
          <button type="button" style={{flex:1,padding:12,borderRadius:10}} disabled={inviteBusy} onClick={async()=>{setInviteBusy(true);try{await onModerate('invite_decline',{inviteId:incomingInvite.inviteId});setIncomingInvite(null);}catch(e){onError?.(e.message);}finally{setInviteBusy(false);}}}>{uiText(lang,"Rechazar","Decline")}</button>
          <button type="button" style={{flex:1,padding:12,borderRadius:10,background:'#8e38d0',color:'white'}} disabled={inviteBusy} onClick={async()=>{setInviteBusy(true);try{await onModerate('invite_accept',{inviteId:incomingInvite.inviteId});setIncomingInvite(null);}catch(e){onError?.(e.message);}finally{setInviteBusy(false);}}}>{uiText(lang,"Aceptar","Accept")}</button>
        </div>
      </div>
    </div>}
    {officialWarning&&<div role="alert" style={{position:'fixed',left:12,right:12,bottom:'calc(160px + env(safe-area-inset-bottom))',zIndex:90,background:'#302416f5',border:'1px solid #e7ac50',borderRadius:12,padding:'12px 14px',color:'white',pointerEvents:'none',boxShadow:'0 4px 18px #0008'}}><strong style={{display:'block',color:'#ffc15c',fontSize:13,marginBottom:5}}>{(uiText(lang,"⚠ AVISO OFICIAL DE RIVYZA","⚠ OFFICIAL RIVYZA NOTICE"))}</strong><span style={{fontSize:14}}>{officialWarning}</span></div>}
    <div className="rivyza-v314-chat" style={slots===14 && chatBoundary!==null ? {clipPath:`inset(${Math.ceil(chatBoundary)}px 0 0 0)`} : undefined} ref={chatRef} onScroll={onChatScroll} role="log" aria-label={uiText(lang,"Historial del chat del LIVE","LIVE chat history")} aria-live="off">{hasOlder && chat.length > 0 && <button type="button" className="rivyza-v323-earlier" disabled={loadingOlder} onClick={loadOlder}>{loadingOlder ? (uiText(lang,"Cargando…","Loading…")) : (uiText(lang,"↑ Ver mensajes anteriores","↑ View previous messages"))}</button>}{chat.map(m=>{const activity=eventDetails(m);return <div key={m.id} className={activity ? `rivyza-v328-activity ${activity.entering ? 'rivyza-v328-enter' : 'rivyza-v328-exit'}` : (m.privateWelcome ? 'rivyza-private-welcome' : (m.system ? 'rivyza-v322-event' : ''))}>{activity ? <><button type="button" className="rv-chat-avatar rv-activity-avatar" disabled={!m.activityId} aria-label={uiText(lang,"Abrir perfil rápido","Open quick profile")} onClick={()=>setQuickId(m.activityId)}>{chatAvatar(chatPeople[m.activityId]||profiles[m.activityId],activity.person)}</button><span className="rivyza-v328-activity-text"><strong>{activity.person}</strong> {activity.action}</span><time dateTime={new Date(m.at || Date.now()).toISOString()} className="rivyza-v328-time">{eventTime(m.at)}</time></> : m.system || m.privateWelcome ? <>{m.name && <strong>{m.name}: </strong>}{m.text}</> : <div className="rv-chat-person"><button type="button" className="rv-chat-avatar" disabled={!m.authorId} aria-label={uiText(lang,"Abrir perfil rápido","Open quick profile")} onClick={()=>setQuickId(m.authorId)}>{chatAvatar(chatPeople[m.authorId]||profiles[m.authorId],m.name)}</button><div className="rv-chat-copy"><div className="rv-chat-name notranslate" translate="no">{levelPrefs[m.authorId]===true&&Object.prototype.hasOwnProperty.call(levelRows,m.authorId)&&<LiveLevelBadge lang={lang} level={liveLevel(levelRows[m.authorId])} size={29}/>} {chatPeople[m.authorId]?.display_name||m.name}{m.authorId===hostId?' 👑':moderatorIds?.includes(m.authorId)?' 🛡️':''}</div><div translate="no" className="notranslate">{m.text}</div></div></div>}</div>})}</div>{chatReadingOld && <button type="button" onClick={goToLatest} aria-label={(uiText(lang,"Ir al mensaje más reciente","Jump to latest message"))} style={{position:'fixed',bottom:'calc(242px + env(safe-area-inset-bottom))',left:14,zIndex:49,border:'1px solid #ffffff66',borderRadius:20,padding:'7px 12px',background:'rgba(32,19,44,.94)',color:'white',fontSize:12}}>{uiText(lang,"↓ Ir al más reciente","↓ Go to latest")}</button>}{chatNotice && <div className="rivyza-v323-chat-notice" role="status">{chatNotice}</div>}
    {isHost&&chatSafetyOpen&&<LiveChatSafetyPanel supabase={supabase} roomId={liveRoomId} isHost={isHost} lang={lang} onClose={()=>setChatSafetyOpen(false)}/>}
    {publish && (cameraPreviewOpen || previewStream) && <div className="rv-camera-prep" role="dialog" aria-modal={cameraPreviewOpen} aria-label={(uiText(lang,"Preparar cámara","Set up camera"))} style={{position:'fixed',inset:0,zIndex:cameraPreviewOpen?2147483001:-1,opacity:cameraPreviewOpen?1:0,pointerEvents:cameraPreviewOpen?'auto':'none',background:'linear-gradient(155deg,#111e34,#10131e 52%,#26162d)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:'max(12px, env(safe-area-inset-top)) 14px max(12px, env(safe-area-inset-bottom))',boxSizing:'border-box',overflowY:'auto',color:'#fff'}}>
      <div style={{width:'100%',maxWidth:400,display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}><div><div style={{fontSize:10,letterSpacing:2,color:'#8bdcff',fontWeight:800}}>RIVYZA LIVE</div><strong style={{fontSize:20}}>{uiText(lang,"Prepara tu cámara","Prepare your camera")}</strong></div><button type="button" onClick={closePreview} style={{background:'#ffffff0d',border:'1px solid #ffffff25',borderRadius:'50%',width:36,height:36,color:'#fff',fontSize:20}}>✕</button></div>
      <div style={{width:'100%',maxWidth:400,height:'min(49dvh,460px)',minHeight:140,flexShrink:1,background:'#15151d',border:'1px solid #60708a',borderRadius:20,overflow:'hidden',position:'relative'}}>
        {previewStream?<video ref={previewVideoRef} muted playsInline autoPlay style={{width:'100%',height:'100%',objectFit:'cover',transform:'scaleX(-1)',filter:previewFilter==='bw'?`grayscale(${previewIntensity/100})`:previewFilter==='warm'?`sepia(${.28*previewIntensity/100}) saturate(${1+.2*previewIntensity/100})`:previewFilter==='cool'?`hue-rotate(${13*previewIntensity/100}deg) saturate(${1+.12*previewIntensity/100})`:previewFilter==='vivid'?`saturate(${1+.5*previewIntensity/100}) contrast(${1+.08*previewIntensity/100})`:'none'}}/>:<div style={{padding:20,textAlign:'center'}}>{uiText(lang,"Solicitando acceso a cámara…","Requesting camera access…")}</div>}
        <div ref={previewARHolderRef} style={{position:'absolute',inset:0,pointerEvents:'none',opacity:previewDeepAR?1:0,filter:previewFilter==='bw'?`grayscale(${previewIntensity/100})`:previewFilter==='warm'?`sepia(${.28*previewIntensity/100}) saturate(${1+.2*previewIntensity/100})`:previewFilter==='cool'?`hue-rotate(${13*previewIntensity/100}deg) saturate(${1+.12*previewIntensity/100})`:previewFilter==='vivid'?`saturate(${1+.5*previewIntensity/100}) contrast(${1+.08*previewIntensity/100})`:'none'}}/>
        <span style={{position:'absolute',top:8,left:8,fontSize:11,background:'#101827d9',padding:'7px 9px',borderRadius:20,color:'#b9f7d9'}}>{uiText(lang,"● PRIVADO · No estás transmitiendo","● PRIVATE · Not broadcasting")}</span>
      </div>
      <div className="rv-prep-tabs" style={{display:'flex',gap:6,marginTop:12,width:'100%',maxWidth:400}}>{[['filters',uiText(lang,"Filtros","Filters")],['beauty',uiText(lang,"Belleza","Beauty")],['deepar','DeepAR']].map(([id,label])=><button key={id} type="button" onClick={()=>setPreviewTab(id)} aria-pressed={previewTab===id} style={{flex:1,border:'1px solid #ffffff20',borderRadius:13,padding:'9px 5px',background:previewTab===id?'linear-gradient(120deg,#246b9b,#a82e80)':'#ffffff08',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',gap:5}}><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d={id==='filters'?'M4 7h16M4 12h16M4 17h16M8 4v6m8-1v6m-6-1v6':id==='beauty'?'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z':'M4 4h16v16H4z M8 12h2m4 0h2m-7 4h6'}/></svg>{label}</button>)}</div>
      <div style={{width:'100%',maxWidth:400,marginTop:10,minHeight:85,padding:10,boxSizing:'border-box',border:'1px solid #ffffff15',borderRadius:16,background:'#ffffff05',flexShrink:0}}>
        {previewTab==='filters'?<><div style={{display:'flex',gap:6,overflowX:'auto'}}>{effectOptions.map(([id,label])=><button type="button" key={id} onClick={()=>setPreviewFilter(id)} style={{flexShrink:0,border:'1px solid #ffffff25',borderRadius:12,padding:'10px 12px',background:previewFilter===id?'linear-gradient(120deg,#246b9b,#a82e80)':'#202a3c',color:'#fff'}}>{label}</button>)}</div><label style={{display:'block',marginTop:12}}><span style={{display:'flex',justifyContent:'space-between',fontSize:12,color:'#c7d6eb'}}>{uiText(lang,"Intensidad","Intensity")}<strong style={{color:'#8bdcff'}}>{previewIntensity}%</strong></span> <input aria-label={(uiText(lang,"Intensidad del filtro","Filter strength"))} type="range" min="1" max="100" value={previewIntensity} onChange={e=>setPreviewIntensity(Number(e.target.value))} style={{width:'100%',accentColor:'#58c9ff',marginTop:8}}/></label></>:previewTab==='deepar'?<><div style={{display:'flex',gap:6,overflowX:'auto',marginBottom:8}}>{deeparCategories.map(([id,label])=><button key={id} type="button" onClick={()=>setDeepARCategory(id)} style={{padding:7,borderRadius:10,border:'1px solid #ffffff20',background:deepARCategory===id?'linear-gradient(120deg,#246b9b,#a82e80)':'#202a3c',color:'#fff'}}>{label}</button>)}</div><div style={{display:'flex',gap:7,overflowX:'auto'}}><button type="button" disabled={deepARBusy} onClick={()=>selectPreviewDeepAR(null)} style={{flexShrink:0,padding:9,borderRadius:10,border:'1px solid #ffffff25',color:'#fff',background:!previewDeepAR?'linear-gradient(120deg,#246b9b,#a82e80)':'#202a3c'}}>{uiText(lang,"Sin efecto","No effect")}</button>{LIVE_DEEPAR_EFFECTS.filter(x=>x.category===deepARCategory).map(effect=><button key={effect.id} type="button" disabled={deepARBusy} onClick={()=>selectPreviewDeepAR(effect)} style={{flexShrink:0,padding:9,borderRadius:9,border:'1px solid #ffffff20',background:previewDeepAR?.id===effect.id?'linear-gradient(120deg,#246b9b,#a82e80)':'#202a3c',color:'#fff'}}>{effect.label}</button>)}</div></>:<p style={{fontSize:13,color:'#ddd'}}>{uiText(lang,"Los ajustes faciales independientes requieren efectos compatibles con esos parámetros.","Individual facial adjustments require effects that support those parameters.")}</p>}
      </div>
      {deepARError&&<p role="alert" style={{color:'#ff9db8'}}>{deepARError}</p>}
      {previewError&&<p role="alert" style={{color:'#ff9db8'}}>{previewError}</p>}
      <button type="button" disabled={!previewStream||previewBusy} onClick={confirmCameraPreview} style={{marginTop:10,width:'100%',maxWidth:400,padding:14,border:0,borderRadius:30,background:'linear-gradient(105deg,#168ed3,#a43db1 55%,#ef287e)',color:'white',fontWeight:800,flexShrink:0,boxShadow:'0 6px 22px #b52d8b35',opacity:!previewStream||previewBusy?.6:1}}>{previewBusy?(uiText(lang,"Encendiendo…","Starting…")):(uiText(lang,"Encender cámara","Turn on camera"))}</button>
    </div>}
    {/* Keep WebGL within the visible viewport; a zero-opacity/offscreen renderer can be throttled on iOS. */}
    <div ref={deepARHolderRef} style={{position:'fixed',left:0,top:0,width:240,height:320,overflow:'hidden',opacity:0.01,pointerEvents:'none',zIndex:1}} aria-hidden="true"/>
    {publish && effectsOpen && <div role="dialog" aria-label={(uiText(lang,"Filtros LIVE","LIVE filters"))} style={{position:'absolute',bottom:88,left:12,right:12,maxWidth:'calc(100% - 24px)',boxSizing:'border-box',zIndex:65,background:'rgba(12,12,18,.96)',border:'1px solid #ffffff44',borderRadius:14,padding:10,color:'#fff'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:9}}><strong>{(uiText(lang,"EF · Filtros LIVE","EF · LIVE filters"))}</strong><button type="button" onClick={()=>setEffectsOpen(false)} style={{background:'transparent',border:0,color:'#fff',fontSize:20}}>✕</button></div>
      <div style={{display:'flex',gap:7,overflowX:'auto',maxWidth:'100%',WebkitOverflowScrolling:'touch',paddingBottom:4}}>{effectOptions.map(([id,label])=><button type="button" key={id} disabled={effectBusy} onClick={()=>chooseLiveEffect(id)} style={{flex:'0 0 auto',padding:'8px 10px',borderRadius:10,border:'1px solid #ffffff55',background:liveEffect===id?'#b12d92':'#222',color:'#fff'}}>{label}</button>)}</div>
      <label style={{display:'block',marginTop:8,fontSize:13}}>{(uiText(lang,"Intensidad:","Strength:"))} {filterIntensity}% <input type="range" min="1" max="100" value={filterIntensity} onChange={e=>{const value=Number(e.target.value);setFilterIntensity(value);intensityRef.current=value;if(effectSession.current)effectSession.current.intensity=value;}} style={{width:'100%'}}/></label>
      <div style={{display:'flex',gap:6,overflowX:'auto',marginTop:10}}>{deeparCategories.map(([id,label])=><button key={id} type="button" onClick={()=>setDeepARCategory(id)} style={{flexShrink:0,padding:7,borderRadius:10,background:deepARCategory===id?'#d32f86':'#333',color:'#fff'}}>{label}</button>)}</div>
      <div style={{display:'flex',gap:7,overflowX:'auto',marginTop:7}}><button type="button" disabled={deepARBusy} onClick={()=>selectLiveDeepAR(null)} aria-pressed={!selectedDeepAR} style={{flexShrink:0,padding:8,borderRadius:10,border:"1px solid #666",background:!selectedDeepAR?"#d32f86":"#333",color:"#fff",opacity:deepARBusy?0.6:1}}>{(uiText(lang,"Sin DeepAR","No DeepAR"))}</button>{LIVE_DEEPAR_EFFECTS.filter(x=>x.category===deepARCategory).map(effect=><button key={effect.id} type="button" disabled={deepARBusy} onClick={()=>selectLiveDeepAR(effect)} style={{flexShrink:0,padding:8,borderRadius:10,background:selectedDeepAR?.id===effect.id?'#d32f86':'#333',color:'#fff'}}>{effect.label}</button>)}</div>
      {deepARError&&<p role="alert" style={{color:'#ff9db8'}}>{deepARError}</p>}
      <small style={{display:'block',marginTop:8,color:'#ccc'}}>{uiText(lang,"El filtro se aplica al video enviado. Para voltear la cámara, selecciona «Sin efecto».","The filter applies to outgoing video. To flip the camera, select No effect.")}</small>
    </div>}
    {!publish && requestStatus && <div className="rivyza-v314-request-status" role="status">{requestStatus === 'pending' ? (camerasFull ? fullMessage : (uiText(lang,"Solicitud enviada. Espera la aprobación.","Request sent. Waiting for approval."))) : requestStatus === 'approved' ? (uiText(lang,"Solicitud aceptada. Conectando…","Request accepted. Connecting…")) : (uiText(lang,"Solicitud finalizada. Puedes solicitar subir de nuevo.","Request ended. You can request to join again."))}{requestStatus === 'pending' && <button onClick={onCancelRequest}>{(uiText(lang,"Cancelar solicitud","Cancel request"))}</button>}</div>}
    {giftsOpen && <div style={{position:'fixed',inset:0,zIndex:2147482000,background:'#0003',display:'flex',alignItems:'flex-end',justifyContent:'center'}} onClick={()=>{setGiftsOpen(false);setRechargeOpen(false);}}>
      <section role="dialog" aria-modal="true" aria-label={rechargeOpen?(uiText(lang,"Recargar","Recharge")):(uiText(lang,"Regalos","Gifts"))} onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:600,maxHeight:rechargeOpen||giftRecipientsOpen?'65dvh':'min(78dvh, 560px)',display:'flex',flexDirection:'column',background:'#17131f',color:'#fff',borderRadius:'22px 22px 0 0',padding:'12px 12px calc(12px + env(safe-area-inset-bottom))',boxSizing:'border-box'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10,flexShrink:0}}>{rechargeOpen?<button type="button" onClick={()=>setRechargeOpen(false)} style={{background:'transparent',border:0,color:'#fff',fontSize:24}} aria-label={uiText(lang,"Volver","Back")}><svg aria-hidden="true" viewBox="0 0 48 48" width="32" height="32" style={{display:"inline-block",verticalAlign:"middle",flexShrink:0}}><circle cx="24" cy="24" r="21" fill="#131323" stroke="#8654ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 0 24 45" fill="none" stroke="#20d9ff" strokeWidth="1.5"/><path d="M24 3 A21 21 0 0 1 24 45" fill="none" stroke="#ff35b1" strokeWidth="1.5"/><path d="M20 15 L11 24 L20 33" stroke="#24d5ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M29 17 L22 24 L29 31" stroke="#9363ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M37 19 L32 24 L37 29" stroke="#ff35b1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg></button>:<span/>}<strong style={{fontSize:18}}>{rechargeOpen?(uiText(lang,"Recargar","Recharge")):(uiText(lang,"Regalos RIVYZA","RIVYZA Gifts"))}</strong><button type="button" aria-label={uiText(lang,"Cerrar","Close")} onClick={()=>{setGiftsOpen(false);setRechargeOpen(false);}} style={{background:'transparent',border:0,color:'#fff',fontSize:24}}>✕</button></div>
        {!warxRunning&&!rechargeOpen&&!giftRecipientsOpen&&<button type="button" onClick={()=>setGiftRecipientsOpen(true)} style={{alignSelf:'flex-start',background:'#ffffff15',color:'#fff',border:0,borderRadius:20,padding:'8px 12px',marginBottom:8}}>{giftSelected.length===1?(profiles[giftSelected[0].identity]?.display_name||giftSelected[0].name||(uiText(lang,"Usuario","User"))):giftAll?(uiText(lang,"Para todos","To all")):(uiText(lang,"Destinatarios","Recipients"))} ({giftSelected.length}) ⇄</button>}
        <div style={{overflowY:'auto',minHeight:0,flex:'1 1 auto',overscrollBehavior:'contain',height:!rechargeOpen&&!giftRecipientsOpen?'310px':undefined,maxHeight:!rechargeOpen&&!giftRecipientsOpen?'310px':undefined}}>
        {giftRecipientsOpen&&!rechargeOpen&&!warxRunning?<><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><strong>{uiText(lang,"Enviar regalos a","Send gifts to")}</strong><button type="button" disabled={!giftPeople.length} onClick={()=>{setGiftRecipientIds(giftPeople.map(p=>p.identity));setGiftRecipientsOpen(false);}} style={{background:'#d3297d',border:0,borderRadius:12,color:'#fff',padding:8}}>{uiText(lang,"Seleccionar todos","Select all")}</button></div><div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8}}>{giftPeople.map(p=>{const active=giftSelected.some(x=>x.identity===p.identity);const name=profiles[p.identity]?.display_name||p.name||'Usuario';return <button key={p.identity} type="button" aria-pressed={active} onClick={()=>setGiftRecipientIds(active?giftSelected.filter(x=>x.identity!==p.identity).map(x=>x.identity):[...giftSelected.map(x=>x.identity),p.identity])} style={{position:'relative',minWidth:0,background:active?'#873353':'#292331',border:active?'1px solid #ff518e':'1px solid #ffffff30',borderRadius:12,padding:12,color:'#fff',display:'flex',flexDirection:'column',alignItems:'center',gap:6}}>{p.identity===hostId&&<small>{uiText(lang,"Anfitrión","Host")}</small>}{profiles[p.identity]?.avatar_url?<img src={profiles[p.identity].avatar_url} alt="" style={{width:48,height:48,borderRadius:'50%',objectFit:'cover'}}/>:<span style={{fontSize:30}}>👤</span>}<span style={{maxWidth:'100%',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{name}</span><span>{active?'✓':'○'}</span></button>})}</div><button type="button" disabled={!giftSelected.length} onClick={()=>setGiftRecipientsOpen(false)} style={{width:'100%',marginTop:12,padding:12,border:0,borderRadius:20,background:'#d3297d',color:'#fff'}}>{uiText(lang,"Confirmar","Confirm")}</button></>:rechargeOpen?<><div style={{fontSize:14,margin:'8px 0 14px'}}>{uiText(lang,"Saldo de prueba","Demo balance")}: <span style={{color:'#f6ce70'}}>● 100,000</span></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>{[[20,'0.29'],[70,'1.00'],[139,'1.99'],[350,'5.00'],[559,'7.99'],[700,'10.00'],[1050,'15.00'],[1400,'20.00']].map(([coins,price],i)=><button type="button" key={coins} onClick={()=>setCoinPack(i)} aria-pressed={coinPack===i} style={{minHeight:65,border:coinPack===i?'2px solid #ff398e':'1px solid #ffffff55',borderRadius:10,background:'#ffffff08',color:'#fff',padding:6}}><strong style={{color:'#f6ce70'}}>● {coins}</strong><div style={{fontSize:12,marginTop:5}}>${price}</div></button>)}<button type="button" onClick={()=>setCoinPack(8)} aria-pressed={coinPack===8} style={{minHeight:65,border:coinPack===8?'2px solid #ff398e':'1px solid #ffffff55',borderRadius:10,background:'#ffffff08',color:'#fff',padding:6}}><strong style={{fontSize:12,lineHeight:1.2,whiteSpace:'nowrap'}}>{uiText(lang,"Personalizar","Custom")}</strong><div style={{fontSize:11,marginTop:5}}>{uiText(lang,"Cantidades mayores","Larger amounts supported")}</div></button></div>{coinPack===8&&<label style={{display:'block',marginTop:12,fontSize:13}}>{uiText(lang,"Cantidad de monedas","Number of coins")}<input type="text" inputMode="numeric" value={customCoins} onChange={e=>setCustomCoins(e.target.value.replace(/[^0-9]/g,'').slice(0,9))} placeholder="5000" style={{display:'block',width:'100%',boxSizing:'border-box',marginTop:6,padding:10,border:'1px solid #ffffff55',borderRadius:8,background:'#292331',color:'#fff',fontSize:16}}/><small style={{color:'#bbb'}}>{uiText(lang,"Cantidad de demostración, sin cobro.","Demo amount, no charge.")}</small></label>}<p style={{fontSize:12,color:'#bbb'}}>{uiText(lang,"Precios de ejemplo en USD. Las compras aún no están disponibles.","Example USD prices. Purchases are not available yet.")}</p></>:<>
        <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:5}}>{LIVE_GIFT_GRID.map(({price,j})=>{const extra=extendedGiftAt(j);const containAspect=giftTrayContainAspect(extra?.icon);const sceneAspect=giftTraySceneAspect(extra?.icon)||containAspect;return <button key={j} type="button" disabled={(j>16&&!extra)||!giftSelected.length||pendingGiftCount>0} onClick={extra?()=>sendTestStar(extra.type):j>=12&&j<=15?()=>sendTestStar(['guitar','motorcycle','dolphin','dragon'][j-12]):j===11?()=>sendTestStar('lion'):j===16?()=>sendTestStar('earthquake'):j<11?()=>sendTestStar(j===10?'butterfly':j===9?'planet':j===8?'trophy':j===7?'rainbow':j===6?'fire':j===5?'rocket':j===4?'crown':j===3?'diamond':j===2?'rose':j===1?'heart':'star'):undefined} aria-label={extra?(uiText(lang,'Enviar ','Send ')+giftDisplayName(lang,extra)):j===0?(uiText(lang,"Enviar Estrella R","Send R Star")):j===1?(uiText(lang,"Enviar Corazón Real","Send Royal Heart")):j===2?(uiText(lang,"Enviar Ramo de Rosas","Send Rose Bouquet")):j===3?(uiText(lang,"Enviar Diamante R","Send R Diamond")):j===4?(uiText(lang,"Enviar Corona VIP","Send VIP Crown")):j===5?(uiText(lang,"Enviar Cohete R","Send R Rocket")):j===6?(uiText(lang,"Enviar Fuego R","Send R Fire")):j===7?(uiText(lang,"Enviar Arcoíris R","Send R Rainbow")):j===8?(uiText(lang,"Enviar Trofeo R","Send R Trophy")):j===9?(uiText(lang,"Enviar Planeta R","Send R Planet")):j===10?(uiText(lang,"Enviar Mariposa","Send Butterfly")):j===11?(uiText(lang,"Enviar León dorado","Send Golden Lion")):j===12?(uiText(lang,"Enviar Guitarra neón","Send Neon Guitar")):j===13?(uiText(lang,"Enviar Motocicleta","Send Motorcycle")):j===14?(uiText(lang,"Enviar Delfín de cristal","Send Crystal Dolphin")):j===15?(uiText(lang,"Enviar Dragón esmeralda","Send Emerald Dragon")):j===16?(uiText(lang,"Enviar Terremoto","Send Earthquake")):price+' '+(uiText(lang,'monedas, próximamente','coins, coming soon'))} style={{minWidth:0,height:sceneAspect?'auto':100,minHeight:100,boxSizing:'border-box',border:'1px solid #a747805e',borderRadius:10,background:'linear-gradient(150deg,#302031,#1b1524)',color:'#fff',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:sceneAspect?'flex-start':'center',gap:2,padding:2,...(sceneAspect?{alignSelf:'stretch',overflow:'hidden'}:{})}}>{extra||j<17?<img src={GIFT_ASSET_BASE+(extra?extra.icon:["01_estrella_1.png","02_corazon_3.png","03_rosas_5.png","04_diamante_7.png","05_corona_10.png","06_cohete_15.png","07_fuego_18.png","08_arcoiris_20.png","09_trofeo_25.png","10_planeta_30.png","11_mariposa_100.png","12_leon_150.png","13_guitarra_200.png","14_motocicleta_250.png","15_delfin_300.png","16_dragon_350.png","17_terremoto_400.png"][j])} alt="" draggable={false} style={sceneAspect?{width:"100%",maxWidth:"none",height:"auto",aspectRatio:sceneAspect,flexShrink:0,objectFit:containAspect?"contain":"cover",display:"block",borderRadius:"7px 7px 2px 2px"}:{width:"100%",maxWidth:76,height:65,flexShrink:0,objectFit:"contain",display:"block"}}/>:<svg width="60" height="65" viewBox="0 0 24 24" fill="none" stroke={'#f6ce70'} strokeWidth="1.5" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/></svg>}<span style={{fontSize:10,fontWeight:600,color:"#fff",maxWidth:"100%",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",...(sceneAspect?{whiteSpace:"normal",lineHeight:"12px",display:"-webkit-box",WebkitBoxOrient:"vertical",WebkitLineClamp:2,minHeight:24,textAlign:"center"}:{})}}>{giftDisplayName(lang,extra,j)}</span><span style={{fontSize:12,color:'#f6ce70',...(sceneAspect?{marginTop:"auto",paddingBottom:2,whiteSpace:"nowrap"}:{})}}>{'● '+price}{giftSelected.length>1?' × '+giftSelected.length:''}</span></button>})}</div>
        </>}
        </div>
        {rechargeOpen?<button type="button" disabled style={{flexShrink:0,border:0,borderRadius:24,padding:12,background:'#c92c79',color:'#fff',opacity:.65,fontWeight:700}}>{uiText(lang,"Recargar · Próximamente","Recharge · Coming soon")}</button>:<div style={{display:'flex',alignItems:'center',justifyContent:'space-between',paddingTop:10,borderTop:'1px solid #ffffff20',flexShrink:0}}><strong>{uiText(lang,"Regalos","Gifts")}</strong><button type="button" onClick={()=>{setGiftRecipientsOpen(false);setRechargeOpen(true);}} style={{background:'#ffffff15',border:0,borderRadius:8,color:'#f6ce70',padding:'8px 12px',fontWeight:700}}>● 100,000 ›</button></div>}
      </section>
    </div>}
    <div className={`rivyza-live-bottom-bar rivyza-v32-toolbar ${typing ? 'rivyza-v32-typing' : ''}`} style={target ? {visibility:'hidden',pointerEvents:'none'} : typing ? {bottom:`calc(${keyboardLift}px + 6px)`} : undefined}>
      <form onSubmit={sendComment} className="rivyza-v314-comment-form"><input ref={commentInputRef} value={comment} onChange={e=>setComment(e.target.value)} maxLength={300} className="rivyza-v32-comment" type="text" placeholder={uiText(lang,"Escribe un comentario…","Write a comment…")} aria-label={(uiText(lang,"Comentario","Comment"))} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} /><button type="submit" onPointerDown={e=>e.preventDefault()} onMouseDown={e=>e.preventDefault()} aria-label={(uiText(lang,"Enviar comentario","Send comment"))}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 3 19 9-19 9 4-9-4-9Z" fill="currentColor"/><path d="M7 12h15" stroke="#9e176c"/></svg></button></form>
      {!typing && <>

        {publish && <button type="button" className={`rivyza-v32-icon rivyza-neon-camera ${cam ? 'is-on' : 'is-off'}`} aria-pressed={cam} onClick={toggleCam} aria-label={cam ? (uiText(lang,"Apagar cámara","Turn off camera")) : (uiText(lang,"Encender cámara","Turn on camera"))} title={cam ? (uiText(lang,"Apagar cámara","Turn off camera")) : (uiText(lang,"Encender cámara","Turn on camera"))}>{cam ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-4v12l-6-4"/></svg> : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M16 10l6-4v12l-3-2M9 5h4a3 3 0 0 1 3 3v2M16 16v1a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V8a3 3 0 0 1 1-2"/></svg>}</button>}
        {publish && <button type="button" className="rivyza-v32-icon" onClick={toggleMic} aria-label={mic ? (uiText(lang,"Silenciar micrófono","Mute microphone")) : (uiText(lang,"Activar micrófono","Unmute microphone"))} title={mic ? (uiText(lang,"Silenciar micrófono","Mute microphone")) : (uiText(lang,"Activar micrófono","Unmute microphone"))}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={mic ? "#FFFFFF" : "#FF3B45"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{display:"block",width:"22px",height:"22px",flexShrink:0,margin:"auto"}}>
          <rect x="9" y="2" width="6" height="12" rx="3" />
          <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" />
          {!mic && <><circle cx="12" cy="12" r="10" stroke="#FF3B45" strokeWidth="1.6" /><path d="M5 5l14 14" stroke="#FF3B45" strokeWidth="2.3" /></>}
        </svg></button>}
        {!publish && !isModerator && <button type="button" className="rivyza-v32-icon rivyza-v32-join-request" disabled={requestStatus === 'pending'} onClick={() => onRequest?.()} aria-label={tr.request} title={tr.request}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 13V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-4-6a2 2 0 0 1 3-2l3 3"/></svg></button>}
        {(isHost || isModerator) && <button type="button" className={`rivyza-v32-icon rivyza-v32-requests ${requests.some(r => r.status === 'pending') ? 'has-pending' : ''}`} onClick={() => { setDrawer(false); setRequestsOpen(x => !x); }} aria-label={`Solicitudes para subir: ${requests.filter(r => r.status === 'pending').length}`} aria-expanded={requestsOpen}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 13V5a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-5a2 2 0 0 1 4 0v9a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3l-4-6a2 2 0 0 1 3-2l3 3"/></svg>{requests.filter(r => r.status === 'pending').length > 0 && <span className="rivyza-v32-count">{requests.filter(r => r.status === 'pending').length}</span>}</button>}
        <button type="button" className="rivyza-v32-icon" onClick={()=>openGiftPickerFor()} title={uiText(lang,"Regalos","Gifts")} aria-label={uiText(lang,"Regalos","Gifts")} aria-expanded={giftsOpen}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/></svg></button>
        <button type="button" className="rivyza-v32-icon" onClick={() => { setRequestsOpen(false); setDrawer(x => !x); }} aria-label={tr.options} aria-expanded={drawer}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="19" cy="12" r="1.5" fill="currentColor"/></svg></button>
      </>}
    </div>
    {(isHost || isModerator) && requestsOpen && <div className="rivyza-v32-popover rivyza-v32-request-panel rivyza-request-premium" role="dialog" aria-label={(uiText(lang,"Solicitudes para subir","Camera requests"))}>
      <style>{`
.rivyza-request-premium.rivyza-v32-request-panel{background:linear-gradient(145deg,#101c35,#080d1d 65%,#24112d)!important;border:1px solid transparent!important;background-image:linear-gradient(145deg,#101c35,#080d1d 65%,#24112d),linear-gradient(120deg,#38a8ff,#39456d 50%,#ec45b7)!important;background-origin:border-box!important;background-clip:padding-box,border-box!important;border-radius:20px!important;padding:14px!important;box-shadow:0 10px 30px #0008!important;}
.rivyza-request-premium .rivyza-v32-panel-heading{padding-bottom:10px;border-bottom:1px solid #ffffff18;margin-bottom:12px;gap:8px;}
.rivyza-request-premium .rivyza-v32-panel-heading strong{font-size:16px;letter-spacing:.1px;}
.rivyza-request-premium .rivyza-v32-panel-heading button{border-radius:50%!important;background:#253653!important;color:white!important;}
.rivyza-request-premium button[aria-pressed]{flex:1;min-width:0;font-weight:650;font-size:13px;border:1px solid #ffffff40;opacity:.78;box-shadow:inset 0 1px 0 #ffffff25;}
.rivyza-request-premium button[aria-pressed="true"]{opacity:1;box-shadow:0 0 0 2px #ffffff45,inset 0 1px 0 #ffffff45;}
.rivyza-request-premium .rivyza-v32-request-scroll>p{text-align:center;color:#b9c5db;font-size:13px;padding:14px 4px;margin:0;}
.rivyza-request-premium .rivyza-v32-request-row{border-radius:12px;background:#ffffff09;padding:8px;margin:5px 0;}
`}</style><div className="rivyza-v32-panel-heading"><strong>{inviteSlot!==null?`${tr.camera} ${inviteSlot+1} · ${uiText(lang,"Invitar","Invite")}`: `✋ ${tr.requests}`} ({requests.filter(r => r.status === 'pending').length})</strong><button type="button" onClick={() => setRequestsOpen(false)} aria-label={(uiText(lang,"Cerrar","Close"))}>✕</button></div>
      {isModerator && !publish && <button type="button" disabled={inviteBusy || camerasFull} style={{background:'linear-gradient(135deg,#075c9e 0%,#6544c9 55%,#b51a91 100%)',color:'#fff',padding:'11px 16px',borderRadius:22,marginBottom:12,width:'100%',fontWeight:650,fontSize:14,border:'1px solid #a9a5ff66',boxShadow:'inset 0 1px 0 #ffffff30',opacity:inviteBusy||camerasFull?0.5:1}} onClick={async()=>{setInviteBusy(true);try{await onModerate('moderator_join');setRequestsOpen(false);}catch(e){onError?.(e.message);}finally{setInviteBusy(false);}}}>{uiText(lang,"Subir a cámara","Join camera")}</button>}
      <div style={{display:'flex',gap:8,marginBottom:8}}>
        <button type="button" onClick={()=>setRequestTab('requests')} style={{background:'linear-gradient(135deg,#073b86,#087ed1)',color:'#fff',padding:10,borderRadius:22}} aria-pressed={requestTab==='requests'}>{uiText(lang,"Solicitudes","Requests")} ({requests.filter(r=>r.status==='pending').length})</button>
        <button type="button" onClick={()=>setRequestTab('invite')} style={{background:'linear-gradient(135deg,#851276,#d91b91)',color:'#fff',padding:10,borderRadius:22}} aria-pressed={requestTab==='invite'}>{uiText(lang,"Invitar","Invite")} ({visibleViewers.filter(p=>p.identity!==hostId && p.identity!==room.localParticipant.identity && !p.permissions?.canPublish).length})</button>
      </div>
      {camerasFull && <p role="status" style={{color:'#fff',fontSize:13,margin:'6px 0'}}>{uiText(lang,"Cámaras llenas. Las solicitudes siguen pendientes.","Camera slots full. Requests remain pending.")}</p>}
      <div className="rivyza-v32-request-scroll">
        {requestTab==='invite' ? <>{!visibleViewers.some(p=>p.identity!==hostId && p.identity!==room.localParticipant.identity && !p.permissions?.canPublish) && <p>{uiText(lang,"No hay espectadores disponibles","No available viewers")}</p>}{visibleViewers.filter(p=>p.identity!==hostId && p.identity!==room.localParticipant.identity && !p.permissions?.canPublish).map(p=><div className="rivyza-v32-request-row" key={p.identity}>
          {avatarFor(p) && <img src={avatarFor(p)} alt="" style={{width:30,height:30,borderRadius:'50%',objectFit:'cover'}}/>}
          <span>{profiles[p.identity]?.display_name || p.name || (uiText(lang,"Usuario","User"))}</span><button type="button" disabled={camerasFull} onClick={()=>inviteViewer(p.identity)}>{uiText(lang,"Invitar","Invite")}</button>
        </div>)}</> : <>
        {requests.filter(r => r.status === 'pending').length === 0 && <p>{tr.noRequests}</p>}
        {requests.filter(r => r.status === 'pending').map(r => <div className="rivyza-v32-request-row" key={r.user_id}>
          <span>👤 {requestNames[r.user_id] || (uiText(lang,"Invitado","Guest"))}</span>
          <button type="button" disabled={camerasFull} style={camerasFull?{opacity:0.45,cursor:'not-allowed'}:undefined} onClick={() => onRequestDecision('approve', r.user_id).catch(e=>onError?.(e.message))}>✓ {tr.accept}</button>
          <button type="button" onClick={() => onRequestDecision('reject', r.user_id).catch(e=>onError?.(e.message))}>✕ {tr.reject}</button>
        </div>)}
        </>}
      </div>
    </div>}
    {drawer && <div className="rivyza-v329-drawer-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />}
    {drawer && <div className="rivyza-live-bottom-drawer rivyza-v32-popover rivyza-options-modern">
      <div className="rivyza-live-drawer-handle" />
      <div className="rivyza-options-heading"><strong>{tr.options} LIVE</strong><button type="button" aria-label={tr.close} onClick={()=>setDrawer(false)}>×</button></div><div className="rivyza-options-grid">
{isHost && <div className="rivyza-camera-layout-picker"><span className="rivyza-camera-layout-label">{tr.slots}</span><div className="rivyza-camera-layout-grid" role="group" aria-label={tr.slots}>{[1,2,3,4,5,6,7,8,9,10].map(n=><button key={n} type="button" aria-pressed={(slots===14?9:slots===13?8:slots)===n} onClick={()=>broadcastLayout(positions,n===9?14:n===8?13:n)}>{n===5?'5 🎮':n}</button>)}</div></div>}
{!directAudio&&<button type="button" onClick={()=>{setDrawer(false);setVoiceEffectsOpen(true);}}><span className="rivyza-option-symbol">♬</span> {uiText(lang,"Efectos de audio","Audio effects")}</button>}
<DirectAudioLiveControl visible={musicPilot&&isHost&&publish} active={directMode} busy={audioModeBusy} check={directCaptureCheck} mic={mic} lang={lang} lastTrial={lastAudioTrial} onClearTrial={onClearAudioTrial} onChange={next=>{if(directAudio&&!directAudioMode(next)){void room.localParticipant.setMicrophoneEnabled(false).catch(()=>{}).finally(()=>onChangeDirectAudio?.(next));}else onChangeDirectAudio?.(next);}}/>
<button type="button" onClick={()=>{setDrawer(false);setLiveParticipationOpen(true);}}><span className="rivyza-option-symbol">☷</span> {uiText(lang,"Encuestas · Preguntas","Polls · Q&A")}</button>
{isHost&&<button type="button" onClick={()=>{setDrawer(false);setWarxTeams([[hostId],[]]);setWarxOpen(true);}}><img src="https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-warx/warx-icon.webp" alt="" style={{width:30,height:30,objectFit:'contain'}}/><span>{uiText(lang,"Batallas WARX","WARX Battles")}</span></button>}
{(isHost || isModerator) && <button type="button" onClick={() => { setMoveMode(x => !x); setMoveTarget(null); setSelected(null); setDrawer(false); }}>
        <span className="rivyza-option-symbol">⇄</span> {moveMode ? tr.finishMove : tr.rearrange}
      </button>}
<button type="button" className="rivyza-share-option" onClick={openInternalShare}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m9 10 6-4M9 14l6 4"/></svg>{uiText(lang,"Compartir","Share")}</button>
{isHost && <button type="button" onClick={()=>{setDrawer(false);setBackgroundPickerOpen(true);}}><span className="rivyza-option-symbol">◈</span> {uiText(lang,"Personalizar fondo","Customize background")}</button>}
{isHost && <><button type="button" disabled={bulkBusy} onClick={()=>moderateAll(false)} style={{color:'#ffce70'}}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M9 9v3a3 3 0 0 0 5 2 M15 9V5a3 3 0 0 0-6 0 M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M3 3l18 18"/></svg>{uiText(lang,"Silenciar a todos","Mute all")}</button><button type="button" disabled={bulkBusy} onClick={()=>moderateAll(true)} style={{color:'#ff8497'}}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/></svg>{uiText(lang,"Bajar a todos","Remove all guests")}</button></>}
{isHost && <button type="button" onClick={()=>{setDrawer(false);setChatSafetyOpen(true);}}><span className="rivyza-option-symbol">🛡</span> {uiText(lang,"Moderación del chat","Chat moderation")}</button>}
{(isHost || isModerator) && <button type="button" onClick={() => { setDrawer(false); setBlockedOpen(true); onRefreshBlocked?.(); }}><span className="rivyza-option-symbol">⊘</span> {uiText(lang,"Usuarios bloqueados","Blocked users")}</button>}
{isHost && <button type="button" className="rivyza-live-power-row" onClick={() => setConfirmStop(true)}>
        <span className="rivyza-live-power-icon">⏻</span> {tr.end}
      </button>}
</div>
      {!isHost && publish && <button type="button" className="rivyza-guest-exit" onClick={() => { setDrawer(false); onLeaveCamera(); }}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 18v3h16v-3"/></svg> {tr.leaveCamera}</button>}
      {!isHost && <button type="button" className="rivyza-guest-exit" onClick={() => { setDrawer(false); onLeaveLive(); }}><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H4v16h6m4-12 4 4-4 4m-6-4h12"/></svg> {tr.leaveLive}</button>}

    <style>{` .rivyza-options-modern .rivyza-options-grid > .rivyza-live-slot-picker{grid-column:auto!important;min-width:0;display:flex!important;flex-direction:column!important;align-items:stretch!important;justify-content:center!important;gap:4px!important;min-height:64px!important;box-sizing:border-box!important;padding:6px!important;} .rivyza-options-modern .rivyza-options-grid > .rivyza-live-power-row{grid-column:auto!important;width:100%!important;min-height:64px!important;background:linear-gradient(135deg,#ff168a,#d90070)!important;color:white!important;} .rivyza-options-modern .rivyza-options-grid .rivyza-camera-scroll{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;justify-content:flex-start!important;width:100%!important;min-width:0!important;max-width:100%!important;overflow-x:auto!important;overflow-y:hidden!important;touch-action:pan-x!important;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;pointer-events:auto!important;gap:5px;} .rivyza-options-modern .rivyza-options-grid .rivyza-camera-scroll > button{flex:0 0 36px!important;width:36px!important;min-width:36px!important;min-height:34px!important;touch-action:pan-x!important;} `}</style><style>{` .rivyza-options-modern.rivyza-live-bottom-drawer{background:linear-gradient(145deg,#15162a,#201329)!important;border:1px solid #78539b!important;border-radius:22px!important;padding:12px!important;gap:10px!important;max-height:65dvh!important;overflow-y:auto!important;box-shadow:0 12px 40px #0008!important}.rivyza-options-heading{display:flex;align-items:center;justify-content:space-between}.rivyza-options-heading strong{font-size:17px}.rivyza-options-modern .rivyza-options-heading button{width:34px!important;height:34px!important;min-height:0!important;padding:0!important;border-radius:50%!important;font-size:25px!important;background:#ffffff10!important}.rivyza-options-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.rivyza-options-modern .rivyza-options-grid button{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-height:64px!important;padding:6px!important;border-radius:13px!important;border:1px solid #75538b66!important;background:linear-gradient(135deg,#29223d,#24192e)!important;font-size:12px!important;line-height:1.2!important;text-align:center!important}.rivyza-option-symbol{font-size:23px;line-height:1;color:#e3a2ff}.rivyza-options-modern .rivyza-live-slot-picker{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border:1px solid #75538b66;border-radius:12px;background:#ffffff08}.rivyza-options-modern .rivyza-live-power-row{background:#48182b!important;border:1px solid #e64d6877!important;color:#ff9cae!important;min-height:42px!important;border-radius:13px!important} .rivyza-options-modern.rivyza-live-bottom-drawer{background:linear-gradient(145deg,#131e30,#101522)!important;border-color:#526c8d!important}.rivyza-options-modern .rivyza-options-grid button{flex-direction:row!important;min-height:56px!important;background:linear-gradient(135deg,#253044,#1a2332)!important;border-color:#52617a!important;gap:7px!important}.rivyza-option-symbol{color:#e4eaf5}.rivyza-options-modern .rivyza-share-option{border-color:#c94d9e!important;background:linear-gradient(110deg,#173654,#422039)!important}.rivyza-options-modern .rivyza-live-slot-picker{grid-column:auto;display:flex;flex-direction:column;align-items:stretch;min-width:0;font-size:12px;gap:5px;padding:6px!important}.rivyza-camera-scroll{display:flex;overflow-x:auto;gap:5px;touch-action:pan-x;scrollbar-width:none}.rivyza-options-modern .rivyza-camera-scroll button{flex:0 0 34px!important;min-width:34px!important;min-height:32px!important;padding:4px!important;border-radius:8px!important}.rivyza-options-modern .rivyza-camera-scroll button[aria-pressed=true]{background:#d51b77!important;border-color:#ff76ba!important}.rivyza-options-modern .rivyza-live-power-row{background:linear-gradient(100deg,#d51b77,#a91458)!important;color:white!important}  .rivyza-options-modern.rivyza-live-bottom-drawer{border:1px solid transparent!important;background:linear-gradient(145deg,#101c35,#080d1d 65%,#24112d) padding-box,linear-gradient(120deg,#38a8ff,#39456d 50%,#ec45b7) border-box!important;} .rivyza-options-modern .rivyza-options-heading button{background:#253653!important;color:#fff!important;} .rivyza-options-modern > button.rivyza-guest-exit,.rivyza-options-modern .rivyza-options-grid button:not(.rivyza-live-power-row),.rivyza-options-modern .rivyza-live-slot-picker{border:1px solid transparent!important;background:linear-gradient(135deg,#10243e,#111728 65%,#29162e) padding-box,linear-gradient(120deg,#38a8ff,#6756a4 50%,#ec45b7) border-box!important;color:#fff!important;} .rivyza-options-modern .rivyza-camera-scroll button[aria-pressed=true]{background:linear-gradient(135deg,#073b86,#087ed1)!important;border-color:#78c5ff!important;} .rivyza-options-modern .rivyza-options-grid > .rivyza-live-power-row{background:linear-gradient(135deg,#ff168a,#d90070)!important;border-color:#ec45b7!important;color:#fff!important;} .rivyza-options-modern .rivyza-option-symbol{color:#fff!important;} .rivyza-options-modern > button.rivyza-guest-exit{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;gap:7px!important;border-radius:13px!important;}  .rivyza-options-modern .rivyza-options-grid > .rivyza-camera-layout-picker{grid-column:1/-1;min-width:0;width:100%;max-width:520px;justify-self:start;display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:0;margin:0;border:0;background:transparent;} .rivyza-camera-layout-label{display:block;font-size:12px;font-weight:600;line-height:1.35;color:#fff;} .rivyza-camera-layout-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;min-width:0;width:100%;} .rivyza-options-modern .rivyza-options-grid .rivyza-camera-layout-grid > button{width:100%!important;min-width:0!important;min-height:44px!important;padding:4px 2px!important;box-sizing:border-box!important;border-radius:9px!important;font-size:13px!important;white-space:nowrap;gap:2px!important;touch-action:manipulation;} .rivyza-options-modern .rivyza-options-grid .rivyza-camera-layout-grid > button[aria-pressed=true]{background:linear-gradient(135deg,#073b86,#087ed1)!important;border-color:#78c5ff!important;} `}</style></div>}
    {slots===5&&<style>{`.rivyza-live-grid.rivyza-live-layout-gaming{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:auto auto!important;gap:4px!important;background:radial-gradient(ellipse at top,#35205a,#0b1025 70%)!important;padding:5px!important;}.rivyza-live-grid.rivyza-live-layout-gaming>.rivyza-live-tile{grid-area:auto!important;grid-column:auto / span 1!important;grid-row:2 / span 1!important;min-width:0!important;width:100%!important;height:auto!important;aspect-ratio:1!important;}.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming{grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:auto auto!important;grid-auto-rows:auto!important;align-items:start!important;align-content:start!important;height:auto!important;min-height:0!important;} .rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming>.rivyza-live-tile.rivyza-live-square:nth-child(n){position:relative!important;inset:auto!important;display:block!important;grid-row:2!important;width:100%!important;height:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;aspect-ratio:1 / 1!important;margin:0!important;align-self:start!important;justify-self:stretch!important;overflow:hidden!important;box-sizing:border-box!important;}.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming>.rivyza-live-tile.rivyza-live-square:nth-child(2){grid-column:1 / span 1!important;grid-row:2 / span 1!important;}.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming>.rivyza-live-tile.rivyza-live-square:nth-child(3){grid-column:2 / span 1!important;grid-row:2 / span 1!important;}.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming>.rivyza-live-tile.rivyza-live-square:nth-child(4){grid-column:3 / span 1!important;grid-row:2 / span 1!important;}.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-layout-gaming>.rivyza-live-tile.rivyza-live-square:nth-child(5){grid-column:4 / span 1!important;grid-row:2 / span 1!important;}.rivyza-gaming-board{grid-column:1/-1;grid-row:1;display:flex;flex-direction:column;align-items:center;gap:4px;color:#fff;padding:8px;border:1px solid #8856cf;border-radius:12px;background:linear-gradient(145deg,#122847,#28143d);}.rivyza-gaming-board>strong{letter-spacing:2px;color:#a8d9ff;font-size:14px}.rivyza-gaming-board>span{font-size:11px;color:#e5b9ff}.rivyza-gaming-placeholder{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100px;font-size:42px;width:100%;}.rivyza-gaming-placeholder small{font-size:11px;color:#d8c5ef}.rv-game-catalog{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:100%}.rv-game-cover{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:3px 3px 4px;border:1px solid var(--game-accent);border-radius:12px;background:radial-gradient(ellipse at 50% 25%,color-mix(in srgb,var(--game-accent) 35%,#101020),#090d20 75%);box-shadow:inset 0 0 15px color-mix(in srgb,var(--game-accent) 25%,transparent);}.rv-game-cover svg{width:100%;height:43px;filter:drop-shadow(0 0 7px var(--game-accent))}.rv-game-cover strong{font-size:13px;color:#fff;text-transform:uppercase;letter-spacing:.7px}.rv-game-cover small{font-size:9px;color:#cbd4ed}.rivyza-live-layout-gaming>.rivyza-live-tile{grid-column:span 1!important;grid-row:2!important;max-width:100%!important;min-height:0!important;}`}</style>}
    <LiveVoiceEffects room={room} enabled={canUseVoiceEffects} open={voiceEffectsOpen} onClose={()=>setVoiceEffectsOpen(false)} lang={lang} />
    {backgroundPickerOpen && isHost && typeof document!=='undefined' && createPortal(
      <div className="rivyza-v356-picker-overlay" onClick={()=>setBackgroundPickerOpen(false)}>
        <section className="rivyza-v356-picker" role="dialog" aria-modal="true" aria-label={(uiText(lang,"Personalizar fondo","Customize background"))} onClick={e=>e.stopPropagation()}>
          <div className="rivyza-v356-picker-title"><strong>{(uiText(lang,"🎨 Personalizar fondo","🎨 Customize background"))}</strong><button type="button" onClick={()=>setBackgroundPickerOpen(false)} aria-label={(uiText(lang,"Cerrar","Close"))}>✕</button></div>
          <p>{uiText(lang,"El fondo se aplica a todos durante este LIVE. Las cámaras no cambian.","The background applies to everyone in this LIVE. Cameras remain unchanged.")}</p>
          <div className="rivyza-v356-picker-options">{backgroundOptions.map(([value,emoji,label])=><button type="button" key={value} className={liveBackground===value?'selected':''} onClick={()=>chooseBackground(value)}><span>{emoji}</span><span>{label}</span>{liveBackground===value && <span aria-label={(uiText(lang,"Seleccionado","Selected"))}>✓</span>}</button>)}</div>
        </section>
      </div>,document.body
    )}
    {internalShareOpen && typeof document!=='undefined' && createPortal(
      <div onClick={()=>setInternalShareOpen(false)} style={{position:'fixed',inset:0,zIndex:2147483001,background:'#000b',display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
        <section role="dialog" aria-modal="true" aria-label={(uiText(lang,"Compartir en RIVYZA","Share on RIVYZA"))} onClick={e=>e.stopPropagation()} style={{background:'#24182e',color:'#fff',width:'100%',maxWidth:520,maxHeight:'75dvh',borderRadius:'18px 18px 0 0',padding:'16px 16px calc(18px + env(safe-area-inset-bottom))',display:'flex',flexDirection:'column',gap:12}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><strong>{(uiText(lang,"👥 Compartir en RIVYZA","👥 Share on RIVYZA"))}</strong><button type="button" onClick={()=>setInternalShareOpen(false)} aria-label={(uiText(lang,"Cerrar","Close"))}>✕</button></div>
          <input type="search" value={internalSearch} onChange={e=>setInternalSearch(e.target.value)} placeholder={(uiText(lang,"Buscar por nombre o @usuario","Search by name or @username"))} style={{padding:12,borderRadius:10,color:'#fff',background:'#392846',border:'1px solid #705581',fontSize:16}}/>
          <div style={{display:'flex',gap:8,overflowX:'auto',flexShrink:0}}><button type="button" style={{flex:'0 0 auto',padding:'8px 9px',fontSize:12,borderRadius:10,border:'1px solid #a855f7',background:'#652c91',color:'#fff'}} onClick={async(e)=>{const button=e.currentTarget;button.disabled=true;try{if(!user?.id||!liveRoomId||!hostId)throw Error('LIVE unavailable');if(!/^[a-f0-9-]+$/.test(liveRoomId))throw Error('Invalid LIVE ID');const {count,error:ce}=await supabase.from('rivyza_stories').select('id',{count:'exact',head:true}).eq('user_id',user.id).gt('expires_at',new Date().toISOString());if(ce)throw ce;if(count>=10)throw Error(uiText(lang,"Máximo 10 historias activas","Maximum 10 active stories"));const {data:p}=await supabase.from('profiles').select('display_name,username,avatar_url').eq('id',hostId).maybeSingle();const c=document.createElement('canvas');c.width=720;c.height=1280;const ctx=c.getContext('2d');const g=ctx.createLinearGradient(0,0,720,1280);g.addColorStop(0,'#20113e');g.addColorStop(1,'#671b64');ctx.fillStyle=g;ctx.fillRect(0,0,720,1280);ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold 64px sans-serif';ctx.fillText('RIVYZA LIVE',360,210);ctx.fillStyle='#f72c78';ctx.beginPath();ctx.arc(360,430,105,0,Math.PI*2);ctx.fill();if(p?.avatar_url){try{const im=new Image();im.crossOrigin='anonymous';im.src=p.avatar_url;await im.decode();ctx.save();ctx.beginPath();ctx.arc(360,430,98,0,Math.PI*2);ctx.clip();const n=Math.min(im.width,im.height);ctx.drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,262,332,196,196);ctx.restore();}catch{}}ctx.fillStyle='#fff';ctx.font='bold 42px sans-serif';ctx.fillText((p?.display_name||p?.username||'LIVE').slice(0,60),360,610,650);ctx.font='32px sans-serif';ctx.fillText(uiText(lang,"Entra al LIVE","Join the LIVE"),360,700);const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error('Image unavailable');const path=user.id+'/live-'+liveRoomId+'--'+crypto.randomUUID()+'.png';const {error:ue}=await supabase.storage.from('rivyza-stories').upload(path,blob,{contentType:'image/png'});if(ue)throw ue;const {error:de}=await supabase.from('rivyza_stories').insert({user_id:user.id,media_path:path,media_type:'image'});if(de){await supabase.storage.from('rivyza-stories').remove([path]);throw de;}window.alert(uiText(lang,"LIVE compartido en tu historia","LIVE added to your story"));}catch(err){window.alert(err.message||'Error');}finally{button.disabled=false;}}}>{uiText(lang,"Compartir a historias","Add to Story")}</button>{['WhatsApp','SMS','Facebook',uiText(lang,"Copiar enlace","Copy link"),uiText(lang,"Más","More")].map((label,i)=><button key={i} type="button" style={{flex:'0 0 auto',padding:'10px 12px',borderRadius:12,border:'1px solid #52617a',background:'#202b3e',color:'#fff'}} onClick={async()=>{const link=window.location.origin+'/?live='+encodeURIComponent(liveRoomId);const encoded=encodeURIComponent(link);if(i===0)window.open('https://wa.me/?text='+encoded,'_blank','noopener,noreferrer');else if(i===1)window.location.href='sms:?&body='+encoded;else if(i===2)window.open('https://www.facebook.com/sharer/sharer.php?u='+encoded,'_blank','noopener,noreferrer');else if(i===3){try{await navigator.clipboard.writeText(link);setInternalError(uiText(lang,"Enlace copiado","Link copied"));}catch{window.prompt(uiText(lang,"Copiar enlace","Copy link"),link);}}else await shareLive();}}>{label}</button>)}</div>
          <small style={{color:'#d8c5e4'}}>{internalSearch?(uiText(lang,"Resultados de búsqueda","Search results")):(uiText(lang,"Personas que sigues","People you follow"))}</small>
          <div style={{overflowY:'auto',minHeight:80,flex:1}}>
            {internalPeople.map(p=><button key={p.id} type="button" onClick={()=>setInternalSelected(prev=>prev.includes(p.id)?prev.filter(id=>id!==p.id):[...prev,p.id])} style={{display:'flex',alignItems:'center',gap:10,width:'100%',padding:9,border:0,borderBottom:'1px solid #ffffff20',background:'transparent',color:'#fff',textAlign:'left'}}>
              {p.avatar_url?<img src={p.avatar_url} alt="" style={{width:38,height:38,borderRadius:'50%',objectFit:'cover'}}/>:<span style={{width:38,height:38,borderRadius:'50%',background:'#604475',display:'grid',placeItems:'center'}}>👤</span>}
              <span style={{flex:1,minWidth:0}}><strong style={{display:'block',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.display_name||p.username||(uiText(lang,"Usuario","User"))}</strong><small>@{p.username||''}</small></span>
              <span aria-label={internalSelected.includes(p.id)?(uiText(lang,"Seleccionado","Selected")):(uiText(lang,"Sin seleccionar","Not selected"))}>{internalSelected.includes(p.id)?'☑':'□'}</span>
            </button>)}
            {!internalPeople.length&&!internalBusy&&<p style={{color:'#d8c5e4'}}>{internalSearch?(uiText(lang,"No hay resultados.","No results.")):(uiText(lang,"Todavía no sigues a nadie.","You haven't followed anyone yet."))}</p>}
          </div>
          {internalError&&<p role="alert" style={{color:'#ffabb9',fontSize:12}}>{internalError}</p>}
          <button type="button" disabled={!internalSelected.length||internalBusy} onClick={sendInternalInvites} style={{padding:13,borderRadius:12,background:'#9734ce',color:'#fff',border:0,opacity:(!internalSelected.length||internalBusy)?0.5:1}}>{internalBusy?(uiText(lang,"Cargando…","Loading…")):`Enviar invitación (${internalSelected.length})`}</button>
        </section>
      </div>,document.body)}
    {blockedOpen && <div className="rivyza-live-mod-backdrop" onClick={() => setBlockedOpen(false)}><div className="rivyza-live-mod-menu" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><strong>{(uiText(lang,"Usuarios bloqueados","Blocked users"))}</strong><button type="button" onClick={()=>setBlockedOpen(false)}>{(uiText(lang,"Cerrar","Close"))}</button>{blockedUsers.length === 0 ? <p>{(uiText(lang,"No hay usuarios bloqueados.","No blocked users."))}</p> : blockedUsers.map(b=><div key={b.user_id} className="rivyza-live-block-row"><span>{b.display_name || b.username || b.user_id.slice(0,8)}</span><button type="button" onClick={()=>onUnblock(b.user_id)}>{(uiText(lang,"Desbloquear","Unblock"))}</button></div>)}</div></div>}
    {confirmStop && <div className="rivyza-live-confirm-overlay" role="dialog" aria-modal="true" aria-label={tr.confirm} style={{position:"fixed",inset:0,zIndex:99999,display:"flex",alignItems:"center",justifyContent:"center",padding:20,background:"rgba(2,5,18,.78)",backdropFilter:"blur(5px)"}}>
      <div className="rv-end-neon" style={{position:"relative",width:"100%",maxWidth:350,boxSizing:"border-box",padding:"14px 16px 20px",borderRadius:34,textAlign:"center",color:"white",border:"3px solid transparent",background:"radial-gradient(ellipse at top left,#073b83 0%,transparent 35%) padding-box,radial-gradient(ellipse at bottom right,#640b58 0%,transparent 37%) padding-box,linear-gradient(155deg,#071126,#050914 48%,#210b23) padding-box,linear-gradient(115deg,#00dcff,#168bff 36%,#ff42b5 75%,#ff267e) border-box",boxShadow:"-5px 0 24px #00baff77,5px 0 28px #ff299966,inset 0 0 24px #3964ff22"}}>
        <button type="button" aria-label={tr.close} onClick={()=>setConfirmStop(false)} style={{position:"absolute",right:12,top:12,width:30,height:30,borderRadius:"50%",border:"1px solid #8ba9ff66",background:"#17264e",color:"white",fontSize:20,lineHeight:1}}>×</button>
        <svg viewBox="0 0 220 125" width="148" height="84" aria-hidden="true"><defs><linearGradient id="rvEndLogo" x2="1" y2=".3"><stop stopColor="#00dcff"/><stop offset=".48" stopColor="#166bff"/><stop offset="1" stopColor="#ff00b9"/></linearGradient><linearGradient id="rvEndGold" x2="0" y2="1"><stop stopColor="#fff4a0"/><stop offset=".5" stopColor="#ffba22"/><stop offset="1" stopColor="#9b5000"/></linearGradient></defs><path d="M78 32L70 7 89 20 110 2 130 20 150 7 142 32Z" fill="url(#rvEndGold)" stroke="#ffe9a0" strokeWidth="2"/>{[70,89,110,130,150].map((v,i)=><circle key={i} cx={v} cy={[7,20,2,20,7][i]} r="3" fill="#ffe7a0"/>)}<ellipse cx="110" cy="78" rx="83" ry="20" transform="rotate(-22 110 78)" fill="none" stroke="url(#rvEndLogo)" strokeWidth="5"/><text x="110" y="111" textAnchor="middle" fontSize="100" fontWeight="900" fontStyle="italic" fill="url(#rvEndLogo)" stroke="#a0dfff" strokeWidth=".8">R</text><path d="M30 105Q105 119 190 47" fill="none" stroke="url(#rvEndLogo)" strokeWidth="5"/></svg>
        <div style={{fontSize:30,fontWeight:950,fontStyle:"italic",letterSpacing:1,marginBottom:12,background:"linear-gradient(#fff 20%,#aab5d1 65%,#fff 75%,#ff56c6)",WebkitBackgroundClip:"text",color:"transparent"}}>RIVYZA</div>
        <strong style={{display:"block",fontSize:21,lineHeight:1.3,maxWidth:270,margin:"0 auto"}}>{tr.confirm}</strong>
        <svg viewBox="0 0 300 100" width="100%" height="92" aria-hidden="true" style={{display:"block",margin:"8px auto",filter:"drop-shadow(0 0 8px #ff205a)"}}><defs><linearGradient id="rvEndWave"><stop stopColor="#008dff"/><stop offset=".5" stopColor="#fa28ef"/><stop offset="1" stopColor="#ff176a"/></linearGradient><linearGradient id="rvEndCam" x2="0" y2="1"><stop stopColor="#ff4368"/><stop offset=".5" stopColor="#c90035"/><stop offset="1" stopColor="#ff003c"/></linearGradient></defs>{Array.from({length:65},(_,i)=>{const h=3+Math.abs(Math.sin(i*2.7))*36*Math.sin(i*Math.PI/64);return <path key={i} d={"M"+(8+i*4.4)+" "+(50-h)+"v"+(2*h)} stroke="url(#rvEndWave)" strokeWidth="1.5" opacity=".8"/>})}<rect x="111" y="13" width="30" height="12" rx="4" fill="#ff2457" stroke="#ffd2d9"/><path d="M185 37L207 24Q213 22 213 30V70Q213 78 207 75L185 63Z" fill="url(#rvEndCam)" stroke="#fff0f3" strokeWidth="2"/><rect x="98" y="22" width="90" height="57" rx="10" fill="url(#rvEndCam)" stroke="#fff0f3" strokeWidth="2.5"/><text x="143" y="59" textAnchor="middle" fill="white" fontWeight="900" fontSize="23">LIVE</text></svg>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1.45fr",gap:12}}>
          <button type="button" onClick={()=>setConfirmStop(false)} style={{minHeight:49,borderRadius:30,border:"1px solid #5cbcff",background:"linear-gradient(#203d79,#101b42)",color:"white",fontWeight:800,fontSize:16,boxShadow:"0 0 12px #3c8bff55"}}>{tr.no}</button>
          <button type="button" onClick={()=>{setConfirmStop(false);onStop();}} style={{minHeight:49,borderRadius:30,border:"1px solid #ff9cf1",background:"linear-gradient(120deg,#ff43a5,#f32168 55%,#e91c45)",color:"white",fontWeight:800,fontSize:16,boxShadow:"0 0 16px #ff296977"}}>⏻ {tr.yes}</button>
        </div>
      </div>
    </div>}
    {target && <div className="rivyza-live-mod-backdrop rivyza-v313-overlay" onClick={() => {setTarget(null);setExpelling(false);}}>
      <div className="rivyza-v313-sheet rivyza-v313-modern" role="dialog" aria-modal="true" aria-label={(uiText(lang,"Opciones de participante","Participant options"))}
        onClick={e => e.stopPropagation()}
        onTouchStart={e => { e.currentTarget.dataset.touchY = String(e.touches[0].clientY); }}
        onTouchEnd={e => { const y = Number(e.currentTarget.dataset.touchY); if (y && e.changedTouches[0].clientY - y > 95) { setTarget(null); setExpelling(false); } }}>
        <style>{`
.rivyza-v313-sheet.rivyza-v313-modern{background:linear-gradient(155deg,#17253d,#111522 50%,#24152e)!important;border:1px solid #42516b!important;border-top:2px solid #d64c9d!important;border-radius:25px 25px 0 0!important;padding:12px 14px calc(16px + env(safe-area-inset-bottom))!important;box-shadow:0 -12px 48px #0008}
.rivyza-v313-modern .rivyza-v313-handle{background:#738099!important}
.rivyza-v313-modern .rivyza-v313-head{gap:12px!important;margin:8px 0 14px!important}
.rivyza-v313-modern .rivyza-v313-avatar{width:48px!important;height:48px!important;flex:0 0 48px!important;border-radius:50%!important;padding:2px;box-sizing:border-box;background:linear-gradient(135deg,#45c7ff,#ed4da4)!important;overflow:hidden}
.rivyza-v313-modern .rivyza-v313-avatar img,.rivyza-v313-modern .rivyza-v313-avatar span{width:100%;height:100%;border-radius:50%;object-fit:cover;place-items:center;background:#20283b;color:white;font-weight:700}
.rivyza-v313-modern .rivyza-v313-person strong{color:#f8faff!important;font-size:17px!important}
.rivyza-v313-modern .rivyza-v313-person span{color:#9cc9ed!important;font-size:12px!important}
.rivyza-v313-modern .rivyza-v313-close{background:#ffffff0d!important;border:1px solid #ffffff20!important;border-radius:50%!important;width:34px;height:34px;color:#fff}
.rivyza-v313-modern .rivyza-v313-actions{gap:8px!important}
.rivyza-v313-modern .rivyza-v313-actions>button{min-height:60px!important;padding:7px 4px!important;gap:5px!important;background:linear-gradient(145deg,#25364c,#272038)!important;border:1px solid #43516a!important;border-radius:13px!important;color:#f8faff!important;font-size:11px!important;font-weight:600}
.rivyza-v313-modern .rivyza-v313-actions>button:first-child{background:linear-gradient(135deg,#214763,#44254a)!important;border-color:#6475a0!important}
.rivyza-v313-modern .rivyza-v313-modern-icon{width:21px;height:21px;flex-shrink:0;color:#8bdcff}
.rivyza-v313-modern .rivyza-v313-danger{gap:8px!important;margin-top:9px!important}
.rivyza-v313-modern .rivyza-v313-danger>button{background:#391f34!important;border:1px solid #84445e!important;border-radius:12px!important;color:#ffb3c7!important}
.rivyza-v313-modern .rivyza-v313-report select,.rivyza-v313-modern .rivyza-v313-report textarea{background:#1d293c;color:#fff;border:1px solid #43516a;border-radius:10px}
`}</style><div className="rivyza-v313-handle" aria-hidden="true" />
        <div className="rivyza-v313-head">
          <div className="rivyza-v313-avatar" aria-hidden="true">{avatarFor(target)?<img src={avatarFor(target)} alt="" onError={e=>{e.currentTarget.style.display='none';e.currentTarget.nextElementSibling.style.display='grid';}}/>:null}<span style={{display:avatarFor(target)?'none':'grid'}}>{(target.name||'U').slice(0,1).toUpperCase()}</span></div>
          <div className="rivyza-v313-person"><strong>{target.name || tr.guest}</strong><span>{target.identity === hostId ? (uiText(lang,"Anfitrión","Host")) : moderatorIds?.includes(target.identity) ? (uiText(lang,"Moderador","Moderator")) : (uiText(lang,"Participante","Participant"))}</span></div>
          <button className="rivyza-v313-close" type="button" onClick={() => {setTarget(null);setExpelling(false)}} aria-label={(uiText(lang,"Cerrar","Close"))}>✕</button>
        </div>
        {!expelling ? <>
          <div className="rivyza-v313-actions">
            <button type="button" onClick={() => {onViewProfile?.(target.identity);setTarget(null);}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a7 7 0 0 0-14 0v2 M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8"/></svg><span>{uiText(lang,"Ver perfil","View profile")}</span></button>
            {giftPeople.some(person=>person.identity===target.identity)&&<button type="button" onClick={()=>openGiftPickerFor(target.identity)}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8H8a3 3 0 1 1 3-3l1 3Zm0 0h4a3 3 0 1 0-3-3l-1 3Z"/></svg><span>{uiText(lang,"Mandar regalo","Send gift")}</span></button>}
            {target.identity===localParticipant.identity&&<><button type="button" role="switch" aria-checked={levelPrefs[user.id]!==false} disabled={levelSaving} onClick={toggleChatLevel}><LiveLevelBadge lang={lang} level={liveLevel(levelRows[user.id]||0)} size={30}/><span>{uiText(lang,"Mi nivel","My level")} · {levelPrefs[user.id]!==false?'ON':'OFF'}</span></button>{levelError&&<small role="status">{levelError}</small>}</>}
            {target.identity === localParticipant.identity && canUseVoiceEffects && <button type="button" onClick={()=>{setTarget(null);setDrawer(false);setVoiceEffectsOpen(true);}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h2m3-6v12m3-15v18m3-15v12m3-6h2"/></svg><span>{uiText(lang,"Efectos de audio","Audio effects")}</span></button>}
            {target.identity === localParticipant.identity && publish && <>
              <button onClick={flipCamera} disabled={flipping}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 7H4l4-4 M4 17h16l-4 4"/></svg><span>{flipping ? (uiText(lang,"Cambiando cámara…","Switching camera…")) : (uiText(lang,"Voltear cámara","Flip camera"))}</span></button>
              <button type="button" onClick={toggleMirrorCamera} disabled={mirrorBusy} aria-pressed={mirrorEnabled}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16l-4-4 M20 16H4l4 4"/></svg><span>{uiText(lang,"Espejo","Mirror Camera")} {mirrorEnabled ? 'ON' : 'OFF'}</span></button>
              <button onClick={toggleCam}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h12v12H3z M15 10l6-4v12l-6-4"/></svg><span>{cam ? (uiText(lang,"Apagar cámara","Turn off camera")) : (uiText(lang,"Encender cámara","Turn on camera"))}</span></button>
              <button onClick={toggleMic}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 9v3a3 3 0 0 0 5 2 M15 9V5a3 3 0 0 0-6 0 M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M3 3l18 18"/></svg><span>{mic ? (uiText(lang,"Silenciar micrófono","Mute microphone")) : (uiText(lang,"Activar micrófono","Enable microphone"))}</span></button>
              {(isHost || isModerator) && <button type="button" onClick={()=>{setMoveMode(false);setSelected(null);setMoveTarget(target.identity);setTarget(null)}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16l-4-4 M20 16H4l4 4"/></svg><span>{uiText(lang,"Mover mi cámara","Move my camera")}</span></button>}
              {!isHost && <button onClick={()=>{setTarget(null);onLeaveCamera()}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v16m-6-6 6 6 6-6"/></svg><span>{uiText(lang,"Bajar a escuchar","Leave camera")}</span></button>}
            </>}
            {(isHost || isModerator) && target.identity !== localParticipant.identity && target.identity !== hostId && <>
              {room.remoteParticipants.get(target.identity)?.isMicrophoneEnabled ? <button type="button" onClick={() => applyModeration('mute_guest')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 9v3a3 3 0 0 0 5 2 M15 9V5a3 3 0 0 0-6 0 M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M3 3l18 18"/></svg><span>{uiText(lang,"Silenciar","Mute")}</span></button> : <button type="button" onClick={()=>askMedia(target.identity,'mic')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M9 9v3a3 3 0 0 0 5 2 M15 9V5a3 3 0 0 0-6 0 M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M3 3l18 18"/></svg><span>{uiText(lang,"Solicitar activar micrófono","Request microphone")}</span></button>}
              {room.remoteParticipants.get(target.identity)?.isCameraEnabled ? <button type="button" onClick={() => applyModeration('camera_off_guest')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h12v12H3z M15 10l6-4v12l-6-4"/></svg><span>{uiText(lang,"Apagar cámara","Turn off camera")}</span></button> : <button type="button" onClick={()=>askMedia(target.identity,'camera')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h12v12H3z M15 10l6-4v12l-6-4"/></svg><span>{uiText(lang,"Solicitar activar cámara","Request camera")}</span></button>}
              <button type="button" onClick={() => {setMoveTarget(target.identity);setTarget(null)}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h16l-4-4 M20 16H4l4 4"/></svg><span>{uiText(lang,"Mover","Move")}</span></button>
              {isHost && <button type="button" onClick={() => applyModeration(moderatorIds?.includes(target.identity) ? 'moderator_remove' : 'moderator_add')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/></svg><span>{moderatorIds?.includes(target.identity) ? (uiText(lang,"Quitar moderador","Remove moderator")) : (uiText(lang,"Hacer moderador","Make moderator"))}</span></button>}
              <button type="button" onClick={() => applyModeration('lower_guest')}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v16m-6-6 6 6 6-6"/></svg><span>{uiText(lang,"Bajar","Leave camera")}</span></button>
              <button type="button" onClick={() => {setTarget(null);setBlockedOpen(true);onRefreshBlocked?.();}}><svg aria-hidden="true" className="rivyza-v313-modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1"/></svg><span>{uiText(lang,"Bloqueados","Blocked users")}</span></button>
            </>}
          </div>
          {(isHost || isModerator) && target.identity !== localParticipant.identity && target.identity !== hostId && <div className="rivyza-v313-danger">
            <button type="button" onClick={() => setExpelling(true)}>{uiText(lang,"Expulsar y reportar","Remove and report")}</button>
            <button type="button" onClick={() => {if(window.confirm((uiText(lang,"¿Bloquear a esta persona del LIVE?","Block this person from the LIVE?")))) applyModeration('block_guest')}}>{uiText(lang,"Bloquear del LIVE","Block from LIVE")}</button>
          </div>}
        </> : <div className="rivyza-v313-report">
          <label>{uiText(lang,"Motivo de expulsión","Reason for removal")}<select value={reason} onChange={e=>setReason(e.target.value)}>{['Insultos o lenguaje ofensivo','Acoso o amenazas','Contenido sexual inapropiado','Comportamiento violento','Spam o interrupciones','Otro motivo'].map(x=><option key={x}>{x}</option>)}</select></label>
          <textarea value={details} onChange={e=>setDetails(e.target.value)} placeholder={(uiText(lang,"Detalles opcionales","Optional details"))} rows={2}/>
          <button type="button" onClick={() => applyModeration('kick_guest',{reason,details})}>{uiText(lang,"Confirmar expulsión y reporte","Confirm removal and report")}</button>
          <button type="button" onClick={() => setExpelling(false)}>{(uiText(lang,"Cancelar","Cancel"))}</button>
        </div>}
      </div>
    </div>}
    {mediaRequest && publish && <div role="dialog" aria-modal="true" style={{position:'fixed',inset:0,zIndex:9999,background:'#0009',display:'grid',placeItems:'center',padding:20}}><div style={{background:'#251a32',color:'white',padding:20,borderRadius:16,maxWidth:340,width:'100%',textAlign:'center'}}><strong>{mediaRequest.kind==='mic'?(uiText(lang,"Activa tu micrófono","Enable your microphone")):(uiText(lang,"Activa tu cámara","Enable your camera"))}</strong><p>{mediaRequest.from} {uiText(lang,"te solicita que lo actives.","asks you to enable it.")}</p><div style={{display:'flex',gap:12,justifyContent:'center'}}><button type="button" onClick={()=>respondMedia(false)}>{uiText(lang,"Ahora no","Not now")}</button><button type="button" onClick={()=>respondMedia(true)}>{uiText(lang,"Activar","Enable")}</button></div></div></div>}
    <RoomAudioRenderer />

  </>;
}

export default function LiveRoom({ supabase, user, onExit, onViewProfile, initialRoomId = null, language = null, launchCategory = null }) {
  useScreenWakeLock(true);
  const enteredRoom = useRef(null);
  const announcedLiveStarts=useRef(new Set()),announcingLiveStarts=useRef(new Set());
  const [requestStatus, setRequestStatus] = useState(null);
  const [connectionKey, setConnectionKey] = useState(0);
  const [roomId, setRoomId] = useState(initialRoomId);
  const djOnly=launchCategory==='dj';
  const [liveCategory,setLiveCategory]=useState(()=>djOnly?'dj':'normal');
  const welcomeVisit = useRef(false);
  const privateVisitId = useRef(null);
  if (!privateVisitId.current) privateVisitId.current = crypto.randomUUID();
  useEffect(()=>{welcomeVisit.current=false; privateVisitId.current=crypto.randomUUID();},[roomId,user?.id]);
  const [session, setSession] = useState(null);
  const ownerMusicEligible=isMusicPilotOwner(user?.id);
  const [directRequested,setDirectRequested]=useState(false);
  const [audioModeBusy,setAudioModeBusy]=useState(false);
  const audioModeLock=useRef(false);
  const directAudio=useDirectMixedCapture(session,directRequested);
  const directMode=directAudio?directAudioMode(directRequested):null;
  const [lastAudioTrial,setLastAudioTrial]=useState(null),lastTrialRef=useRef(null);
  useEffect(()=>{
    let record=null;if(ownerMusicEligible){try{record=readAudioTrialRecord(window.localStorage);}catch{}}
    lastTrialRef.current=record;setLastAudioTrial(record);
  },[ownerMusicEligible]);
  const saveAudioTrial=useCallback((patch,reset=false)=>{
    if(!ownerMusicEligible)return;
    const record=makeAudioTrialRecord(reset?null:lastTrialRef.current,patch);
    lastTrialRef.current=record;setLastAudioTrial(record);
    try{writeAudioTrialRecord(window.localStorage,record);}catch{}
  },[ownerMusicEligible]);
  // Ignore late stats/errors emitted by the old connection while switching profiles.
  const saveProfileDiagnostic=useCallback(patch=>{
    if(directMode&&lastTrialRef.current?.profile===directMode)saveAudioTrial(patch);
  },[directMode,saveAudioTrial]);
  const clearAudioTrial=useCallback(()=>{
    if(!ownerMusicEligible)return;
    lastTrialRef.current=null;setLastAudioTrial(null);
    try{writeAudioTrialRecord(window.localStorage,null);}catch{}
  },[ownerMusicEligible]);


  const [confirmStop, setConfirmStop] = useState(false);
  const [rewards,setRewards]=useState(null);
  const stoppingForRewards=useRef(false);
  const [crownOpen,setCrownOpen]=useState(false);
  useEffect(()=>{setCrownOpen(false);},[roomId]);
  useEffect(() => { setConfirmStop(false); }, [roomId]);
  const [requests, setRequests] = useState([]);
  const [requestNames, setRequestNames] = useState({});
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [welcomeMessage,setWelcomeMessage]=useState('');
  const [welcomeEnabled,setWelcomeEnabled]=useState(true);
  useEffect(()=>{
    if(!user?.id)return;
    try{
      const data=JSON.parse(localStorage.getItem(`rivyza-welcome-config:${user.id}`)||'{}');
      setWelcomeMessage(data.text||'');setWelcomeEnabled(data.enabled!==false);
    }catch{}
  },[user?.id]);
  const saveWelcome=(text,enabled)=>{
    setWelcomeMessage(text);setWelcomeEnabled(enabled);
    try{localStorage.setItem(`rivyza-welcome-config:${user.id}`,JSON.stringify({text,enabled}));}catch{}
  };
  const [lang, setLang] = useState(()=>publicLanguage(language));
  useEffect(() => { setLang(language?publicLanguage(language):getLanguage()); }, [language]);
  // Resolve requesters to their public RIVYZA profile names without changing LIVE permissions.
  const pendingRequesterIds = [...new Set(requests.filter(r => r.status === 'pending').map(r => r.user_id).filter(Boolean))].sort().join(',');
  useEffect(() => {
    if (!pendingRequesterIds) return;
    let active = true;
    const ids = pendingRequesterIds.split(',');
    (async () => {
      const { data, error: profileError } = await supabase.from('profiles')
        .select('id,display_name,username').in('id', ids);
      if (!active || profileError) return;
      setRequestNames(previous => {
        const next = { ...previous };
        for (const profile of data || []) {
          const displayName = (profile.display_name || '').trim();
          const username = (profile.username || '').trim();
          next[profile.id] = displayName || (username ? `@${username}` : 'Invitado');
        }
        return next;
      });
    })();
    return () => { active = false; };
  }, [pendingRequesterIds, supabase]);

  const api = useCallback(async (action, extra = {}, method = 'POST') => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error('Vuelve a iniciar sesión');
    const query = method === 'GET' ? `?${new URLSearchParams(extra)}` : '';
    const res = await fetch(`/api/live${query}`, {
      method, headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
      ...(method === 'POST' ? { body: JSON.stringify({ action, ...extra }) } : {}),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'No se pudo conectar al LIVE');
    return body;
  }, [supabase]);

  const refreshSession = useCallback(async (id) => {
    const next = await api('token', { roomId: id });
    setRequestStatus(previous => next.requestStatus === 'rejected' && !previous ? null : next.requestStatus || null);
    setSession(previous => {
      if(!previous || previous.hostId!==next.hostId) return {...next,joinEpoch:0};
      if(previous.publish!==next.publish){
        // Only promotion needs a new publishing token/connection. Demotion is applied in place by the server.
        return next.publish ? {...next,joinEpoch:(previous.joinEpoch||0)+1} : {...next,token:previous.token,joinEpoch:previous.joinEpoch||0};
      }
      if(previous.moderatorIds?.join()!==next.moderatorIds?.join()||previous.musicPilot!==next.musicPilot)return {...previous,moderator:next.moderator,moderatorIds:next.moderatorIds,musicPilot:next.musicPilot};
      return previous;
    });
  }, [api]);

  // Pre-LIVE opt-in needs no reconnect. While LIVE, obtain a fresh authorized token
  // and recreate only the local connection to apply capture + publication defaults together.
  async function changeDirectAudio(next,reason='',diagnosticReason='manual') {
    if(!ownerMusicEligible||audioModeLock.current)return;
    const mode=directAudioMode(next);
    if(!roomId){setDirectRequested(mode||false);return;}
    if(!session?.host||!session?.publish||(mode&&session.musicPilot!==true))return;
    if(mode&&mode===directMode)return;
    audioModeLock.current=true;setAudioModeBusy(true);
    if(!mode&&(directAudio||directRequested))saveAudioTrial({state:'returned-normal',reason:diagnosticReason});
    try{
      const fresh=await api('token',{roomId});
      if(mode&&!useDirectMixedCapture(fresh,mode))throw Error(uiText(lang,"Prueba de audio no autorizada.","Audio test not authorized."));
      if(mode)saveAudioTrial({state:'requested',profile:mode},true);
      setSession(previous=>({...fresh,joinEpoch:previous?.joinEpoch||0}));
      setDirectRequested(mode||false);
      setConnectionKey(value=>value+1);
      if(reason)setError(reason);
    }catch(e){
      if(mode){if(directAudio)saveAudioTrial({issueSource:'room-or-publish'});else saveAudioTrial({state:'not-started',reason:'not-started',profile:mode},true);}
      if(!mode){
        // Fail safe: restore normal capture even if the token refresh fails.
        setDirectRequested(false);setConnectionKey(value=>value+1);
      }
      setError(reason||e.message||uiText(lang,"No se pudo cambiar el audio.","Could not change audio."));
    }finally{audioModeLock.current=false;setAudioModeBusy(false);}
  }
  useEffect(()=>{if(session&&directRequested&&!useDirectMixedCapture(session,true)){saveAudioTrial({state:'returned-normal',reason:'not-authorized'});setDirectRequested(false);}},[session?.musicPilot,session?.host,session?.publish,directRequested,saveAudioTrial]);

  useEffect(() => {
    if (!roomId) return;
    let active = true;
    let ticking = false;
    const tick = async () => {
      if (ticking) return; ticking = true;
      try {
        if (!active) return;
        if (enteredRoom.current !== roomId) {
          await api('enter', {roomId});
          if (!active) return;
          enteredRoom.current = roomId;
        }
        await refreshSession(roomId);
        if (roomId && user?.id) {
          const host = session?.host;
          if (host || session?.moderator) setRequests((await api(null, { mode: 'requests', room: roomId }, 'GET')).requests || []);
        }
      } catch (e) { if (active) setError(e.message); }
      finally { ticking = false; }
    };
    tick();
    const interval = setInterval(tick, 2000);
    return () => { active = false; clearInterval(interval); };
  }, [roomId, api, refreshSession, session?.host, session?.moderator, user?.id]);

  const refreshBlocked = useCallback(async () => { if (!roomId) return; try { setBlockedUsers((await api(null, {mode:"blocked",room:roomId},"GET")).blocked || []); } catch(e) { setError(e.message); } }, [roomId,api]);
  async function unblock(guestId) { try { await api("unblock_guest",{roomId,guestId}); await refreshBlocked(); } catch(e) { setError(e.message); } }
  async function start() {
    if (busy) return;
    setBusy(true); setError('');
    if(directRequested&&ownerMusicEligible)saveAudioTrial({state:'requested',profile:directAudioMode(directRequested)||'music'},true);
    try {
      const result = await api('start', liveStartOptions(launchCategory,liveCategory));
      setRoomId(result.roomId);

    } catch (e) { if(directRequested&&ownerMusicEligible)saveAudioTrial({state:'not-started',reason:'not-started'});setError(e.message==='DJ_LIVE_ALREADY_NORMAL'?(uiText(lang,"Ya tienes un LIVE normal. Termínalo antes de iniciar un DJ LIVE.","You already have a normal LIVE. End it before starting a DJ LIVE.")):e.message); }
    finally { setBusy(false); }
  }

  async function announceLiveStart(id) {
    if(!id||announcedLiveStarts.current.has(id)||announcingLiveStarts.current.has(id))return;
    announcingLiveStarts.current.add(id);
    try{
      for(let attempt=0;attempt<4;attempt++){
        try{await api('announce_start',{roomId:id});announcedLiveStarts.current.add(id);return;}
        catch(e){if(attempt===3){console.warn('LIVE start announcement deferred');return;}await new Promise(resolve=>setTimeout(resolve,600*(attempt+1)));}
      }
    }finally{announcingLiveStarts.current.delete(id);}
  }

  useEffect(()=>{
    if(!session?.host||!roomId)return;
    const timer=setInterval(()=>{if(!announcedLiveStarts.current.has(roomId))void announceLiveStart(roomId);},10000);
    return()=>clearInterval(timer);
  },[session?.host,roomId]);

  const exitToHome = useCallback(() => {
    enteredRoom.current = null;
    setRequestStatus(null);
    setRoomId(null);
    setSession(null);
    setDirectRequested(false);
    setRequests([]);
    setError('');
    onExit?.();
  }, [onExit]);
  // Verify room status even if LiveKit's disconnect callback never arrives.
  useEffect(() => {
    if (!roomId || !session || session.host) return;
    let active = true;
    const check = async () => {
      try {
        const result = await api(null, {mode:'status',room:roomId}, 'GET');
        if (active && result.live === false) exitToHome();
      } catch (e) { console.warn('LIVE status check', e); }
    };
    const timer = setInterval(check, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [roomId, session?.host, api, exitToHome]);
  async function finishWithRewards() {
    if(stoppingForRewards.current)return;
    stoppingForRewards.current=true;
    try {
      await api('stop',{roomId});
      setSession(null);setConfirmStop(false);
      setRewards({loading:true});
      try {setRewards(await api(null,{mode:'rewards',room:roomId},'GET'));}
      catch {setRewards({failed:true});}
    } catch(e){setError(e.message);stoppingForRewards.current=false;}
  }
  async function leave() {
    if (session?.host && roomId) {
      if (!window.confirm((uiText(lang,"¿Salir del LIVE? Pulsa Aceptar para terminarlo para todos.","Leave the LIVE? Press OK to end it for everyone.")))) return;
      await finishWithRewards(); return;
    }
    // Withdraw a pending camera request before disconnecting from this LIVE.
    if (roomId && !session?.host) {
      try { await api('leave_camera', { roomId }); }
      catch (e) { console.warn('Could not cancel camera request on exit:', e); }
    }
    exitToHome();
  }

  async function leaveCamera() {
    try { await api('leave_camera', { roomId }); await refreshSession(roomId); }
    catch (e) { setError(e.message); }
  }
  async function stopLive() {
    if (!roomId || !session?.host) return;
    try {
      await finishWithRewards();
    } catch (e) { setError(e.message); }
  }

  async function action(kind, payload) {
    try {
      const result = await api(kind, { roomId, ...payload });
      if (kind === 'invite_accept' || kind === 'moderator_join') await refreshSession(roomId);
      if (kind === 'request') setRequestStatus('pending');
      if (kind === 'cancel_request') setRequestStatus(null);
      if (kind === 'approve' || kind === 'reject') setRequests(r => r.filter(x => x.user_id !== payload.guestId));
      if (kind === 'moderator_add' || kind === 'moderator_remove') await refreshSession(roomId);
      if (kind === 'block_guest') await refreshBlocked();
      // Request confirmation is reflected in the hand control; no banner over the cameras.
      return result;
    } catch (e) { setError(e.message); throw e; }
  }

  // Keep the full LIVE canvas stable while Safari pans its visual viewport.
  useEffect(() => {
    const root = document.querySelector('.rivyza-live-studio');
    const vv = window.visualViewport;
    if (!root || !vv) return;
    let height = root.getBoundingClientRect().height;
    let editing = false;
    let frame = 0;
    const isText = el => root.contains(el) && el.matches?.('input:not([type]), input[type="text"], textarea');
    const update = () => {
      const focused = isText(document.activeElement);
      const obscured = height - vv.height > 100;
      if (!focused && !obscured) {
        editing = false;
        root.classList.remove('rz-live-keyboard');
        height = root.getBoundingClientRect().height;
      } else if (focused || editing) {
        editing = true;
        root.style.setProperty('--rz-live-height', `${height}px`);
        root.style.setProperty('--rz-live-top', `${vv.offsetTop}px`);
        root.style.setProperty('--rz-live-lift', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
        root.classList.add('rz-live-keyboard');
      }
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    const beforeFocus = e => { if (isText(e.target) && !editing) height = root.getBoundingClientRect().height; };
    root.addEventListener('pointerdown', beforeFocus, true);
    root.addEventListener('focusin', schedule);
    root.addEventListener('focusout', schedule);
    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    return () => { cancelAnimationFrame(frame); root.classList.remove('rz-live-keyboard'); root.removeEventListener('pointerdown', beforeFocus, true); root.removeEventListener('focusin', schedule); root.removeEventListener('focusout', schedule); vv.removeEventListener('resize', schedule); vv.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, []);
  if(rewards){
    const en=lang==='en', t=(es,english)=>uiText(lang,es,english);
    const d=rewards.duration, duration=Number.isFinite(d)?[Math.floor(d/3600),Math.floor(d/60)%60,d%60].map(n=>String(n).padStart(2,'0')).join(':'):'—';
    const panel={background:'#160d2aee',border:'1px solid #a65aff',borderRadius:16,padding:14,margin:'12px 0',boxShadow:'0 0 12px #852cbb66'};
    const ranking=(title,rows,key)=><section style={panel}><h3 style={{color:'#e5b5ff',margin:'0 0 12px'}}>{title}</h3>{rows==null?<p>{t('Datos no disponibles','Data unavailable')}</p>:!rows.length?<p>{t('Sin actividad','No activity')}</p>:rows.map((p,i)=><div key={p.sender_id||p.user_id||i} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 0',borderBottom:'1px solid #ffffff22'}}><span>{i+1}</span>{p.avatar_url&&<img src={p.avatar_url} alt="" style={{width:34,height:34,borderRadius:'50%',objectFit:'cover'}}/>}<span style={{flex:1,overflowWrap:'anywhere'}}>{p.display_name||p.username||t('Usuario','User')}</span><strong>{Number(p[key]||0).toLocaleString()}</strong></div>)}</section>;
    return <main style={{position:'fixed',inset:0,zIndex:2147483000,overflowY:'auto',color:'white',background:'#0c061c',padding:'max(16px,env(safe-area-inset-top)) 16px max(24px,env(safe-area-inset-bottom))',boxSizing:'border-box'}}><div style={{maxWidth:520,margin:'auto'}}><div style={{height:110,background:'linear-gradient(0deg,#0c061c,transparent),url(https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/live-assets/live-rewards-background.webp) center top / 100% auto no-repeat'}}/><h1 style={{textAlign:'center',color:'#e4c1ff'}}>{uiText(lang,"Recompensas de RIVYZA LIVE","RIVYZA LIVE Rewards")}</h1><p style={{textAlign:'center'}}>{t('Tu LIVE ha terminado','Your LIVE has ended')}</p><section style={{...panel,textAlign:'center'}}><small>{t('Ganancias estimadas · modo de prueba','Estimated earnings · test mode')}</small><h2 style={{fontSize:36,color:'#ffd45b',margin:8}}>$0.00 USD</h2></section>{rewards.loading?<p>{t('Cargando resultados…','Loading results…')}</p>:rewards.failed?<p>{t('No se pudieron cargar las estadísticas.','Could not load statistics.')}</p>:<><section style={panel}><p>{t('Duración del LIVE','LIVE duration')}: <strong>{duration}</strong></p><p>Tap Tap: <strong>{rewards.likes??'—'}</strong></p><p>{t('Regalos gratuitos recibidos (hasta 1,000)','Free gifts received (up to 1,000)')}: <strong>{rewards.giftCount??'—'}</strong></p></section>{ranking(t('Donadores · puntos de prueba','Gift donors · test points'),rewards.gifts,'coins')}{ranking('Top Tap Tap',rewards.top,'likes_count')}</>}<button type="button" onClick={()=>{setRewards(null);stoppingForRewards.current=false;exitToHome();}} style={{width:'100%',padding:16,borderRadius:24,border:'1px solid #d99cff',background:'linear-gradient(90deg,#7434da,#d22a9d)',color:'white',fontWeight:800,fontSize:16}}>{t('Continuar a Para Ti','Continue to For You')}</button></div></main>;
  }
  return <main className={`rivyza-live-studio${!roomId?" rivyza-live-creator":""}`}>
    <style>{`
.rivyza-live-bottom-drawer.rivyza-v32-popover{padding:12px!important;gap:7px!important;max-height:48dvh;overflow-y:auto}
.rivyza-live-bottom-drawer>button{min-height:38px!important;padding:8px 12px!important;margin:0!important;font-size:13px!important;border-radius:12px!important}
.rivyza-live-bottom-drawer>strong{font-size:15px}.rivyza-live-slot-picker{margin:0!important;padding:5px!important;font-size:13px}
.rivyza-live-bottom-drawer .rivyza-live-power-icon{width:30px!important;height:30px!important;font-size:23px!important}
.rivyza-v313-overlay{position:fixed;inset:0;z-index:1000;background:#0008;display:flex;align-items:flex-end;justify-content:center}
.rivyza-v313-sheet{width:min(100%,600px);background:#25192f;color:#fff;border:1px solid #60446e;border-radius:20px 20px 0 0;padding-bottom:calc(14px + env(safe-area-inset-bottom))!important}
.rivyza-v313-handle{width:40px;height:4px;border-radius:4px;background:#88748e;margin:0 auto 10px}
.rivyza-v313-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}.rivyza-v313-avatar{font-size:26px}.rivyza-v313-person{display:flex;flex-direction:column;flex:1;min-width:0}.rivyza-v313-person strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rivyza-v313-person span{font-size:11px;color:#c8b5d3}.rivyza-v313-close{background:transparent;color:white;border:0;padding:10px}
.rivyza-v313-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.rivyza-v313-actions>button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;background:#382741;color:white;border:1px solid #5a4068;border-radius:12px}.rivyza-v313-glyph{font-size:19px}
.rivyza-v313-danger{display:flex;gap:8px;margin-top:10px}.rivyza-v313-danger button,.rivyza-v313-report button{flex:1;padding:10px;background:#452335;color:#ffb1bc;border:1px solid #7f4459;border-radius:10px;font-size:12px}.rivyza-v313-report{display:grid;gap:8px}.rivyza-v313-report select,.rivyza-v313-report textarea{display:block;width:100%;padding:8px;background:#35253f;color:white;border:1px solid #60446e;border-radius:8px}

/* v3.25: participant options must be fully visible and above LIVE controls. */
.rivyza-v313-overlay{z-index:2000!important;align-items:flex-end!important;padding:0!important}
.rivyza-v313-sheet{box-sizing:border-box!important;max-height:min(72dvh,620px)!important;width:100%!important;max-width:600px!important;overflow-y:auto!important;overscroll-behavior:contain!important;-webkit-overflow-scrolling:touch!important;padding:10px 12px calc(12px + env(safe-area-inset-bottom))!important;border-radius:17px 17px 0 0!important}
.rivyza-v313-head{gap:7px!important;margin-bottom:8px!important}
.rivyza-v313-avatar{font-size:21px!important}
.rivyza-v313-handle{margin-bottom:7px!important}
.rivyza-v313-actions{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:6px!important}
.rivyza-v313-actions>button{box-sizing:border-box!important;min-height:46px!important;padding:5px 3px!important;font-size:11px!important;line-height:1.15!important;gap:2px!important;overflow-wrap:anywhere!important}
.rivyza-v313-glyph{font-size:16px!important}
.rivyza-v313-danger{margin-top:6px!important}
@media(max-height:650px){.rivyza-v313-sheet{max-height:78dvh!important}.rivyza-v313-actions>button{min-height:40px!important}}

.rivyza-v313-sheet{overflow-y:auto}.rivyza-v313-actions{gap:7px!important}
.rivyza-live-avatar-fallback{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#21172b;font-size:32px}
.rivyza-live-avatar-fallback{container-type:size}
.rivyza-live-avatar-fallback>img,.rivyza-live-avatar-fallback>span{width:min(80px,76cqw,76cqh)!important;height:min(80px,76cqw,76cqh)!important;max-width:none!important;max-height:none!important;aspect-ratio:1/1;border-radius:50%;flex-shrink:0;object-fit:cover;align-items:center;justify-content:center}
.rivyza-live-avatar-fallback>span{display:flex;background:#483251}
.rivyza-live-avatar-fallback[data-voice]>img,.rivyza-live-avatar-fallback[data-voice]>span{outline:2px solid #35ed83;outline-offset:2px;box-shadow:0 0 9px #35ed8377;transition:outline-color .18s ease,box-shadow .18s ease}
.rivyza-live-avatar-fallback[data-voice="speaking"]>img,.rivyza-live-avatar-fallback[data-voice="speaking"]>span{outline-color:#ff304f;box-shadow:0 0 12px #ff304fcc,0 0 20px #ff304f55}
.rivyza-live-avatar-fallback>span[style*="display: none"]{display:none}


/* v3.31: Apply the mirror transform directly to the LiveKit video element (including Safari). */

.rivyza-v329-drawer-backdrop {position:fixed;inset:0;z-index:1100;background:transparent}
.rivyza-live-bottom-drawer.rivyza-v32-popover {z-index:1101!important}
/* v3.18: render the camera track without LiveKit's full-tile mute/placeholder layer. */
.rivyza-live-tile .rivyza-v318-video{
  display:block!important;
  width:100%!important;
  height:100%!important;
  position:absolute!important;
  inset:0!important;
  object-fit:cover!important;
  background:transparent!important;
}
/* v3.17: mute is an icon, never a video-blocking overlay. */
.rivyza-live-tile .lk-participant-metadata,.rivyza-live-tile .lk-participant-name,.rivyza-live-tile .lk-participant-media-control{display:none!important}
.rivyza-v317-mic-off{position:absolute;right:8px;top:8px;bottom:auto;left:auto;z-index:12;display:flex;align-items:center;justify-content:center;width:19px;height:19px;padding:0;margin:0;border:0;border-radius:0;background:transparent!important;box-shadow:none!important;color:#ff3546;pointer-events:none;line-height:0}
.rivyza-v317-mic-off svg{display:block;width:19px;height:19px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.75))}
.rivyza-v314-chat{position:fixed;bottom:calc(70px + env(safe-area-inset-bottom));left:12px;width:min(86vw,390px);z-index:35;pointer-events:auto;font-size:16px;line-height:1.3;font-weight:500;color:#fff;text-shadow:0 1px 3px #000;height:165px;max-height:24vh;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:thin;display:flex;flex-direction:column;mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.45) 18%,black 48%,black 100%);-webkit-mask-image:linear-gradient(to bottom,transparent 0%,rgba(0,0,0,.45) 18%,black 48%,black 100%)}
.rivyza-v314-chat::before{content:'';flex:1 0 0px;pointer-events:none}
.rivyza-v314-chat>*{flex-shrink:0}
.rivyza-v314-chat>div{background:#171021aa;border-radius:8px;margin:4px 0;padding:5px 8px;overflow-wrap:anywhere}.rivyza-v314-chat .rivyza-v322-event{color:#e5cfeb;font-style:italic;background:rgba(30,20,38,.6)}
/* v3.28: subtle join/leave activity in the existing chat, with local time. */
.rivyza-v314-chat .rivyza-v328-activity{display:flex;align-items:center;gap:6px;padding:5px 7px;border-radius:7px;font-size:13px;line-height:1.3;font-weight:500;font-style:normal;text-shadow:0 1px 2px #0009;background:rgba(19,19,25,.43);}
.rivyza-v328-enter{color:#89f0b7;}
.rivyza-v328-exit{color:#c5becb;}
.rivyza-v314-chat .rv-activity-avatar{width:28px!important;height:28px!important;min-width:28px!important;flex:0 0 28px!important;border-radius:50%!important;overflow:hidden!important;padding:0!important;pointer-events:auto!important}.rivyza-v328-symbol{font-size:16px;font-weight:800;flex:none;line-height:1;}
.rivyza-v328-activity-text{flex:1;min-width:0;overflow-wrap:anywhere;}
.rivyza-v328-time{flex:none;color:#c7bed0;font-size:11px;font-weight:500;white-space:nowrap;font-variant-numeric:tabular-nums;}
.rivyza-v323-earlier{display:block;margin:4px auto;padding:4px 8px;border:1px solid #705579;background:#241731;color:white;border-radius:12px;font-size:12px}
.rivyza-v323-chat-notice{position:fixed;bottom:calc(270px + env(safe-area-inset-bottom));left:12px;right:12px;background:#4d2539;color:white;font-size:11px;padding:6px;z-index:50;pointer-events:none;border-radius:8px}

.rivyza-v314-chat .rivyza-private-welcome{white-space:pre-line;background:rgba(96,44,105,.85);border-left:3px solid #ff58b8;color:#fff}
/* v3.24: compact LIVE chat and iOS keyboard overlay (no camera layout changes). */
.rivyza-live-stage{min-height:0}
.rivyza-live-studio.rz-live-keyboard{position:fixed!important;top:var(--rz-live-top,0px)!important;bottom:auto!important;height:var(--rz-live-height)!important;min-height:var(--rz-live-height)!important;max-height:var(--rz-live-height)!important;overflow:hidden!important}
.rz-live-keyboard .rivyza-v32-toolbar{bottom:calc(var(--rz-live-lift,0px) + 6px)!important}
.rz-live-keyboard .rz-live-note-panel{bottom:calc(var(--rz-live-lift,0px) + 76px)!important}

.rivyza-live-header-center{display:flex!important;flex-wrap:nowrap;align-items:center;justify-content:center;column-gap:5px;white-space:nowrap}
.rivyza-live-header-center{pointer-events:auto!important;position:relative;z-index:101!important}
.rivyza-v366-like-trigger{pointer-events:auto!important;user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
/* v3.69: Restore readable counter sizes without moving them from the header. */
.rivyza-live-top.rivyza-v32-header{position:relative!important;isolation:isolate}
.rivyza-live-top .rivyza-v368-counters{position:absolute!important;right:8px!important;top:50%!important;left:auto!important;bottom:auto!important;transform:translateY(-50%)!important;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-end!important;gap:5px!important;z-index:110!important;white-space:nowrap!important;width:auto!important;max-width:158px!important;pointer-events:auto!important}
.rivyza-live-top .rivyza-v368-counters button{position:static!important;inset:auto!important;transform:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:none!important;gap:4px!important;width:auto!important;min-width:0!important;max-width:none!important;height:32px!important;min-height:32px!important;margin:0!important;padding:2px 3px!important;border:0!important;border-radius:7px!important;background:transparent!important;color:#fff!important;font-size:13px!important;line-height:18px!important;font-weight:600!important;box-shadow:none!important;white-space:nowrap!important;vertical-align:middle!important}
.rivyza-live-top .rivyza-v368-counters svg{display:block!important;flex:none!important;width:17px!important;height:17px!important}
.rivyza-live-top .rivyza-v368-counters span{display:inline!important;position:static!important;font-size:13px!important;line-height:18px!important;white-space:nowrap!important}
.rivyza-live-top .rivyza-v368-counters .rivyza-v368-like-trigger{cursor:pointer!important}
.rivyza-live-top .rivyza-live-header-center{position:absolute!important;left:50%!important;top:50%!important;transform:translate(-50%,-50%)!important;margin:0!important;white-space:nowrap!important}
/* v3.70: Slightly larger centered RIVYZA LIVE title; preserve counters and camera layout. */
.rivyza-live-top .rivyza-live-header-center{font-size:clamp(20px,5.5vw,25px)!important;line-height:1.15!important;letter-spacing:-.35px!important}
.rivyza-live-top .rivyza-live-header-center span{font-size:.78em!important;line-height:1.2!important}
@media(max-width:390px){.rivyza-live-top .rivyza-live-header-center{font-size:20px!important}}
@media(max-width:390px){.rivyza-live-top .rivyza-v368-counters{right:5px!important;gap:3px!important}.rivyza-live-top .rivyza-v368-counters button{font-size:12px!important;padding:2px!important}.rivyza-live-top .rivyza-v368-counters span{font-size:12px!important}}
.rivyza-v344-like-counter{display:flex;flex-basis:auto;justify-content:center;align-items:center;gap:4px;font-size:10px;font-weight:600;line-height:13px;color:#f3d6ff;white-space:nowrap}
.rivyza-v344-like-zone{position:fixed;right:19px;bottom:calc(169px + env(safe-area-inset-bottom));width:58px;height:65px;box-sizing:border-box;z-index:90;touch-action:manipulation;user-select:none;-webkit-user-select:none;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rivyza-v344-like-hint{font-size:10px;line-height:12px;padding:5px 3px;color:#f4d9ff;background:#251b36e8;border:1px solid #ffffff66;border-radius:14px;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:58px;height:65px;box-sizing:border-box;white-space:nowrap}
.rivyza-v344-like-heart{font-size:14px;line-height:15px;display:block}
.rivyza-v344-floating{position:fixed;right:8px;bottom:calc(235px + env(safe-area-inset-bottom));width:130px;height:180px;z-index:95;pointer-events:none;overflow:visible}
.rivyza-v344-float-heart{position:absolute;bottom:0;width:24px;height:24px;animation:rivyza-v344-rise 1.4s ease-out forwards}
@keyframes rivyza-v344-rise{0%{opacity:1;transform:translateY(0) scale(.75) rotate(-10deg)}65%{opacity:.9}100%{opacity:0;transform:translateY(-160px) scale(1.35) rotate(18deg)}}
.rivyza-v32-toolbar{position:fixed!important;left:12px!important;right:12px!important;z-index:70!important}
.rivyza-v32-toolbar.rivyza-v32-typing{transform:none!important;transition:none!important;max-width:calc(100vw - 24px)!important}
.rivyza-v314-comment-form{min-height:50px}
.rivyza-v314-comment-form .rivyza-v32-comment{min-height:48px!important;height:48px!important;padding:10px 14px!important;font-size:16px!important;border-radius:24px!important}
.rivyza-v314-comment-form button[type=submit]{min-height:48px;min-width:35px;font-size:21px}
.rivyza-v314-comment-form{display:flex;min-width:0;flex:1;align-items:center}.rivyza-v314-comment-form input{width:100%!important;min-width:0}.rivyza-v314-comment-form button{border:0;background:transparent;color:white;padding:5px}
.rivyza-v314-request-status{position:fixed;bottom:calc(190px + env(safe-area-inset-bottom));left:12px;z-index:40;font-size:12px;background:#281c35;padding:7px;border-radius:10px}.rivyza-v314-request-status button{margin-left:8px}
.rivyza-live-hint{position:fixed;top:90px;left:12px;right:12px;z-index:60;background:#281c35;padding:8px;border-radius:10px;font-size:13px}.rivyza-live-hint button{margin-left:10px}
`}</style>
    <style>{`/* RIVYZA v3.55: error discreto; el error sigue visible y disponible en title. */
.rivyza-live-stage .rivyza-v355-toast {
  top: calc(75px + env(safe-area-inset-top)) !important;
  left: auto !important;
  right: 10px !important;
  width: max-content !important;
  max-width: min(220px, 55vw) !important;
  min-height: 0 !important;
  max-height: 48px !important;
  padding: 5px 7px 5px 9px !important;
  border-radius: 9px !important;
  background: rgba(20, 15, 30, .88) !important;
  border: 1px solid rgba(255,255,255,.14) !important;
  box-shadow: 0 2px 10px rgba(0,0,0,.20) !important;
  font-size: 11px !important;
  line-height: 1.25 !important;
  overflow: hidden !important;
  pointer-events: auto !important;
}
.rivyza-live-stage .rivyza-v355-toast span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rivyza-live-stage .rivyza-v355-toast button { padding: 0 2px !important; font-size: 14px !important; }

.rivyza-live-stage .rivyza-live-grid .rivyza-live-tile video.rivyza-ar-full-frame {object-fit:cover!important;object-position:center!important;background:#000;}
.rivyza-live-stage:not(:has(.rivyza-live-grid:not(.rivyza-v356-bg-neon))) {background:#05051b url("/rivyza-live-bg.webp") center / cover no-repeat!important;animation:none!important;transition:none!important;}
/* Neon controls: paint only; preserve existing layout and hit targets. */
.rivyza-live-stage .rivyza-v32-toolbar{background:linear-gradient(135deg,#17132bee,#0b0b1bee)!important;box-shadow:inset 0 0 0 1px #7562b8,0 0 10px #6a38df44!important;border-radius:32px!important}
.rivyza-live-stage .rivyza-v32-toolbar .rivyza-v32-icon{background:radial-gradient(ellipse at top,#48305e,#151126 75%)!important;color:#fff!important;border-radius:50%!important;box-shadow:inset 0 0 0 1px #a48af0,inset 0 0 8px #7951e766,0 0 5px #7951e744!important;display:inline-flex;align-items:center;justify-content:center}
.rivyza-live-stage .rivyza-v32-toolbar .rivyza-v32-icon svg{width:22px;height:22px;flex-shrink:0}
.rivyza-live-stage .rivyza-v32-toolbar .rivyza-neon-camera.is-on{color:#ff385c!important;background:radial-gradient(ellipse at top,#652037,#180b19 75%)!important;box-shadow:inset 0 0 0 1px #ff426c,0 0 9px #ff235b88!important}
.rivyza-live-stage .rivyza-v32-toolbar .rivyza-v32-requests.has-pending{box-shadow:inset 0 0 0 1px #ff426c,0 0 8px #ff235b88!important}
.rivyza-live-stage .rivyza-v314-comment-form .rivyza-v32-comment{background:linear-gradient(135deg,#25213c,#15132a)!important;box-shadow:inset 0 0 0 1px #8d70c4!important;color:#fff!important}
.rivyza-live-stage .rivyza-v314-comment-form button[type=submit]{color:#fff!important;background:radial-gradient(circle at 30% 20%,#ff50c5,#9b096c)!important;border-radius:50%!important;box-shadow:inset 0 0 0 1px #f578d7!important;display:grid;place-items:center}
/* Neon spacing: one row, circular controls, integrated send button. */
.rivyza-live-stage .rivyza-v32-toolbar{--rz-control:clamp(32px,10vw,44px);--rz-gap:clamp(5px,1.8vw,9px);display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:var(--rz-gap)!important;padding:5px 7px!important;box-sizing:border-box!important;width:auto!important}
.rivyza-live-stage .rivyza-v32-toolbar > .rivyza-v32-icon{flex:0 0 var(--rz-control)!important;width:var(--rz-control)!important;height:var(--rz-control)!important;min-width:var(--rz-control)!important;min-height:var(--rz-control)!important;max-width:var(--rz-control)!important;max-height:var(--rz-control)!important;aspect-ratio:1!important;padding:0!important;margin:0!important;box-sizing:border-box!important}
.rivyza-live-stage .rivyza-v32-toolbar > .rivyza-v314-comment-form{position:relative!important;flex:1 1 0!important;min-width:0!important;min-height:0!important;gap:0!important;margin:0!important;padding:0!important}
.rivyza-live-stage .rivyza-v314-comment-form .rivyza-v32-comment{box-sizing:border-box!important;width:100%!important;min-width:0!important;padding:8px calc(var(--rz-control) + 3px) 8px 9px!important;font-size:16px!important;margin:0!important;text-overflow:ellipsis}
.rivyza-live-stage .rivyza-v314-comment-form button[type=submit]{position:absolute!important;right:4px!important;top:50%!important;transform:translateY(-50%)!important;width:calc(var(--rz-control) - 6px)!important;height:calc(var(--rz-control) - 6px)!important;min-width:0!important;min-height:0!important;padding:0!important;margin:0!important;box-sizing:border-box!important;aspect-ratio:1!important}
.rivyza-live-stage .rivyza-v314-comment-form button[type=submit] svg{width:18px;height:18px}
@media(max-width:350px){.rivyza-live-stage .rivyza-v32-toolbar{--rz-control:30px;--rz-gap:4px;padding:4px!important}}
/* Neon 2.1: compact idle composer, evenly distributed controls. */
.rivyza-live-stage .rivyza-v32-toolbar:not(.rivyza-v32-typing){--rz-control:clamp(32px,10vw,44px);--rz-gap:clamp(6px,2vw,12px);justify-content:space-between!important;gap:var(--rz-gap)!important}
.rivyza-live-stage .rivyza-v32-toolbar:not(.rivyza-v32-typing) > .rivyza-v314-comment-form{flex:0 1 34%!important;max-width:34%!important;min-width:0!important}
.rivyza-live-stage .rivyza-v32-toolbar:not(.rivyza-v32-typing) .rivyza-v32-comment{height:var(--rz-control)!important;min-height:var(--rz-control)!important;font-size:16px!important}
.rivyza-live-stage .rivyza-v32-toolbar > .rivyza-v32-icon{border-radius:50%!important;line-height:1!important;align-self:center!important}
.rivyza-live-stage .rivyza-v32-toolbar.rivyza-v32-typing > .rivyza-v314-comment-form{flex:1 1 100%!important;max-width:none!important}
@media(max-width:350px){.rivyza-live-stage .rivyza-v32-toolbar:not(.rivyza-v32-typing){--rz-control:30px;--rz-gap:5px}}

/* Neon 2.2: lock physical and logical dimensions against global button styles. */
.rivyza-live-stage .rivyza-live-bottom-bar.rivyza-v32-toolbar.rivyza-v32-toolbar.rivyza-v32-toolbar > button.rivyza-v32-icon,
.rivyza-live-stage .rivyza-live-bottom-bar.rivyza-v32-toolbar.rivyza-v32-toolbar.rivyza-v32-toolbar > form.rivyza-v314-comment-form > button[type="submit"] {
  --rz-circle: var(--rz-control, 36px);
  width:var(--rz-circle)!important;height:var(--rz-circle)!important;
  min-width:var(--rz-circle)!important;max-width:var(--rz-circle)!important;
  min-height:var(--rz-circle)!important;max-height:var(--rz-circle)!important;
  inline-size:var(--rz-circle)!important;block-size:var(--rz-circle)!important;
  min-inline-size:var(--rz-circle)!important;max-inline-size:var(--rz-circle)!important;
  min-block-size:var(--rz-circle)!important;max-block-size:var(--rz-circle)!important;
  flex:0 0 var(--rz-circle)!important;aspect-ratio:1 / 1!important;
  box-sizing:border-box!important;padding:0!important;margin:0!important;
  border-radius:50%!important;appearance:none!important;-webkit-appearance:none!important;
  display:flex!important;align-items:center!important;justify-content:center!important;
  line-height:1!important;align-self:center!important;
}
.rivyza-live-stage .rivyza-live-bottom-bar.rivyza-v32-toolbar.rivyza-v32-toolbar.rivyza-v32-toolbar > button.rivyza-v32-icon {transform:none!important;}
.rivyza-live-stage .rivyza-live-bottom-bar.rivyza-v32-toolbar.rivyza-v32-toolbar.rivyza-v32-toolbar > form.rivyza-v314-comment-form > button[type="submit"] {
  --rz-circle:calc(var(--rz-control, 36px) - 8px);
  transform:translateY(-50%)!important;right:4px!important;top:50%!important;
}
.rivyza-live-stage .rivyza-live-bottom-bar.rivyza-v32-toolbar.rivyza-v32-toolbar.rivyza-v32-toolbar > form.rivyza-v314-comment-form > input.rivyza-v32-comment {
  height:var(--rz-control,36px)!important;min-height:var(--rz-control,36px)!important;max-height:var(--rz-control,36px)!important;
}

.rivyza-live-stage .rivyza-v344-like-hint{background:radial-gradient(ellipse at top,#50204f,#171126 80%)!important;box-shadow:inset 0 0 0 1px #d58bf0,0 0 9px #b82dce55!important}
.rivyza-live-stage .rivyza-v344-like-heart{color:#ff4baf;filter:drop-shadow(0 0 4px #ff249e)}
`}</style>
    <style>{`/* Solo LIVE immersive presentation; keep header, keyboard and other layouts intact. */
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-solo .rivyza-live-camera-name{position:absolute!important;top:8px!important;bottom:auto!important;left:8px!important;right:auto!important;max-width:65%!important;width:max-content!important;z-index:13!important;font-size:13px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;padding:4px 7px!important;border-radius:7px!important;background:rgba(0,0,0,.48)!important;}
.rivyza-live-stage:has(.rivyza-live-grid.rivyza-live-solo){padding:0!important;gap:0!important;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-solo{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;}
.rivyza-live-stage .rivyza-live-grid.rivyza-live-grid-square.rivyza-live-solo > .rivyza-live-tile.rivyza-live-square:first-child{border:0!important;border-radius:0!important;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-v314-chat{height:clamp(165px,29dvh,260px)!important;max-height:34dvh!important;width:min(80vw,390px)!important;background:transparent!important;scrollbar-width:none;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-v314-chat > div:not(.rivyza-private-welcome){background:transparent!important;box-shadow:none!important;border:0!important;text-shadow:0 1px 4px #000,0 0 7px #0009!important;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-live-bottom-bar.rivyza-v32-toolbar{background:transparent!important;box-shadow:none!important;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-v32-toolbar .rivyza-v32-icon{background:rgba(15,12,22,.48)!important;box-shadow:none!important;}
.rivyza-live-stage:has(.rivyza-live-solo) .rivyza-v314-comment-form .rivyza-v32-comment{background:rgba(15,12,22,.52)!important;box-shadow:none!important;}
`}</style>
    <style>{`.rivyza-live-top.rivyza-v32-header > button.rivyza-modern-leave{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;width:max-content!important;max-width:34vw!important;min-height:30px!important;padding:5px 8px!important;border:1px solid #8a9ac9!important;border-radius:24px!important;background:linear-gradient(145deg,#303b60,#14182e 75%)!important;color:#fff!important;font-size:clamp(9px,2.7vw,12px)!important;font-weight:700!important;white-space:nowrap!important;box-shadow:inset 0 1px 2px #ffffff35,0 0 8px #527dff45!important;line-height:1.1!important;}.rivyza-modern-leave svg{flex-shrink:0}.rivyza-modern-leave:active{filter:brightness(1.25)}`}</style>
    <header className="rivyza-live-top rivyza-v32-header"><button type="button" onClick={roomId && session?.host ? () => setConfirmStop(true) : roomId ? leave : onExit} className={roomId && !session?.host ? "rivyza-modern-leave" : undefined} style={roomId && session?.host ? {color:'#ff7474',fontSize:11,fontWeight:700,padding:'4px 3px',whiteSpace:'nowrap'} : undefined}>{roomId && session?.host ? `⏻ ${uiCopy(lang,translations.es,translations.en).end}` : roomId ? <><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M14 8l4 4-4 4M7 12h11"/></svg><span>{uiCopy(lang,translations.es,translations.en).leaveLive}</span></> : (uiText(lang,"← Volver","← Back"))}</button><strong className="rivyza-live-header-center">RIVYZA <span>LIVE</span>{roomId&&<button type="button" aria-label={uiText(lang,"Corona RIVYZA","RIVYZA Crown")} onClick={()=>setCrownOpen(true)} style={{position:'absolute',left:'calc(100% + 3px)',top:'50%',transform:'translateY(-50%)',width:30,height:30,padding:2,border:0,background:'transparent',color:'#d68aff',display:'grid',placeItems:'center'}}><svg viewBox="0 0 48 48" width="26" height="26" style={{filter:'drop-shadow(0 0 4px #a449ff)'}}><path d="M5 13 L15 23 L24 5 L33 23 L43 13 L37 36 H11 Z" fill="#843cff" stroke="#ff9bea" strokeWidth="2" strokeLinejoin="round"/><path d="M12 41 H36" stroke="#39bfff" strokeWidth="3" strokeLinecap="round"/></svg></button>}</strong></header>
    {roomId&&crownOpen&&createPortal(<div onClick={()=>setCrownOpen(false)} style={{position:'fixed',inset:0,zIndex:2147482000,background:'#080414aa',display:'flex',alignItems:'flex-end',justifyContent:'center'}}><section role="dialog" aria-modal="true" aria-label={uiText(lang,"Corona RIVYZA","RIVYZA Crown")} onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:520,boxSizing:'border-box',padding:'18px 14px calc(20px + env(safe-area-inset-bottom))',borderRadius:'24px 24px 0 0',background:'linear-gradient(145deg,#21133e,#0b1028)',border:'1px solid #8749e7',color:'#fff'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}><strong style={{fontSize:20}}>{uiText(lang,"Corona RIVYZA","RIVYZA Crown")}</strong><button type="button" onClick={()=>setCrownOpen(false)} aria-label={uiText(lang,"Cerrar","Close")} style={{background:'transparent',border:0,color:'#fff',fontSize:25}}>×</button></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>{[1,30,100].map((price,i)=><button type="button" onClick={async()=>{try{await api('laser_crown',{roomId,value:price});setCrownOpen(false);}catch(e){window.alert(e.message);}}} key={price} style={{color:'#fff',border:'1px solid #a64aff88',borderRadius:16,background:'#120b2b',padding:'12px 4px',textAlign:'center'}}><svg viewBox="0 0 100 90" width="100%" style={{maxWidth:90,filter:'drop-shadow(0 0 6px #a449ff)'}}><defs><linearGradient id={'rv-crown-tier-'+i} x1="0" y1="1" x2="1" y2="0"><stop stopColor={['#503aff','#006bff','#7b21ff'][i]}/><stop offset=".55" stopColor={['#b04cff','#a347ff','#ff24bf'][i]}/><stop offset="1" stopColor="#ffb9ff"/></linearGradient></defs><path d="M8 24 L29 40 L50 8 L71 40 L92 24 L81 70 H19 Z" fill={'url(#rv-crown-tier-'+i+')'} stroke="#efcaff" strokeWidth="2" strokeLinejoin="round"/><path d="M20 78 H80" stroke="#f4baff" strokeWidth="5" strokeLinecap="round"/><text x="50" y="59" fill="white" fontSize="25" fontWeight="900" textAnchor="middle">R</text></svg><div style={{fontSize:12,fontWeight:700}}>{[uiText(lang,'Básico','Basic'),uiText(lang,'Especial','Special'),uiText(lang,'Super VIP','Super VIP')][i]}</div><div style={{fontSize:23,fontWeight:900,color:'#e2a4ff'}}>{price}</div><small>{uiText(lang,"Monedas","Coins")}</small></button>)}</div><p style={{textAlign:'center',fontSize:12,color:'#d4bde9',marginBottom:0}}>{uiText(lang,"Prueba · Laser Studio · Sin cargos","Test · Laser Studio · No charges")}</p></section></div>,document.body)}
    {error && <div className="rivyza-v32-toast rivyza-v355-toast" role="status" title={error}><span>{/^load failed$/i.test(error.trim()) ? (uiText(lang,"No se pudo cargar","Could not load")) : error}</span><button type="button" onClick={() => setError('')} aria-label={uiText(lang,"Cerrar aviso","Dismiss notice")}>✕</button></div>}
    {!roomId ? <LiveCreatorShell busy={busy||audioModeBusy} onStart={start} startLabel={busy ? (uiText(lang,"Conectando…","Connecting…")) : djOnly?(uiText(lang,"🔴 Iniciar mi DJ LIVE","🔴 Start my DJ LIVE")):(uiText(lang,"🔴 Iniciar mi LIVE","🔴 Start my LIVE"))}>
      <div style={{padding:'14px',margin:'8px 0 14px',background:'#21172b',borderRadius:14,color:'#fff'}}>
        <label htmlFor="rivyza-welcome-text" style={{display:'block',fontWeight:700,marginBottom:8}}>💗 {uiText(lang,"Mensaje de bienvenida privado","Private welcome message")}</label>
        <textarea id="rivyza-welcome-text" value={welcomeMessage} maxLength={250} rows={3} onChange={e=>saveWelcome(e.target.value,welcomeEnabled)} placeholder={(uiText(lang,"Bienvenido a mi LIVE. Gracias por estar aquí. Disfruta de la música. 🎶","Welcome to my LIVE. Thanks for being here. Enjoy the music. 🎶"))} style={{width:'100%',boxSizing:'border-box',padding:10,borderRadius:9,background:'#120e18',color:'white',border:'1px solid #73557c',fontSize:16}} />
        <label style={{display:'flex',alignItems:'center',gap:8,marginTop:9,fontSize:13}}><input type="checkbox" checked={welcomeEnabled} onChange={e=>saveWelcome(welcomeMessage,e.target.checked)}/> {uiText(lang,"Activar bienvenida privada para cada espectador","Enable private welcome for each viewer")}</label>
        <small style={{display:'block',opacity:.75,marginTop:6}}>{uiText(lang,"Se agregará automáticamente el nombre del espectador al final. Solo él verá el mensaje en su chat.","The viewer's name will be added automatically at the end. Only that viewer will see the message in chat.")}</small>
      </div>
      {djOnly?<div style={{border:'1px solid #a076da',background:'linear-gradient(130deg,#3d2f81,#60265b)',borderRadius:14,padding:14,margin:'12px 0',color:'#fff',textAlign:'center'}}><strong style={{display:'block',fontSize:19}}>🎧 DJ LIVE</strong><small style={{display:'block',marginTop:6,color:'#e5d9f5'}}>{uiText(lang,"Esta transmisión aparecerá en DJ LIVE.","This stream will appear in DJ LIVE.")}</small></div>:<fieldset style={{border:'1px solid #5b4274',borderRadius:14,padding:12,margin:'12px 0',color:'#fff',minWidth:0}}><legend style={{fontWeight:800,padding:'0 8px'}}>{uiText(lang,"Categoría del LIVE","LIVE category")}</legend>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
          {[['normal','🎥',uiText(lang,"LIVE normal","Normal LIVE")],['dj','🎧',uiText(lang,"Transmitir como DJ","Stream as DJ")]].map(([value,icon,label])=><button key={value} type="button" aria-pressed={liveCategory===value} disabled={busy} onClick={()=>setLiveCategory(value)} style={{display:'grid',gap:7,justifyItems:'center',padding:'12px 6px',borderRadius:12,fontWeight:700,fontSize:13,color:'#fff',border:liveCategory===value?'2px solid #80e9f8':'1px solid #644f83',background:liveCategory===value?'linear-gradient(130deg,#3d2f81,#8d2459)':'#241a34'}}><span style={{fontSize:24}}>{icon}</span>{label}</button>)}
        </div><small style={{display:'block',marginTop:8,color:'#d2c3e7'}}>{uiText(lang,"Elige DJ para aparecer en DJ LIVE. Los LIVE activos se destacan según su Tap Tap.","Choose DJ to appear in DJ LIVE. All active streams may be featured by Tap Tap.")}</small>
      </fieldset>}
      <DirectAudioLobbyChoice visible={ownerMusicEligible} selected={directRequested} busy={busy||audioModeBusy} onChange={changeDirectAudio} lang={lang}/>
    </LiveCreatorShell> : <section className="rivyza-live-stage" dir="ltr">
      {session ? <LiveKitRoom key={`${roomId}-${session.joinEpoch||0}-${connectionKey}-${directMode||"normal"}`} token={session.token} serverUrl={session.serverUrl}
        onConnected={()=>{if(session.host)void announceLiveStart(roomId);}}
        onDisconnected={async reason => {
          if (stoppingForRewards.current || reason === DisconnectReason.CLIENT_INITIATED) return;
          if (reason === DisconnectReason.PARTICIPANT_REMOVED || reason === DisconnectReason.ROOM_DELETED) {
            exitToHome(); return;
          }
          if (session.host) {
            if(directAudio){saveProfileDiagnostic({issueSource:'transport-disconnect'});void changeDirectAudio(false,uiText(lang,"Se perdió la conexión. La prueba directa se desactivó por seguridad.","Connection lost. The direct test was disabled for safety."),'disconnect');return;}
            setError((uiText(lang,"Se perdió la conexión. Tienes 3 minutos para volver a entrar.","Connection lost. You have 3 minutes to rejoin."))); return; }
          if (reason === DisconnectReason.DUPLICATE_IDENTITY) { exitToHome(); return; }
          try {
            const status = await api(null, {mode:'status',room:roomId}, 'GET');
            if (status.live === false) { exitToHome(); return; }
            await refreshSession(roomId); setConnectionKey(x=>x+1);
          } catch(e) { setError(e.message); setSession(null); }
        }} connect={true} options={directMode==='conversation'?LIVE_CONVERSATION_AUDIO_ROOM_OPTIONS:directAudio?LIVE_DIRECT_AUDIO_ROOM_OPTIONS:LIVE_AUDIO_ROOM_OPTIONS} audio={session.publish ? (directAudio?directCaptureOptions(directMode):LIVE_AUDIO_CAPTURE) : false} video={session.publish && session.host} onMediaDeviceFailure={(failure,kind)=>{if(directAudio)saveProfileDiagnostic(classifyMusicDeviceFailure(kind,failure));}} onError={e => {if(directAudio)saveProfileDiagnostic({issueSource:'room-or-publish'});setError(e.message);}}>
        <CameraGrid musicPilot={session.musicPilot===true&&session.host===true&&session.publish===true} directAudio={directAudio} directMode={directMode} audioModeBusy={audioModeBusy} onChangeDirectAudio={changeDirectAudio} lastAudioTrial={lastAudioTrial} onDirectDiagnostic={saveProfileDiagnostic} onClearAudioTrial={clearAudioTrial} confirmStop={confirmStop} setConfirmStop={setConfirmStop} publish={session.publish} isHost={session.host} hostId={session.hostId} isModerator={session.moderator} moderatorIds={session.moderatorIds} onModerate={action} onStop={stopLive} onLeaveCamera={leaveCamera} onLeaveLive={leave} onError={setError} onViewProfile={onViewProfile} blockedUsers={blockedUsers} onUnblock={unblock} onRefreshBlocked={refreshBlocked} onRequest={()=>action("request")} requests={requests} requestsOpen={requestsOpen} setRequestsOpen={setRequestsOpen} onRequestDecision={(kind, guestId) => action(kind, {guestId})} requestNames={requestNames} requestStatus={requestStatus} supabase={supabase} onCancelRequest={()=>action('cancel_request')} lang={lang} user={user} liveRoomId={roomId} welcomeVisit={welcomeVisit} privateVisitId={privateVisitId} welcomeMessage={session.host && welcomeEnabled ? welcomeMessage : ""} />
      </LiveKitRoom> : <p>{uiText(lang,"Conectando cámaras…","Connecting cameras…")}</p>}

    </section>}
  </main>;
}
