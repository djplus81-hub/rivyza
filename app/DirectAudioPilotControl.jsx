"use client";
import {uiText} from './rivyzaLocale.mjs';
import {DIRECT_MIX_BITRATE,directAudioMode} from './directAudioPilot.mjs';
const statusLabels={
  requested:['Solicitada','Requested'],verified:['Filtros verificados','Filters verified'],partial:['AEC verificada; resto no confirmado','AEC verified; other filters unconfirmed'],
  unverified:['No se confirmó AEC solicitada','Requested AEC not confirmed'],rejected:['Captura no compatible','Unsupported capture'],
  'returned-normal':['Regresó al modo normal','Returned to normal mode'],'capture-error':['Error antes de verificar','Error before verification'],'not-started':['No empezó','Not started']
};
function profileText(mode,lang){return mode==='conversation'?uiText(lang,'Conversación 256 · AEC ON','Conversation 256 · AEC ON'):uiText(lang,'Música 256 · AEC OFF','Music 256 · AEC OFF');}
function statusText(record,lang){const x=statusLabels[record?.state];return x?uiText(lang,...x):uiText(lang,'Sin prueba','No test');}
function issueText(record,lang){
 const labels={audioinput:['Micrófono/entrada','Microphone/input'],videoinput:['Cámara','Camera'],audiooutput:['Salida de audio','Audio output'],'media-unknown':['Dispositivo no identificado','Unidentified media device'],'room-or-publish':['Conexión o publicación (sin origen confirmado)','Connection or publishing (source unconfirmed)'],'transport-reconnect':['Reconexión','Reconnecting'],'transport-disconnect':['Conexión perdida','Disconnected']};
 const source=labels[record?.issueSource];if(!source)return null;
 const reasons={PermissionDenied:['Permiso denegado','Permission denied'],NotFound:['No disponible','Not available'],DeviceInUse:['Dispositivo ocupado/no legible','Device busy/unreadable'],Other:['Otro error del dispositivo','Other device error']};
 const reason=reasons[record?.mediaFailure];return uiText(lang,...source)+(reason?' · '+uiText(lang,...reason):'');
}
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
  const s=record.settings||{},reason=reasonText(record,lang),issue=issueText(record,lang);
  const actual=[Number.isFinite(s.sampleRate)?Math.round(s.sampleRate/100)/10+' kHz':null,s.channelCount===2?uiText(lang,'Estéreo','Stereo'):s.channelCount===1?uiText(lang,'Mono','Mono'):null].filter(Boolean).join(' · ')||uiText(lang,'Formato no confirmado','Format unconfirmed');
  const hint=record.inputHint==='rode-label'?uiText(lang,'Etiqueta RØDE detectada','RØDE label detected'):record.inputHint==='other-label'?uiText(lang,'Etiqueta no identificada como RØDE','Label not identified as RØDE'):uiText(lang,'Etiqueta de entrada no disponible','Input label unavailable');
  return <details style={{fontSize:12,lineHeight:1.55,marginTop:10,borderTop:'1px solid #ffffff24',paddingTop:8}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>{uiText(lang,'Última prueba en este dispositivo','Last test on this device')}: {statusText(record,lang)}</summary>
    <p style={{margin:'6px 0'}}>{new Date(record.startedAt).toLocaleString()} · {profileText(record.profile,lang)} · {reason||statusText(record,lang)}<br/>
      AEC {filterText(s.echoCancellation,lang)} · NS {filterText(s.noiseSuppression,lang)} · AGC {filterText(s.autoGainControl,lang)}<br/>
      {actual} · {record.processorActive===false?uiText(lang,'Sin compresor RIVYZA','No RIVYZA compressor'):record.processorActive===true?uiText(lang,'Procesador activo','Processor active'):uiText(lang,'Procesador no confirmado','Processor unconfirmed')}<br/>
      {hint} ({uiText(lang,'solo etiqueta, no confirma la ruta','label only, not route verification')})<br/>
      {record.requestedKbps} kb/s {uiText(lang,'solicitados','requested')} · RED {uiText(lang,'solicitado','requested')}{Number.isFinite(record.measuredKbps)?' · '+record.measuredKbps+' kb/s '+uiText(lang,'medidos','measured'):''}{Number.isFinite(record.peakKbps)?' · '+uiText(lang,'máx. medido','measured peak')+' '+record.peakKbps+' kb/s':''}<br/>
      {record.codec?record.codec+' · ':''}{Number.isFinite(record.codecChannels)?uiText(lang,'Canales del códec','Codec channels')+': '+record.codecChannels+' · ':''}{typeof record.opusStereo==='boolean'?'Opus stereo '+(record.opusStereo?'ON':'OFF')+' · ':''}{Number.isFinite(record.packetsLost)?uiText(lang,'Paquetes perdidos','Packets lost')+': '+record.packetsLost+' · ':''}{Number.isFinite(record.jitterMs)?'Jitter '+record.jitterMs+' ms':''}
      <br/>{Number.isFinite(record.firstRtpMs)?uiText(lang,'Primer RTP observado','First observed RTP')+': '+(record.firstRtpMs/1000).toFixed(1)+' s · ':''}{Number.isFinite(record.startupMinKbps)?uiText(lang,'Mín. inicial medido','Startup min measured')+': '+record.startupMinKbps+' kb/s · ':''}{Number.isFinite(record.startupPeakJitterMs)?uiText(lang,'Jitter inicial máx.','Startup peak jitter')+': '+record.startupPeakJitterMs+' ms · ':''}{Number.isFinite(record.startupPacketsLost)?uiText(lang,'Pérdidas iniciales observadas','Observed startup loss')+': '+record.startupPacketsLost+' · ':''}{Number.isFinite(record.peakRttMs)?'RTT máx. '+record.peakRttMs+' ms · ':''}{Number.isFinite(record.stallIntervals)?uiText(lang,'Intervalos sin RTP activo','Active intervals without RTP')+': '+record.stallIntervals:''}
      {issue&&<><br/><strong style={{color:'#ffdaaa'}}>{uiText(lang,'Último incidente','Last incident')}: {issue} {Number.isFinite(record.issueAt)?new Date(record.issueAt).toLocaleTimeString():''}</strong></>}
    </p><small style={{color:'#d6c6db'}}>{uiText(lang,'Solo se guarda este resumen local; no grabamos ni enviamos tu audio. Los datos RTP describen el enlace anfitrión-servidor, no la reproducción del invitado.','Only this local summary is saved; no audio is recorded or sent. RTP stats describe the host-to-server link, not a guest’s playback.')}</small>
    <button type="button" onClick={onClear} style={{display:'block',marginTop:6,color:'#fff',background:'#3b2946',border:'1px solid #83669b',borderRadius:7,padding:'5px 9px'}}>{uiText(lang,'Borrar resumen','Clear summary')}</button>
  </details>;
}
export function DirectAudioLobbyChoice({visible,selected,busy,onChange,lang,lastTrial,onClearTrial}){
  if(!visible)return null;
  return <fieldset style={{border:'1px solid #ffbd70',borderRadius:14,padding:12,margin:'12px 0',color:'#fff',background:'#2d2131'}}>
    <legend style={{fontWeight:800,padding:'0 8px',color:'#ffce9a'}}>🎧 {uiText(lang,'Prueba privada de audio','Private audio test')}</legend>
    {[false,'music','conversation'].map(mode=><label key={String(mode)} style={{display:'flex',alignItems:'flex-start',gap:9,fontWeight:700,fontSize:14,margin:'8px 0'}}><input type="radio" name="rivyza-private-audio-profile" checked={directAudioMode(selected)===(mode||null)} disabled={busy} onChange={()=>onChange(mode)}/>{mode?profileText(mode,lang):uiText(lang,'Audio normal','Normal audio')}</label>)}
    <p style={{fontSize:12,lineHeight:1.5,margin:'8px 0 0'}}>{uiText(lang,'Ambas pruebas solicitan 256 kb/s, NS/AGC OFF y sin compresor RIVYZA. Música usa AEC OFF: compara música sola, sin invitados en cámara; puede aparecer eco. Conversación solicita AEC ON: contrasta eco y nitidez con invitados; puede cambiar la música. Los invitados mantienen su configuración. Si no se confirman los filtros, se restaura el modo normal; si hay un error de entrada, puedes volver manualmente.','Both tests request 256 kb/s, NS/AGC OFF and no RIVYZA compressor. Music uses AEC OFF: compare music only with no guests on camera; echo may occur. Conversation requests AEC ON: compare echo and fidelity with guests; music may change. Guests keep their settings. If the filters cannot be verified, normal audio is restored; if there is an input error, you can return manually.')}</p>
    <LastAudioTrial record={lastTrial} lang={lang} onClear={onClearTrial}/>
  </fieldset>;
}
function captureText(check,lang,record,mode){
  if(!check||check.status==='pending')return uiText(lang,'Comprobando entrada…','Checking input…');
  if(check.status==='unverified')return uiText(lang,'AEC solicitada no confirmada','Requested AEC not confirmed');
  if(check.status==='rejected')return uiText(lang,'Entrada no compatible','Unsupported input');
  const s=check.settings||{};
  const hz=Number.isFinite(s.sampleRate)?Math.round(s.sampleRate/100)/10+' kHz':null;
  const ch=s.channelCount===2?uiText(lang,'Estéreo','Stereo'):s.channelCount===1?uiText(lang,'Mono','Mono'):null;
  const aec='AEC '+(mode==='conversation'?'ON':'OFF');
  const filters=check.status==='verified'?aec+' · NS / AGC OFF':aec+'; '+uiText(lang,'otros filtros no confirmados','other filters unconfirmed');
  return [filters,hz,ch,(DIRECT_MIX_BITRATE/1000)+' kb/s '+uiText(lang,'solicitados','requested'),Number.isFinite(record?.measuredKbps)?record.measuredKbps+' kb/s '+uiText(lang,'medidos','measured'):null].filter(Boolean).join(' · ');
}
export function DirectAudioLiveControl({visible,active,busy,check,mic,lang,onChange,lastTrial}){
  if(!visible)return null;
  const start=mode=>{const message=mode==='conversation'?uiText(lang,'El LIVE se reconectará brevemente. Se solicitará audio 256 con cancelación de eco ON; compara con un invitado si mejora el eco y cómo suena la música. ¿Continuar?','The LIVE briefly reconnects. Audio 256 with echo cancellation ON will be requested; compare with a guest whether echo improves and how music sounds. Continue?'):uiText(lang,'El LIVE se reconectará brevemente. Prueba 256 con música sola, sin invitados en cámara. Puede aparecer eco. ¿Continuar?','The LIVE briefly reconnects. Test 256 with music only, no guests on camera. Echo may occur. Continue?');if(window.confirm(message))onChange(mode);};
  const mode=directAudioMode(active),issue=issueText(lastTrial,lang);
  return <>
    {mode?<button type="button" disabled={busy} onClick={()=>onChange(false)} style={{flexDirection:'column',borderColor:'#ffbd70'}}><span>🎧 {profileText(mode,lang)}</span><small style={{fontSize:10,lineHeight:1.35,color:'#ffdaaa'}}>{mic?captureText(check,lang,lastTrial,mode):lastTrial?.state==='capture-error'?uiText(lang,'Error de entrada','Input error'):uiText(lang,'Entrada silenciada o pendiente','Input muted or pending')}</small><small>{uiText(lang,'Volver al audio normal','Return to normal audio')}</small>{issue&&<small style={{fontSize:10,color:'#ffdaaa'}}>{uiText(lang,'Último incidente','Last incident')}: {issue}</small>}</button>:null}
    {['music','conversation'].filter(next=>next!==mode).map(next=><button key={next} type="button" disabled={busy} onClick={()=>start(next)} style={{flexDirection:'column'}}><span>🎧 {profileText(next,lang)}</span>{!mode&&lastTrial?.profile===next&&<small style={{fontSize:10,color:'#ffdaaa'}}>{statusText(lastTrial,lang)}{reasonText(lastTrial,lang)?' · '+reasonText(lastTrial,lang):''}{issue?' · '+issue:''}</small>}</button>)}
  </>;
}
