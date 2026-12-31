"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";
import {useEffect,useRef,useState} from 'react';
import { ArrowLeft, Clock, Gift, Heart, RefreshCw, Film } from 'lucide-react';

const ui={
  shell:{minHeight:'100dvh',background:'#10101a',color:'#fff',padding:'calc(16px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom))'},
  panel:{border:'1px solid #363349',borderRadius:16,padding:'16px',background:'#191827',marginBottom:12},
  button:{border:'1px solid #7962bc',borderRadius:12,padding:'10px 14px',color:'#fff',background:'#30254a',cursor:'pointer',fontWeight:650},
  text:{fontSize:13,color:'#b7b2c6',lineHeight:1.45}, icon:{verticalAlign:'middle',marginRight:6}
};
function duration(n){if(n==null||!Number.isFinite(n))return '—';const s=Math.max(0,Math.floor(n));return [Math.floor(s/3600),Math.floor(s%3600/60),s%60].map(x=>String(x).padStart(2,'0')).join(':');}
function dateText(value,lang){const d=new Date(value);return !value||Number.isNaN(d.getTime())?'—':d.toLocaleString(localeFormat(lang),{dateStyle:'medium',timeStyle:'short'});}
function formatted(n,lang){return n==null||!Number.isFinite(Number(n))?'—':Number(n).toLocaleString(localeFormat(lang));}

