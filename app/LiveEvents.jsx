'use client';
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";

import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {CalendarDays,X,CalendarPlus} from 'lucide-react';
import {createLiveEventCalendar,toDatetimeLocal} from './liveEventsCalendar.mjs';

const styles={
  trigger:{background:'linear-gradient(135deg,#241738,#231c47)',border:'1px solid #9866d2',borderRadius:8,color:'#e8d6ff',fontWeight:700,fontSize:11,lineHeight:1.1,padding:'6px 7px',display:'inline-flex',alignItems:'center',justifyContent:'center',gap:4,cursor:'pointer',whiteSpace:'nowrap'},
  overlay:{position:'fixed',inset:0,zIndex:2147483003,display:'flex',alignItems:'flex-end',justifyContent:'center',background:'#030209b9'},
  sheet:{boxSizing:'border-box',width:'min(100%,600px)',maxHeight:'88dvh',overflow:'auto',padding:'18px 16px max(18px,env(safe-area-inset-bottom))',borderRadius:'24px 24px 0 0',background:'linear-gradient(145deg,#211335,#11152b 65%,#1b1025)',color:'#fff',border:'1px solid #664292',boxShadow:'0 -14px 60px #1700248c'},
  card:{background:'#ffffff09',border:'1px solid #8256b844',borderRadius:14,padding:13,display:'grid',gap:7,overflowWrap:'anywhere'},
  row:{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,flexWrap:'wrap'},
  btn:{border:'1px solid #c5a1ff65',background:'#34214b',borderRadius:10,color:'#fff',padding:'9px 12px',fontWeight:650,cursor:'pointer',fontSize:13},
  primary:{border:'1px solid #c5a1ff65',background:'linear-gradient(110deg,#7d42eb,#bc309b)',borderRadius:10,color:'#fff',padding:'9px 12px',fontWeight:750,cursor:'pointer',fontSize:13},
  text:{color:'#d0b9eb',fontSize:12,lineHeight:1.5},
  input:{boxSizing:'border-box',width:'100%',padding:'12px 10px',background:'#0e1021',color:'#fff',border:'1px solid #65458a',borderRadius:10,fontSize:15,colorScheme:'dark'},
  danger:{border:'1px solid #ba6f8e66',background:'#39203b',borderRadius:10,color:'#ffb9c8',padding:'9px 12px',fontSize:12,fontWeight:650,cursor:'pointer'}
};
const initialDate = () => toDatetimeLocal(Date.now()+3600000);
const pushEnabled = process.env.NEXT_PUBLIC_RIVYZA_EVENTS_PUSH_ENABLED === '1';

