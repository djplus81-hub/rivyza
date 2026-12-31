"use client";
import {useEffect,useRef,useState} from "react";
import {
  readDiscovery,choosePersonalization,clearDiscovery,
  discoveryEligible,extractHashtags,exactHashtag,recentHashtags
} from "./discovery.mjs";

const PROFILE_FIELDS="id,username,display_name,bio,avatar_url,website_url,youtube_url,instagram_url,facebook_url,country_code,country_name,show_country";
const copy={
  es:{
    title:"Descubrir",close:"Cerrar",people:"Personas",videos:"Videos",tags:"Hashtags",
    personPlaceholder:"Nombre o @usuario",videoPlaceholder:"Tema o descripción del video",tagPlaceholder:"#hashtag",
    find:"Buscar",busy:"Buscando…",empty:"No hay resultados.",short:"Escribe al menos 2 caracteres.",
    invalidTag:"Escribe un hashtag válido: letras, números y guiones bajos.",failed:"No se pudo completar la búsqueda. Intenta de nuevo.",
    unavailable:"Esta publicación ya no está disponible.",trend:"Hashtags recientes",trendNote:"Frecuencia en una muestra de hasta 200 publicaciones públicas de los últimos 7 días.",
    noTrend:"Todavía no hay hashtags recientes.",personalize:"Personalizar Para ti",
    privacy:"Opcional. Usa solo los Me gusta, favoritos y «No me interesa» que eliges aquí, en este navegador. Si lo desactivas, vuelves al orden por fecha.",
    byDate:"Orden por fecha",personalized:"Personalizado",reset:"Restablecer preferencias y publicaciones ocultas",saveFailed:"No se pudo guardar la preferencia en este navegador.",resetDone:"Preferencias restablecidas.",
    volume:"publicaciones",one:"publicación",photo:"Foto",video:"Video",from:"de",hint:"Busca contenido por tema o explora hashtags.",
  },
  en:{
    title:"Discover",close:"Close",people:"People",videos:"Videos",tags:"Hashtags",
    personPlaceholder:"Name or @username",videoPlaceholder:"Video topic or caption",tagPlaceholder:"#hashtag",
    find:"Search",busy:"Searching…",empty:"No results.",short:"Enter at least 2 characters.",
    invalidTag:"Enter a valid hashtag: letters, numbers and underscores.",failed:"Search could not be completed. Try again.",
    unavailable:"This post is no longer available.",trend:"Recent hashtags",trendNote:"Frequency in a sample of up to 200 public posts from the last 7 days.",
    noTrend:"No recent hashtags yet.",personalize:"Personalize For You",
    privacy:"Optional. Uses only your explicit likes, favorites and Not interested choices, on this browser. If disabled, posts are sorted by date.",
    byDate:"By date",personalized:"Personalized",reset:"Reset preferences and hidden posts",saveFailed:"This browser could not save your preference.",resetDone:"Preferences reset.",
    volume:"posts",one:"post",photo:"Photo",video:"Video",from:"by",hint:"Search by topic or explore hashtags.",
  },
};

function avatarLetter(row){return (row.display_name?.[0]||row.username?.[0]||"R").toUpperCase();}
function postLabel(post,T){return post.media_type==="video"?T.video:T.photo;}

