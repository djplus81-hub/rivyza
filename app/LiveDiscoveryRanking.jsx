"use client";
import {uiText,localeFormat} from "./rivyzaLocale.mjs";
import {rankActiveLives,tapCount} from './liveDiscoveryRanking.mjs';
const display=(v,lang)=>new Intl.NumberFormat(localeFormat(lang),{notation:'compact',maximumFractionDigits:1}).format(tapCount(v));
function Portrait({room,size=36}){
 const style={width:size,height:size,borderRadius:'50%',flexShrink:0,objectFit:'cover',border:'2px solid #d964d7',boxSizing:'border-box'};
 return room.host_avatar?<img src={room.host_avatar} alt="" loading="lazy" style={style}/>:<span style={{...style,display:'grid',placeItems:'center',background:'#321c54',fontWeight:900}}>{String(room.host_name||'R').slice(0,1).toUpperCase()}</span>;
}
export function LiveRankingStrip({rooms,viewer,lang='es',onEnter}){
 const list=rankActiveLives(rooms).filter(r=>r.host_id!==viewer);
 if(!list.length)return null;
 const en=lang==='en';
 return <aside aria-label={uiText(lang,"LIVE destacados por Tap Tap","Top live streams")} style={{position:'fixed',zIndex:19,top:64,left:'50%',transform:'translateX(-50%)',width:'min(560px,100vw)',boxSizing:'border-box',background:'linear-gradient(100deg,#120d22ef,#211027ef)',borderBottom:'1px solid #77468c',padding:'4px 8px 5px',display:'flex',alignItems:'center',gap:7,pointerEvents:'auto'}}>
  <span aria-hidden="true" style={{fontSize:10,color:'#ffcc78',fontWeight:900,whiteSpace:'nowrap'}}>🏆 TOP<br/>LIVE</span>
  <div style={{display:'flex',alignItems:'center',gap:6,overflowX:'auto',scrollbarWidth:'none',minWidth:0,flex:1,touchAction:'pan-x'}}>
   {list.map((r,i)=><button key={r.id} type="button" onClick={()=>onEnter(r.id)} aria-label={`#${i+1} ${r.host_name||'LIVE'} · ${tapCount(r.tap_taps)} Tap Tap`} style={{flex:'0 0 auto',display:'flex',gap:5,alignItems:'center',background:i===0?'linear-gradient(120deg,#533626,#362044)':'#272137',border:i===0?'1px solid #ffcd71':'1px solid #5d426f',borderRadius:12,color:'#fff',textAlign:'left',padding:'4px 8px',maxWidth:142}}>
     <Portrait room={r} size={27}/><span style={{minWidth:0,display:'block'}}><strong style={{display:'block',fontSize:10,whiteSpace:'nowrap',textOverflow:'ellipsis',overflow:'hidden'}}>#{i+1} {r.host_name||'LIVE'}</strong><small style={{fontSize:10,color:'#f6c675',whiteSpace:'nowrap'}}>♥ {display(r.tap_taps,lang)}</small></span>
   </button>)}
  </div>
 </aside>;
}
export function DjLiveDirectory({rooms,query='',lang='es',viewer,onEnter,onStartDj}){
 const en=lang==='en',safe=String(query).trim().toLowerCase();
 const sorted=rankActiveLives(rooms).filter(r=>r.category==='dj');
 const list=sorted.filter(r=>!safe||(`${r.host_name||''} ${r.title||''}`).toLowerCase().includes(safe));
 return <section aria-label="DJ LIVE" style={{flex:'1 1 auto',minHeight:0,overflowY:'auto',padding:'12px 14px 100px',color:'#fff'}}>
  <div style={{borderRadius:18,padding:'18px 14px',background:'radial-gradient(ellipse at 20% 0%,#7238b9,#251735 50%,#11101c)',border:'1px solid #a076da'}}>
   <span style={{fontSize:28}}>🎧</span><h2 style={{fontSize:23,margin:'5px 0'}}>DJ LIVE</h2>
   <p style={{color:'#d9c6f5',margin:0,fontSize:13,lineHeight:1.4}}>{uiText(lang,"Descubre los DJs que están en vivo. El orden se basa en los Tap Tap de esa transmisión.","Discover DJs broadcasting live. Ranked by Tap Tap received during the current LIVE.")}</p>
   {viewer&&onStartDj&&<button type="button" onClick={onStartDj} style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,marginTop:16,width:'100%',minHeight:46,borderRadius:12,border:'1px solid #a077ff',background:'linear-gradient(110deg,#6133de,#d32d9c)',color:'#fff',fontWeight:800,fontSize:15,boxShadow:'0 3px 12px #ad4be858'}}><span aria-hidden="true">🎧</span>{uiText(lang,"Iniciar DJ LIVE","Start DJ LIVE")}</button>}

  </div>
  {!list.length?<p style={{textAlign:'center',padding:25,color:'#c6b6d8'}}>{uiText(lang,"No hay DJs en vivo ahora mismo.","No DJs are live right now.")}</p>:
   list.map(r=><button type="button" key={r.id} onClick={()=>onEnter(r.id)} style={{marginTop:10,width:'100%',display:'flex',alignItems:'center',gap:10,textAlign:'left',padding:'12px',borderRadius:15,background:'#22182f',color:'#fff',border:'1px solid #67448c'}}>
    <span style={{fontWeight:900,color:'#f9cd70',fontSize:14,minWidth:24}}>#{sorted.findIndex(x=>x.id===r.id)+1}</span><Portrait room={r} size={48}/>
    <span style={{flex:1,minWidth:0}}><strong style={{display:'block',fontSize:15,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.host_name||'DJ'}</strong><small style={{color:'#cbb6e0',display:'block'}}>{r.title||'DJ LIVE'}</small><small style={{color:'#ffb5e7',fontWeight:700}}>● LIVE · ♥ {display(r.tap_taps,lang)} Tap Tap</small></span>
    <span style={{fontSize:12,fontWeight:800,color:'#fff',borderRadius:12,padding:'8px',background:'linear-gradient(110deg,#7740f0,#cf2587)'}}>{r.host_id===viewer?(uiText(lang,"Tu LIVE","Your LIVE")):(uiText(lang,"Entrar","Enter"))}</span>
   </button>)
  }
 </section>;
}
