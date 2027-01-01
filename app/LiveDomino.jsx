'use client';
import {uiText} from './rivyzaLocale.mjs';
import {gameMessage} from './gameLocale.mjs';
import {useEffect,useRef,useState} from 'react';
import {RoomEvent} from 'livekit-client';
import {createLobby,claimSeat,beginRound,reconcile,publicView,privateView,applyAction,tileSet,legalSides} from './liveDominoEngine.mjs';

const topic='rivyza-domino-v1',protocol='domino-v1';
const makeId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const random=()=>globalThis.crypto?.getRandomValues?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]/4294967296:Math.random();
const enc=new TextEncoder(),dec=new TextDecoder();

export function useDomino(room,hostId,enabled){
  const identity=room?.localParticipant?.identity,host=Boolean(identity&&identity===hostId);
  const [game,setGame]=useState(null),[hand,setHand]=useState([]),[opening,setOpening]=useState(null),[handReady,setHandReady]=useState(false),[error,setError]=useState('');
  const authoritative=useRef(null); // only used by the trusted host
  const hostSession=useRef({epoch:makeId(),seq:0});
  const incoming=useRef({epoch:null,seq:-1,old:new Set(),game:null,handPacket:null});
  const lastSync=useRef(0);
  const active=useRef(false);
  // Game access uses reliable data permission, not video or microphone permission. Preview identities may never claim seats.
  const eligible=p=>Boolean(p?.identity&&!p.identity.startsWith('preview-')&&!p.permissions?.hidden&&(p.identity===hostId||p.permissions?.canPublishData===true||(p.permissions?.canPublishData==null&&p.permissions?.canPublish===true)));
  const participant=id=>id===identity?room?.localParticipant:room?.remoteParticipants?.get(id);
  function verified(p){const current=p?.identity&&participant(p.identity);return Boolean(current&&p.identity!==identity&&(!p.sid||!current.sid||p.sid===current.sid));}
  const activePlayers=()=>new Set([room?.localParticipant,...(room?.remoteParticipants?.values()||[])].filter(eligible).map(p=>p.identity));
  function transmit(data,destination,privateOnly=false){
    if(!active.current||!room?.localParticipant)return Promise.resolve();
    if(privateOnly&&(!destination||destination===identity))return Promise.resolve();
    const options={reliable:true,topic};
    if(destination)options.destinationIdentities=[destination];
    return room.localParticipant.publishData(enc.encode(JSON.stringify({protocol,...data})),options);
  }
  function publicPacket(){return {kind:'public',epoch:hostSession.current.epoch,seq:hostSession.current.seq,state:publicView(authoritative.current)};}
  function showLocal(g){
    const v=publicView(g),h=privateView(g,identity);
    setGame(v);setHand(h?.hand||[]);setOpening(h?.opening??null);setHandReady(Boolean(h));
  }
  function sendPrivate(id){
    if(!id||id===identity||!eligible(participant(id)))return Promise.resolve();
    const h=privateView(authoritative.current,id);
    if(!h)return Promise.resolve();
    // Never put private state on a broadcast packet; recipient is mandatory.
    return transmit({kind:'hand',recipient:id,epoch:hostSession.current.epoch,seq:hostSession.current.seq,...h},id,true).catch(()=>{});
  }
  function syncTarget(id){
    if(!id||id===identity||!participant(id))return;
    transmit(publicPacket(),id,true).catch(()=>{});
    sendPrivate(id);
  }
  function publish(g){
    if(!host||!active.current)return;
    authoritative.current=g;
    hostSession.current.seq++;
    showLocal(g);
    transmit(publicPacket()).catch(()=>setError('Connection error / Error de conexión'));
    if(g)for(const id of g.players.filter(Boolean))sendPrivate(id);
  }
  function reject(id,message){
    if(id===identity){setError(message);return;}
    transmit({kind:'reject',recipient:id,epoch:hostSession.current.epoch,message},id,true).catch(()=>{});
    syncTarget(id);
  }
  function updateConnections(){
    if(!host||!active.current||!authoritative.current)return;
    const old=authoritative.current,next=reconcile(old,activePlayers());if(next!==old)publish(next);
  }
  function hostAction(id,command){
    if(!host||!active.current||!eligible(participant(id)))return;
    updateConnections();
    const g=authoritative.current;
    // Concurrent lobby seat claims can safely use an earlier revision of the same lobby.
    // The engine still validates the current available seat and enforces one seat per actual sender.
    const lobbyClaim=g&&command.action==='claim'&&g.status==='lobby'&&Number.isSafeInteger(command.rev)&&command.rev>=0&&command.rev<=g.rev;
    if(!g||command.gameId!==g.id||(!lobbyClaim&&command.rev!==g.rev)){reject(id,'Outdated move / Jugada desactualizada');return;}
    const result=command.action==='claim'?claimSeat(g,id,command.seat,participant(id)?.name):applyAction(g,id,command);
    if(result.error){reject(id,result.error);return;}
    if(id===identity)setError('');
    if(result.game!==g)publish(result.game);else if(id!==identity)syncTarget(id);
  }
  function requestSync(force=false){
    if(host||!active.current||!participant(hostId))return;
    if(!force&&Date.now()-lastSync.current<1500)return;
    lastSync.current=Date.now();
    transmit({kind:'sync'},hostId,true).catch(()=>{});
  }
  function useMatchingHand(state){
    const x=incoming.current,h=x.handPacket;
    const valid=Boolean(state&&state.players.includes(identity)&&h&&h.epoch===x.epoch&&h.gameId===state.id&&h.rev===state.rev&&h.hand.length===state.handCounts[state.players.indexOf(identity)]);
    setHand(valid?h.hand:[]);setOpening(valid?h.opening??null:null);setHandReady(valid);
    if(state&&state.players.includes(identity)&&!valid)requestSync();
  }
  useEffect(()=>{
    active.current=Boolean(enabled&&room&&identity&&hostId);
    authoritative.current=null;
    hostSession.current={epoch:makeId(),seq:0};
    incoming.current={epoch:null,seq:-1,old:new Set(),game:null,handPacket:null};
    setGame(null);setHand([]);setOpening(null);setHandReady(false);setError('');lastSync.current=0;
    if(!active.current)return;
    function receive(bytes,p,_kind,t){
      if(t!==topic||!verified(p)||bytes.length>65536)return;
      let d;try{d=JSON.parse(dec.decode(bytes));}catch{return;}
      if(!d||d.protocol!==protocol)return;
      if(host){
        if(d.kind==='sync'){syncTarget(p.identity);return;}
        if(d.kind==='command')hostAction(p.identity,d);
        return;
      }
      if(p.identity!==hostId)return;
      const x=incoming.current;
      if(d.kind==='public'){
        if(typeof d.epoch!=='string'||!Number.isSafeInteger(d.seq)||d.seq<0||x.old.has(d.epoch))return;
        if(d.epoch!==x.epoch){
          if(x.epoch)x.old.add(x.epoch);x.epoch=d.epoch;x.seq=-1;
          if(x.handPacket?.epoch!==d.epoch)x.handPacket=null;
        }
        if(d.seq<x.seq)return;
        const s=d.state;
        if(s!==null&&(!s||typeof s.id!=='string'||!Number.isSafeInteger(s.rev)||!Array.isArray(s.players)||s.players.length!==4||!Array.isArray(s.handCounts)||s.handCounts.length!==4||!Array.isArray(s.chain)))return;
        const changed=d.seq!==x.seq||x.game?.id!==s?.id;
        x.seq=d.seq;x.game=s;
        if(!s||!s.players.includes(identity))x.handPacket=null;
        setGame(s);useMatchingHand(s);
        if(changed)setError('');
      }else if(d.kind==='hand'&&d.recipient===identity){
        if(typeof d.epoch!=='string'||x.old.has(d.epoch)||!Number.isSafeInteger(d.rev)||!Number.isSafeInteger(d.seq)||typeof d.gameId!=='string'||!Array.isArray(d.hand)||d.hand.length>28||d.hand.some(n=>!Number.isInteger(n)||n<0||n>27)||new Set(d.hand).size!==d.hand.length||!(d.opening===null||d.hand.includes(d.opening)))return;
        if(x.epoch===d.epoch&&d.seq<x.seq)return;
        if(x.handPacket?.epoch===d.epoch&&d.seq<x.handPacket.seq)return;
        x.handPacket={epoch:d.epoch,gameId:d.gameId,rev:d.rev,seq:d.seq,hand:d.hand.slice(),opening:d.opening};
        useMatchingHand(x.game);
      }else if(d.kind==='reject'&&d.recipient===identity&&d.epoch===x.epoch&&typeof d.message==='string')setError(d.message.slice(0,150));
    }
    const changed=()=>{if(host){updateConnections();transmit(publicPacket()).catch(()=>{});}else if(!participant(hostId)){setHandReady(false);if(incoming.current.game)setGame({...incoming.current.game,isPaused:true});setError('Waiting for host / Esperando al anfitrión');}else requestSync(true);};
    const reconnect=()=>{if(host){updateConnections();transmit(publicPacket()).catch(()=>{});for(const id of authoritative.current?.players||[])sendPrivate(id);}else requestSync(true);};
    const disconnected=()=>{if(!host){setHandReady(false);setError('Waiting for host / Esperando al anfitrión');}else updateConnections();};
    room.on(RoomEvent.DataReceived,receive);
    for(const event of [RoomEvent.ParticipantConnected,RoomEvent.ParticipantDisconnected,RoomEvent.ParticipantPermissionsChanged])room.on(event,changed);
    room.on(RoomEvent.Reconnected,reconnect);
    room.on(RoomEvent.Disconnected,disconnected);
    const timer=setInterval(()=>{if(host){updateConnections();transmit(publicPacket()).catch(()=>{});}else{
      const x=incoming.current;if(!x.epoch||x.game?.players.includes(identity)&&!(x.handPacket?.gameId===x.game.id&&x.handPacket?.rev===x.game.rev))requestSync();
    }},2000);
    if(host)transmit(publicPacket()).catch(()=>{});else requestSync(true);
    return()=>{active.current=false;clearInterval(timer);room.off(RoomEvent.DataReceived,receive);for(const event of [RoomEvent.ParticipantConnected,RoomEvent.ParticipantDisconnected,RoomEvent.ParticipantPermissionsChanged])room.off(event,changed);room.off(RoomEvent.Reconnected,reconnect);room.off(RoomEvent.Disconnected,disconnected);};
  },[room,enabled,hostId,host,identity]);
  function command(action,extra={}){
    if(!enabled||!active.current)return;
    const g=host?authoritative.current:incoming.current.game;if(!g)return;
    const data={kind:'command',action,gameId:g.id,rev:g.rev,...extra};
    if(host)hostAction(identity,data);
    else if(participant(hostId))transmit(data,hostId,true).catch(()=>setError('Connection error / Error de conexión'));
    else setError('Waiting for host / Esperando al anfitrión');
  }
  function start(){
    if(!host||!enabled||!authoritative.current)return;
    updateConnections();const {game:next,error:e}=beginRound(authoritative.current,random);
    if(e)setError(e);else {setError('');publish(next);}
  }
  function reset(){if(host&&enabled){setError('');publish(createLobby(makeId()));}}
  return {game,hand,opening,handReady,error,
    open:()=>{if(host&&enabled&&!authoritative.current)reset();},
    claim:seat=>command('claim',{seat}),
    start,
    play:(tile,side)=>command('play',{tile,side}),
    draw:()=>command('draw'),
    pass:()=>command('pass'),
    restart:start,
    reset,
    close:()=>{if(host&&enabled){setError('');publish(null);}},
    sync:()=>requestSync(true)
  };
}

