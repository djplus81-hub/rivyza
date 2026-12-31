"use client";
import {uiCopy,uiText} from "./rivyzaLocale.mjs";
import {useEffect,useMemo,useRef,useState} from "react";
import {RoomEvent} from "livekit-client";
import {CHESS_PROTOCOL,CHESS_TOPIC,CHESS_PROMOTIONS,createChessGame,reconcileChessPlayers,processChessCommand,
  validChessRequest,validateChessSnapshot,chessView,drawClaimAvailable} from "./ChessGame.mjs";

const nonce=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
const encoder=new TextEncoder(),decoder=new TextDecoder();
const onlineRoom=room=>!!room&&!["disconnected","connecting","reconnecting"].includes(String(room.state||"").toLowerCase());
const participantBy=(room,id)=>room?.localParticipant?.identity===id?room.localParticipant:
  (room?.remoteParticipants?.get(id)||[...(room?.remoteParticipants?.values()||[])].find(p=>p.identity===id));
function availablePlayers(room,hostId){
  const all=[room?.localParticipant,...(room?.remoteParticipants?.values()||[])].filter(Boolean);
  return new Set(all.filter(p=>p.identity&&(p.identity===hostId||p.permissions?.canPublish===true)).map(p=>p.identity));
}
const C={
  es:{title:"Ajedrez",joinWhite:"Tomar blancas",joinBlack:"Tomar negras",white:"Blancas",black:"Negras",
    waiting:"Esperando dos jugadores",camera:"Debes estar en cámara para jugar.",seat:"Puesto no disponible.",stale:"La partida cambió. Intenta de nuevo.",ended:"La partida terminó.",paused:"Esperando reconexión de jugadores",turn:"Todavía no es tu turno.",invalid:"Movimiento inválido.",draw:"Las tablas no se pueden reclamar con esa posición.",offer:"La oferta de tablas cambió.",connection:"Error de conexión. Intenta de nuevo.",sending:"Enviando…",yourTurn:"Tu turno",turnOf:"Turno",check:"¡Jaque!",close:"Cerrar partida",restart:"Nueva partida",offerDraw:"Ofrecer tablas",acceptDraw:"Aceptar tablas",declineDraw:"Rechazar",offered:"Oferta de tablas enviada",received:"El otro jugador ofrece tablas",claimDraw:"Reclamar tablas",resign:"Rendirse",resignConfirm:"¿Seguro que deseas rendirte?",closeConfirm:"¿Cerrar esta partida?",restartConfirm:"¿Empezar una nueva partida?",promotion:"Elige la pieza de promoción",cancel:"Cancelar",play:"Jugar",claimMove:"Esta jugada permite reclamar tablas",capture:"captura legal",legal:"destino legal",selected:"seleccionada",empty:"vacía",won:"Ganador",drawn:"Tablas",reason:{checkmate:"Jaque mate",stalemate:"Rey ahogado",insufficient:"Material insuficiente",fivefold:"Quíntuple repetición",seventyFive:"75 movimientos sin captura ni peón",claimThreefold:"Triple repetición",claimFifty:"Regla de 50 movimientos",agreement:"Acuerdo",resign:"Rendición"},pieces:{p:"peón",n:"caballo",b:"alfil",r:"torre",q:"dama",k:"rey"}},
  en:{title:"Chess",joinWhite:"Join white",joinBlack:"Join black",white:"White",black:"Black",
    waiting:"Waiting for two players",camera:"You must be on camera to play.",seat:"Seat unavailable.",stale:"The game changed. Try again.",ended:"The game is over.",paused:"Waiting for players to reconnect",turn:"It is not your turn yet.",invalid:"Invalid move.",draw:"This position does not permit a draw claim.",offer:"The draw offer changed.",connection:"Connection error. Try again.",sending:"Sending…",yourTurn:"Your turn",turnOf:"Turn",check:"Check!",close:"Close game",restart:"New game",offerDraw:"Offer draw",acceptDraw:"Accept draw",declineDraw:"Decline",offered:"Draw offer sent",received:"Opponent offered a draw",claimDraw:"Claim draw",resign:"Resign",resignConfirm:"Are you sure you want to resign?",closeConfirm:"Close this game?",restartConfirm:"Start a new game?",promotion:"Choose promotion piece",cancel:"Cancel",play:"Play",claimMove:"This move permits a draw claim",capture:"legal capture",legal:"legal destination",selected:"selected",empty:"empty",won:"Winner",drawn:"Draw",reason:{checkmate:"Checkmate",stalemate:"Stalemate",insufficient:"Insufficient material",fivefold:"Fivefold repetition",seventyFive:"75 moves without capture or pawn move",claimThreefold:"Threefold repetition",claimFifty:"50-move rule",agreement:"Agreement",resign:"Resignation"},pieces:{p:"pawn",n:"knight",b:"bishop",r:"rook",q:"queen",k:"king"}}
};
const errors=new Set(["stale","camera","seat","ended","paused","turn","invalid","draw","offer","connection"]);

