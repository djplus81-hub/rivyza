"use client";
import {uiText} from './rivyzaLocale.mjs';
import {directAudioMode} from './directAudioPilot.mjs';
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
  return <details className="rivyza-private-audio-details" style={{gridColumn:'1/-1',fontSize:12,lineHeight:1.55,border:'1px solid #ffffff24',borderRadius:10,padding:'8px 10px',color:'#d6c6db'}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>{uiText(lang,'Diagnóstico de audio','Audio diagnostics')}</summary>
    <p style={{margin:'6px 0'}}>{new Date(record.startedAt).toLocaleString()} · {profileText(record.profile,lang)} · {reason||statusText(record,lang)}<br/>
      AEC {filterText(s.echoCancellation,lang)} · NS {filterText(s.noiseSuppression,lang)} · AGC {filterText(s.autoGainControl,lang)}<br/>
      {actual} · {record.processorActive===false?uiText(lang,'Sin compresor RIVYZA','No RIVYZA compressor'):record.processorActive===true?uiText(lang,'Procesador activo','Processor active'):uiText(lang,'Procesador no confirmado','Processor unconfirmed')}<br/>
      {hint} ({uiText(lang,'solo etiqueta, no confirma la ruta','label only, not route verification')})<br/>
      {record.requestedKbps} kb/s {uiText(lang,'solicitados','requested')} · RED {uiText(lang,'solicitado','requested')}{Number.isFinite(record.measuredKbps)?' · '+record.measuredKbps+' kb/s '+uiText(lang,'medidos','measured'):''}{Number.isFinite(record.peakKbps)?' · '+uiText(lang,'máx. medido','measured peak')+' '+record.peakKbps+' kb/s':''}<br/>
      {record.codec?record.codec+' · ':''}{Number.isFinite(record.codecChannels)?uiText(lang,'Canales del códec','Codec channels')+': '+record.codecChannels+' · ':''}{typeof record.opusStereo==='boolean'?'Opus stereo '+(record.opusStereo?'ON':'OFF')+' · ':''}{Number.isFinite(record.packetsLost)?uiText(lang,'Paquetes perdidos','Packets lost')+': '+record.packetsLost+' · ':''}{Number.isFinite(record.jitterMs)?'Jitter '+record.jitterMs+' ms':''}
      <br/>{Number.isFinite(record.firstRtpMs)?uiText(lang,'Primer RTP observado','First observed RTP')+': '+(record.firstRtpMs/1000).toFixed(1)+' s · ':''}{Number.isFinite(record.startupMinKbps)?uiText(lang,'Mín. inicial medido','Startup min measured')+': '+record.startupMinKbps+' kb/s · ':''}{Number.isFinite(record.startupPeakJitterMs)?uiText(lang,'Jitter inicial máx.','Startup peak jitter')+': '+record.startupPeakJitterMs+' ms · ':''}{Number.isFinite(record.startupPacketsLost)?uiText(lang,'Pérdidas iniciales observadas','Observed startup loss')+': '+record.startupPacketsLost+' · ':''}{Number.isFinite(record.peakRttMs)?'RTT máx. '+record.peakRttMs+' ms · ':''}{Number.isFinite(record.stallIntervals)?uiText(lang,'Intervalos sin RTP activo','Active intervals without RTP')+': '+record.stallIntervals:''}
      {issue&&<><br/><strong style={{color:'#ffdaaa'}}>{uiText(lang,'Último incidente','Last incident')}: {issue} {Number.isFinite(record.issueAt)?new Date(record.issueAt).toLocaleTimeString():''}</strong></>}
    </p><small style={{color:'#d6c6db'}}>{uiText(lang,'Solo se guarda este resumen local; no grabamos ni enviamos tu audio. Los datos RTP describen el enlace anfitrión-servidor, no la reproducción del invitado.','Only this local summary is saved; no audio is recorded or sent. RTP stats describe the host-to-server link, not a guest’s playback.')}</small>
    {onClear&&<button type="button" onClick={onClear} style={{display:'block',marginTop:6,color:'#fff',background:'#3b2946',border:'1px solid #83669b',borderRadius:7,padding:'5px 9px'}}>{uiText(lang,'Borrar resumen','Clear summary')}</button>}
  </details>;
}
export function DirectAudioLobbyChoice({visible,selected,busy,onChange,lang}){
  if(!visible)return null;
  return <fieldset className="rivyza-creator-audio" style={{border:'1px solid #5b4274',borderRadius:12,padding:8,margin:0,minWidth:0,color:'#fff',background:'#21172b'}}>
    <legend style={{fontWeight:800,padding:'0 6px'}}>🎧 {uiText(lang,'Audio','Audio')}</legend>
    <div style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:7}}>
      {[false,'conversation'].map(mode=>{
        const checked=directAudioMode(selected)===(mode||null);
        return <label key={String(mode)} style={{display:'flex',alignItems:'center',gap:6,fontWeight:700,fontSize:13,lineHeight:1.2,minHeight:44,minWidth:0,boxSizing:'border-box',padding:'6px 7px',borderRadius:9,border:checked?'2px solid #80e9f8':'1px solid #644f83',background:checked?'#3d2f81':'#241a34'}}>
          <input type="radio" name="rivyza-private-audio-profile" checked={checked} disabled={busy} onChange={()=>onChange(mode)} style={{flexShrink:0,margin:0}}/>
          <span>{mode?uiText(lang,'Audio DJ mejorado (prueba)','Improved DJ audio (test)'):uiText(lang,'Audio normal','Normal audio')}</span>
        </label>;
      })}
    </div>
  </fieldset>;
}
export function DirectAudioLiveControl({visible,active,busy,check,mic,lang,onChange,lastTrial,onClearTrial}){
  if(!visible)return null;
  const mode=directAudioMode(active);
  const start=()=>{if(window.confirm(uiText(lang,'El LIVE se reconectará brevemente. ¿Probar audio DJ mejorado?','The LIVE briefly reconnects. Try improved DJ audio?')))onChange('conversation');};
  const status=mic&&(check?.status==='verified'||check?.status==='partial')?uiText(lang,'Prueba activa','Test active'):lastTrial?.state==='capture-error'?uiText(lang,'Error de entrada','Input error'):uiText(lang,'Comprobando audio','Checking audio');
  return <>
    {mode?<button type="button" disabled={busy} onClick={()=>onChange(false)} style={{flexDirection:'column',borderColor:'#ffbd70'}}><span>🎧 {uiText(lang,'Volver al audio normal','Return to normal audio')}</span><small style={{fontSize:10,color:'#ffdaaa'}}>{status}</small></button>:<button type="button" disabled={busy} onClick={start}><span>🎧 {uiText(lang,'Audio DJ mejorado (prueba)','Improved DJ audio (test)')}</span></button>}
    <LastAudioTrial record={lastTrial} lang={lang} onClear={!mode?onClearTrial:undefined}/>
  </>;
}
