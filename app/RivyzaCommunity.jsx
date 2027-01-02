"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";
import React, {useCallback,useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {Heart,Users,Video,Link2} from "lucide-react";

const buttonStyle={display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6,background:"linear-gradient(120deg,#34204e,#261a39)",border:"1px solid #a285ef",borderRadius:10,padding:"8px 12px",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"};
const panelStyle={display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,margin:"10px 0",padding:"8px 10px",border:"1px solid #795acb66",borderRadius:12,background:"#161221",color:"#fff"};
const label=uiText;

/** Free memberships, never charges or recurring payments. Owner creation is explicit. */
export function FanClub({supabase,userId,creatorId,lang="es",blocked=false,privateAccount=false}) {
  const [club,setClub]=useState(false),[member,setMember]=useState(false),[count,setCount]=useState(0),[notifyLive,setNotifyLive]=useState(true);
  const [busy,setBusy]=useState(false),[loaded,setLoaded]=useState(false),[error,setError]=useState("");
  const own=!!userId && userId===creatorId;
  const refresh=useCallback(async()=>{
    if(!supabase||!userId||!creatorId||blocked)return;
    const q=await supabase.from("rivyza_fan_clubs").select("creator_id").eq("creator_id",creatorId).maybeSingle();
    if(q.error)throw q.error;
    const membership=own
      ? await supabase.from("rivyza_fan_memberships").select("creator_id",{head:true,count:"exact"}).eq("creator_id",creatorId)
      : await supabase.from("rivyza_fan_memberships").select("creator_id,notify_live").eq("creator_id",creatorId).eq("member_id",userId).maybeSingle();
    if(membership.error)throw membership.error;
    return {club:!!q.data,member:!own&&!!membership.data,count:own?membership.count||0:0,notifyLive:membership.data?.notify_live!==false};
  },[supabase,userId,creatorId,own,blocked]);
  useEffect(()=>{
    let active=true;
    setLoaded(false);setClub(false);setMember(false);setError("");setCount(0);setNotifyLive(true);
    if(!supabase||!userId||!creatorId||blocked)return;
    refresh().then(r=>{if(active&&r){setClub(r.club);setMember(r.member);setCount(r.count);setNotifyLive(r.notifyLive);setLoaded(true);}}).catch(()=>{if(active)setLoaded(false);});
    return ()=>{active=false;};
  },[refresh,supabase,userId,creatorId,blocked]);
  async function toggle(){
    if(busy||!loaded||blocked)return;
    if(own&&club&&!window.confirm(label(lang,"¿Cerrar el club? Se eliminarán sus membresías gratuitas.","Close the club? Its free memberships will be removed.")))return;
    setBusy(true);setError("");
    try {
      let result;
      if(own) result=club
        ? await supabase.from("rivyza_fan_clubs").delete().eq("creator_id",userId)
        : await supabase.from("rivyza_fan_clubs").insert({creator_id:userId});
      else result=member
        ? await supabase.from("rivyza_fan_memberships").delete().eq("creator_id",creatorId).eq("member_id",userId)
        : await supabase.from("rivyza_fan_memberships").insert({creator_id:creatorId,member_id:userId});
      if(result.error)throw result.error;
      const r=await refresh();if(r){setClub(r.club);setMember(r.member);setCount(r.count);setNotifyLive(r.notifyLive);}
    } catch(e) {setError(label(lang,"No se pudo actualizar el club. Revisa tu conexión o los permisos.","Couldn't update the club. Check your connection or permissions."));}
    finally {setBusy(false);}
  }
  async function toggleNotice(){
    if(busy||!loaded||!member||own||blocked)return;
    setBusy(true);setError("");
    try{const next=!notifyLive;
      const {data,error:e}=await supabase.from("rivyza_fan_memberships").update({notify_live:next}).eq("creator_id",creatorId).eq("member_id",userId).select("notify_live").single();
      if(e)throw e;setNotifyLive(data.notify_live===true);
    }catch{setError(label(lang,"No se pudieron cambiar los avisos.","Could not change notifications."));}finally{setBusy(false);}
  }
  if(!loaded||blocked||(!own&&!club&&!member))return null;
  return <section className="rv-profile-fan-club" style={panelStyle} aria-label={label(lang,"Club de fans","Fan club")}>
    <Heart size={17} color="#ff82c5" fill={member?"#ff82c5":"none"}/>
    <strong>{label(lang,"Club de fans","Fan club")}</strong>
    {own&&club&&<span style={{fontSize:12,color:"#d9cbff"}}><Users size={14} style={{verticalAlign:"middle"}}/> {count.toLocaleString(localeFormat(lang))} {label(lang,"miembros","members")}</span>}
    {!own&&member&&<span style={{fontSize:12,color:"#d9cbff"}}>{label(lang,"Miembro","Member")}</span>}
    <button type="button" style={buttonStyle} disabled={busy||(own&&!club&&privateAccount)||(!own&&!club&&!member)} aria-pressed={own?club:member} onClick={toggle}>
      {busy?"…":own?(club?label(lang,"Cerrar club","Close club"):label(lang,"Crear club gratis","Create free club")):(member?label(lang,"Salir del club","Leave club"):label(lang,"Unirme gratis","Join for free"))}
    </button>
    {own&&!club&&privateAccount&&<small>{label(lang,"El club requiere una cuenta pública.","A public account is required.")}</small>}
    {!own&&member&&<button type="button" role="switch" aria-checked={notifyLive} onClick={toggleNotice} disabled={busy} style={{...buttonStyle,width:"100%",justifyContent:"space-between",fontSize:12,background:"#251b38"}}><span>🔔 {label(lang,"Avisos de LIVE del club","Club LIVE notifications")}</span><strong style={{color:notifyLive?"#6ce5a6":"#bfb4d1"}}>{notifyLive?label(lang,"Activados","On"):label(lang,"Desactivados","Off")}</strong></button>}
    <small style={{display:"block",width:"100%",color:"#bfb4d1"}}>{label(lang,"Membresía gratuita, sin cobros.","Free membership, no charges.")} {own?label(lang,"Tus fans reciben avisos al iniciar LIVE.","Fans receive a notification when your LIVE starts."):label(lang,"Recibe avisos de LIVE dentro de RIVYZA.","Receive LIVE alerts inside RIVYZA.")}</small>
    {error&&<small role="alert" style={{color:"#ff9eb4"}}>{error}</small>}
  </section>;
}

/** Opt in is per video, off by default, owner-controlled, reversible. */
export function ReactionPermission({supabase,userId,post,lang="es"}) {
  const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const [ready,setReady]=useState(false);
  const eligible=post?.user_id===userId&&post?.media_type==="video"&&post?.visibility==="public"&&!post?.reaction_source_id;
  useEffect(()=>{
    let active=true;
    setReady(false);setEnabled(false);setError("");
    if(!eligible||!supabase)return;
    supabase.from("posts").select("allow_reactions").eq("id",post.id).eq("user_id",userId).maybeSingle()
      .then(({data,error})=>{if(active&&!error&&data){setEnabled(data.allow_reactions===true);setReady(true);}})
      .catch(()=>{});
    return ()=>{active=false;};
  },[supabase,userId,post?.id,eligible]);
  async function toggle(){
    if(!ready||busy)return;
    setBusy(true);setError("");
    try{
      const {data,error:e}=await supabase.from("posts").update({allow_reactions:!enabled}).eq("id",post.id).eq("user_id",userId).select("allow_reactions").single();
      if(e)throw e;setEnabled(data.allow_reactions===true);
    }catch(e){setError(label(lang,"No se pudo cambiar el permiso.","Couldn't update permission."));}
    finally{setBusy(false);}
  }
  if(!eligible||!ready)return null;
  return <div style={{...panelStyle,margin:"6px 8px",fontSize:12}}>
    <button type="button" style={buttonStyle} aria-pressed={enabled} disabled={busy} onClick={toggle}><Video size={16}/> {enabled?label(lang,"Reacciones: permitidas","Reactions: allowed"):label(lang,"Permitir reacciones","Allow reactions")}</button>
    <small>{label(lang,"Otros podrán enlazar este video desde su reacción. Tu video no se copia. Desactivar elimina los enlaces.","Others may link this video from their reaction. Your video is not copied. Disabling removes links.")}</small>
    {error&&<small role="alert">{error}</small>}
  </div>;
}

/** Loads permission server-side rather than trusting stale public post metadata. */
export function ReactionStartButton({supabase,userId,post,lang="es",onReact}) {
  const [allowed,setAllowed]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const id=post?.id;
  useEffect(()=>{
    let active=true;setAllowed(false);setError("");
    if(!supabase||!userId||!id||post?.user_id===userId||post?.media_type!=="video"||post?.visibility!=="public")return;
    supabase.rpc("rivyza_can_react",{p_source:id}).then(({data,error})=>{if(active&&!error)setAllowed(data===true);}).catch(()=>{});
    return ()=>{active=false;};
  },[supabase,userId,id,post?.user_id,post?.media_type,post?.visibility]);
  const start=async()=>{
    if(!allowed||busy)return;setBusy(true);setError("");
    try{
      const {data,error:e}=await supabase.rpc("rivyza_can_react",{p_source:id});
      if(e||data!==true){setAllowed(false);throw e||Error("Permission no longer available");}
      onReact(post);
    }catch(e){setError(label(lang,"El video no permite reacciones ahora.","This video doesn't allow reactions now."));}
    finally{setBusy(false);}
  };
  return <>{allowed&&<button type="button" className="rv-share-action" disabled={busy} onClick={start}><span style={{background:"#7544bf"}}><Video size={22}/></span><small>{label(lang,"Reaccionar","React")}</small></button>}{error&&<small role="alert">{error}</small>}</>;
}

// Only app-hosted public video assets; no external host, source download, or recomposition.
export function duetMediaUrl(supabase,mediaPath,origin=typeof window!=="undefined"?window.location.origin:"https://rivyza.com"){
  if(typeof mediaPath!=="string"||!mediaPath||mediaPath.length>2048||/[\u0000-\u001f]/.test(mediaPath))return null;
  try {
    if(!/^https?:\/\//i.test(mediaPath)&&!mediaPath.startsWith("/")&&!mediaPath.includes("..")&&!/[\\?#:]/.test(mediaPath)){
      const {data}=supabase.storage.from("media").getPublicUrl(mediaPath);
      mediaPath=data?.publicUrl;
    }
    const url=new URL(mediaPath,origin);
    const appOrigin=new URL(origin).origin;
    const supaOrigin=new URL(process.env.NEXT_PUBLIC_SUPABASE_URL||"https://yxdwzsdyxejikekunojs.supabase.co").origin;
    if(url.protocol!=="https:"&&url.origin!==appOrigin)return null;
    if(url.username||url.password)return null;
    if(url.origin===supaOrigin && url.pathname.startsWith("/storage/v1/object/public/media/"))return url.href;
    if(url.origin===appOrigin && /^\/(?:media|uploads)\//.test(url.pathname))return url.href;
    return null;
  }catch(e){return null;}
}

/** Optional side-by-side viewer. Explicit play; original muted throughout.
 * Uses two independent video elements on the existing media storage and syncs
 * time from the reaction to the original. It doesn't generate a new media file.
 */
function DuetViewer({supabase,reaction,source,lang="es",onClose}){
  const root=useRef(null),original=useRef(null),response=useRef(null),closing=useRef(false),playIntent=useRef(false);
  const [ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[error,setError]=useState("");
  const originalUrl=duetMediaUrl(supabase,source.media_path),responseUrl=duetMediaUrl(supabase,reaction.media_path);
  const pause=useCallback(()=>{
    playIntent.current=false;
    original.current?.pause();response.current?.pause();setPlaying(false);
  },[]);
  function checkReady(){
    setReady(Boolean(original.current?.readyState>=1&&response.current?.readyState>=1));
  }
  useEffect(()=>{
    const node=root.current;if(!node)return;
    closing.current=false;
    const previouslyPlaying=[...document.querySelectorAll("video,audio")].filter(el=>!node.contains(el)&&!el.paused&&!el.ended);
    const silenceOutside=event=>{if(event.target instanceof HTMLMediaElement&&!node.contains(event.target))event.target.pause();};
    previouslyPlaying.forEach(el=>el.pause());
    document.addEventListener("play",silenceOutside,true);
    const closeOnEscape=event=>{if(event.key==="Escape")onClose();};
    const oldOverflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    document.addEventListener("keydown",closeOnEscape);
    async function checkPermission(){
      if(closing.current)return;
      try{
        const {data,error}=await supabase.rpc("rivyza_reaction_source",{p_reaction:reaction.id});
        if(!closing.current&&(error||data!==source.id)){pause();onClose();}
      }catch(e){if(!closing.current){pause();onClose();}}
    }
    const tick=window.setInterval(checkPermission,5000);
    document.addEventListener("visibilitychange",checkPermission);
    return ()=>{
      closing.current=true;playIntent.current=false;clearInterval(tick);
      original.current?.pause();response.current?.pause();
      document.removeEventListener("play",silenceOutside,true);
      document.removeEventListener("keydown",closeOnEscape);
      document.removeEventListener("visibilitychange",checkPermission);
      document.body.style.overflow=oldOverflow;
      previouslyPlaying.filter(el=>el.isConnected&&!document.hidden).forEach(el=>el.play().catch(()=>{}));
    };
  },[supabase,reaction.id,source.id,onClose,pause]);
  function keepOriginalSilent(){
    const v=original.current;if(!v)return;
    if(!v.muted)v.muted=true;
    if(v.volume!==0)v.volume=0;
  }
  function align(){
    const left=original.current,right=response.current;
    if(!left||!right||!playIntent.current||!Number.isFinite(left.duration))return;
    keepOriginalSilent();
    if(right.currentTime>=left.duration){left.pause();return;}
    const target=Math.max(0,Math.min(right.currentTime,left.duration-0.03));
    if(Math.abs(left.currentTime-target)>0.3&&!left.seeking){try{left.currentTime=target;}catch(e){}}
    if(left.paused&&!left.ended&&!right.paused){left.play().catch(()=>{});}
  }
  async function togglePlay(){
    if(!ready||!originalUrl||!responseUrl)return;
    if(playing){pause();return;}
    const left=original.current,right=response.current;
    if(!left||!right)return;
    setError("");keepOriginalSilent();
    if(right.ended){right.currentTime=0;}
    if(Number.isFinite(left.duration))left.currentTime=Math.min(right.currentTime,Math.max(0,left.duration-0.03));
    playIntent.current=true;
    // Both native play calls occur directly inside the same explicit user gesture.
    const starts=[right.play()];
    if(!Number.isFinite(left.duration)||right.currentTime<left.duration)starts.push(left.play());
    const results=await Promise.allSettled(starts);
    if(closing.current)return;
    if(results.some(result=>result.status==="rejected")){
      pause();setError(label(lang,"No se pudo iniciar. Inténtalo de nuevo.","Could not start. Please try again."));
      return;
    }
    if(playIntent.current)setPlaying(true);
  }
  function restart(){pause();if(original.current)original.current.currentTime=0;if(response.current)response.current.currentTime=0;}
  function mediaError(){pause();setError(label(lang,"Uno de los videos no se pudo reproducir.","One of the videos could not be played."));}
  function videoStyle(){return {width:"100%",aspectRatio:"9 / 16",maxHeight:"58dvh",objectFit:"contain",background:"#08070b",borderRadius:8};}
  if(typeof document==="undefined")return null;
  return createPortal(<div ref={root} role="dialog" aria-modal="true" aria-label={label(lang,"Ver dúo","Watch duo")} style={{position:"fixed",inset:0,zIndex:2147483647,background:"#100a1cf5",display:"grid",placeItems:"center",padding:12,overflow:"auto"}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section style={{width:"100%",maxWidth:640,padding:12,boxSizing:"border-box",borderRadius:16,border:"1px solid #9466c5",background:"#21152e",color:"#fff"}}>
      <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}><strong>{label(lang,"Dúo · reacción y video original","Duo · reaction and original video")}</strong><button type="button" style={buttonStyle} onClick={onClose}>× <span>{label(lang,"Cerrar","Close")}</span></button></header>
      {!originalUrl||!responseUrl?<p role="alert">{label(lang,"Los videos no están disponibles para esta vista.","These videos aren't available for this view.")}</p>:<div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8,marginTop:12}}>
        <div><small>{label(lang,"Original (sin audio)","Original (muted)")}</small><video ref={original} src={originalUrl} muted playsInline preload="metadata" disablePictureInPicture controlsList="nodownload noplaybackrate" style={videoStyle()} onLoadedMetadata={checkReady} onVolumeChange={keepOriginalSilent} onError={mediaError} onContextMenu={e=>e.preventDefault()}/></div>
        <div><small>{label(lang,"Reacción","Reaction")}</small><video ref={response} src={responseUrl} playsInline preload="metadata" disablePictureInPicture controlsList="nodownload noplaybackrate" style={videoStyle()} onLoadedMetadata={checkReady} onTimeUpdate={align} onEnded={pause} onError={mediaError} onContextMenu={e=>e.preventDefault()}/></div>
      </div>}
      <div style={{display:"flex",justifyContent:"center",gap:8,marginTop:12}}>
        <button type="button" style={buttonStyle} disabled={!ready||!originalUrl||!responseUrl} onClick={togglePlay}>{playing?label(lang,"Pausar","Pause"):label(lang,"Reproducir juntos","Play together")}</button>
        <button type="button" style={buttonStyle} disabled={!ready} onClick={restart}>{label(lang,"Reiniciar","Restart")}</button>
      </div>
      {!ready&&originalUrl&&responseUrl&&<small role="status">{label(lang,"Preparando los videos…","Preparing videos…")}</small>}
      {error&&<p role="alert">{error}</p>}
      <small style={{display:"block",textAlign:"center",color:"#d0bfdc",marginTop:8}}>{label(lang,"El original permanece independiente y silenciado.","The original stays separate and muted.")}</small>
    </section>
  </div>,document.body);
}

/** Reauthorize both navigation and duo playback before loading either. */
export function ReactionSourceLink({supabase,userId,post,lang="es",onOpen}) {
  const [source,setSource]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[duet,setDuet]=useState(null);
  const closeDuet=useCallback(()=>setDuet(null),[]);
  useEffect(()=>{
    let active=true;setSource(null);setError("");setDuet(null);
    if(!post?.reaction_source_id||!post?.id||!supabase||!userId)return;
    supabase.rpc("rivyza_reaction_source",{p_reaction:post.id}).then(({data,error})=>{if(active&&!error)setSource(data||null);}).catch(()=>{});
    return ()=>{active=false;};
  },[supabase,userId,post?.id,post?.reaction_source_id]);
  async function open(e,duo=false){
    e.stopPropagation();if(busy||!source||(!duo&&!onOpen))return;
    setBusy(true);setError("");
    try{
      const {data:id,error:e}=await supabase.rpc("rivyza_reaction_source",{p_reaction:post.id});
      if(e||!id)throw e||Error("No permission");
      const {data,error:postError}=await supabase.from("posts").select("*").eq("id",id).eq("visibility","public").maybeSingle();
      if(postError||!data)throw postError||Error("Missing source");
      // No source URL enters a media element until the explicit duo action and authorization above.
      if(duo){
        if(post.media_type!=="video"||data.media_type!=="video"||!duetMediaUrl(supabase,post.media_path)||!duetMediaUrl(supabase,data.media_path)){
          setError(label(lang,"Este video no está disponible en vista dúo.","This video isn't available in duo view."));
          return;
        }
        setDuet(data);
      }else onOpen(data);
    }catch(e){setSource(null);setError(label(lang,"El original ya no está disponible.","The original is no longer available."));}
    finally{setBusy(false);}
  }
  return <>{source&&<span style={{display:"inline-flex",flexWrap:"wrap",gap:5}}>
    <button type="button" style={{...buttonStyle,fontSize:12,padding:"5px 10px"}} disabled={busy} onClick={e=>open(e,false)}><Link2 size={14}/>{label(lang,"Reacción · Ver original","Reaction · View original")}</button>
    {post?.media_type==="video"&&<button type="button" style={{...buttonStyle,fontSize:12,padding:"5px 10px"}} disabled={busy} onClick={e=>open(e,true)}><Video size={14}/>{label(lang,"Ver dúo","Watch duo")}</button>}
    </span>}{error&&<small role="status">{error}</small>}{duet&&<DuetViewer key={post.id+":"+duet.id} supabase={supabase} reaction={post} source={duet} lang={lang} onClose={closeDuet}/>}</>;
}
