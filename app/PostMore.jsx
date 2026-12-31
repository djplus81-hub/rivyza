"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";
import {useState,useEffect,useRef} from "react";
import {User,ShieldCheck,EyeOff,RotateCcw} from "lucide-react";
import {readDiscovery,writeDiscovery} from "./discovery.mjs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const copy={
 es:{profile:"Ver perfil",report:"Reportar publicación",hide:"No me interesa",cancel:"Cancelar",hidden:"Publicación ocultada",undo:"Deshacer",title:"Publicaciones ocultas",desc:"Solo tú puedes ver esta lista. Al restaurar una publicación, podrá volver a aparecer. No se modifica a quién sigues.",restore:"Restaurar",empty:"No tienes publicaciones ocultas.",generic:"Publicación oculta",loading:"Cargando…",error:"No se pudo guardar el cambio. Intenta de nuevo.",retry:"Reintentar"},
 en:{profile:"View profile",report:"Report post",hide:"Not interested",cancel:"Cancel",hidden:"Post hidden",undo:"Undo",title:"Hidden posts",desc:"Only you can see this list. Restoring a post allows it to appear again. This does not change who you follow.",restore:"Restore",empty:"You have no hidden posts.",generic:"Hidden post",loading:"Loading…",error:"Could not save the change. Try again.",retry:"Retry"}
};
export function copyPostMore(lang){return uiCopy(lang,copy.es,copy.en);}
export async function listHidden(db,owner){
 const rows=[];
 for(let from=0;;from+=500){
  const {data,error}=await db.from("rivyza_hidden_posts").select("post_id,hidden_at").eq("viewer_id",owner).order("hidden_at",{ascending:false}).order("post_id").range(from,from+499);
  if(error)throw error;
  rows.push(...(data||[]));if((data||[]).length<500)return rows;
 }
}
export function legacyHides(owner){return readDiscovery(owner).signals.filter(s=>s.hidden&&uuid.test(s.id)).map(s=>s.id);}
export function clearLegacyHides(owner,ids){
 const state=readDiscovery(owner),done=new Set(ids);
 return writeDiscovery(owner,{...state,signals:state.signals.map(s=>done.has(s.id)?{...s,hidden:false}:s).filter(s=>s.hidden||s.liked||s.saved)});
}
export async function migrateLegacyHides(db,owner){
 const ids=legacyHides(owner);
 if(ids.length){
  const {error}=await db.from("rivyza_hidden_posts").upsert(ids.map(post_id=>({viewer_id:owner,post_id})),{onConflict:"viewer_id,post_id",ignoreDuplicates:true});
  if(error)throw error;
  clearLegacyHides(owner,ids);
 }
}
export function filterHidden(rows,ids){const hidden=ids instanceof Set?ids:new Set(ids||[]);return (rows||[]).filter(row=>!hidden.has(row.id));}
export function usePostHides(db,owner){
 const [state,setState]=useState({owner:null,rows:[],ready:false,error:false}),[pending,setPending]=useState(null),[undo,setUndo]=useState(null);
 const generation=useRef(0),busy=useRef(false);
 const active=useRef(owner);active.current=owner;
 async function refresh(){
  if(!db||!owner)return;
  const seq=++generation.current;setState(s=>s.owner===owner?{...s,error:false}:{owner,rows:legacyHides(owner).map(post_id=>({post_id})),ready:false,error:false});
  try{
   await migrateLegacyHides(db,owner);
   const rows=await listHidden(db,owner);
   if(active.current===owner&&seq===generation.current)setState({owner,rows,ready:true,error:false});
  }catch{if(active.current===owner&&seq===generation.current)setState(s=>({...s,owner,error:true}));}
 }
 useEffect(()=>{busy.current=false;setPending(null);setUndo(null);refresh();return()=>{generation.current++;};},[db,owner]);
 async function modify(postId,hide){
  if(!owner||!db||!uuid.test(postId)||busy.current||state.owner!==owner||!state.ready)return false;
  busy.current=true;setPending(postId);let ok=false;generation.current++;
  try{
   const result=hide?await db.from("rivyza_hidden_posts").upsert({viewer_id:owner,post_id:postId},{onConflict:"viewer_id,post_id",ignoreDuplicates:true}):await db.from("rivyza_hidden_posts").delete().eq("viewer_id",owner).eq("post_id",postId);
   if(result.error)throw result.error;
   if(active.current!==owner)return false;
   clearLegacyHides(owner,[postId]);
   setState(s=>({...s,rows:hide?[{post_id:postId,hidden_at:new Date().toISOString()},...s.rows.filter(r=>r.post_id!==postId)]:s.rows.filter(r=>r.post_id!==postId),error:false}));
   setUndo(hide?postId:null);ok=true;
  }catch{if(active.current===owner)setState(s=>({...s,error:true}));}
  finally{if(active.current===owner){busy.current=false;setPending(null);}}
  return ok;
 }
 const rows=state.owner===owner?state.rows:[];
 const ids=new Set(rows.map(r=>r.post_id));
 return {rows,ids,ready:state.owner===owner&&state.ready,error:state.owner===owner&&state.error,pending,undo,hide:id=>modify(id,true),restore:id=>modify(id,false),refresh,closeUndo:()=>setUndo(null)};
}
export function PostMoreSheet({post,lang,onClose,onProfile,onReport,onHide,onHiddenList,busy}){
 if(!post)return null;
 const T=copyPostMore(lang);
 return <div className="post-menu-backdrop" style={{zIndex:9999}} onClick={onClose}><div className="post-menu-sheet" role="dialog" aria-modal="true" aria-label={uiText(lang,"Opciones de publicación","Post options")} onClick={e=>e.stopPropagation()}>
  <button type="button" onClick={onProfile}><User size={20}/>{T.profile}</button>
  <button type="button" onClick={onReport}><ShieldCheck size={20}/>{T.report}</button>
  <button type="button" disabled={busy} onClick={onHide}><EyeOff size={20}/>{T.hide}</button>
  <button type="button" onClick={onHiddenList}><RotateCcw size={20}/>{T.title}</button>
  <button type="button" onClick={onClose}>{T.cancel}</button>
 </div></div>;
}
export function HideUndo({controller,lang,onRestore}){
 const T=copyPostMore(lang);if(!controller.undo)return null;
 return <aside role="status" style={{position:"fixed",bottom:"calc(78px + env(safe-area-inset-bottom,0px))",left:"50%",transform:"translateX(-50%)",width:"min(90%,420px)",display:"flex",gap:8,alignItems:"center",background:"#23202c",color:"#fff",padding:12,borderRadius:14,zIndex:1001,boxShadow:"0 4px 22px #0008"}}>
  <EyeOff size={18}/><span style={{flex:1}}>{T.hidden}</span><button type="button" disabled={!!controller.pending} onClick={()=>onRestore(controller.undo)} style={{color:"#d5b8ff",fontWeight:700,background:"transparent",border:0}}>{T.undo}</button><button type="button" onClick={controller.closeUndo} aria-label={T.cancel} style={{color:"#fff",background:"transparent",border:0,fontSize:22}}>×</button>
 </aside>;
}
export function HiddenPostsSettings({controller,db,owner,lang,onRestore}){
 const T=copyPostMore(lang),[previews,setPreviews]=useState({}),[previewOwner,setPreviewOwner]=useState(null);
 useEffect(()=>{let active=true;setPreviews({});setPreviewOwner(null);if(!db||!owner||!controller.rows.length)return; (async()=>{
   try{const {data,error}=await db.rpc("rivyza_discovery_posts",{p_mode:"hidden",p_query:"",p_offset:0,p_limit:100}).select("id,user_id,caption,media_type,media_path");
   if(error||!active)return;
   const safe=data||[];const ids=[...new Set(safe.map(p=>p.user_id))];
   const result=ids.length?await db.from("profiles").select("id,display_name,username").in("id",ids):{data:[]};
   if(active){const names=new Map((result.data||[]).map(a=>[a.id,a.display_name||a.username]));setPreviews(Object.fromEntries(safe.map(p=>[p.id,{...p,author:names.get(p.user_id)}])));setPreviewOwner(owner);}}catch{}
 })();return()=>{active=false;};},[db,owner,controller.rows]);
 return <div className="rivyza-feature-settings"><p>{T.desc}</p>
  {controller.error&&<p role="alert">{T.error} <button type="button" onClick={controller.refresh}>{T.retry}</button></p>}
  {!controller.ready&&!controller.error&&<p role="status">{T.loading}</p>}
  {controller.ready&&!controller.rows.length&&<p>{T.empty}</p>}
  {controller.rows.map(row=>{const p=previewOwner===owner?previews[row.post_id]:null;return <div key={row.post_id} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 0",borderBottom:"1px solid #7774"}}>
   {p?.media_type==="photo"&&p.media_path?<img src={p.media_path} alt="" loading="lazy" style={{width:44,height:44,objectFit:"cover",borderRadius:9}}/>:p?.media_type==="video"&&p.media_path?<video src={p.media_path+"#t=0.1"} muted playsInline preload="metadata" aria-hidden="true" style={{width:44,height:44,objectFit:"cover",borderRadius:9}}/>:<EyeOff size={22}/>}
   <span style={{flex:1,minWidth:0,wordBreak:"break-word"}}>{p?.author&&<strong style={{display:"block"}}>{p.author}</strong>}{p?.caption?.slice(0,100)||T.generic}</span><button type="button" disabled={!!controller.pending||!controller.ready} onClick={()=>onRestore(row.post_id)}><RotateCcw size={16}/> {T.restore}</button>
  </div>})}</div>;
}
