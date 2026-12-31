"use client";
import {uiText,uiCopy,localeFormat,loadLocaleCatalog} from "./rivyzaLocale.mjs";
import {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {RoomEvent} from 'livekit-client';
import {LIVE_PARTICIPATION_TOPIC as TOPIC,MAX_QUESTIONS_PER_USER,createState,startPoll,closePoll,clearPoll,vote,startQA,closeQA,clearQA,ask,moderateQuestion,unfeatureQuestion,publicSnapshot,privateSnapshot,hostSnapshot,safeSnapshot,safePrivate,decodePacket,validIdentity} from './liveParticipation.mjs';

const labels={
 es:{title:'Encuestas · Preguntas',poll:'Encuesta',qa:'Preguntas',createPoll:'Crear encuesta',question:'Pregunta',option:'Opción',add:'Añadir opción',remove:'Quitar última opción',start:'Iniciar',closePoll:'Cerrar votación',clear:'Retirar del LIVE',closed:'Votación cerrada',votes:'votos',voted:'Tu voto:',pending:'Enviando…',received:'Voto registrado.',noPoll:'Todavía no hay encuesta.',openQA:'Abrir preguntas',closeQA:'Cerrar preguntas',askPlaceholder:'Escribe una pregunta (160 caracteres)',send:'Enviar al anfitrión',qaClosed:'Las preguntas están cerradas.',qaWait:'Pendientes de revisión',none:'No hay preguntas pendientes.',publish:'Mostrar en LIVE',dismiss:'Descartar',unfeature:'Retirar pregunta',featured:'Preguntas seleccionadas',private:'Solo el anfitrión ve las preguntas hasta que las apruebe.',qaSent:'Pregunta enviada para revisión.',qaLimit:'Hasta 3 preguntas por sesión; espera 5 s entre envíos.',notReady:'Conectando… Intenta de nuevo.',invalid:'Escribe una pregunta y de 2 a 4 opciones distintas.',failure:'No se pudo confirmar. Intenta nuevamente.',close:'Cerrar',live:'Participa en el LIVE',hostNotice:'Encuestas y preguntas de esta sesión; no se guardan al salir.',noConnection:'Sin conexión.'},
 en:{title:'Polls · Q&A',poll:'Poll',qa:'Q&A',createPoll:'Create poll',question:'Question',option:'Option',add:'Add option',remove:'Remove last option',start:'Start',closePoll:'Close voting',clear:'Remove from LIVE',closed:'Voting closed',votes:'votes',voted:'Your vote:',pending:'Sending…',received:'Vote recorded.',noPoll:'No poll yet.',openQA:'Open questions',closeQA:'Close questions',askPlaceholder:'Write a question (160 characters)',send:'Send to host',qaClosed:'Questions are closed.',qaWait:'Awaiting review',none:'No pending questions.',publish:'Show in LIVE',dismiss:'Dismiss',unfeature:'Remove question',featured:'Selected questions',private:'Only the host sees questions until approved.',qaSent:'Question sent for review.',qaLimit:'Up to 3 questions per session; wait 5 s between submissions.',notReady:'Connecting… Try again.',invalid:'Enter a question and 2–4 different options.',failure:'Could not confirm. Try again.',close:'Close',live:'Join the LIVE poll or Q&A',hostNotice:'Polls and Q&A are for this session only and are not saved when you leave.',noConnection:'Disconnected.'}
};
const btn={border:'1px solid #5576a0',borderRadius:10,padding:'9px 12px',color:'#fff',background:'#273956',fontSize:13,cursor:'pointer',touchAction:'manipulation',lineHeight:1.3};
const field={display:'block',boxSizing:'border-box',width:'100%',border:'1px solid #60799d',borderRadius:10,padding:10,background:'#17243b',color:'#fff',fontSize:16,margin:'6px 0'};
const primary={...btn,background:'linear-gradient(125deg,#1663b8,#9c327f)',borderColor:'#bde1ff'};
const secondary={...btn,background:'#362640'};
const box={background:'#161e31',border:'1px solid #405c80',borderRadius:12,padding:12,marginTop:12};
const newId=()=>crypto.randomUUID();
const connected=room=>room?.state==='connected';

export default function LiveParticipation({room,isHost,hostId,userId,liveRoomId,lang,open,onOpen,onClose,hideChip=false}){
  const t=uiCopy(lang,labels.es,labels.en);
  // UI host flag is not trusted alone. Only the token's authenticated room identity may publish host snapshots.
  const localId=room?.localParticipant?.identity;
  const member=validIdentity(localId)&&localId===userId&&validIdentity(hostId);
  const own=member&&isHost&&localId===hostId;
  const state=useRef(null),rates=useRef(new Map()),lastHost=useRef(0),lastRequest=useRef(0);
  const [view,setView]=useState(null),[privateView,setPrivateView]=useState(null),[pollQuestion,setPollQuestion]=useState(''),[choices,setChoices]=useState(['','']);
  const [qaText,setQAText]=useState(''),[status,setStatus]=useState(''),[pending,setPending]=useState(null);
  const pendingRef=useRef(null),lastAsk=useRef(0),viewRef=useRef(null),privateRef=useRef(null),lastActiveHostSession=useRef(null);
  const send=useCallback((payload,destination)=>{
    if(!member||!connected(room))return Promise.reject(new Error('Not connected'));
    return room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({...payload,roomId:liveRoomId})),{reliable:true,topic:TOPIC,...(destination?{destinationIdentities:[destination]}:{})});
  },[room,member,liveRoomId]);
  const updateHost=useCallback(()=>{
    const s=state.current;if(!own||!s)return;
    setView(hostSnapshot(s));
  },[own]);
  const broadcast=useCallback((destination,includePrivate=false)=>{
    const s=state.current;if(!own||!s)return;
    const payload={type:'snapshot',value:publicSnapshot(s)};
    if(includePrivate&&destination)payload.personal=privateSnapshot(s,destination);
    send(payload,destination).catch(()=>{});
  },[own,send]);
  const changeHost=useCallback((fn)=>{
    if(!own||!state.current||!connected(room))return false;
    if(!fn(state.current))return false;
    updateHost();broadcast();return true;
  },[own,room,updateHost,broadcast]);
  const requestSync=useCallback(()=>{
    if(!member||own||!connected(room))return;
    const now=Date.now();if(now-lastRequest.current<1000)return;
    lastRequest.current=now;send({type:'sync'},hostId).catch(()=>{});
  },[member,own,room,hostId,send]);
  const clearPending=useCallback(()=>{
    pendingRef.current=null;setPending(null);
  },[]);
  const resetView=useCallback(()=>{
    viewRef.current=null;privateRef.current=null;lastActiveHostSession.current=null;
    setView(null);setPrivateView(null);clearPending();
  },[clearPending]);
  useEffect(()=>{
    state.current=own?createState(newId()):null;
    rates.current.clear();lastHost.current=0;lastRequest.current=0;lastAsk.current=0;
    resetView();setStatus('');setPollQuestion('');setChoices(['','']);setQAText('');
    if(own)updateHost();
  },[room,liveRoomId,own,resetView,updateHost]);
  useEffect(()=>{
    if(!member||!room)return;
    let timer,flushTimer;
    const scheduleBroadcast=()=>{if(flushTimer)return;flushTimer=setTimeout(()=>{flushTimer=null;broadcast();},200);};
    const receive=(bytes,sender,_kind,topic)=>{
      if(topic!==TOPIC||!validIdentity(sender?.identity)||sender.identity===localId)return;
      if(own){
        // A participant cannot spoof another account in message JSON, and preview tokens cannot publish.
        const now=Date.now(),previous=rates.current.get(sender.identity)||{at:0,n:0};
        const rate=now-previous.at>10000?{at:now,n:1}:{...previous,n:previous.n+1};
        if(!rates.current.has(sender.identity)&&rates.current.size>=10000)return;
        rates.current.set(sender.identity,rate);
        if(rate.n>12)return;
        const p=decodePacket(bytes,liveRoomId);
        if(!p||!state.current)return;
        const s=state.current;
        // Accept only authenticated participant actions. Host controls aren't remotely invocable.
        if(p.type==='sync'){broadcast(sender.identity,true);return;}
        if(p.sessionId!==s.sessionId)return;
        let changed=false;
        if(p.type==='vote')changed=vote(s,sender.identity,p.pollId,p.index);
        if(p.type==='ask')changed=ask(s,sender.identity,p.qaId,p.text,now,newId());
        if(p.type==='vote'||p.type==='ask')broadcast(sender.identity,true);
        if(changed){updateHost();scheduleBroadcast();}
      }else{
        // Ignore snapshots and all commands forged by any non-host participant.
        if(sender.identity!==hostId)return;
        const p=decodePacket(bytes,liveRoomId);if(p?.type!=='snapshot')return;
        const next=safeSnapshot(p.value);if(!next)return;
        const old=viewRef.current;
        if(old&&old.sessionId===next.sessionId&&next.revision<old.revision)return;
        if(old&&old.sessionId!==next.sessionId){
          privateRef.current=null;setPrivateView(null);clearPending();setStatus('');lastAsk.current=0;
        }
        lastHost.current=Date.now();
        if(!old||old.sessionId!==next.sessionId||old.revision!==next.revision){viewRef.current=next;setView(next);}
        if(p.personal){
          const personal=safePrivate(p.personal);
          if(personal){
            privateRef.current=personal;setPrivateView(personal);
            const wait=pendingRef.current;
            if(wait&&wait.session===next.sessionId){
              if(wait.type==='vote'&&personal.pollId===wait.id&&personal.voted!==null){
                clearPending();setStatus('received');
              }else if(wait.type==='ask'&&personal.qaId===wait.id&&personal.asked>wait.previous){
                clearPending();setQAText('');setStatus('qaSent');
              }
            }
          }
        }
        if(lastActiveHostSession.current!==next.sessionId){
          lastActiveHostSession.current=next.sessionId;requestSync();
        }
      }
    };
    const joined=participant=>{if(own&&validIdentity(participant?.identity))broadcast(participant.identity,true);};
    const disconnected=participant=>{
      if(own)rates.current.delete(participant?.identity);
      else if(participant?.identity===hostId)resetView();
    };
    const reconnected=()=>{if(own){updateHost();broadcast();}else requestSync();};
    room.on(RoomEvent.DataReceived,receive);
    room.on(RoomEvent.ParticipantConnected,joined);
    room.on(RoomEvent.ParticipantDisconnected,disconnected);
    room.on(RoomEvent.Reconnected,reconnected);
    if(own)broadcast();else requestSync();
    timer=setInterval(()=>{
      const now=Date.now();
      if(own){if(state.current?.poll||state.current?.qa)broadcast();}
      else{
        if(lastHost.current&&now-lastHost.current>16000){lastHost.current=0;resetView();}
        const wait=pendingRef.current;
        if(wait&&now-wait.at>8000){clearPending();setStatus('failure');requestSync();}
        else if(!viewRef.current||wait||viewRef.current.poll&&privateRef.current?.pollId!==viewRef.current.poll.id||viewRef.current.qa&&privateRef.current?.qaId!==viewRef.current.qa.id)requestSync();
      }
    },4000);
    return()=>{clearInterval(timer);clearTimeout(flushTimer);room.off(RoomEvent.DataReceived,receive);room.off(RoomEvent.ParticipantConnected,joined);room.off(RoomEvent.ParticipantDisconnected,disconnected);room.off(RoomEvent.Reconnected,reconnected);};
  },[room,member,own,localId,hostId,liveRoomId,broadcast,updateHost,requestSync,resetView,clearPending]);
  useEffect(()=>{if(open)requestSync();},[open,requestSync]);
  useEffect(()=>{
    if(!open)return;const key=e=>{if(e.key==='Escape')onClose?.();};
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  },[open,onClose]);
  const p=view?.poll,q=view?.qa;
  const active=!!(p?.open||q?.open);
  const chosen=privateView&&p&&privateView.pollId===p.id?privateView.voted:null;
  const asked=privateView&&q&&privateView.qaId===q.id?privateView.asked:0;
  const voteFor=async(index)=>{
    if(own||pendingRef.current||!p?.open||chosen!==null||!view?.sessionId)return;
    if(!connected(room)){setStatus('notReady');return;}
    const wait={type:'vote',session:view.sessionId,id:p.id,at:Date.now()};pendingRef.current=wait;setPending(wait);setStatus('pending');
    try{await send({type:'vote',sessionId:view.sessionId,pollId:p.id,index},hostId);}catch{clearPending();setStatus('failure');}
  };
  const submitQA=async(e)=>{
    e.preventDefault();if(own||!q?.open||!qaText.trim()||pendingRef.current||asked>=MAX_QUESTIONS_PER_USER||!view?.sessionId)return;
    const now=Date.now();if(now-lastAsk.current<5000){setStatus('qaLimit');return;}
    if(!connected(room)){setStatus('notReady');return;}
    lastAsk.current=now;const wait={type:'ask',session:view.sessionId,id:q.id,at:now,previous:asked};
    pendingRef.current=wait;setPending(wait);setStatus('pending');
    try{await send({type:'ask',sessionId:view.sessionId,qaId:q.id,text:qaText},hostId);}catch{clearPending();setStatus('failure');}
  };
  const createPoll=e=>{
    e.preventDefault();if(changeHost(s=>startPoll(s,newId(),pollQuestion,choices))){setPollQuestion('');setChoices(['','']);setStatus('');}else setStatus(connected(room)?'invalid':'notReady');
  };
  if(!member||typeof document==='undefined')return null;
  return <>
    {!open&&active&&!hideChip&&!own&&<button type="button" onClick={onOpen} style={{...primary,position:'fixed',bottom:'calc(96px + env(safe-area-inset-bottom, 0px))',right:12,zIndex:1030,maxWidth:'52vw',fontSize:12,boxShadow:'0 2px 10px #0009'}}><span aria-hidden="true">☷ </span>{t.live}</button>}
    {open&&createPortal(<div onClick={onClose} style={{position:'fixed',inset:0,zIndex:2147483001,background:'#030611b8',display:'flex',justifyContent:'center',alignItems:'flex-end'}}>
      <section role="dialog" aria-modal="true" aria-label={t.title} onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:520,maxHeight:'min(80dvh,700px)',overflowY:'auto',boxSizing:'border-box',background:'linear-gradient(145deg,#10213a,#25182e)',border:'1px solid #6f88c8',borderRadius:'22px 22px 0 0',padding:'14px 14px calc(14px + env(safe-area-inset-bottom, 0px))',color:'#fff',fontFamily:'inherit',lineHeight:1.4}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8}}><strong>{t.title}</strong><button type="button" onClick={onClose} style={btn} aria-label={t.close}>✕</button></div>
        {own&&<p style={{fontSize:12,color:'#bcd0eb'}}>{t.hostNotice}</p>}
        <div style={box}>
          <strong>📊 {t.poll}{p&&!p.open?' · '+t.closed:''}</strong>
          {p?<><p style={{margin:'8px 0',overflowWrap:'anywhere'}}>{p.question}</p><div style={{display:'grid',gap:7}}>
            {p.options.map((option,index)=>{
              const total=p.counts.reduce((a,n)=>a+n,0),pct=total?Math.round(p.counts[index]/total*100):0;
              return <button type="button" key={index} disabled={own||!p.open||chosen!==null||!!pending} onClick={()=>voteFor(index)} style={{...btn,textAlign:'left',position:'relative',overflow:'hidden',width:'100%',opacity:1,background:chosen===index?'#295b88':'#273956',borderColor:chosen===index?'#8bcfff':'#5576a0'}} aria-pressed={chosen===index}><span aria-hidden="true" style={{position:'absolute',inset:'0 auto 0 0',width:pct+'%',background:'#1587bd42',pointerEvents:'none'}}/><span style={{position:'relative',display:'flex',justifyContent:'space-between',gap:8}}><span style={{overflowWrap:'anywhere'}}>{chosen===index?'✓ ':''}{option}</span><span style={{flexShrink:0}}>{pct}%</span></span></button>;
            })}
          </div><small>{p.counts.reduce((a,n)=>a+n,0)} {t.votes}{chosen!==null&&p.options[chosen]?' · '+t.voted+' '+p.options[chosen]:''}</small>
          {own&&<div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:10}}>{p.open&&<button type="button" style={primary} onClick={()=>changeHost(closePoll)}>{t.closePoll}</button>}<button type="button" style={secondary} onClick={()=>changeHost(clearPoll)}>{t.clear}</button></div>}</>:own?<form onSubmit={createPoll}>
            <label><span>{t.question}</span><input style={field} value={pollQuestion} maxLength={100} required onChange={e=>setPollQuestion(e.target.value)}/></label>
            {choices.map((choice,i)=><label key={i}><span>{t.option} {i+1}</span><input style={field} value={choice} maxLength={45} required onChange={e=>setChoices(old=>old.map((v,j)=>i===j?e.target.value:v))}/></label>)}
            <div style={{display:'flex',flexWrap:'wrap',gap:7}}>{choices.length<4&&<button type="button" style={btn} onClick={()=>setChoices(old=>[...old,''])}>{t.add}</button>}{choices.length>2&&<button type="button" style={btn} onClick={()=>setChoices(old=>old.slice(0,-1))}>{t.remove}</button>}<button style={primary} type="submit">{t.start}</button></div>
          </form>:<p>{t.noPoll}</p>}
        </div>
        <div style={box}>
          <strong>❔ {t.qa}</strong>
          {own&&<div style={{display:'flex',gap:7,flexWrap:'wrap',marginTop:10}}>{!q?<button type="button" style={primary} onClick={()=>changeHost(s=>startQA(s,newId()))}>{t.openQA}</button>:<>{q.open&&<button type="button" style={primary} onClick={()=>changeHost(closeQA)}>{t.closeQA}</button>}<button type="button" style={secondary} onClick={()=>changeHost(clearQA)}>{t.clear}</button></>}</div>}
          {!own&&q?.open&&<form onSubmit={submitQA}><textarea rows={2} required maxLength={160} aria-label={t.askPlaceholder} placeholder={t.askPlaceholder} style={{...field,resize:'vertical'}} value={qaText} onChange={e=>setQAText(e.target.value)}/><small>{t.private}</small><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:8}}><small>{asked}/{MAX_QUESTIONS_PER_USER}</small><button type="submit" style={primary} disabled={!!pending||!qaText.trim()||asked>=MAX_QUESTIONS_PER_USER}>{t.send}</button></div></form>}
          {!q?.open&&<p>{t.qaClosed}</p>}
          {own&&q&&<div><p style={{fontSize:13}}>{t.qaWait} ({view?.pending?.length||0})</p>{!view?.pending?.length&&<small>{t.none}</small>}{view?.pending?.map(item=><div key={item.id} style={{borderTop:'1px solid #405c80',padding:'8px 0'}}><p style={{overflowWrap:'anywhere',margin:'0 0 6px'}}>{item.text}</p><div style={{display:'flex',gap:7}}><button type="button" style={btn} onClick={()=>changeHost(s=>moderateQuestion(s,item.id,true))}>{t.publish}</button><button type="button" style={secondary} onClick={()=>changeHost(s=>moderateQuestion(s,item.id,false))}>{t.dismiss}</button></div></div>)}</div>}
          {!!q?.featured?.length&&<div><p style={{fontSize:13}}>{t.featured}</p>{q.featured.map(item=><div key={item.id} style={{borderTop:'1px solid #405c80',padding:'8px 0'}}><p style={{overflowWrap:'anywhere',margin:'0 0 6px'}}>{item.text}</p>{own&&<button style={secondary} type="button" onClick={()=>changeHost(s=>unfeatureQuestion(s,item.id))}>{t.unfeature}</button>}</div>)}</div>}
        </div>
        {status&&<p role="status" aria-live="polite" style={{fontSize:13,color:'#d8e7fd'}}>{t[status]||''}</p>}
      </section>
    </div>,document.body)}
  </>;
}
