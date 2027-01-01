"use client";
import {uiText} from './rivyzaLocale.mjs';
import {DIRECT_MIX_BITRATE} from './directAudioPilot.mjs';
export function DirectAudioLobbyChoice({visible,selected,busy,onChange,lang}){
  if(!visible)return null;
  return <fieldset style={{border:'1px solid #ffbd70',borderRadius:14,padding:12,margin:'12px 0',color:'#fff',background:'#2d2131'}}>
    <legend style={{fontWeight:800,padding:'0 8px',color:'#ffce9a'}}>🎧 {uiText(lang,'Prueba privada de audio','Private audio test')}</legend>
    <label style={{display:'flex',alignItems:'flex-start',gap:9,fontWeight:700,fontSize:14}}><input type="checkbox" checked={selected} disabled={busy} onChange={e=>onChange(e.target.checked)}/>{uiText(lang,'Audio directo del mixer (prueba)','Direct mixer audio (test)')}</label>
    <p style={{fontSize:12,lineHeight:1.5,margin:'8px 0 0'}}>{uiText(lang,'Solo para tu entrada mezclada. Solicita filtros de captura OFF y elimina los efectos y compresión de voz de RIVYZA en tu canal; los invitados conservan su cancelación de eco. Usa esta prueba si el retorno del LIVE no vuelve a la entrada. Si alguien oye eco, vuelve al audio normal.','For your combined mixer input only. Requests capture filters OFF and bypasses RIVYZA voice processing on your channel; guests keep echo cancellation. Use only when LIVE return is not fed back into the input. If anyone hears echo, switch back to normal audio.')}</p>
  </fieldset>;
}
function captureText(check,lang){
  if(!check||check.status==='pending')return uiText(lang,'Comprobando entrada…','Checking input…');
  if(check.status==='unverified')return uiText(lang,'AEC no confirmada','AEC not confirmed');
  if(check.status==='rejected')return uiText(lang,'Entrada no compatible','Unsupported input');
  const s=check.settings||{};
  const hz=Number.isFinite(s.sampleRate)?Math.round(s.sampleRate/1000)+' kHz':null;
  const ch=s.channelCount===2?uiText(lang,'Estéreo','Stereo'):s.channelCount===1?uiText(lang,'Mono','Mono'):null;
  const filters=check.status==='verified'?uiText(lang,'AEC / NS / AGC OFF','AEC / NS / AGC OFF'):uiText(lang,'AEC OFF; otros filtros no confirmados','AEC OFF; other filters unconfirmed');
  return [filters,hz,ch,(DIRECT_MIX_BITRATE/1000)+' kb/s '+uiText(lang,'solicitados','requested')].filter(Boolean).join(' · ');
}
export function DirectAudioLiveControl({visible,active,busy,check,mic,lang,onChange}){
  if(!visible)return null;
  const start=()=>{if(window.confirm(uiText(lang,'El LIVE se reconectará brevemente. Esta prueba desactiva AEC y los filtros en tu entrada mezclada, no en los invitados. Si escuchan eco, vuelve al audio normal. ¿Continuar?','The LIVE will briefly reconnect. This test disables AEC and filters on your combined input, not on guests. If they hear echo, switch back to normal audio. Continue?')))onChange(true);};
  if(!active)return <button type="button" disabled={busy} onClick={start}><span className="rivyza-option-symbol">🎧</span>{uiText(lang,'Audio directo (prueba)','Direct audio (test)')}</button>;
  return <button type="button" disabled={busy} onClick={()=>onChange(false)} style={{flexDirection:'column',borderColor:'#ffbd70'}}><span>🎧 {uiText(lang,'Volver al audio normal','Return to normal audio')}</span><small style={{fontSize:10,lineHeight:1.35,color:'#ffdaaa'}}>{mic?captureText(check,lang):uiText(lang,'Entrada silenciada','Input muted')}</small></button>;
}

