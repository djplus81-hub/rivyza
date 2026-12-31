'use client';
import {uiText} from "./rivyzaLocale.mjs";
import React,{useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {SLOW_MODES,parseChatPhrases} from './LiveChatSafety.mjs';

export default function LiveChatSafetyPanel({supabase,roomId,isHost,lang,onClose}){
  const es=lang!=='en';
  const [slow,setSlow]=useState(0),[raw,setRaw]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
  useEffect(()=>{
    if(!isHost||!supabase||!roomId)return;
    let active=true;
    setLoading(true);setError('');setSaved(false);
    (async()=>{
      try{
        const {data,error:issue}=await supabase.from('rivyza_live_chat_controls').select('slow_seconds,blocked_phrases').eq('room_id',roomId).maybeSingle();
        if(issue)throw issue;
        if(active){setSlow(data?.slow_seconds??0);setRaw((data?.blocked_phrases??[]).join('\n'));}
      }catch{if(active)setError(uiText(lang,"No pudieron cargarse los controles. No se modificó nada.","Could not load controls. Nothing was changed."));}
      finally{if(active)setLoading(false);}
    })();
    return()=>{active=false};
  },[supabase,roomId,isHost,es]);
  if(!isHost || typeof document==='undefined')return null;
  async function save(e){
    e.preventDefault();
    if(loading||saving)return;
    const phrases=parseChatPhrases(raw);setSaved(false);setError('');
    if(!phrases){setError(uiText(lang,"Hasta 30 frases de 2 a 60 caracteres cada una.","Up to 30 phrases, 2–60 characters each."));return;}
    setSaving(true);
    try{
      const {data,error:issue}=await supabase.from('rivyza_live_chat_controls')
       .upsert({room_id:roomId,slow_seconds:slow,blocked_phrases:phrases},{onConflict:'room_id'})
       .select('slow_seconds,blocked_phrases').single();
      if(issue||!data)throw issue||new Error('not saved');
      setSlow(data.slow_seconds);setRaw(data.blocked_phrases.join('\n'));setSaved(true);
    }catch{setError(uiText(lang,"No se pudo guardar. Verifica que el LIVE siga activo e inténtalo de nuevo.","Could not save. Verify that this LIVE is active and try again."));}
    finally{setSaving(false);}
  }
  return createPortal(<div role="presentation" style={{position:'fixed',inset:0,zIndex:2147482200,background:'#0009',display:'flex',alignItems:'flex-end',justifyContent:'center'}} onClick={onClose}>
   <section role="dialog" aria-modal="true" aria-label={uiText(lang,"Moderación del chat","Chat moderation")} onClick={e=>e.stopPropagation()} style={{padding:'16px 18px calc(18px + env(safe-area-inset-bottom))',background:'#15162a',border:'1px solid #8063ae',borderRadius:'22px 22px 0 0',color:'#fff',width:'min(100vw,540px)',maxHeight:'80dvh',overflowY:'auto',boxSizing:'border-box'}}>
    <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><strong style={{fontSize:18}}>{uiText(lang,"Moderación del chat","Chat moderation")}</strong><button type="button" aria-label={uiText(lang,"Cerrar","Close")} onClick={onClose} style={{background:'#302739',color:'#fff',border:0,borderRadius:20,padding:'5px 12px',fontSize:20}}>×</button></header>
    <p style={{fontSize:13,color:'#d5cbec'}}>{uiText(lang,"Estas reglas solo aplican a comentarios de este LIVE. No cambian monedas ni emiten strikes.","These rules apply only to comments in this LIVE. They do not change coins or issue strikes.")}</p>
    <form onSubmit={save} style={{display:'grid',gap:12}}>
     <label style={{display:'grid',gap:5}}>{uiText(lang,"Modo lento","Slow mode")}<select value={slow} disabled={loading||saving} onChange={e=>{setSlow(Number(e.target.value));setSaved(false)}} style={{padding:10,background:'#26253b',color:'#fff',border:'1px solid #8c81aa',borderRadius:8}}>{SLOW_MODES.map(n=><option key={n} value={n}>{n===0?(uiText(lang,"Desactivado","Off")):(n+(uiText(lang,' segundos entre comentarios',' seconds between comments')))}</option>)}</select></label>
     <label style={{display:'grid',gap:5}}>{uiText(lang,"Palabras o frases a filtrar","Words or phrases to filter")}<textarea value={raw} rows={5} maxLength={1850} placeholder={uiText(lang,"Una frase por línea","One phrase per line")} disabled={loading||saving} onChange={e=>{setRaw(e.target.value);setSaved(false)}} style={{resize:'vertical',padding:10,background:'#26253b',color:'#fff',border:'1px solid #8c81aa',borderRadius:8}}/></label>
     <small style={{color:'#d5cbec'}}>{uiText(lang,"Hasta 30 frases, de 2 a 60 caracteres. Se filtran coincidencias literales (incluidos fragmentos); no interpreta contexto y no sanciona automáticamente. El anfitrión está exento.","Up to 30 phrases, 2–60 characters. Filters literal matches (including substrings); does not interpret context or automatically penalize accounts. Host exempt.")}</small>
     <button disabled={loading||saving} type="submit" style={{padding:13,border:0,borderRadius:12,background:'#b52890',color:'#fff',fontWeight:700}}>{loading?(uiText(lang,"Cargando…","Loading…")):saving?(uiText(lang,"Guardando…","Saving…")):(uiText(lang,"Guardar controles","Save controls"))}</button>
     {error&&<p role="alert" style={{margin:0,color:'#ffb4c9'}}>{error}</p>}
     {saved&&<p role="status" style={{margin:0,color:'#90f4bb'}}>{uiText(lang,"Controles guardados para este LIVE.","Controls saved for this LIVE.")}</p>}
    </form>
   </section>
  </div>,document.body);
}