export function useChess(room,hostId,enabled,relay){
  const localId=room?.localParticipant?.identity,host=!!hostId&&localId===hostId;
  const [game,setGame]=useState(null),[errorCode,setError]=useState(""),[pending,setPending]=useState(false),[connected,setConnected]=useState(()=>onlineRoom(room));
  const gameRef=useRef(null),seq=useRef(0),epoch=useRef(nonce()),incoming=useRef({epoch:null,seq:-1,retired:new Set()});
  const received=useRef(new Set()),pendingRef=useRef(null),pendingTimer=useRef(null),relayRef=useRef(relay),enabledRef=useRef(enabled);
  relayRef.current=relay;enabledRef.current=enabled;

  function setPendingRequest(request){
    if(pendingTimer.current){clearTimeout(pendingTimer.current);pendingTimer.current=null;}
    pendingRef.current=request;setPending(!!request);
    if(request)pendingTimer.current=setTimeout(()=>{
      if(pendingRef.current?.requestId===request.requestId){pendingRef.current=null;setPending(false);setError("connection");send({kind:"sync"}).catch(()=>{});}
    },5000);
  }
  function update(next){gameRef.current=next;setGame(next);}
  function send(data,target){
    if(!room?.localParticipant||!enabledRef.current)return Promise.reject(Error("Game not active"));
    const bytes=encoder.encode(JSON.stringify({...data,protocol:CHESS_PROTOCOL}));
    return room.localParticipant.publishData(bytes,{reliable:true,topic:CHESS_TOPIC,...(target?{destinationIdentities:[target]}:{})});
  }
  function sendState(target){
    if(!host||!enabledRef.current)return;
    send({kind:"state",epoch:epoch.current,seq:seq.current,game:gameRef.current},target).catch(()=>{});
  }
  function broadcast(next){
    seq.current++;update(next);sendState();
  }
  function reconcile(){
    if(!host||!enabledRef.current||!gameRef.current)return;
    const current=gameRef.current,next=reconcileChessPlayers(current,availablePlayers(room,hostId));
    if(next!==current)broadcast(next);
  }
  function reject(actor,requestId,code){
    if(actor===localId){setError(code);return;}
    send({kind:"reject",requestId,code},actor).catch(()=>{});
    sendState(actor);
  }
  function handleCommand(actor,d){
    if(!host||!enabledRef.current||!actor||!validChessRequest(d))return;
    const p=participantBy(room,actor);
    if(!p)return; // Identity comes from actual LiveKit sender, never from data.
    const dedup=actor+":"+d.requestId;
    if(received.current.has(dedup)){sendState(actor===localId?undefined:actor);return;}
    received.current.add(dedup);
    if(received.current.size>200)received.current.delete(received.current.values().next().value);
    reconcile();
    const res=processChessCommand(gameRef.current,{id:actor,name:p.name},availablePlayers(room,hostId),d);
    if(res.ok){if(actor===localId)setError("");broadcast(res.game);}
    else reject(actor,d.requestId,res.error);
  }
  function command(kind,patch={}){
    const g=gameRef.current;
    if(!enabledRef.current||!g||!onlineRoom(room)||pendingRef.current)return;
    const d={kind,...patch,id:g.id,rev:g.rev,requestId:nonce()};
    if(!validChessRequest(d)){setError("invalid");return;}
    if(host){handleCommand(localId,d);return;}
    setError("");setPendingRequest(d);
    const direct=send(d),fallback=relayRef.current?Promise.resolve().then(()=>relayRef.current(d)):Promise.reject(Error("Relay unavailable"));
    Promise.allSettled([direct,fallback]).then(results=>{
      if(results.every(r=>r.status==="rejected")&&pendingRef.current?.requestId===d.requestId){setPendingRequest(null);setError("connection");}
    });
  }

  useEffect(()=>{
    if(!enabled||!room?.localParticipant||!localId){
      update(null);setError("");setPendingRequest(null);incoming.current={epoch:null,seq:-1,retired:new Set()};received.current.clear();return;
    }
    setConnected(onlineRoom(room));
    const receive=(bytes,p,_kind,topic)=>{
      if(topic!==CHESS_TOPIC||!bytes||bytes.byteLength>14000)return;
      try{
        const d=JSON.parse(decoder.decode(bytes));
        if(d.protocol!==CHESS_PROTOCOL)return;
        const actual=p?.identity;
        if(d.kind==="state"){
          if(host||actual!==hostId||typeof d.epoch!=="string"||d.epoch.length>128||!Number.isSafeInteger(d.seq)||d.seq<0)return;
          const known=incoming.current;
          if(known.retired.has(d.epoch))return;
          if(known.epoch===d.epoch&&d.seq<=known.seq)return;
          if(!validateChessSnapshot(d.game))return;
          if(known.epoch&&known.epoch!==d.epoch){known.retired.add(known.epoch);if(known.retired.size>12)known.retired.delete(known.retired.values().next().value);}
          incoming.current={epoch:d.epoch,seq:d.seq,retired:known.retired};
          update(d.game);
          const request=pendingRef.current;
          if(request&&(!d.game||d.game.id!==request.id||d.game.rev>request.rev)){setPendingRequest(null);setError("");}
          return;
        }
        if(d.kind==="reject"){
          if(!host&&actual===hostId&&errors.has(d.code)&&d.requestId===pendingRef.current?.requestId){setPendingRequest(null);setError(d.code);}
          return;
        }
        if(!host)return;
        if(d.kind==="sync"&&actual&&participantBy(room,actual)){sendState(actual);return;}
        // An optional server relay is accepted only when no participant is
        // attached to the packet. The endpoint stamps serverSender using its
        // authenticated user. Direct packets always use the actual participant.
        const actor=actual||(!p&&relayRef.current&&typeof d.serverSender==="string"?d.serverSender:null);
        if(actor)handleCommand(actor,d);
      }catch{/* Malformed or unauthorized packets are ignored. */}
    };
    function refresh(){setConnected(onlineRoom(room));if(host){reconcile();sendState();}else if(onlineRoom(room))send({kind:"sync"}).catch(()=>{});}
    const names=[RoomEvent.ParticipantConnected,RoomEvent.ParticipantDisconnected,RoomEvent.ParticipantPermissionsChanged,RoomEvent.Reconnected,RoomEvent.ConnectionStateChanged].filter(Boolean);
    room.on(RoomEvent.DataReceived,receive);names.forEach(e=>room.on(e,refresh));refresh();
    const timer=setInterval(()=>{if(host){reconcile();sendState();}else if(!gameRef.current&&onlineRoom(room))send({kind:"sync"}).catch(()=>{});},1500);
    return()=>{room.off(RoomEvent.DataReceived,receive);names.forEach(e=>room.off(e,refresh));clearInterval(timer);if(pendingTimer.current)clearTimeout(pendingTimer.current);pendingTimer.current=null;};
  },[room,hostId,localId,enabled,host]);

  const error=errorCode?(C.es[errorCode]||errorCode)+" / "+(C.en[errorCode]||errorCode):"";
  return {game,error,errorCode,pending,connected,open:()=>{if(host&&enabledRef.current&&onlineRoom(room)){setError("");broadcast(createChessGame(nonce()));}},
    claim:seat=>command("claim",{seat}),play:(from,to,promotion)=>command("move",{from,to,promotion}),
    claimDraw:(move)=>command("claimDraw",move||{}),offerDraw:()=>command("offerDraw"),acceptDraw:()=>command("acceptDraw"),declineDraw:()=>command("declineDraw"),resign:()=>command("resign"),
    restart:()=>{const g=gameRef.current;if(host&&enabledRef.current&&g&&(g.result||!g.online.every(Boolean))){setError("");broadcast(createChessGame(nonce()));}},
    close:()=>{if(host&&enabledRef.current){setError("");broadcast(null);}}};
}