export default function LiveEvents({db,userId,lang='es'}){
  const en=lang==='en';
  const tr=(es,eng)=>uiText(lang,es,eng);
  const [open,setOpen]=useState(false),[createOpen,setCreateOpen]=useState(false);
  const [events,setEvents]=useState([]),[registered,setRegistered]=useState(new Set()),[hosts,setHosts]=useState({});
  const [loading,setLoading]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[starts,setStarts]=useState(initialDate);
  const [pushWanted,setPushWanted]=useState(false);
  const serial=useRef(0),closeRef=useRef(null),triggerRef=useRef(null),sheetRef=useRef(null),lock=useRef(false);
  const close=()=>{if(lock.current)return;setOpen(false);setCreateOpen(false);setError('');setNotice('');triggerRef.current?.focus();};

  async function refresh(){
    if(!db||!userId)return;
    const req=++serial.current;
    setLoading(true);setError('');
    try{
      const since=new Date(Date.now()-3600000).toISOString();
      const [eventRows,registrationRows]=await Promise.all([
        db.from('rivyza_live_events').select('id,host_id,title,description,starts_at,status').gte('starts_at',since).order('starts_at',{ascending:true}).limit(80),
        db.from('rivyza_live_event_registrations').select('event_id').eq('user_id',userId)
      ]);
      if(eventRows.error||registrationRows.error)throw eventRows.error||registrationRows.error;
      const rows=eventRows.data||[],ids=[...new Set(rows.map(e=>e.host_id))];
      let byHost={};
      if(ids.length){const p=await db.from('profiles').select('id,username,display_name').in('id',ids);if(!p.error)byHost=Object.fromEntries((p.data||[]).map(row=>[row.id,row]));}
      if(req!==serial.current)return;
      setEvents(rows);setRegistered(new Set((registrationRows.data||[]).map(r=>r.event_id)));setHosts(byHost);
    }catch{if(req===serial.current)setError(tr('No se pudo cargar el calendario. Intenta nuevamente.','Could not load LIVE events. Please retry.'));}
    finally{if(req===serial.current)setLoading(false);}
  }

  useEffect(()=>{
    if(!open)return;
    setPushWanted(false);
    refresh();
    closeRef.current?.focus();
    const keyboard=e=>{
      if(e.key==='Escape'&&!lock.current){e.preventDefault();setOpen(false);setCreateOpen(false);triggerRef.current?.focus();}
      if(e.key==='Tab'){
        const items=sheetRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href]');
        if(!items?.length)return;
        if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items[items.length-1].focus();}
        else if(!e.shiftKey&&document.activeElement===items[items.length-1]){e.preventDefault();items[0].focus();}
      }
    };
    window.addEventListener('keydown',keyboard);
    return()=>{serial.current++;window.removeEventListener('keydown',keyboard);};
  },[open,db,userId,lang]);
  useEffect(()=>{setEvents([]);setRegistered(new Set());setHosts({});setNotice('');setError('');setOpen(false);setCreateOpen(false);serial.current++;},[userId]);

  async function run(operation){
    if(lock.current)return;
    lock.current=true;setBusy(true);setNotice('');setError('');
    try{
      const {data:{user},error:authError}=await db.auth.getUser();
      if(authError||user?.id!==userId)throw Error('auth');
      const result=await operation();
      if(result?.error)throw result.error;
      if(result?.data===null&&result?.mustReturn)throw Error('no result');
      await refresh();
      return true;
    }catch(e){
      setError(e?.code==='23505'?tr('Ya existe un evento a esa hora o ya estás registrado.','That time or registration already exists.'):
        tr('No se pudo guardar el cambio. Revisa la sesión o vuelve a intentarlo.','Could not save your change. Please check your session and retry.'));
      return false;
    }finally{lock.current=false;setBusy(false);}
  }
  async function createEvent(e){
    e.preventDefault();
    const name=title.trim(),value=new Date(starts).getTime();
    if(!name||name.length>100||description.length>500||!Number.isFinite(value)||value<Date.now()+6*60000||value>Date.now()+179*86400000){setError(tr('Ingresa un título y una fecha válida (entre 6 minutos y 179 días).','Enter a title and valid date (6 minutes to 179 days ahead).'));return;}
    if(await run(()=>db.from('rivyza_live_events').insert({host_id:userId,title:name,description:description.trim(),starts_at:new Date(value).toISOString()}))){
      setCreateOpen(false);setTitle('');setDescription('');setStarts(initialDate());setNotice(tr('Evento creado. No comenzará automáticamente: abre tu LIVE a la hora acordada.','Event created. It will not start automatically: go LIVE at the scheduled time.'));
    }
  }
  async function toggleRegistration(event){
    const had=registered.has(event.id);
    if(await run(()=>had
      ?db.from('rivyza_live_event_registrations').delete().eq('event_id',event.id).eq('user_id',userId)
      :db.from('rivyza_live_event_registrations').insert({event_id:event.id,user_id:userId,reminder_requested:pushEnabled&&pushWanted}))){
      setNotice(had?tr('Registro cancelado.','Registration cancelled.'):tr('Registrado. Agrega el evento a tu calendario para recibir un recordatorio.','Registered. Add the event to your calendar to receive a reminder.'));
    }
  }
  async function cancelEvent(event){
    if(!window.confirm(tr('¿Cancelar este evento programado?','Cancel this scheduled event?')))return;
    if(await run(async()=>{const result=await db.from('rivyza_live_events').update({status:'cancelled'}).eq('id',event.id).eq('host_id',userId).select('id').maybeSingle();return {...result,mustReturn:true};})){
      setNotice(tr('Evento cancelado. Avisa a tus invitados si ya lo habían agregado a su calendario externo.','Event cancelled. Notify guests who already saved it to their external calendars.'));
    }
  }
  function downloadCalendar(event){
    try{
      const blob=new Blob([createLiveEventCalendar(event)],{type:'text/calendar;charset=utf-8'});
      const href=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=href;a.download='RIVYZA-LIVE-'+event.id+'.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
      setNotice(tr('Evento descargado. Ábrelo en tu calendario y confirma para activar el aviso de 15 minutos.','Event downloaded. Open it in your calendar and confirm the 15-minute reminder.'));
    }catch{setError(tr('Tu navegador no pudo descargar el calendario.','Your browser could not download the calendar.'));}
  }
  function dateLabel(value){
    return new Intl.DateTimeFormat(en?'en-US':'es-419',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
  }
  const own=event=>event.host_id===userId;
  if(!userId)return null;
  return <>
    <button ref={triggerRef} type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={tr('Eventos LIVE','LIVE events')} onClick={()=>setOpen(true)} style={styles.trigger}>
      <CalendarDays size={15}/><span>{tr('Eventos','Events')}</span>
    </button>
    {open&&typeof document!=='undefined'&&createPortal(<div style={styles.overlay} onClick={close}><section ref={sheetRef} role="dialog" aria-modal="true" aria-labelledby="rv-live-events-heading" style={styles.sheet} onClick={e=>e.stopPropagation()}>
      <div style={styles.row}><h2 id="rv-live-events-heading" style={{margin:0,fontSize:21}}>{tr('Eventos LIVE','LIVE events')}</h2><button ref={closeRef} type="button" aria-label={tr('Cerrar','Close')} disabled={busy} style={styles.btn} onClick={close}><X size={17}/></button></div>
      <p style={styles.text}>{tr('Programa un LIVE o reserva uno que te interese. Las horas aparecen en la zona horaria de tu dispositivo.','Schedule a LIVE or reserve one you want to attend. Times are displayed in your device’s time zone.')}</p>
      <div style={styles.row}><button type="button" style={styles.primary} disabled={busy||!db} onClick={()=>{setCreateOpen(v=>!v);setError('');}}>{createOpen?tr('Cerrar formulario','Close form'):tr('+ Programar LIVE','+ Schedule LIVE')}</button><button type="button" aria-label={tr('Actualizar eventos','Refresh events')} style={styles.btn} disabled={loading||busy} onClick={refresh}>↻</button></div>
      {createOpen&&<form onSubmit={createEvent} style={{...styles.card,marginTop:12}}>
        <label>{tr('Título','Title')}<input style={styles.input} value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required placeholder={tr('Ej. Batalla de fin de semana','E.g. Weekend battle')}/></label>
        <label>{tr('Descripción (opcional)','Description (optional)')}<textarea style={styles.input} value={description} onChange={e=>setDescription(e.target.value)} maxLength={500} rows={3}/></label>
        <label>{tr('Fecha y hora','Date and time')}<input type="datetime-local" style={styles.input} value={starts} onChange={e=>setStarts(e.target.value)} min={toDatetimeLocal(Date.now()+6*60000)} max={toDatetimeLocal(Date.now()+179*86400000)} required/></label>
        <small style={styles.text}>{tr('En perfiles privados, solo tus amigos mutuos ven el evento. No se activa la cámara automáticamente.','For private profiles, only mutual friends see the event. The camera never turns on automatically.')}</small>
        <button type="submit" style={styles.primary} disabled={busy}>{busy?'…':tr('Publicar evento','Publish event')}</button>
      </form>}
      {pushEnabled&&<label style={{...styles.text,display:'block',marginTop:12}}><input type="checkbox" checked={pushWanted} onChange={e=>setPushWanted(e.target.checked)}/> {tr('También recibir aviso push 15 minutos antes al registrarme (si las notificaciones están activadas).','Also request a web push reminder 15 minutes before when registering (if notifications are enabled).')}</label>}
      {error&&<p role="alert" style={{...styles.text,color:'#ffb9c8'}}>{error}</p>}
      {notice&&<p role="status" style={{...styles.text,color:'#b7edd8'}}>{notice}</p>}
      <div style={{display:'grid',gap:10,marginTop:14}}>
        {loading&&!events.length&&<p role="status" style={styles.text}>{tr('Cargando eventos…','Loading events…')}</p>}
        {!loading&&!events.length&&!error&&<p style={styles.text}>{tr('Todavía no hay eventos anunciados. ¡Programa el primero!','There are no announced events yet. Schedule the first one!')}</p>}
        {events.map(event=>{
          const registeredHere=registered.has(event.id),past=new Date(event.starts_at).getTime()<Date.now(),cancelled=event.status==='cancelled';
          const host=hosts[event.host_id];
          return <article key={event.id} style={styles.card}>
            <div style={styles.row}><strong style={{fontSize:16}}>{event.title}</strong><small style={styles.text}>{cancelled?tr('Cancelado','Cancelled'):own(event)?tr('Tu evento','Your event'):registeredHere?tr('Registrado','Registered'):tr('Programado','Scheduled')}</small></div>
            <div style={{color:'#deccfa',fontSize:13}}><CalendarDays size={13} style={{verticalAlign:'middle',marginRight:5}}/>{dateLabel(event.starts_at)}{host&&<span> · {host.display_name||host.username}</span>}</div>
            {event.description&&<p style={{margin:0,whiteSpace:'pre-wrap',fontSize:13}}>{event.description}</p>}
            {!cancelled&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {!own(event)&&(!past||registeredHere)&&<button type="button" disabled={busy} style={registeredHere?styles.btn:styles.primary} onClick={()=>toggleRegistration(event)}>{registeredHere?tr('✓ Cancelar registro','✓ Cancel registration'):tr('Registrarme','Register')}</button>}
              {!past&&(own(event)||registeredHere)&&<button type="button" disabled={busy} style={styles.btn} onClick={()=>downloadCalendar(event)}><CalendarPlus size={14} style={{verticalAlign:'middle',marginRight:5}}/>{tr('Mi calendario','My calendar')}</button>}
              {own(event)&&!past&&<button type="button" disabled={busy} style={styles.danger} onClick={()=>cancelEvent(event)}>{tr('Cancelar evento','Cancel event')}</button>}
            </div>}
          </article>;
        })}
      </div>
    </section></div>,document.body)}
  </>;
}
