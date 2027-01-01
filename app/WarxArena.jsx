"use client";
import {useEffect,useRef,useState} from 'react';
import {Room,RoomEvent,Track} from 'livekit-client';
import {uiText} from './rivyzaLocale.mjs';
import {activeWarxBoost,warxTeamSlots} from './warxRoster.mjs';
const CSS="\n.warx-pro{box-sizing:border-box;color:#f8f7ff;font-family:inherit}\n.warx-pro-arena-shell{position:relative;width:100%;max-width:600px;margin:0 auto;padding:47px 8px 3px;box-sizing:border-box}\n.warx-pro-scoreboard{border:1px solid #765a995f;background:linear-gradient(140deg,#271328,#111326 50%,#15233d);border-radius:16px;padding:10px 11px 9px;box-shadow:0 8px 24px #0005}\n.warx-pro-scorehead{display:flex;align-items:center;justify-content:space-between;gap:5px}\n.warx-pro-brand{font-weight:900;font-size:12px;letter-spacing:.1em}.warx-pro-brand span{color:#c596ff;font-size:10px;letter-spacing:.16em}.warx-pro-lockup{font-size:17px;letter-spacing:.16em}\n.warx-pro-clock{font-variant-numeric:tabular-nums;letter-spacing:.04em;font-size:19px;font-weight:900;border:1px solid #ffffff30;border-radius:12px;background:#090b19;padding:5px 12px;min-width:82px;text-align:center}\n.warx-pro-format{font-size:10px;letter-spacing:.03em;color:#cdc3de;text-align:right;white-space:nowrap}\n.warx-pro-points{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;align-items:center}\n.warx-pro-points>div:last-child{text-align:right}.warx-pro-team-label{font-size:10px;font-weight:800;letter-spacing:.07em}\n.warx-pro-team-red{color:#ff89aa}.warx-pro-team-blue{color:#80c8ff}\n.warx-pro-number{font-weight:900;font-size:clamp(20px,6.8vw,28px);line-height:1.05;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}\n.warx-pro-meter{position:relative;display:flex;height:9px;border-radius:8px;background:#242b4b;margin-top:9px}\n.warx-pro-meter .r{background:linear-gradient(90deg,#fa345f,#fb5fa8);border-radius:8px 0 0 8px;box-shadow:0 0 13px #f7276570;transition:width .4s ease}.warx-pro-meter .b{flex:1;background:linear-gradient(90deg,#1f82f0,#63c9ff);border-radius:0 8px 8px 0;box-shadow:0 0 13px #208fee60}\n.warx-pro-vs{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#111423;border:1px solid #ffffff50;border-radius:8px;padding:4px 6px;font-size:9px;font-weight:900;letter-spacing:.04em}\n.warx-pro-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:9px;width:100%;position:relative}\n.warx-pro-side{min-width:0;border:1px solid var(--edge);border-radius:14px;background:linear-gradient(180deg,var(--wash),#100c17);padding:5px;box-shadow:0 0 16px var(--glow);display:flex;flex-direction:column;gap:5px}\n.warx-pro-side.red{--edge:#ed598b;--glow:#f43e7424;--wash:#3a1831;--accent:#ff6b9a}.warx-pro-side.blue{--edge:#4b9fff;--glow:#3a87ff22;--wash:#122c4e;--accent:#62b8ff}\n.warx-pro-side-title{font-size:10px;letter-spacing:.06em;font-weight:800;color:var(--accent);display:flex;justify-content:space-between;align-items:center;padding:2px;gap:3px}\n.warx-pro-side-title span:last-child{font-size:9px;color:#d8ccdf;letter-spacing:0;white-space:nowrap}\n.warx-pro-camera{position:relative;border:1px solid #ffffff20;overflow:hidden;min-width:0;border-radius:9px;background:linear-gradient(145deg,var(--wash),#151525);aspect-ratio:3/4;max-height:clamp(125px,27dvh,225px);display:flex;align-items:center;justify-content:center;isolation:isolate;box-sizing:border-box}\n.warx-pro-camera:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 60%,#090610c4 100%);z-index:1;pointer-events:none}\n.warx-pro-camera>video,.warx-pro-camera .warx-pro-camera-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}\n.warx-pro-camera .warx-pro-avatar{width:58%;max-height:70%;aspect-ratio:1;border-radius:50%;object-fit:cover;position:absolute;filter:drop-shadow(0 7px 18px #0005)}\n.warx-pro-person{width:59%;max-height:65%;color:#c2b5d4;opacity:.8;filter:drop-shadow(0 7px 18px #0005)}\n.warx-pro-camera .warx-pro-cam-status{position:absolute;top:7px;right:7px;display:flex;align-items:center;gap:3px;background:#090a15a6;color:#def0dd;padding:3px 4px;border-radius:7px;font-size:8px;font-weight:700;z-index:2;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n.warx-pro-cam-status i{height:5px;width:5px;border-radius:50%;background:#42e08a;flex-shrink:0}.warx-pro-cam-status.off i{background:#aa9cae}\n.warx-pro-caption{position:absolute;left:6px;bottom:6px;text-shadow:0 1px 4px #000;z-index:2;max-width:calc(100% - 12px)}\n.warx-pro-role{display:block;font-size:8px;letter-spacing:.04em;font-weight:900;color:#fce3a0}.warx-pro-who{display:block;color:#fff;font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.warx-pro-guest-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.warx-pro-guest-row.one{grid-template-columns:1fr}\n.warx-pro-guest-row .warx-pro-camera{aspect-ratio:auto;height:clamp(68px,12.5dvh,104px);max-height:none}\n.warx-pro-guest-row .warx-pro-person{width:65%;max-height:62%}.warx-pro-guest-row .warx-pro-role{font-size:7px;color:#e8e3f0}\n.warx-pro-guest-row .warx-pro-who{font-size:9px}.warx-pro-guest-row .warx-pro-cam-status{top:4px;right:4px;font-size:7px}\n.warx-pro-guest-row .warx-pro-caption{left:4px;bottom:4px;max-width:calc(100% - 8px)}\n.warx-pro-camera.empty{border-style:dashed;background:#171524;color:#a698b5;text-align:center;font-size:11px}\n.warx-pro-mute{position:absolute;z-index:3;top:6px;left:6px;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;border:1px solid #ffffff38;background:#0e1123b8;color:#fff;font-size:13px;padding:0}.warx-pro-mute.muted{background:#b72458}\n.warx-pro-support{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:8px}.warx-pro-support-side{display:flex;align-items:center;justify-content:space-between;border:1px solid #ffffff14;border-radius:10px;background:#171524;padding:7px 6px;gap:3px;font-size:9px;color:#c2b9cf;min-width:0}.warx-pro-support-side strong{white-space:nowrap;color:#f5df9d}.warx-pro-support-side .donors{display:flex;gap:2px;flex-shrink:0}\n.warx-pro-support-side .donors span,.warx-pro-support-side .donors img{width:20px;height:20px;border:1.5px solid #f5df9d;border-radius:50%;background:linear-gradient(145deg,#583954,#272a43);object-fit:cover;display:grid;place-items:center;font-size:9px;font-weight:bold}\n.warx-pro-boost{margin-top:7px;border:1px solid #ffc95c;background:linear-gradient(90deg,#583121,#302d24,#583121);border-radius:13px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;box-shadow:0 0 16px #ffba3c50;font-size:11px;font-weight:800;color:#ffe7a3;letter-spacing:.05em;animation:warxProGlow .8s ease-in-out infinite alternate}\n.warx-pro-boost.triple{border-color:#e2a7ff;background:linear-gradient(90deg,#442656,#30223e,#442656);color:#f6d9ff;box-shadow:0 0 18px #b05aff60}.warx-pro-boost b{font-size:19px}.warx-pro-boost .count{font-size:17px;font-variant-numeric:tabular-nums;color:#fff3c9}.warx-pro-boost small{font-size:9px;color:#f5dca9;display:block;letter-spacing:0}\n@keyframes warxProGlow{from{filter:brightness(1)}to{filter:brightness(1.18)}}@media(prefers-reduced-motion:reduce){.warx-pro-boost{animation:none!important}.warx-pro-meter .r{transition:none!important}}\n.warx-pro-controls{display:flex;justify-content:center;align-items:center;gap:7px;margin-top:6px;flex-wrap:wrap}.warx-pro-ctl,.warx-pro-primary{border:1px solid #ffffff35;border-radius:12px;padding:8px 12px;font-weight:800;color:white;background:#241c36;cursor:pointer;font-size:11px}.warx-pro-primary{background:linear-gradient(100deg,#ad20e9,#5a24bf,#1689e5);border-color:#e69aff}.warx-pro-primary:disabled,.warx-pro-ctl:disabled{opacity:.48;cursor:not-allowed}.warx-pro-result{font-size:12px;color:#ffe6a0;font-weight:900;text-align:center;margin-top:7px}\n.warx-pro-overlay{position:fixed;inset:0;z-index:2147483000;background:#05030bd9;display:grid;place-items:center;padding:12px}\n.warx-pro-dialog{position:relative;background:linear-gradient(150deg,#21112f,#0c1025 65%,#29103c);color:#fff;padding:16px;border-radius:22px;width:min(100%,460px);max-height:82dvh;overflow:auto;box-sizing:border-box;border:1px solid #c45bff;box-shadow:0 0 30px #a42bff66;text-align:left}\n.warx-pro-modalhead{text-align:center;padding:6px 0 12px}.warx-pro-modalhead h2{font-size:23px;letter-spacing:.08em;margin:0 0 5px}.warx-pro-modalhead p{font-size:12px;color:#ccb8dd;margin:0}\n.warx-pro-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:10px}.warx-pro-mode{border:1px solid #664777;border-radius:12px;padding:11px 4px;font-weight:800;color:white;background:#211a35;font-size:13px}.warx-pro-mode[aria-pressed=true]{border-color:#edaaff;background:linear-gradient(140deg,#7422c4,#321052)}\n.warx-pro-picker-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.warx-pro-picker-side{min-width:0;border:1px solid #ed598b;border-radius:14px;background:#37172a;padding:9px;overflow:hidden}.warx-pro-picker-side.blue{border-color:#4b9fff;background:#142c48}.warx-pro-picker-side h3{font-size:12px;margin:0 0 8px;color:#ffa5c0;letter-spacing:.04em}.warx-pro-picker-side.blue h3{color:#9bc9ff}\n.warx-pro-pick{display:flex;align-items:center;width:100%;gap:6px;padding:7px 6px;margin-top:5px;border:1px solid #ffffff26;background:#ffffff09;color:#fff;border-radius:9px;text-align:left;min-width:0}.warx-pro-pick[aria-pressed=true]{border-color:#e9b2ff;background:#7143a3}.warx-pro-pick:disabled{opacity:.48}.warx-pro-pick img,.warx-pro-pick-initial{width:25px;height:25px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:#281a40;font-weight:800;flex-shrink:0}.warx-pro-pick-name{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;flex:1}.warx-pro-picker-note{font-size:11px;color:#ddcde7;line-height:1.4;margin:9px 0}.warx-pro-close{position:absolute;top:10px;right:10px;width:32px;height:32px;border-radius:50%;border:1px solid #a65ce0;background:#151021;color:white;font-size:18px}\n.warx-pro-dialog>.warx-pro-primary{display:block;width:100%;font-size:13px;padding:12px;margin-top:9px}.warx-pro-pending{position:absolute;top:44px;left:5%;width:90%;z-index:1051;background:#1c1630ee;border:1px solid #ae6aff;border-radius:13px;text-align:center;color:#fff;padding:9px;font-size:12px}\n@media(max-height:720px){.warx-pro-arena-shell{padding-top:42px}.warx-pro-camera{max-height:clamp(110px,24dvh,200px)}.warx-pro-guest-row .warx-pro-camera{height:clamp(58px,12dvh,90px);max-height:none}.warx-pro-scoreboard{padding:7px 8px}.warx-pro-points{margin-top:6px}.warx-pro-clock{font-size:17px}.warx-pro-number{font-size:22px}}\n";
const Styles=()=> <style>{CSS}</style>;
const teamName=(lang,i)=>i?uiText(lang,'Equipo azul','Blue team'):uiText(lang,'Equipo rojo','Red team');
const fmt=n=>String(Math.max(0,Number(n)||0).toLocaleString('en-US'));
const clockFormat=seconds=>String(Math.floor(Math.max(0,seconds)/60)).padStart(2,'0')+':'+String(Math.max(0,seconds)%60).padStart(2,'0');
const Person=()=> <svg className="warx-pro-person" viewBox="0 0 100 100" fill="currentColor" aria-hidden="true"><circle cx="50" cy="29" r="20"/><path d="M13 90c0-23 16-38 37-38s37 15 37 38v2H13z"/></svg>;
function Scoreboard({warx,serverNow,lang}){
 const scores=warx.scores||[0,0],total=Number(scores[0]||0)+Number(scores[1]||0),red=total?100*Number(scores[0]||0)/total:50;
 const time=warx.phase==='ready'?'05:00':warx.phase==='countdown'?(Math.max(0,Math.ceil((warx.startAt-serverNow)/1000)-1)||'GO!'):warx.phase==='done'?'00:00':clockFormat(Math.max(0,Math.ceil((warx.end-serverNow)/1000)));
 const boost=activeWarxBoost(warx,serverNow);
 return <><section className="warx-pro-scoreboard" aria-label={uiText(lang,'Marcador WARX','WARX scoreboard')}>
  <div className="warx-pro-scorehead"><div className="warx-pro-brand"><span>RIVYZA</span><br/><b className="warx-pro-lockup">WARX</b></div><div className="warx-pro-clock">{time}</div><div className="warx-pro-format">{warx.teamSize} VS {warx.teamSize}<br/>5 MIN</div></div>
  <div className="warx-pro-points">{[0,1].map(side=><div className={side?'warx-pro-team-blue':'warx-pro-team-red'} key={side}><div className="warx-pro-team-label">{teamName(lang,side)}</div><div className="warx-pro-number">{fmt(scores[side])}</div></div>)}</div>
  <div className="warx-pro-meter" aria-hidden="true"><div className="r" style={{width:red+'%'}}/><div className="b"/><span className="warx-pro-vs">VS</span></div>
  {warx.phase==='done'&&<div className="warx-pro-result">{scores[0]===scores[1]?uiText(lang,'Empate','Tie'):('◆ '+teamName(lang,scores[0]>scores[1]?0:1)+' · '+uiText(lang,'Campeón WARX','WARX champion'))}</div>}
 </section>{boost&&<div className={'warx-pro-boost'+(boost.factor===3?' triple':'')} role="status"><div><b>×{boost.factor} {boost.factor===3?uiText(lang,'TRIPLE','TRIPLE'):uiText(lang,'DOBLE','DOUBLE')}</b><small>{uiText(lang,'Puntos de ambos equipos','Points for both teams')}</small></div><div className="count">{clockFormat(boost.seconds)}</div></div>}</>;
}