const files="abcdefgh",ranks="87654321",glyph={p:"♟︎",n:"♞︎",b:"♝︎",r:"♜︎",q:"♛︎",k:"♚︎"};
const colorName=(color,T)=>color==="w"?T.white:T.black;
const buttonStyle={fontWeight:700,border:"1px solid #985dd1",background:"#2a2148",color:"#fff",borderRadius:9,padding:"5px 10px",minHeight:30,touchAction:"manipulation",fontSize:11};
const btn=(extra={})=>({...buttonStyle,...extra});
export function ChessBoard({controller,identity,host,es,lang=es?"es":"en",readonly=false}){
  const T=uiCopy(lang,C.es,C.en),g=controller.game;
  const [selection,setSelection]=useState(null),[choice,setChoice]=useState(null),[claimChoice,setClaimChoice]=useState(null);
  const view=useMemo(()=>{try{return g?chessView(g):null;}catch{return null;}},[g]);
  const seat=g?.players.indexOf(identity)??-1,color=seat===0?"w":seat===1?"b":null,flip=color==="b";
  const can=!!g&&!!view&&!readonly&&controller.connected!==false&&!controller.pending&&g.started&&g.online.every(Boolean)&&!g.result&&color===view.turn;
  useEffect(()=>{setSelection(null);setChoice(null);setClaimChoice(null);},[g?.id,g?.rev,can]);
  if(!g||!view)return null;
  const legal=can?view.legal:[],sources=new Set(legal.map(m=>m.from));
  const active=selection&&sources.has(selection)?selection:null;
  const byDest=new Map();
  for(const m of legal.filter(m=>m.from===active)){
    if(!byDest.has(m.to))byDest.set(m.to,[]);
    byDest.get(m.to).push(m);
  }
  const squares=view.board.flat();
  function dispatch(m){
    setChoice(null);
    const move={from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})};
    if(drawClaimAvailable(g,move)){setClaimChoice(move);return;}
    setSelection(null);controller.play(m.from,m.to,m.promotion||undefined);
  }
  function chooseSquare(square){
    if(!can)return;
    const candidates=byDest.get(square);
    if(candidates?.length){if(candidates.some(m=>m.promotion)){setChoice(candidates);return;}dispatch(candidates[0]);return;}
    if(sources.has(square)){setSelection(square===active?null:square);return;}
  }
  const playerName=i=>g.names[i]||g.players[i]||colorName(i===0?"w":"b",T);
  const winner=g.result?.winner?playerName(g.result.winner==="w"?0:1):null;
  const turnIndex=view.turn==="w"?0:1;
  const banner=g.result?(winner?"🏆 "+T.won+": "+winner:T.drawn)+" · "+T.reason[g.result.kind]:
    !g.started?T.waiting:!g.online.every(Boolean)?T.paused:
    can?T.yourTurn+(view.inCheck?" · "+T.check:""):T.turnOf+": "+playerName(turnIndex)+(view.inCheck?" · "+T.check:"");
  const seated=seat>=0&&g.started&&!g.result&&!readonly&&controller.connected!==false&&!controller.pending&&g.online[seat];
  return <section dir="ltr" aria-label={T.title} onPointerDown={e=>e.stopPropagation()} style={{position:"relative",zIndex:40,pointerEvents:readonly?"none":"auto",gridColumn:"1/-1",gridRow:1,width:"100%",boxSizing:"border-box",padding:5,color:"#fff",border:"1px solid #bc85fa",borderRadius:14,background:"radial-gradient(ellipse at 20% 5%,#39275b,#12162d 66%)",boxShadow:"inset 0 0 24px #9c57e821,0 0 12px #5834ae44"}}>
    <style>{`
      .rv-chess-grid{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));aspect-ratio:1;position:relative;isolation:isolate;width:100%;border:2px solid #dcb16e;border-radius:9px;overflow:hidden;box-sizing:border-box;background:#261c36}
      .rv-chess-square{appearance:none;border:0;border-radius:0;display:grid;place-items:center;position:relative;width:100%;height:100%;min-width:0;min-height:0;padding:0;margin:0;line-height:1;touch-action:manipulation;cursor:default;opacity:1!important}
      .rv-chess-square:not(:disabled){cursor:pointer}.rv-chess-square:focus-visible{outline:3px solid #20f1e2;z-index:2}
      .rv-chess-square.light{background:linear-gradient(145deg,#eee3c8,#cdb994)}.rv-chess-square.dark{background:linear-gradient(145deg,#795a9c,#45345f)}
      .rv-chess-square.last:before{content:"";position:absolute;inset:0;background:#efd07d48;border:1px solid #ffd16677;pointer-events:none}
      .rv-chess-square.selected{outline:3px solid #39f7da;outline-offset:-3px;box-shadow:inset 0 0 0 2px #116a67}
      .rv-chess-square.check{box-shadow:inset 0 0 0 3px #ff4f68,inset 0 0 22px #ff4265a8}
      .rv-chess-piece{font-family:"DejaVu Sans","Noto Sans Symbols 2","Apple Symbols",Georgia,"Times New Roman",serif;font-size:clamp(18px,8.2vw,39px);line-height:1;position:relative;z-index:1;pointer-events:none;filter:drop-shadow(0 2px 1px #0006)}
      .rv-chess-piece.w{color:#fff3d6;-webkit-text-stroke:.65px #5e452d;text-shadow:0 1px 1px #765d3f}
      .rv-chess-piece.b{color:#141a37;-webkit-text-stroke:.62px #a990d0;text-shadow:0 1px 1px #070b1a}
      .rv-chess-dot{position:absolute;z-index:2;pointer-events:none;background:#17e2b5d9;width:24%;height:24%;border-radius:50%;box-shadow:0 0 6px #003f3c;border:1px solid #056653}
      .rv-chess-capture{position:absolute;z-index:3;inset:8%;border:3px solid #ed4769;border-radius:50%;box-shadow:0 0 5px #ff4767bb;pointer-events:none}
      .rv-chess-coordinate{font-size:clamp(8px,2vw,10px);position:absolute;color:#26314a;z-index:2;pointer-events:none;font-weight:800}
      .rv-chess-square.dark .rv-chess-coordinate{color:#eadfef}
      .rv-chess-choice{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:#0e0925b8}
      .rv-chess-choice>div{max-width:94%;padding:12px;border-radius:13px;background:linear-gradient(140deg,#322659,#19192e);border:1px solid #dbb36c;box-shadow:0 3px 20px #090515;color:#fff;text-align:center}
      .rv-chess-promotion{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;margin:8px 0}
      .rv-chess-promotion button{background:#e7d4b0;border:1px solid #d8ad66;border-radius:9px;width:42px;height:42px;min-width:30px;min-height:30px;color:#1b1430;padding:0;font-family:Georgia,"DejaVu Sans",serif;font-size:32px;line-height:1}
      .rv-chess-actions{display:flex;justify-content:center;gap:5px;flex-wrap:wrap;margin-top:4px}
      .rv-chess-actions button:disabled{opacity:.45}
    `}</style>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:4,padding:"2px 3px 4px"}}>
      <strong style={{fontSize:13,letterSpacing:".07em",color:"#f4deac"}}>♚ RIVYZA · {T.title}</strong>
      {host&&!readonly&&<button type="button" title={T.close} aria-label={T.close} onClick={()=>{if(!g.started||g.result||window.confirm(T.closeConfirm))controller.close();}} style={btn({lineHeight:1,fontSize:18,padding:"4px 9px",minHeight:26})}>×</button>}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:5,marginBottom:4}}>
      {[0,1].map(i=><button type="button" key={i} disabled={readonly||g.started||!!g.players[i]||seat>=0||controller.pending||controller.connected===false} onClick={()=>controller.claim(i)}
        style={btn({minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",color:i===0?"#f8ebd1":"#e7d7ff",background:i===0?"#3b3049":"#201938",borderColor:g.started&&!g.result&&i===turnIndex?"#39f7da":i===0?"#c9a970":"#9b79d1",boxShadow:g.started&&!g.result&&i===turnIndex?"0 0 8px #39f7da66":undefined})}>
        {i===0?"♔":"♚"} {g.players[i]?playerName(i):(i===0?T.joinWhite:T.joinBlack)} {g.players[i]&&!g.online[i]?" · …":""}
      </button>)}
    </div>
    <div style={{margin:"0 auto",width:"100%",maxWidth:420,position:"relative"}}>
      <div className="rv-chess-grid">
        {Array.from({length:64},(_,display)=>{
          const underlying=flip?63-display:display,row=underlying>>3,col=underlying%8,square=files[col]+ranks[row],piece=squares[underlying],r=display>>3,c=display%8;
          const destination=byDest.get(square),capture=destination?.some(m=>m.capture),current=active===square,
            last=g.last?.from===square||g.last?.to===square,checked=piece?.type==="k"&&piece.color===view.turn&&view.inCheck;
          const label=[square,piece?T.pieces[piece.type]+" "+colorName(piece.color,T):T.empty,current?T.selected:"",destination?(capture?T.capture:T.legal):""].filter(Boolean).join(" · ");
          return <button type="button" key={square} aria-label={label} aria-pressed={current} disabled={!can||(!sources.has(square)&&!destination)} onClick={()=>chooseSquare(square)}
            className={["rv-chess-square",(row+col)%2?"dark":"light",last?"last":"",current?"selected":"",checked?"check":""].join(" ")}>
            {piece&&<span aria-hidden="true" className={"rv-chess-piece "+piece.color}>{glyph[piece.type]}</span>}
            {destination&&(capture?<span aria-hidden="true" className="rv-chess-capture"/>:<span aria-hidden="true" className="rv-chess-dot"/>)}
            {c===0&&<span aria-hidden="true" className="rv-chess-coordinate" style={{top:2,left:3}}>{ranks[row]}</span>}
            {r===7&&<span aria-hidden="true" className="rv-chess-coordinate" style={{bottom:1,right:3}}>{files[col]}</span>}
          </button>;
        })}
      </div>
      {choice&&can&&<div role="dialog" aria-label={T.promotion} className="rv-chess-choice"><div><strong>{T.promotion}</strong>
        <div className="rv-chess-promotion">{CHESS_PROMOTIONS.map(p=>{const m=choice.find(x=>x.promotion===p);return m?<button key={p} type="button" title={T.pieces[p]} aria-label={T.pieces[p]} onClick={()=>dispatch(m)}>{glyph[p]}</button>:null;})}</div>
        <button type="button" style={btn()} onClick={()=>setChoice(null)}>{T.cancel}</button></div></div>}
      {claimChoice&&can&&<div role="dialog" aria-label={T.claimMove} className="rv-chess-choice"><div><strong>{T.claimMove}</strong>
        <div className="rv-chess-actions"><button type="button" style={btn()} onClick={()=>{const m=claimChoice;setClaimChoice(null);setSelection(null);controller.play(m.from,m.to,m.promotion);}}>{T.play}</button>
          <button type="button" style={btn({borderColor:"#39f7da"})} onClick={()=>{const m=claimChoice;setClaimChoice(null);setSelection(null);controller.claimDraw(m);}}>{T.claimDraw}</button>
          <button type="button" style={btn()} onClick={()=>setClaimChoice(null)}>{T.cancel}</button></div></div></div>}
    </div>
    <div role="status" style={{fontSize:12,fontWeight:700,textAlign:"center",color:g.result?"#ffe2a1":view.inCheck?"#ff8aab":can?"#6ceed8":"#ded5f2",padding:"5px 3px 2px",overflowWrap:"anywhere"}}>{banner}</div>
    {g.recent?.length>0&&<div style={{fontSize:10,textAlign:"center",color:"#bdb0d6",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}} aria-label={uiText(lang,"Últimas jugadas","Recent moves")}>{g.recent.join("  ·  ")}</div>}
    {!readonly&&<div className="rv-chess-actions">
      {seated&&can&&view.claim&&<button type="button" style={btn({borderColor:"#39f7da"})} onClick={()=>controller.claimDraw()}>{T.claimDraw}</button>}
      {seated&&g.online.every(Boolean)&&!g.drawOffer&&<button type="button" style={btn()} onClick={()=>controller.offerDraw()}>{T.offerDraw}</button>}
      {seated&&g.drawOffer&&(g.drawOffer===color?<small>{T.offered}</small>:<><small>{T.received}</small><button type="button" style={btn()} onClick={()=>controller.acceptDraw()}>{T.acceptDraw}</button><button type="button" style={btn()} onClick={()=>controller.declineDraw()}>{T.declineDraw}</button></>)}
      {seated&&<button type="button" style={btn({color:"#ffcad9",borderColor:"#a75c7d"})} onClick={()=>{if(window.confirm(T.resignConfirm))controller.resign();}}>{T.resign}</button>}
      {host&&(g.result||(g.started&&!g.online.every(Boolean)))&&<button type="button" style={btn({borderColor:"#e7c17e",color:"#ffe1a1"})} onClick={()=>{if(g.result||window.confirm(T.restartConfirm))controller.restart();}}>{T.restart}</button>}
    </div>}
    {!readonly&&<a href="/licenses/chess.js.txt" target="_blank" rel="noopener noreferrer" style={{display:"block",textAlign:"center",fontSize:9,color:"#bdb0d6",padding:"2px 0"}}>{uiText(lang,"Licencia del motor de ajedrez","Chess engine license")}</a>}
    {!readonly&&(controller.pending||controller.errorCode)&&<small role="status" style={{display:"block",padding:3,textAlign:"center",color:"#f4c6da"}}>{controller.pending?T.sending:(T[controller.errorCode]||controller.error)}</small>}
  </section>;
}