export default function DiscoverySearch({db,owner,language,blocked=[],onClose,onPerson,onPost,onPreferences,onPeopleSearch}){
  const T=copy[language==="en"?"en":"es"];
  const [mode,setMode]=useState("people"),[term,setTerm]=useState(""),[rows,setRows]=useState([]);
  const [status,setStatus]=useState(""),[problem,setProblem]=useState(""),[busy,setBusy]=useState(false),[opening,setOpening]=useState(false);
  const [trends,setTrends]=useState([]),[trendStatus,setTrendStatus]=useState(""),[preference,setPreference]=useState(()=>readDiscovery(owner));
  const requestRef=useRef(0),mounted=useRef(false);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;requestRef.current++;};},[]);
  useEffect(()=>{setPreference(readDiscovery(owner));},[owner]);
  useEffect(()=>{
    if(mode!=="tags"||!db||!owner)return;
    let active=true;
    setTrends([]);setTrendStatus(T.busy);
    (async()=>{
      try{
        const {data,error}=await db.rpc("rivyza_discovery_posts",{p_mode:"trends",p_query:"",p_offset:0,p_limit:200})
          .select("id,user_id,visibility,caption,created_at");
        if(error)throw error;
        if(!active)return;
        const list=recentHashtags(data||[],readDiscovery(owner),blocked);
        setTrends(list);setTrendStatus(list.length?"":T.noTrend);
      }catch{if(active)setTrendStatus(T.failed);}
    })();
    return()=>{active=false;};
  },[mode,db,owner,language]);

  function choose(nextMode){
    requestRef.current++;setMode(nextMode);setTerm("");setRows([]);setStatus("");setProblem("");setBusy(false);
  }

  async function search(value=term,which=mode){
    const q=String(value||"").trim();
    const id=++requestRef.current;setRows([]);setStatus("");setProblem("");
    if(!db||!owner){setProblem(T.failed);return;}
    const tag=which==="tags"?exactHashtag(q):"";
    if(which==="tags"&&!tag){setStatus(T.invalidTag);setBusy(false);return;}
    if(which!=="tags"&&q.replace(/^@/,"").length<2){setStatus(T.short);setBusy(false);return;}
    setBusy(true);
    const current=()=>mounted.current&&requestRef.current===id;
    try{
      if(which==="people"){
        const result=await onPeopleSearch(q);
        if(current()){setRows(result?.rows||[]);setStatus((result?.rows||[]).length?"":result?.message||T.empty);}
      }else{
        const {data,error}=await db.rpc("rivyza_discovery_posts",{p_mode:which==="videos"?"video":"tag",
          p_query:which==="tags"?tag:q,p_offset:0,p_limit:100});
        if(error)throw error;
        let posts=discoveryEligible(data||[],readDiscovery(owner),blocked);
        if(which==="tags")posts=posts.filter(p=>extractHashtags(p.caption).includes(tag));
        posts=posts.slice(0,30);
        if(!posts.length){if(current())setStatus(T.empty);return;}
        const {data:creators,error:creatorError}=await db.from("profiles").select(PROFILE_FIELDS).in("id",[...new Set(posts.map(x=>x.user_id))]);
        if(creatorError)throw creatorError;
        const byId=new Map((creators||[]).map(p=>[p.id,p]));
        const visible=posts.filter(p=>byId.has(p.user_id)).map(p=>({...p,creator:byId.get(p.user_id)}));
        if(current()){setRows(visible);setStatus(visible.length?"":T.empty);}
      }
    }catch{if(current())setProblem(T.failed);}
    finally{if(current())setBusy(false);}
  }

  async function openResult(row){
    if(opening)return;
    setOpening(true);setProblem("");
    try{
      // Check again when opening an old result, in case the author changed visibility.
      if(mode==="people"){
        await onPerson(row);
      }else{
        const {data,error}=await db.rpc("rivyza_discovery_posts",{p_mode:"post",p_query:row.id,p_offset:0,p_limit:1});
        const post=discoveryEligible(data||[],readDiscovery(owner),blocked)[0];
        if(error||!post)throw error||Error("not available");
        const {data:creator,error:creatorError}=await db.from("profiles").select(PROFILE_FIELDS).eq("id",post.user_id).maybeSingle();
        if(creatorError||!creator)throw creatorError||Error("not available");
        await onPost({...post,creator});
      }
    }catch{if(mounted.current)setProblem(T.unavailable);}
    finally{if(mounted.current)setOpening(false);}
  }

  function toggle(on){
    const next=choosePersonalization(owner,on);
    if(!next){setProblem(T.saveFailed);return;}
    setPreference(next);setProblem("");onPreferences?.(next);
  }
  function reset(){
    const next=clearDiscovery(owner);
    if(!next){setProblem(T.saveFailed);return;}
    setPreference(next);setProblem("");setStatus(T.resetDone);onPreferences?.(next);
  }
  function selectTag(tag){setTerm("#"+tag);search("#"+tag,"tags");}
  return <div className="people-search-overlay" role="dialog" aria-modal="true" aria-label={T.title}>
    <style>{`
      .rv-discovery-personal{margin:12px 14px;padding:12px 14px;border:1px solid #27232e;background:#16131b;border-radius:15px}
      .rv-discovery-personal h3{margin:0 0 6px;font-size:15px}.rv-discovery-personal p{margin:0 0 10px;font-size:12px;color:#bab7c2;line-height:1.5}
      .rv-discovery-controls,.rv-discovery-tabs{display:flex;gap:7px;flex-wrap:wrap}
      .rv-discovery-controls button,.rv-discovery-tabs button,.rv-discovery-tag{border:1px solid #3c3447;border-radius:11px;color:#fff;background:#201b29;padding:9px 12px;cursor:pointer;font-weight:700}
      .rv-discovery-controls button[aria-pressed=true],.rv-discovery-tabs button[aria-pressed=true]{background:linear-gradient(130deg,#6437e8,#ce3188);border-color:#bc7aff}
      .rv-discovery-reset{margin-top:8px;border:none!important;background:transparent!important;color:#c8a9ff!important;font-size:12px;padding:4px 0!important;text-decoration:underline;font-weight:500!important}
      .rv-discovery-tabs{margin:13px 14px 0}.rv-discovery-tabs button{flex:1}
      .rv-discovery-trends{margin:8px 14px 20px}.rv-discovery-trends h3{font-size:15px;margin:12px 0 6px}.rv-discovery-trends p{font-size:12px;color:#aaa;line-height:1.4}
      .rv-discovery-tag{margin:0 6px 7px 0;text-align:left;font-weight:600;max-width:100%;overflow-wrap:anywhere}.rv-discovery-tag small{display:block;color:#bdb9c9;font-size:11px;font-weight:500}
      .rv-discovery-result-thumb{width:52px;height:58px;border-radius:9px!important;background:#24202e;display:grid;place-items:center;overflow:hidden}
      .rv-discovery-result-thumb img{width:100%;height:100%;object-fit:cover;border-radius:9px}.rv-discovery-result-thumb span{font-size:23px}
      .rv-discovery-post-copy{min-width:0;display:flex;flex-direction:column;gap:4px}
      .rv-discovery-post-copy strong{font-size:14px;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
      .rv-discovery-post-copy small{font-size:12px;color:#aca6ba}
    `}</style>
    <div className="people-search-panel">
      <header className="people-search-header"><button type="button" aria-label={T.close} onClick={onClose}>←</button><strong>{T.title}</strong><span/></header>
      <section className="rv-discovery-personal" aria-label={T.personalize}>
        <h3>{T.personalize}</h3><p>{T.privacy}</p>
        <div className="rv-discovery-controls"><button type="button" aria-pressed={!preference.personalized} onClick={()=>toggle(false)}>{T.byDate}</button>
          <button type="button" aria-pressed={preference.personalized} onClick={()=>toggle(true)}>{T.personalized}</button></div>
        <button type="button" className="rv-discovery-reset" onClick={reset}>{T.reset}</button>
      </section>
      <nav className="rv-discovery-tabs" aria-label={T.title}>
        {["people","videos","tags"].map(tab=><button key={tab} type="button" aria-pressed={mode===tab} onClick={()=>choose(tab)}>{T[tab]}</button>)}
      </nav>
      <form className="people-search-form" onSubmit={e=>{e.preventDefault();search();}}>
        <span aria-hidden="true">⌕</span><input autoFocus value={term} onChange={e=>setTerm(e.target.value)} aria-label={T.find}
          placeholder={mode==="people"?T.personPlaceholder:mode==="videos"?T.videoPlaceholder:T.tagPlaceholder} autoCapitalize="none" maxLength={100}/>
        <button type="submit" disabled={busy||opening}>{busy?"…":T.find}</button>
      </form>
      {problem&&<p role="alert" className="people-search-message">{problem}</p>}
      {status&&<p role="status" className="people-search-message">{status}</p>}
      {busy&&<p role="status" className="people-search-message">{T.busy}</p>}
      <div className="people-search-results">
        {rows.map(row=>mode==="people"?
          <button className="people-result" key={row.id} type="button" disabled={opening} onClick={()=>openResult(row)}>
            {row.avatar_url?<img src={row.avatar_url} alt="" decoding="async" loading="lazy"/>:<span className="people-result-fallback">{avatarLetter(row)}</span>}
            <span className="people-result-copy"><strong>{row.display_name||row.username}</strong><small>@{row.username}</small>{row.bio&&<em>{row.bio}</em>}</span>
            <span className="people-result-arrow">›</span>
          </button>:
          <button className="people-result" key={row.id} type="button" disabled={opening} onClick={()=>openResult(row)}>
            <span className="rv-discovery-result-thumb">
              {(row.media_type==="photo"?row.media_path:row.thumbnail_url||row.poster_url)?<img decoding="async" loading="lazy" src={row.media_type==="photo"?row.media_path:row.thumbnail_url||row.poster_url} alt=""/>:<span aria-hidden="true">▶</span>}
            </span><span className="rv-discovery-post-copy"><strong>{row.caption||postLabel(row,T)}</strong><small>{postLabel(row,T)} · {T.from} @{row.creator?.username||"RIVYZA"}</small></span>
            <span className="people-result-arrow">›</span>
          </button>)}
      </div>
      {mode==="tags"&&<section className="rv-discovery-trends">
        <h3>{T.trend}</h3><p>{T.trendNote}</p>
        {trendStatus&&<p role="status">{trendStatus}</p>}
        {trends.map(x=><button className="rv-discovery-tag" type="button" disabled={busy||opening} key={x.tag} onClick={()=>selectTag(x.tag)}>
          #{x.tag}<small>{x.count} {x.count===1?T.one:T.volume}</small>
        </button>)}
      </section>}
    </div>
  </div>;
}
