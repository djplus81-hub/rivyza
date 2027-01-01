"use client";
import {uiText} from './rivyzaLocale.mjs';
export function DirectAudioLobbyChoice({visible,selected,busy,onChange,lang}){
  if(!visible)return null;
  return <label className="rivyza-creator-audio" style={{display:'flex',alignItems:'center',gap:9,minHeight:44,boxSizing:'border-box',padding:'8px 12px',border:'1px solid #5b4274',borderRadius:12,color:'#fff',fontWeight:700,fontSize:14,background:'#21172b'}}>
    <input type="checkbox" name="rivyza-private-audio-profile" checked={selected==='conversation'} disabled={busy} onChange={e=>onChange(e.target.checked?'conversation':false)} style={{flexShrink:0,margin:0}}/>
    <span>{uiText(lang,'Audio de prueba','Test audio')}</span>
  </label>;
}
