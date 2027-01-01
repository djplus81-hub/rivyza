"use client";
import {uiText} from './rivyzaLocale.mjs';
import {DIRECT_MIX_BITRATE} from './directAudioPilot.mjs';
const statusLabels={
  requested:['Solicitada','Requested'],verified:['Filtros confirmados OFF','Filters confirmed OFF'],partial:['AEC OFF; resto no confirmado','AEC OFF; other filters unconfirmed'],
  unverified:['No se confirmó AEC OFF','AEC OFF not confirmed'],rejected:['Captura no compatible','Unsupported capture'],
  'returned-normal':['Regresó al modo normal','Returned to normal mode'],'capture-error':['Error antes de verificar','Error before verification'],'not-started':['No empezó','Not started']
};
function statusText(record,lang){const x=statusLabels[record?.state];return x?uiText(lang,...x):uiText(lang,'Sin prueba','No test');}
function filterText(value,lang){return value===false?'OFF':value===true?'ON':typeof value==='string'?value:uiText(lang,'No confirmado','Unconfirmed');}
function reasonText(record,lang){
  const reason=record?.reason;
  if(reason==='processor')return uiText(lang,'Procesador de voz activo','Voice processor active');
  if(['echoCancellation','noiseSuppression','autoGainControl'].includes(reason))return ({echoCancellation:'AEC',noiseSuppression:'NS',autoGainControl:'AGC'}[reason])+': '+filterText(record.settings?.[reason],lang);
  const labels={reconnect:['Reconexión segura','Safe reconnect'],disconnect:['Conexión perdida','Connection lost'],'not-authorized':['No autorizado','Not authorized'],manual:['Regreso manual','Manual return'],'capture-error':['Error del navegador','Browser error'],'not-started':['No se pudo iniciar','Could not start']};
  return labels[reason]?uiText(lang,...labels[reason]):null;
}
export function LastAudioTrial({record,lang,onClear}){
  if(!record)return null;
  const s=record.settings||{},reason=reasonText(record,lang);
  const actual=[Number.isFinite(s.sampleRate)?Math.round(s.sampleRate/100)/10+' kHz':null,s.channelCount===2?uiText(lang,'Estéreo','Stereo'):s.channelCount===1?uiText(lang,'Mono','Mono'):null].filter(Boolean).join(' · ')||uiText(lang,'Formato no confirmado','Format unconfirmed');
  const hint=record.inputHint==='rode-label'?uiText(lang,'Etiqueta RØDE detectada','RØDE label detected'):record.inputHint==='other-label'?uiText(lang,'Etiqueta no identificada como RØDE','Label not identified as RØDE'):uiText(lang,'Etiqueta de entrada no disponible','Input label unavailable');
  return <details style={{fontSize:12,lineHeight:1.55,marginTop:10,borderTop:'1px solid #ffffff24',paddingTop:8}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>{uiText(lang,'Última prueba en este dispositivo','Last test on this device')}: {statusText(record,lang)}</summary>
    <p style={{margin:'6px 0'}}>{new Date(record.startedAt).toLocaleString()} · {reason||statusText(record,lang)}<br/>
      AEC {filterText(s.echoCancellation,lang)} · NS {filterText(s.noiseSuppression,lang)} · AGC {filterText(s.autoGainControl,lang)}<br/>
      {actual} · {record.processorActive===false?uiText(lang,'Sin compresor RIVYZA','No RIVYZA compressor'):record.processorActive===true?uiText(lang,'Procesador activo','Processor active'):uiText(lang,'Procesador no confirmado','Processor unconfirmed')}<br/>
      {hint} ({uiText(lang,'solo etiqueta, no confirma la ruta','label only, not route verification')})<br/>
      {record.requestedKbps} kb/s {uiText(lang,'solicitados','requested')}{Number.isFinite(record.measuredKbps)?' · '+record.measuredKbps+' kb/s '+uiText(lang,'medidos','measured'):''}{Number.isFinite(record.peakKbps)?' · '+uiText(lang,'máx. medido','measured peak')+' '+record.peakKbps+' kb/s':''}<br/>
      {record.codec?record.codec+' · ':''}{Number.isFinite(record.codecChannels)?uiText(lang,'Canales del códec','Codec channels')+': '+record.codecChannels+' · ':''}{typeof record.opusStereo==='boolean'?'Opus stereo '+(record.opusStereo?'ON':'OFF')+' · ':''}{Number.isFinite(record.packetsLost)?uiText(lang,'Paquetes perdidos','Packets lost')+': '+record.packetsLost+' · ':''}{Number.isFinite(record.jitterMs)?'Jitter '+record.jitterMs+' ms':''}
    </p><small style={{color:'#d6c6db'}}>{uiText(lang,'Solo se guarda este resumen local; no grabamos ni enviamos tu audio.','Only this local summary is saved; no audio is recorded or sent.')}</small>
    <button type="button" onClick={onClear} style={{display:'block',marginTop:6,color:'#fff',background:'#3b2946',border:'1px solid #83669b',borderRadius:7,padding:'5px 9px'}}>{uiText(lang,'Borrar resumen','Clear summary')}</button>
  </details>;
}
export function DirectAudioLobbyChoice({visible,selected,busy,onChange,lang,lastTrial,onClearTrial}){
  if(!visible)return null;
  return <fieldset style={{border:'1px solid #ffbd70',borderRadius:14,padding:12,margin:'12px 0',color:'#fff',background:'#2d2131'}}>
    <legend style={{fontWeight:800,padding:'0 8px',color:'#ffce9a'}}>🎧 {uiText(lang,'Prueba privada de audio','Private audio test')}</legend>
    <label style={{display:'flex',alignItems:'flex-start',gap:9,fontWeight:700,fontSize:14}}><input type="checkbox" checked={selected} disabled={busy} onChange={e=>onChange(e.target.checked)}/>{uiText(lang,'Audio DJ 256 (prueba de música)','DJ audio 256 (music test)')}</label>
    <p style={{fontSize:12,lineHeight:1.5,margin:'8px 0 0'}}>{uiText(lang,'Perfil musical histórico: 256 kb/s solicitados; filtros OFF en tu entrada y sin compresor RIVYZA. Para comparar, prueba solo música y sin invitados en cámara; puede aparecer eco. Si hay eco o falla la captura, vuelve al audio normal. Los invitados conservan su cancelación de eco.','Historical music profile: requested 256 kb/s; input filters OFF and no RIVYZA compressor. For comparison, test music only with no guests on camera; echo may occur. If echo or capture fails, return to normal audio. Guests keep echo cancellation.')}</p>
    <LastAudioTrial record={lastTrial} lang={lang} onClear={onClearTrial}/>
  </fieldset>;
}
function captureText(check,lang,record){
  if(!check||check.status==='pending')return uiText(lang,'Comprobando entrada…','Checking input…');
  if(check.status==='unverified')return uiText(lang,'AEC no confirmada','AEC not confirmed');
  if(check.status==='rejected')return uiText(lang,'Entrada no compatible','Unsupported input');
  const s=check.settings||{};
  const hz=Number.isFinite(s.sampleRate)?Math.round(s.sampleRate/100)/10+' kHz':null;
  const ch=s.channelCount===2?uiText(lang,'Estéreo','Stereo'):s.channelCount===1?uiText(lang,'Mono','Mono'):null;
  const filters=check.status==='verified'?uiText(lang,'AEC / NS / AGC OFF','AEC / NS / AGC OFF'):uiText(lang,'AEC OFF; otros filtros no confirmados','AEC OFF; other filters unconfirmed');
  return [filters,hz,ch,(DIRECT_MIX_BITRATE/1000)+' kb/s '+uiText(lang,'solicitados','requested'),Number.isFinite(record?.measuredKbps)?record.measuredKbps+' kb/s '+uiText(lang,'medidos','measured'):null].filter(Boolean).join(' · ');
}
export function DirectAudioLiveControl({visible,active,busy,check,mic,lang,onChange,lastTrial}){
  if(!visible)return null;
  const start=()=>{if(window.confirm(uiText(lang,'El LIVE se reconectará brevemente. Prueba el perfil histórico 256 con música sola y sin invitados en cámara. Si aparece eco, regresa al audio normal. ¿Continuar?','The LIVE briefly reconnects. Test the historical 256 profile with music only, no guests on camera. If echo occurs, return to normal audio. Continue?')))onChange(true);};
  if(!active)return <button type="button" disabled={busy} onClick={start} style={{flexDirection:'column'}}><span>🎧 {uiText(lang,'Audio DJ 256 (prueba)','DJ audio 256 (test)')}</span>{lastTrial&&<small style={{fontSize:10,color:'#ffdaaa'}}>{statusText(lastTrial,lang)}{reasonText(lastTrial,lang)?' · '+reasonText(lastTrial,lang):''}</small>}</button>;
  return <button type="button" disabled={busy} onClick={()=>onChange(false)} style={{flexDirection:'column',borderColor:'#ffbd70'}}><span>🎧 {uiText(lang,'Volver al audio normal','Return to normal audio')}</span><small style={{fontSize:10,lineHeight:1.35,color:'#ffdaaa'}}>{mic?captureText(check,lang,lastTrial):uiText(lang,'Entrada silenciada','Input muted')}</small></button>;
}