export default function RivyzaCreatorStudio({supabase,userId,lang='es',onBack}){
  const en=lang==='en', tr=(es,english)=>uiText(lang,es,english);
  const [rooms,setRooms]=useState([]),[more,setMore]=useState(null),[detail,setDetail]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState('');
  const request=useRef(null);
  useEffect(()=>{
    fetchData(null,0,false);
    return ()=>request.current?.abort();
  },[userId,supabase]);
  async function fetchData(room,offset=0,append=false){
    request.current?.abort();
    const controller=new AbortController();request.current=controller;
    setBusy(true);setError('');
    try{
      const {data}=await supabase.auth.getSession();
      if(!data?.session?.access_token||data.session.user?.id!==userId)throw new Error(tr('Inicia sesión otra vez.','Sign in again.'));
      const params=new URLSearchParams({offset:String(offset)});if(room)params.set('room',room);
      const res=await fetch('/api/creator-studio?'+params,{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store',signal:controller.signal});
      const body=await res.json();
      if(!res.ok)throw new Error(res.status===401?tr('Inicia sesión otra vez.','Sign in again.'):tr('No se pudo cargar Studio. Intenta de nuevo.','Could not load Studio. Try again.'));
      if(controller.signal.aborted)return;
      if(room){
        setDetail(old=>append&&old?.id===body.id?{...body,candidates:[...(old.candidates||[]),...(body.candidates||[])]}:body);
      }else{
        setDetail(null);setRooms(old=>append?[...old,...body.rooms]:body.rooms);setMore(body.nextOffset);
      }
    }catch(e){if(!controller.signal.aborted)setError(e.message||tr('No se pudo cargar Studio.','Could not load Studio.'));}
    finally{if(!controller.signal.aborted)setBusy(false);}
  }
  const ranking=(title,data)=><div style={ui.panel}><strong>{title}</strong>{data==null?<p style={ui.text}>{tr('Datos no disponibles','Data unavailable')}</p>:!data.length?<p style={ui.text}>{tr('Sin actividad','No activity')}</p>:data.map((r,i)=><div key={i} style={{display:'flex',alignItems:'center',gap:8,marginTop:12}}><span style={{color:'#cfc2ff',fontWeight:800,minWidth:22}}>#{i+1}</span>{r.avatar?<img src={r.avatar} alt="" style={{width:30,height:30,borderRadius:'100%',objectFit:'cover'}}/>:null}<span style={{overflowWrap:'anywhere',flex:1}}>{r.displayName||tr('Usuario no disponible','User unavailable')}</span><strong>{formatted(r.count,lang)}</strong></div>)}</div>;
  return <main style={ui.shell}>
    <div style={{maxWidth:760,margin:'0 auto'}}>
      <header style={{display:'flex',gap:10,alignItems:'center',marginBottom:18}}>
        <button type="button" aria-label={tr('Volver','Back')} style={ui.button} onClick={()=>detail?(request.current?.abort(),setDetail(null),setBusy(false),setError('')):onBack?.()}><ArrowLeft size={19}/></button>
        <div style={{flex:1}}><strong style={{fontSize:22,background:'linear-gradient(90deg,#54ddff,#a98bff,#ff75c4)',WebkitBackgroundClip:'text',color:'transparent'}}>RIVYZA Studio</strong><div style={ui.text}>{tr('Área privada de creadores','Private creator area')}</div></div>
        <button type="button" aria-label={tr('Actualizar','Refresh')} style={ui.button} disabled={busy} onClick={()=>fetchData(detail?.id||null,0,false)}><RefreshCw size={18}/></button>
      </header>
      {error&&<p role="alert" style={{...ui.panel,color:'#ff9aa7'}}>{error}</p>}
      {busy&&<p role="status" style={ui.text}>{tr('Cargando…','Loading…')}</p>}
      {!detail?<section>
        <h2 style={{fontSize:19}}>{tr('Historial de LIVE','LIVE history')}</h2>
        <p style={ui.text}>{tr('Solo tú puedes acceder a los directos terminados de tu cuenta.','Only you can access the ended livestreams from your account.')}</p>
        {!busy&&!error&&!rooms.length?<div style={ui.panel}>{tr('Todavía no tienes LIVE terminados.','You have no ended LIVE sessions yet.')}</div>:rooms.map(r=><button type="button" key={r.id} style={{...ui.button,...ui.panel,width:'100%',textAlign:'left'}} disabled={busy} onClick={()=>fetchData(r.id)}>
          <strong style={{fontSize:16,display:'block',overflowWrap:'anywhere'}}>{r.title}</strong><span style={ui.text}>{dateText(r.startedAt,lang)} · {duration(r.duration)}</span><span style={{display:'block',marginTop:8,color:'#c2a8ff'}}>{tr('Ver estadísticas','View statistics')} →</span>
        </button>)}
        {more!==null&&<button type="button" style={ui.button} disabled={busy} onClick={()=>fetchData(null,more,true)}>{tr('Cargar más','Load more')}</button>}
      </section>:<section>
        <div style={ui.panel}><h2 style={{margin:'0 0 7px',overflowWrap:'anywhere'}}>{detail.title}</h2><div style={ui.text}>{dateText(detail.startedAt,lang)} · {tr('Finalizado','Ended')} {dateText(detail.endedAt,lang)}</div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,marginTop:16}}>
            {[[Clock,tr('Duración','Duration'),duration(detail.duration)],[Heart,'Tap Tap',formatted(detail.likes,lang)],[Gift,tr('Regalos de prueba recibidos','Test gifts received'),formatted(detail.giftCount,lang)]].map(([Icon,label,value])=><div key={label} style={{background:'#242035',padding:9,borderRadius:10,overflowWrap:'anywhere'}}><Icon size={17} color="#bf9eff"/><div style={{...ui.text,marginTop:5}}>{label}</div><strong style={{display:'block',marginTop:4}}>{value}</strong></div>)}
          </div>
        </div>
        {ranking(tr('Top Tap Tap','Top taps'),detail.topTap)}
        {ranking(tr('Top donadores · puntos de prueba','Top gift senders · test points'),detail.topGifts)}
        <div style={ui.panel}>
          <h3 style={{marginTop:0}}><Film size={18} style={ui.icon}/>{tr('Momentos de regalos grandes','Large gift moments')}</h3>
          <p style={ui.text}>{tr('Se muestran eventos de 1,000 puntos de prueba o más, incluidos los regalos a invitados. Son marcadores de tiempo, no grabaciones. La captura de video está desactivada hasta contar con aviso, consentimiento y almacenamiento privado.','Events of 1,000 test points or more, including guest gifts. These are time markers, not recordings. Video capture is disabled until notice, consent and private storage are in place.')}</p>
          {detail.candidates==null?<p style={ui.text}>{tr('No se pudieron consultar los eventos.','Events could not be loaded.')}</p>:!detail.candidates.length?<p style={ui.text}>{tr('No hay eventos de 1,000 puntos o más.','No events worth 1,000 points or more.')}</p>:detail.candidates.map((m,i)=><div key={m.key+':'+i} style={{borderTop:'1px solid #393349',marginTop:8,paddingTop:10}}>
            <strong>{duration(m.offsetSeconds)} · {formatted(m.testPoints,lang)} {tr('puntos de prueba','test points')}</strong>
            <div style={ui.text}>{m.sender?.displayName||tr('Remitente no disponible','Sender unavailable')} → {m.recipient?.displayName||tr('Destinatario no disponible','Recipient unavailable')}</div><div style={ui.text}>{tr('Sin video guardado','No saved video')}</div>
          </div>)}
          {detail.nextMarkerOffset!==null&&<button type="button" style={{...ui.button,marginTop:10}} disabled={busy} onClick={()=>fetchData(detail.id,detail.nextMarkerOffset,true)}>{tr('Cargar más momentos','Load more moments')}</button>}
        </div>
      </section>}
    </div>
  </main>;
}
