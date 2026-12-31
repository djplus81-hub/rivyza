import {Chess,DEFAULT_POSITION} from "chess.js";

export const CHESS_TOPIC="rivyza-chess-v1";
export const CHESS_PROTOCOL="rivyza-chess-v1";
export const CHESS_PROMOTIONS=["q","r","b","n"];
const SQUARE=/^[a-h][1-8]$/;
const UCI=/^[a-h][1-8][a-h][1-8][qrbn]?$/;
const RESULT_KINDS=new Set(["checkmate","stalemate","insufficient","fivefold","seventyFive","claimThreefold","claimFifty","agreement","resign"]);
const key=fen=>fen.split(" ").slice(0,4).join(" ");
const halfmoves=fen=>Number(fen.split(" ")[4]);
const castle=fen=>fen.split(" ")[2];
const uciMove=uci=>({from:uci.slice(0,2),to:uci.slice(2,4),...(uci.length===5?{promotion:uci[4]}:{})});
const moveUci=m=>m.from+m.to+(m.promotion||"");
const sideIndex=color=>color==="w"?0:1;
const seatColor=i=>i===0?"w":"b";
const bump=(g,patch)=>({...g,...patch,rev:g.rev+1});
const result=(kind,winner=null)=>({kind,winner});

export function createChessGame(id,fen=DEFAULT_POSITION){
  const engine=new Chess(fen);
  return {mode:"chess",id,rev:0,players:[null,null],names:[null,null],online:[false,false],started:false,
    baseFen:engine.fen(),moves:[],last:null,recent:[],result:null,drawOffer:null};
}
export function rebuildChess(game){
  if(!game||typeof game.baseFen!=="string"||game.baseFen.length>160||!Array.isArray(game.moves)||game.moves.length>150)throw Error("Invalid chess position");
  const chess=new Chess(game.baseFen),seen=new Map();
  const record=()=>{const k=key(chess.fen());seen.set(k,(seen.get(k)||0)+1);};
  record();
  for(const uci of game.moves){
    if(typeof uci!=="string"||!UCI.test(uci))throw Error("Invalid move history");
    chess.move(uciMove(uci));record();
  }
  return {chess,seen,count:()=>seen.get(key(chess.fen()))||0};
}
export function chessView(game){
  const {chess,count}=rebuildChess(game);
  const claim=count()>=3?"claimThreefold":halfmoves(chess.fen())>=100?"claimFifty":null;
  return {fen:chess.fen(),board:chess.board(),turn:chess.turn(),inCheck:chess.isCheck(),claim,fullmove:Number(chess.fen().split(" ")[5]),
    legal:game.result?[]:chess.moves({verbose:true}).map(m=>({from:m.from,to:m.to,promotion:m.promotion||null,capture:!!m.captured,san:m.san}))};
}
export function chessLegalMove(game,from,to,promotion){
  if(typeof from!=="string"||typeof to!=="string"||!SQUARE.test(from)||!SQUARE.test(to)||from===to)return null;
  if(promotion!=null&&!CHESS_PROMOTIONS.includes(promotion))return null;
  try{
    const context=rebuildChess(game),before=context.chess.fen();
    const legal=context.chess.moves({square:from,verbose:true}).find(m=>m.to===to&&(m.promotion||null)===(promotion||null));
    if(!legal)return null;
    const moved=context.chess.move({from,to,...(promotion?{promotion}:{})}),fen=context.chess.fen();
    const irreversible=moved.piece==="p"||!!moved.captured||castle(before)!==castle(fen);
    const count=irreversible?1:(context.seen.get(key(fen))||0)+1;
    return {chess:context.chess,move:moved,fen,count,irreversible};
  }catch{return null;}
}
function automaticResult(next){
  // Checkmate takes precedence over the automatic seventy-five move draw.
  if(next.chess.isCheckmate())return result("checkmate",next.chess.turn()==="w"?"b":"w");
  if(next.chess.isStalemate())return result("stalemate");
  if(next.chess.isInsufficientMaterial())return result("insufficient");
  if(next.count>=5)return result("fivefold");
  if(halfmoves(next.fen)>=150)return result("seventyFive");
  return null;
}
export function applyChessMove(game,from,to,promotion){
  if(!game||game.result)return null;
  const next=chessLegalMove(game,from,to,promotion);
  if(!next)return null;
  const m=next.move;
  // Pawn movement, captures and loss of castling rights make earlier
  // positions impossible to repeat; trim the network history there.
  const baseFen=next.irreversible?next.fen:game.baseFen;
  const moves=next.irreversible?[]:[...game.moves,moveUci(m)];
  return bump(game,{baseFen,moves,last:{from:m.from,to:m.to,san:m.san,color:m.color,capture:!!m.captured},
    recent:[...(game.recent||[]),m.san].slice(-8),result:automaticResult(next),
    drawOffer:game.drawOffer&&game.drawOffer!==m.color?null:game.drawOffer});
}
export function drawClaimAvailable(game,move=null){
  if(!game||game.result)return null;
  try{
    if(move){
      const next=chessLegalMove(game,move.from,move.to,move.promotion);
      if(!next)return null;
      return next.count>=3?"claimThreefold":halfmoves(next.fen)>=100?"claimFifty":null;
    }
    const {chess,count}=rebuildChess(game);
    return count()>=3?"claimThreefold":halfmoves(chess.fen())>=100?"claimFifty":null;
  }catch{return null;}
}
export function reconcileChessPlayers(game,available){
  if(!game)return null;
  const players=[...game.players],names=[...game.names];
  const online=players.map(id=>!!id&&available.has(id));
  if(!game.started){
    players.forEach((id,i)=>{if(id&&!online[i]){players[i]=null;names[i]=null;}});
  }
  if(players.every((id,i)=>id===game.players[i])&&online.every((v,i)=>v===game.online[i]))return game;
  return bump(game,{players,names,online});
}
export function validChessRequest(d){
  if(!d||typeof d!=="object"||typeof d.id!=="string"||d.id.length<1||d.id.length>128||
    !Number.isSafeInteger(d.rev)||d.rev<0||typeof d.requestId!=="string"||d.requestId.length<1||d.requestId.length>128)return false;
  const validMove=()=>typeof d.from==="string"&&typeof d.to==="string"&&SQUARE.test(d.from)&&SQUARE.test(d.to)&&d.from!==d.to&&(d.promotion==null||CHESS_PROMOTIONS.includes(d.promotion));
  switch(d.kind){
    case "claim": return d.seat===0||d.seat===1;
    case "move": return validMove();
    case "claimDraw": return (d.from==null&&d.to==null&&d.promotion==null)||validMove();
    case "offerDraw": case "acceptDraw": case "declineDraw": case "resign": return true;
    default:return false;
  }
}
const rejected=error=>({ok:false,error});
export function processChessCommand(g,actor,available,d){
  if(!g||!validChessRequest(d)||d.id!==g.id||d.rev!==g.rev)return rejected("stale");
  if(!actor?.id||!available.has(actor.id))return rejected("camera");
  if(g.result)return rejected("ended");
  if(d.kind==="claim"){
    const i=d.seat;
    if(g.started||g.players[i]||g.players.includes(actor.id))return rejected("seat");
    const players=[...g.players],names=[...g.names],online=[...g.online];
    players[i]=actor.id;names[i]=String(actor.name||actor.id).slice(0,80);online[i]=true;
    return {ok:true,game:bump(g,{players,names,online,started:players.every(Boolean)})};
  }
  const i=g.players.indexOf(actor.id);
  if(i<0||!g.started)return rejected("seat");
  let chess;
  try{chess=rebuildChess(g).chess;}catch{return rejected("invalid");}
  const color=seatColor(i);
  if(d.kind==="resign")return {ok:true,game:bump(g,{result:result("resign",color==="w"?"b":"w"),drawOffer:null})};
  if(!g.players.every(id=>id&&available.has(id))||!g.online.every(Boolean))return rejected("paused");
  if(d.kind==="offerDraw"){
    if(g.drawOffer)return rejected("offer");
    return {ok:true,game:bump(g,{drawOffer:color})};
  }
  if(d.kind==="acceptDraw"||d.kind==="declineDraw"){
    if(!g.drawOffer||g.drawOffer===color)return rejected("offer");
    return {ok:true,game:bump(g,{drawOffer:null,...(d.kind==="acceptDraw"?{result:result("agreement")}:{})})};
  }
  if(chess.turn()!==color)return rejected("turn");
  if(d.kind==="claimDraw"){
    const claim=drawClaimAvailable(g,d.from?d:null);
    return claim?{ok:true,game:bump(g,{result:result(claim),drawOffer:null})}:rejected("draw");
  }
  const next=applyChessMove(g,d.from,d.to,d.promotion);
  return next?{ok:true,game:next}:rejected("invalid");
}
export function validateChessSnapshot(g){
  if(g===null)return true;
  if(!g||g.mode!=="chess"||typeof g.id!=="string"||g.id.length<1||g.id.length>128||!Number.isSafeInteger(g.rev)||g.rev<0||
    !Array.isArray(g.players)||g.players.length!==2||g.players.some(id=>id!==null&&(typeof id!=="string"||id.length>128))||
    (g.players[0]&&g.players[0]===g.players[1])||!Array.isArray(g.names)||g.names.length!==2||
    g.names.some(n=>n!==null&&(typeof n!=="string"||n.length>80))||!Array.isArray(g.online)||g.online.length!==2||
    g.online.some(v=>typeof v!=="boolean")||typeof g.started!=="boolean"||g.started&&!g.players.every(Boolean)||
    (g.result!==null&&(!g.result||!RESULT_KINDS.has(g.result.kind)||![null,"w","b"].includes(g.result.winner)))||
    ![null,"w","b"].includes(g.drawOffer)||!Array.isArray(g.recent)||g.recent.length>8||g.recent.some(x=>typeof x!=="string"||x.length>20)||
    (g.last!==null&&(!g.last||!SQUARE.test(g.last.from)||!SQUARE.test(g.last.to)||typeof g.last.san!=="string"||g.last.san.length>20||!["w","b"].includes(g.last.color))))return false;
  try{rebuildChess(g);return true;}catch{return false;}
}
