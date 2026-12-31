import {uiText,uiTemplate} from "./rivyzaLocale.mjs";
// Helpers shared by the host UI and the chat transport. Only persisted messages are rendered.
const UUID=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export const isChatId = v => typeof v==='string' && UUID.test(v);
export const SLOW_MODES=Object.freeze([0,3,5,10,30]);
export function parseChatPhrases(raw){
  const phrases=[...new Set(String(raw??'').split(/\r?\n/).map(p=>p.trim()).filter(Boolean))];
  if(phrases.length>30 || phrases.some(p=>p.length<2||p.length>60))return null;
  return phrases;
}
export function moderationReason(error, lang='es'){
  const es=lang!=='en', message=String(error?.message||'');
  if(message==='RIVYZA_CHAT_FILTER')return uiText(lang,"No se envió: coincide con un filtro de este LIVE. No es una sanción. Revisa tu texto.","Not sent: matches a filter for this LIVE. This is not a penalty. Edit your text.");
  if(message==='RIVYZA_CHAT_SLOW_MODE'){
    const seconds=Number(error?.details);
    const wait=SLOW_MODES.includes(seconds)&&seconds>0?seconds:null;
    return wait?uiTemplate(lang,'Modo lento: espera hasta {seconds} segundos entre comentarios.','Slow mode: wait up to {seconds} seconds between comments.',{seconds:wait}):uiText(lang,'Modo lento: espera antes de otro comentario.','Slow mode: wait before posting again.');
  }
  if(message==='RIVYZA_CHAT_BLOCKED')return uiText(lang,"No puedes comentar en este LIVE porque el anfitrión te bloqueó.","You cannot comment in this LIVE because the host blocked you.");
  if(message==='RIVYZA_CHAT_ROOM_CLOSED')return uiText(lang,"Este LIVE terminó o no está disponible.","This LIVE has ended or is unavailable.");
  if(message==='RIVYZA_CHAT_INVALID')return uiText(lang,"El comentario no es válido.","Invalid comment.");
  if(message==='RIVYZA_CHAT_AUTH')return uiText(lang,"No tienes permiso para publicar aquí.","You do not have permission to post here.");
  return uiText(lang,"No se pudo enviar el comentario. Tu texto se conservó.","Could not send the comment. Your text was kept.");
}
export async function getVerifiedChatMessage(supabase,roomId,authorId,clientId){
  if(!isChatId(roomId)||!isChatId(authorId)||!isChatId(clientId))return null;
  const {data,error}=await supabase.from('rivyza_live_chat')
    .select('client_id,author_id,author_name,body,kind,created_at')
    .eq('room_id',roomId).eq('client_id',clientId).eq('author_id',authorId).eq('kind','message').maybeSingle();
  if(error || !data || data.client_id!==clientId || data.author_id!==authorId || data.kind!=='message')return null;
  return {id:data.client_id,name:data.author_name,authorId:data.author_id,text:data.body,system:false,at:new Date(data.created_at).getTime()};
}
