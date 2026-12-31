// RIVYZA discovery: explicit interaction signals stored only in this browser.
const KEY_PREFIX = "rivyza-discovery-v1:";
const MAX_SIGNALS = 150;
export const defaultDiscovery = () => ({version:1, personalized:false, signals:[]});

export function extractHashtags(value){
  const matches=String(value||"").normalize("NFKC").matchAll(/#([\p{L}\p{N}_]{1,48})(?![\p{L}\p{N}_])/gu);
  return [...new Set(Array.from(matches,m=>m[1].toLowerCase()))].slice(0,12);
}

function normalize(raw) {
  if(!raw||raw.version!==1)return defaultDiscovery();
  return {version:1,personalized:raw.personalized===true,signals:(Array.isArray(raw.signals)?raw.signals:[])
    .filter(x=>x&&typeof x.id==="string"&&typeof x.author==="string")
    .slice(0,MAX_SIGNALS).map(x=>({id:x.id,author:x.author,tags:(Array.isArray(x.tags)?x.tags:[]).filter(t=>typeof t==="string").slice(0,12),
      liked:x.liked===true,saved:x.saved===true,hidden:x.hidden===true,updated:Number(x.updated)||0}))};
}
function browserStorage(){try{return typeof window!=="undefined"?window.localStorage:null;}catch{return null;}}
export function readDiscovery(owner,storage=browserStorage()){
  if(!owner||!storage)return defaultDiscovery();
  try{return normalize(JSON.parse(storage.getItem(KEY_PREFIX+owner)||"null"));}catch{return defaultDiscovery();}
}
export function writeDiscovery(owner,state,storage=browserStorage()){
  if(!owner||!storage)return false;
  try{storage.setItem(KEY_PREFIX+owner,JSON.stringify(normalize(state)));return true;}catch{return false;}
}
export function choosePersonalization(owner,enabled,storage=browserStorage()){
  const state=readDiscovery(owner,storage);
  const next={...state,personalized:enabled===true,
    signals:enabled?state.signals:state.signals.filter(s=>s.hidden).map(s=>({...s,liked:false,saved:false,tags:[]}))};
  return writeDiscovery(owner,next,storage)?next:null;
}
export function clearDiscovery(owner,storage=browserStorage()){
  const next={...defaultDiscovery(),signals:readDiscovery(owner,storage).signals.filter(s=>s.hidden).map(s=>({...s,liked:false,saved:false,tags:[]}))};
  return writeDiscovery(owner,next,storage)?next:null;
}
export function rememberDiscovery(owner,post,kind,active=true,storage=browserStorage()){
  if(!owner||!post?.id||!post?.user_id||post.user_id===owner||(post.visibility&&post.visibility!=="public")||!["liked","saved","hidden"].includes(kind))return false;
  const state=readDiscovery(owner,storage);
  // No profile of likes or saves is created unless the user explicitly opted in.
  if(kind!=="hidden"&&!state.personalized)return false;
  const existing=state.signals.find(s=>s.id===post.id);
  let signal={id:post.id,author:post.user_id,tags:state.personalized?extractHashtags(post.caption):[],
    liked:false,saved:false,hidden:false,...existing,[kind]:active===true,updated:Date.now()};
  if(state.personalized)signal.tags=extractHashtags(post.caption);
  const next=[signal,...state.signals.filter(s=>s.id!==post.id)].filter(s=>s.liked||s.saved||s.hidden).slice(0,MAX_SIGNALS);
  return writeDiscovery(owner,{...state,signals:next},storage);
}
export function hiddenPosts(state){return new Set((state?.signals||[]).filter(s=>s.hidden).map(s=>s.id));}
export function hasPersonalSignals(state){return !!state?.personalized&&(state.signals||[]).some(s=>s.liked||s.saved);}
export function discoveryEligible(rows,state,blocked=[]){
  const hidden=hiddenPosts(state),blockedSet=new Set(blocked);
  return (rows||[]).filter(p=>p?.id&&p?.visibility==="public"&&!blockedSet.has(p.user_id)&&!hidden.has(p.id));
}
export function rankDiscovery(rows,state,blocked=[],now=Date.now()){
  const eligible=discoveryEligible(rows,state,blocked);
  if(!hasPersonalSignals(state))return eligible;
  const authors=new Map(),tags=new Map();
  for(const s of state.signals){
    const age=Math.max(0,(now-s.updated)/86400000),decay=1/(1+age/30);
    const weight=(s.liked?2:0)+(s.saved?3:0);
    authors.set(s.author,(authors.get(s.author)||0)+weight*decay);
    for(const tag of s.tags||[])tags.set(tag,(tags.get(tag)||0)+weight*decay);
  }
  const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x));
  const score=p=>{
    const age=Math.max(0,(now-(Date.parse(p.created_at)||0))/86400000);
    const affinity=clamp(authors.get(p.user_id)||0,6)+clamp(extractHashtags(p.caption).reduce((a,t)=>a+(tags.get(t)||0),0),8);
    return 10/(1+age/2)+affinity;
  };
  // Keep every third position reserved for a newest remaining post. This lets
  // recent or new creators surface even if the viewer has few preference signals.
  const ordered=eligible.map((row,index)=>({row,index,score:score(row)})).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.row);
  const used=new Set(),out=[];
  for(let i=0;i<eligible.length;i++){
    const source=i%3===2?eligible:ordered;const next=source.find(p=>!used.has(p.id));
    if(next){out.push(next);used.add(next.id);}
  }
  return out;
}
export function exactHashtag(value){return String(value||"").trim().normalize("NFKC").replace(/^#/,"").toLowerCase().match(/^[\p{L}\p{N}_]{1,48}$/u)?.[0]||"";}
export function recentHashtags(rows,state,blocked=[],now=Date.now()){
  const cutoff=now-7*86400000,counts=new Map();
  for(const post of discoveryEligible(rows,state,blocked)){
    if((Date.parse(post.created_at)||0)<cutoff)continue;
    for(const tag of extractHashtags(post.caption))counts.set(tag,(counts.get(tag)||0)+1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,12).map(([tag,count])=>({tag,count}));
}