const teams=['#49d7f1','#e88af8','#52dc91','#ffc96c'];
const label={0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const tileStyle={background:'linear-gradient(135deg,#fffdf3,#e9e3d1)',color:'#0b1728',border:'1px solid #f6dca0',borderRadius:5,boxShadow:'0 2px 3px #02050d99',display:'inline-flex',alignItems:'stretch',justifyContent:'stretch',padding:0,overflow:'hidden',flexShrink:0};
function PipFace({value,color}){
  return <span style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gridTemplateRows:'repeat(3,1fr)',gap:1,boxSizing:'border-box',aspectRatio:'1',width:'100%',padding:'15%'}}>{Array.from({length:9},(_,i)=><span key={i} style={{borderRadius:'50%',background:label[value]?.includes(i)?color:'transparent',boxShadow:label[value]?.includes(i)?'inset 0 1px 1px #0007':'none'}}/>)}</span>;
}
function Tile({a,b,vertical=false,selected=false,enabled=false,onClick,ariaLabel,compact=false}){
  const width=vertical?(compact?24:32):(compact?42:56),height=vertical?width*2:width/2;
  const style={...tileStyle,width,height,flexDirection:vertical?'column':'row',opacity:onClick&&!enabled?0.65:1,outline:selected?'2px solid #6affdc':'none',boxShadow:selected?'0 0 10px #55f2c8':'0 2px 3px #02050d99',cursor:enabled?'pointer':'default'};
  const faces=<><PipFace value={a} color="#18263a"/><span style={{[vertical?'height':'width']:1,background:'#7f776b',flexShrink:0}}/><PipFace value={b} color="#18263a"/></>;
  if(onClick)return <button type="button" onPointerDown={e=>e.stopPropagation()} aria-label={ariaLabel} aria-pressed={selected} style={{...style,touchAction:'manipulation'}} disabled={!enabled} onClick={e=>{e.stopPropagation();onClick();}}>{faces}</button>;
  return <span style={style} aria-label={ariaLabel}>{faces}</span>;
}
const button={border:0,borderRadius:9,color:'#fff',background:'linear-gradient(135deg,#3d627f,#2b365a)',fontSize:11,fontWeight:750,minHeight:32,padding:'6px 9px',touchAction:'manipulation',cursor:'pointer'};
const primary={...button,background:'linear-gradient(135deg,#147e70,#146879)',border:'1px solid #4fe2bd'};
function Button({children,kind='normal',onClick,...props}){return <button type="button" {...props} style={{...(kind==='primary'?primary:button),...props.style,opacity:props.style?.opacity??(props.disabled?0.45:1)}} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onClick?.();}}>{children}</button>;}
function name(g,i,lang){const p=g.players[i];return p?(g.names[p]||p):(uiText(lang,'Puesto ','Seat '))+(i+1);}
export function DominoBoard({controller,identity,host,es,lang=es?"es":"en",readonly=false}){
  const {game:g}=controller,[selected,setSelected]=useState(null);
  useEffect(()=>{setSelected(null);},[g?.id,g?.rev,controller.handReady]);
  if(!g)return null;
  const tr=(s,e)=>uiText(lang,s,e);
  const active=g.players.filter(Boolean).length,own=g.players.indexOf(identity),acting=!readonly&&g.status==='playing'&&!g.isPaused&&own===g.turn&&controller.handReady;
  const cards=readonly?[]:controller.hand||[];
  const legal=acting?cards.filter(id=>legalSides(g.chain,id,controller.opening).length):[];
  const selectedSides=selected===null||!legal.includes(selected)?[]:legalSides(g.chain,selected,controller.opening);
  const color=i=>teams[g.teamMode?i%2:i];
  const scores=g.teamMode?[0,1]:g.players.flatMap((id,i)=>id?[i]:[]);
  const winnerLabel=t=>g.teamMode?tr('Pareja ','Team ')+(t+1):name(g,t,lang);
  const result=g.result,roundOver=g.status==='roundEnd'||g.status==='matchEnd';
  const eligibleStart=active>=2&&g.players.every((id,i)=>!id||g.connected[i]);
  const useTile=id=>{const sides=legalSides(g.chain,id,controller.opening);if(sides.length===1)controller.play(id,sides[0]);else if(sides.length>1)setSelected(x=>x===id?null:id);};
  const stateLabel=g.status==='lobby'?tr('Elige un puesto','Choose a seat'):g.isPaused?tr('Partida en pausa: falta un jugador','Paused: waiting for a player'):roundOver?tr('Mano terminada','Round finished'):own===g.turn?tr('Tu turno','Your turn'):tr('Turno de ','Turn: ')+name(g,g.turn,lang);
  return <section dir="ltr" className="rv-domino-board" aria-label={uiText(lang,"RIVYZA Dominó","RIVYZA Dominoes")} style={{position:'relative',zIndex:40,gridColumn:'1/-1',gridRow:1,width:'100%',minWidth:0,boxSizing:'border-box',pointerEvents:readonly?'none':'auto',padding:7,borderRadius:14,border:'1px solid #b2a075',color:'#f9f5ea',background:'linear-gradient(145deg,#182a34,#103b35 55%,#17282c)',boxShadow:'inset 0 0 24px #041c17aa,0 0 10px #19735660',fontSize:12}}>
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:6}}><strong style={{letterSpacing:'.06em',fontSize:14,color:'#f2d392'}}>{uiText(lang,"▰ RIVYZA DOMINÓ","▰ RIVYZA DOMINOES")}</strong><span style={{fontSize:10,color:'#c2dccd'}}>{tr('A ','To ')}{g.target} · {tr('Mano ','Round ')}{g.round||'—'}</span>{host&&!readonly&&<Button onClick={controller.close} aria-label={tr('Cerrar dominó','Close domino')}>×</Button>}</div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:4,margin:'6px 0'}}>{g.players.map((p,i)=><Button key={i} disabled={readonly||g.status!=='lobby'||Boolean(p)||own>=0} onClick={()=>controller.claim(i)} style={{minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',border:'1px solid '+color(i),background:g.turn===i&&!g.isPaused?'#28765d':'#162c37',color:'#fff',padding:'4px 2px',opacity:p&&!g.connected[i]?0.5:1,boxShadow:g.turn===i?'0 0 7px '+color(i):'none'}} title={name(g,i,lang)}><span style={{color:color(i)}}>● </span>{name(g,i,lang)}{p&&g.round>0?<small style={{display:'block',fontSize:9,color:'#d6ddce'}}>{g.handCounts[i]} {tr('fichas','tiles')}</small>:null}</Button>)}</div>
    <div style={{display:'flex',flexWrap:'wrap',gap:5,alignItems:'center',marginBottom:5}}>{scores.map(i=><span key={i} style={{fontSize:10,border:'1px solid '+color(i),borderRadius:12,padding:'3px 7px',maxWidth:'48%',overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis'}}>{winnerLabel(i)}: <strong>{g.scores[i]}</strong></span>)}{g.round>0&&!g.teamMode&&<span style={{marginLeft:'auto',fontSize:10}}>{tr('Pozo','Boneyard')}: {g.pileCount}</span>}</div>
    <div style={{minHeight:100,maxHeight:216,padding:8,position:'relative',borderRadius:11,background:'radial-gradient(ellipse at center,#267c59,#125144 52%,#0b302b)',border:'1px solid #a3936066',boxShadow:'inset 0 0 24px #072a25a0',overflow:'auto'}}>
      {g.chain.length===0&&<div style={{minHeight:82,display:'grid',placeItems:'center',textAlign:'center',color:'#d1ebd5'}}><div><strong>{stateLabel}</strong><p style={{fontSize:11,margin:'5px 0'}}>{g.status==='lobby'?tr('7 fichas por jugador • 2 a 4 jugadores','7 tiles per player • 2 to 4 players'):tr('La mesa está lista','Table is ready')}</p>{g.status==='lobby'&&host&&!readonly&&<Button kind="primary" disabled={!eligibleStart} onClick={controller.start}>{tr('Iniciar partida','Start game')} ({active}/4)</Button>}</div></div>}
      {g.chain.length>0&&<><div style={{display:'flex',justifyContent:'space-between',gap:4,fontSize:10,marginBottom:6,color:'#f9e5a8',fontWeight:750}}><span>{tr('IZQ.','LEFT')} {g.chain[0].left}</span><span>{tr('DER.','RIGHT')} {g.chain.at(-1).right}</span></div><div aria-label={tr('Fichas de la mesa','Tiles on table')} style={{display:'flex',flexWrap:'wrap',gap:'5px 2px',alignItems:'center',justifyContent:'center'}}>{g.chain.map(t=><Tile key={t.id} a={t.left} b={t.right} compact ariaLabel={t.left+' — '+t.right+' · '+name(g,t.seat,lang)}/>)}</div></>}
      {roundOver&&<div role="status" style={{marginTop:8,textAlign:'center',padding:'7px 6px',borderRadius:9,background:'#0d2b28e8',border:'1px solid #f4d584'}}><strong style={{color:'#ffe5a5'}}>{result?.winnerTeam===null?tr('Trancada en empate','Blocked tie'):result?.matchWinner!==null?'🏆 '+winnerLabel(result.matchWinner):tr('Gana ','Winner: ')+winnerLabel(result?.winnerTeam)}</strong> · +{result?.points||0}<span style={{display:'block',fontSize:10,marginTop:4}}>{result?.reason==='blocked'?tr('Trancada','Blocked'):tr('Dominó','Domino')}</span>{host&&!readonly&&<Button kind="primary" style={{marginTop:5}} onClick={controller.restart} disabled={!eligibleStart}>{g.status==='matchEnd'?tr('Nueva partida','New match'):tr('Siguiente mano','Next round')}</Button>}</div>}
    </div>
    <div role="status" style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:5,fontSize:11,margin:'5px 0',fontWeight:700,color:g.isPaused?'#ffd7a2':'#d9efdd'}}><span>{stateLabel}</span>{g.lastAction?.kind==='pass'&&<span>{name(g,g.lastAction.seat,lang)} · {tr('Pasó','Passed')}</span>}{g.lastAction?.kind==='draw'&&<span>{name(g,g.lastAction.seat,lang)} · {tr('Robó una','Drew one')}</span>}{host&&!readonly&&g.status!=='lobby'&&<Button style={{fontSize:10,minHeight:28}} onClick={()=>{if(window.confirm(tr('¿Reiniciar la mesa y perder la puntuación actual?','Reset this table and lose the current scores?')))controller.reset();}}>{tr('Reiniciar','Reset')}</Button>}</div>
    {!readonly&&g.round>0&&own>=0&&<div style={{padding:6,border:'1px solid #59976f77',borderRadius:9,background:'#071f22a8'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:4,fontSize:10}}><strong>{tr('Tus fichas','Your tiles')}</strong>{!controller.handReady&&<span>{tr('Sincronizando…','Syncing…')}</span>}<span>{cards.length}</span></div><div style={{display:'flex',gap:5,alignItems:'center',overflowX:'auto',padding:2}}>{cards.map(id=>{const t=tileSet[id];return t?<Tile key={id} a={t.a} b={t.b} vertical selected={selected===id} enabled={legal.includes(id)} onClick={()=>useTile(id)} ariaLabel={tr('Ficha ','Tile ')+t.a+'-'+t.b}/>:null;})}</div>{acting&&<div style={{display:'flex',gap:4,justifyContent:'center',flexWrap:'wrap',marginTop:5}}>{selectedSides.map(side=><Button key={side} kind="primary" onClick={()=>controller.play(selected,side)}>{side==='left'?tr('Poner a la izquierda','Play left'):tr('Poner a la derecha','Play right')}</Button>)}{legal.length===0&&g.pileCount>0&&<Button kind="primary" onClick={controller.draw}>{tr('Robar ficha','Draw tile')}</Button>}{legal.length===0&&g.pileCount===0&&<Button onClick={controller.pass}>{tr('Pasar','Pass')}</Button>}{legal.length>0&&selected===null&&<small style={{color:'#d8efdb'}}>{tr('Toca una ficha que encaje','Tap a matching tile')}</small>}</div>}</div>}
    {controller.error&&!readonly&&<div role="alert" style={{fontSize:10,color:'#ffcfab',padding:'4px 0'}}>{gameMessage(lang,controller.error)}</div>}
    <details style={{fontSize:10,color:'#d9e6d9',marginTop:3}}><summary>{tr('Reglas · dominó sin apuestas','Rules · no stakes')}</summary>{tr('Doble seis, siete fichas. Primera mano: doble mayor repartido, o ficha mayor. Con 4, parejas opuestas y sin pozo. Con 2–3, individual: roba si no puedes jugar y pasa si el pozo se agota. Domina quien se queda sin fichas; si se tranca, gana quien tenga menos pintas (equipo o persona). Suma las pintas rivales; empate, 0. A 200 puntos.','Double-six, seven tiles each. First round: highest dealt double or highest tile. Four players: opposite partners, no boneyard. Two or three: individual, draw if unable to play; pass if the boneyard is empty. Empty your hand to win; if blocked, the team/player with lowest pip total wins. Score opposing pips; ties score 0. Match to 200.')}</details>
  </section>;
}