// Shared hidden subscriber connection for the opposing captain's LIVE; only roster tracks subscribed.
function useWarxOpponentRoom({roomId,sourceRoomId,warxId,ids,supabase}){
 const rosterKey=ids.filter(Boolean).join('|');
 const [snapshot,setSnapshot]=useState({status:'connecting',members:{}});
 useEffect(()=>{
  let alive=true;
  const wanted=new Set(rosterKey?rosterKey.split('|'):[]);
  setSnapshot({status:'connecting',members:{}});
  if(!roomId||roomId===sourceRoomId){setSnapshot({status:'error',members:{}});return}
  const remote=new Room({adaptiveStream:true,dynacast:true});
  const sync=()=>{
   if(!alive)return;
   const members={};
   remote.remoteParticipants.forEach(p=>{
    if(!wanted.has(p.identity))return;
    const pubs=[...p.trackPublications.values()];
    const videoPub=pubs.find(x=>x.kind===Track.Kind.Video&&x.source===Track.Source.Camera)||pubs.find(x=>x.kind===Track.Kind.Video);
    const audioPub=pubs.find(x=>x.kind===Track.Kind.Audio&&x.source===Track.Source.Microphone)||pubs.find(x=>x.kind===Track.Kind.Audio);
    members[p.identity]={video:videoPub?.track||null,videoOn:Boolean(videoPub?.track&&!videoPub.isMuted),audio:audioPub?.track||null};
   });
   setSnapshot({status:remote.state==='connected'?'connected':'connecting',members});
  };
  const subscribe=(pub,p)=>{if(wanted.has(p.identity)&&(pub.kind===Track.Kind.Video||pub.kind===Track.Kind.Audio))pub.setSubscribed(true)};
  const joined=p=>{p.trackPublications.forEach(pub=>subscribe(pub,p));sync()};
  const published=(pub,p)=>{subscribe(pub,p);sync()};
  const events=[RoomEvent.TrackSubscribed,RoomEvent.TrackUnsubscribed,RoomEvent.TrackMuted,RoomEvent.TrackUnmuted,RoomEvent.ParticipantDisconnected,RoomEvent.ConnectionStateChanged];
  events.forEach(e=>remote.on(e,sync));remote.on(RoomEvent.ParticipantConnected,joined);remote.on(RoomEvent.TrackPublished,published);
  (async()=>{try{
   const {data:{session}}=await supabase.auth.getSession();if(!session)throw Error('Session unavailable');
   const r=await fetch('/api/live',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({action:'token',roomId,preview:true,sourceRoomId,warxId})});
   if(!r.ok)throw Error('Preview unavailable');
   const d=await r.json();if(!alive)return;
   await remote.connect(d.serverUrl,d.token,{autoSubscribe:false});if(!alive){remote.disconnect();return}
   remote.remoteParticipants.forEach(joined);sync();
  }catch{if(alive)setSnapshot({status:'error',members:{}})}})();
  return()=>{alive=false;events.forEach(e=>remote.off(e,sync));remote.off(RoomEvent.ParticipantConnected,joined);remote.off(RoomEvent.TrackPublished,published);remote.disconnect()};
 },[roomId,sourceRoomId,warxId,rosterKey,supabase]);
 return snapshot;
}
function AttachedTrack({track,video,muted,visible=true}){
 const ref=useRef(null);
 useEffect(()=>{const el=ref.current;if(!track||!el)return;track.attach(el);el.play().catch(()=>{});return()=>{try{track.detach(el)}catch{}}},[track]);
 return video?<video ref={ref} autoPlay playsInline muted className="warx-pro-camera-video" style={{visibility:visible?'visible':'hidden'}}/>:<audio ref={ref} autoPlay muted={muted}/>;
}
function CameraTile({id,lang,role,name,avatar,localVideo,remoteMember,remoteStatus,muted,onMute}){
 if(!id)return <div className="warx-pro-camera empty"><span>{uiText(lang,'Libre','Open')}</span></div>;
 const active=Boolean(localVideo||remoteMember?.videoOn),label=remoteStatus==='error'?uiText(lang,'Sin conexión','Offline'):remoteStatus==='connecting'?uiText(lang,'Conectando','Connecting'):active?'CAM':uiText(lang,'Sin cámara','Camera off');
 return <div className="warx-pro-camera" data-gift-recipient={id}>
  {!active&&(avatar?<img className="warx-pro-avatar" src={avatar} alt=""/>:<Person/>)}
  {localVideo}{remoteMember?.video&&<AttachedTrack track={remoteMember.video} video visible={remoteMember.videoOn}/>}
  {remoteMember?.audio&&<AttachedTrack track={remoteMember.audio} muted={muted}/>}
  <span className={'warx-pro-cam-status'+(!active?' off':'')}><i/>{label}</span>
  <span className="warx-pro-caption"><span className="warx-pro-role">{role==='captain'?'◆ '+uiText(lang,'Capitán','Captain'):uiText(lang,'Invitado','Guest')}</span><strong className="warx-pro-who">{name}</strong></span>
  {onMute&&<button type="button" className={'warx-pro-mute'+(muted?' muted':'')} aria-label={muted?uiText(lang,'Activar micrófono del oponente','Unmute opponent'):uiText(lang,'Silenciar micrófono del oponente','Mute opponent')} onClick={onMute}>{muted?'🔇':'🎙'}</button>}
 </div>;
}
function Supporters({warx,lang}){
 return <div className="warx-pro-support" aria-label={uiText(lang,'Top 3 de apoyo WARX','WARX Top 3 Supporters')}>{[0,1].map(side=><div key={side} className="warx-pro-support-side"><strong>{uiText(lang,'Top apoyo','Top supporters')}</strong><div className="donors">{Array.from({length:3},(_,i)=>{const d=warx.supporters?.[side]?.[i];return d?.avatar?<img src={d.avatar} key={i} alt={d.name||''} title={d.name+' · '+d.coins}/>:<span key={i} title={d?.name||''}>{d?.name?.slice(0,1)||i+1}</span>})}</div></div>)}</div>;
}
export function WarxTeamArena({warx,serverNow,hostId,liveRoomId,supabase,lang,isHost,gridRef,localVideoFor,avatarForId,nameFor,muted,onMute,onReady,onLeave,onRematch}){
 const localSide=warx.captains[0]===hostId?0:1,remoteSide=1-localSide;
 const remoteSlots=warxTeamSlots(warx,remoteSide);
 const remote=useWarxOpponentRoom({roomId:warx.rooms[warx.captains[remoteSide]],sourceRoomId:liveRoomId,warxId:warx.id,ids:remoteSlots,supabase});
 const [avatars,setAvatars]=useState({});
 const idsKey=warx.teams.flat().join('|');
 useEffect(()=>{let alive=true;const ids=idsKey.split('|').filter(Boolean);if(ids.length)(async()=>{try{const {data}=await supabase.from('profiles').select('id,avatar_url').in('id',ids);if(alive&&data)setAvatars(Object.fromEntries(data.map(p=>[p.id,p.avatar_url])))}catch{}})();return()=>{alive=false}},[idsKey,supabase]);
 function tile(id,side,role,key){
  const isRemote=side===remoteSide;
  return <CameraTile key={key} id={id} lang={lang} role={role} name={id?(warx.names?.[id]||nameFor(id)):''} avatar={id&&(avatarForId(id)||avatars[id])} localVideo={!isRemote&&id?localVideoFor(id):null} remoteMember={isRemote&&id?remote.members[id]:null} remoteStatus={isRemote?remote.status:null} muted={Boolean(muted[id])} onMute={isRemote&&id&&isHost?()=>onMute(id):null}/>;
 }
 return <section className="warx-pro warx-pro-arena-shell">
  <Styles/><Scoreboard warx={warx} serverNow={serverNow} lang={lang}/>
  <div ref={gridRef} data-warx-grid="true" className="warx-pro-grid">{[0,1].map(side=>{const slots=warxTeamSlots(warx,side);return <section className={'warx-pro-side '+(side?'blue':'red')} key={side} aria-label={teamName(lang,side)}><div className="warx-pro-side-title">{teamName(lang,side)}<span>{warx.teams[side].length}/{warx.teamSize}</span></div>{tile(slots[0],side,'captain','captain')}{slots.length>1&&<div className={'warx-pro-guest-row'+(slots.length===2?' one':'')}>{slots.slice(1).map((id,i)=>tile(id,side,'guest','guest-'+i))}</div>}</section>})}</div>
  <Supporters warx={warx} lang={lang}/>
  {warx.phase==='ready'&&<div className="warx-pro-controls"><strong style={{fontSize:11}}>{(warx.ready||[]).length}/2 · {uiText(lang,'Capitanes listos','Captains ready')}</strong>{isHost&&<button className="warx-pro-primary" disabled={warx.ready?.includes(hostId)} onClick={onReady}>{warx.ready?.includes(hostId)?uiText(lang,'Listo ✓','Ready ✓'):uiText(lang,'Listo','Ready')}</button>}</div>}
  {isHost&&<div className="warx-pro-controls">{warx.phase==='done'&&<button type="button" className="warx-pro-primary" onClick={onRematch}>{uiText(lang,'Revancha','Rematch')}</button>}<button type="button" className="warx-pro-ctl" onClick={onLeave}>{uiText(lang,'Salir de la batalla','Leave battle')}</button></div>}
 </section>;
}
function PickPerson({person,selected,disabled,onClick}){
 return <button type="button" className="warx-pro-pick" aria-pressed={selected} disabled={disabled} onClick={onClick}>{person.avatar?<img src={person.avatar} alt=""/>:<span className="warx-pro-pick-initial">{(person.name||'R').slice(0,1)}</span>}<span className="warx-pro-pick-name">{person.name||'RIVYZA'}</span><span aria-hidden="true">{selected?'✓':'＋'}</span></button>;
}
export function WarxLobby({lang,hostId,hostName,hostAvatar,mode,teams,guests,hosts,busy,onMode,onTeams,onSubmit,onClose}){
 const selected=teams[0]?.slice(1)||[],opponent=teams[1]?.[0],allowed=mode-1;
 return <div className="warx-pro warx-pro-overlay"><Styles/><section role="dialog" aria-modal="true" aria-label="RIVYZA WARX" className="warx-pro-dialog">
  <button type="button" className="warx-pro-close" aria-label={uiText(lang,'Cerrar','Close')} onClick={onClose}>×</button>
  <div className="warx-pro-modalhead"><h2>RIVYZA WARX</h2><p>{uiText(lang,'Dos capitanes · 5 minutos','Two captains · 5 minutes')}</p></div>
  <div className="warx-pro-modes">{[1,2,3].map(n=><button type="button" className="warx-pro-mode" key={n} aria-pressed={mode===n} onClick={()=>onMode(n)}>{n} VS {n}</button>)}</div>
  <div className="warx-pro-picker-grid">
   <div className="warx-pro-picker-side"><h3>{teamName(lang,0)}</h3><PickPerson person={{name:hostName,avatar:hostAvatar}} selected disabled/><p className="warx-pro-picker-note">{uiText(lang,'Tus invitados en cámara','Your camera guests')} · {selected.length}/{allowed}</p>
    {allowed>0&&guests.map(p=><PickPerson key={p.identity} person={p} selected={selected.includes(p.identity)} disabled={!selected.includes(p.identity)&&selected.length>=allowed} onClick={()=>onTeams(prev=>{const g=prev[0].slice(1);return [[hostId,...(g.includes(p.identity)?g.filter(id=>id!==p.identity):[...g,p.identity].slice(0,allowed))],prev[1]]})}/>)}
    {allowed>0&&!guests.length&&<p className="warx-pro-picker-note">{uiText(lang,'No hay invitados en cámara','No camera guests')}</p>}
   </div><div className="warx-pro-picker-side blue"><h3>{teamName(lang,1)}</h3><p className="warx-pro-picker-note">{uiText(lang,'Invita a un capitán de otro LIVE','Invite one captain from another LIVE')}</p>
    {hosts.map(p=><PickPerson key={p.identity} person={p} selected={opponent===p.identity} onClick={()=>onTeams(prev=>[prev[0],prev[1][0]===p.identity?[]:[p.identity]])}/>)}
    {!hosts.length&&<p className="warx-pro-picker-note">{uiText(lang,'No hay otros anfitriones LIVE','No other LIVE hosts')}</p>}
   </div>
  </div><p className="warx-pro-picker-note">{uiText(lang,'El otro capitán elige sus propios invitados. Los no seleccionados bajan de cámara al iniciar la batalla.','The other captain chooses their own guests. Unselected guests leave camera when the battle starts.')}</p>
  <button type="button" className="warx-pro-primary" disabled={!opponent||selected.length>allowed||busy} onClick={onSubmit}>{uiText(lang,'Invitar a batalla','Invite to battle')} · 05:00</button>
 </section></div>;
}
export function WarxAcceptDialog({warx,lang,guests,selected,onSelected,onAccept,onDecline,busy}){
 const allowed=warx.teamSize-1;
 return <div className="warx-pro warx-pro-overlay"><Styles/><section className="warx-pro-dialog" role="dialog" aria-modal="true" aria-label={uiText(lang,'Invitación WARX','WARX invitation')}>
  <div className="warx-pro-modalhead"><h2>RIVYZA WARX</h2><p>{warx.names?.[warx.captains[0]]||'RIVYZA'} · {warx.teamSize} VS {warx.teamSize}</p></div>
  <div className="warx-pro-picker-side blue"><h3>{teamName(lang,1)} · {uiText(lang,'Tus invitados en cámara','Your camera guests')}</h3><p className="warx-pro-picker-note">{selected.length}/{allowed}</p>
   {allowed>0&&guests.map(p=><PickPerson key={p.identity} person={p} selected={selected.includes(p.identity)} disabled={!selected.includes(p.identity)&&selected.length>=allowed} onClick={()=>onSelected(prev=>prev.includes(p.identity)?prev.filter(id=>id!==p.identity):[...prev,p.identity].slice(0,allowed))}/>)}
   {allowed>0&&!guests.length&&<p className="warx-pro-picker-note">{uiText(lang,'No hay invitados en cámara','No camera guests')}</p>}
  </div><p className="warx-pro-picker-note">{uiText(lang,'Los no seleccionados bajan de cámara al empezar.','Unselected guests leave camera when the battle starts.')}</p>
  <button type="button" className="warx-pro-primary" disabled={busy} onClick={onAccept}>{uiText(lang,'Aceptar','Accept')}</button><button type="button" className="warx-pro-ctl" disabled={busy} style={{width:'100%',marginTop:7}} onClick={onDecline}>{uiText(lang,'Rechazar','Decline')}</button>
 </section></div>;
}
export function WarxPending({warx,lang,onCancel}){
 return <div className="warx-pro warx-pro-pending"><Styles/><strong>RIVYZA WARX · {warx.teamSize} VS {warx.teamSize}</strong><div>{uiText(lang,'Esperando aceptación del capitán','Waiting for captain acceptance')} ({warx.accepted.length}/2)</div><button type="button" className="warx-pro-ctl" style={{marginTop:5}} onClick={onCancel}>{uiText(lang,'Cancelar','Cancel')}</button></div>;
}
