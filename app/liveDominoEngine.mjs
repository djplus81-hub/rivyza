/**
 * Dominican-inspired double-six domino, no stakes.
 * Rules: four seats = partners across (0/2, 1/3), two/three = individual
 * draw game. Round 1 highest dealt double starts (then max sum if no double).
 * Later rounds start with previous winner. Match to 200; blocked tie scores 0.
 * A round winner collects pips held by opponents (not partner).
 * All hidden state stays on the host; use publicView and ownHand for transport.
 */
export const TARGET=200;
export const tileSet=Object.freeze(Array.from({length:7},(_,a)=>Array.from({length:7-a},(_,b)=>[a,a+b])).flat().map(([a,b],id)=>Object.freeze({id,a,b})));
const normTile=id=>Number.isInteger(id)&&id>=0&&id<28?tileSet[id]:null;
const occupied=g=>g.players.flatMap((p,i)=>p?[i]:[]);
const team=(g,seat)=>g.teamMode?seat%2:seat;
const teamGroups=g=>[...new Set(occupied(g).map(s=>team(g,s)))];
const pipSum=ids=>ids.reduce((n,id)=>{const t=normTile(id);return n+(t?t.a+t.b:0)},0);
const bump=(g,patch)=>({...g,...patch,rev:g.rev+1});
export const createLobby=(id,target=TARGET)=>({id,rev:0,status:'lobby',round:0,players:[null,null,null,null],names:{},connected:[false,false,false,false],teamMode:false,scores:[0,0,0,0],target,turn:null,opening:null,chain:[],hands:[[],[],[],[]],pile:[],passes:0,result:null,lastAction:null});
export const paused=g=>g.status==='playing'&&g.players.some((p,i)=>p&&!g.connected[i]);
export function shuffled(random=Math.random){
  const ids=tileSet.map(t=>t.id);
  for(let i=ids.length-1;i>0;i--){const n=random();const j=Math.floor((Number.isFinite(n)?Math.max(0,Math.min(0.9999999999999999,n)):0)*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  return ids;
}
export function claimSeat(g,id,seat,name){
  if(g.status!=='lobby')return {game:g,error:'Game already started / Partida iniciada'};
  if(typeof id!=='string'||!id||!Number.isInteger(seat)||seat<0||seat>3)return {game:g,error:'Invalid seat / Puesto inválido'};
  if(g.players[seat]===id)return {game:g};
  if(g.players[seat]||g.players.includes(id))return {game:g,error:'Seat unavailable / Puesto ocupado'};
  const players=g.players.slice(),connected=g.connected.slice();
  players[seat]=id;connected[seat]=true;
  return {game:bump(g,{players,connected,names:{...g.names,[id]:String(name||id).slice(0,60)}})};
}
export function reconcile(g,activeIds){
  if(!g)return g;
  const connected=g.players.map(p=>Boolean(p&&activeIds.has(p)));
  if(g.status==='lobby'){
    const players=g.players.map((p,i)=>connected[i]?p:null);
    if(players.some((p,i)=>p!==g.players[i])||connected.some((v,i)=>v!==g.connected[i])){
      return bump(g,{players,connected,names:Object.fromEntries(players.filter(Boolean).map(id=>[id,g.names[id]]))});
    }
  }else if(connected.some((v,i)=>v!==g.connected[i]))return bump(g,{connected});
  return g;
}
function nextSeat(g,seat){for(let x=1;x<=4;x++){const n=(seat+x)%4;if(g.players[n])return n;}return seat;}
function openingRank(id){const t=normTile(id);return t.a===t.b?100+t.a:10*(t.a+t.b)+t.b-100;}
export function beginRound(g,random=Math.random){
  const seats=occupied(g);
  if(!['lobby','roundEnd','matchEnd'].includes(g.status)||seats.length<2||seats.some(i=>!g.connected[i]))return {game:g,error:'Wait for two or more connected players / Espera a dos o más jugadores'};
  const reset=g.status==='matchEnd',round=reset?1:g.round+1,teamMode=seats.length===4;
  const hands=[[],[],[],[]],pile=shuffled(random);
  for(let n=0;n<7;n++)for(const s of seats)hands[s].push(pile.pop());
  for(const h of hands)h.sort((a,b)=>a-b);
  let turn=seats[0],opening=null;
  if(round===1){
    const dealt=seats.flatMap(s=>hands[s].map(id=>({seat:s,id})));
    const best=dealt.sort((a,b)=>openingRank(b.id)-openingRank(a.id))[0];turn=best.seat;opening=best.id;
  }else if(g.result?.winnerSeat!==null&&seats.includes(g.result?.winnerSeat)){
    turn=g.result.winnerSeat;
  }else turn=nextSeat(g,g.result?.firstSeat??seats[0]);
  return {game:bump(g,{status:'playing',round,teamMode,scores:reset?[0,0,0,0]:g.scores.slice(),turn,firstSeat:turn,opening,chain:[],hands,pile,passes:0,result:null,lastAction:null})};
}
export const ownHand=(g,id)=>{const i=g?.players?.indexOf(id);return i>=0?g.hands[i].slice():[];};
export function legalSides(chain,id,opening=null){
  const t=normTile(id);if(!t)return [];
  if(!Array.isArray(chain)||!chain.length)return opening===null||opening===id?['right']:[];
  const left=chain[0].left,right=chain[chain.length-1].right;
  const sides=[];if(t.a===left||t.b===left)sides.push('left');if(t.a===right||t.b===right)sides.push('right');return sides;
}
function placement(g,id,side,seat){
  const t=normTile(id);
  if(!t||!legalSides(g.chain,id,g.opening).includes(side))return null;
  if(!g.chain.length)return [{id,left:t.a,right:t.b,seat}];
  if(side==='left'){const edge=g.chain[0].left;return [{id,left:t.a===edge?t.b:t.a,right:edge,seat},...g.chain];}
  const edge=g.chain[g.chain.length-1].right;return [...g.chain,{id,left:edge,right:t.a===edge?t.b:t.a,seat}];
}
function endRound(g,reason,winnerSeat=null){
  const scores=g.scores.slice(),groups=teamGroups(g),totals=[0,0,0,0];
  for(const s of occupied(g))totals[team(g,s)]+=pipSum(g.hands[s]);
  let winnerTeam=winnerSeat===null?null:team(g,winnerSeat);
  if(reason==='blocked'){
    const min=Math.min(...groups.map(t=>totals[t])),winners=groups.filter(t=>totals[t]===min);
    if(winners.length===1){
      winnerTeam=winners[0];winnerSeat=occupied(g).filter(s=>team(g,s)===winnerTeam).sort((a,b)=>pipSum(g.hands[a])-pipSum(g.hands[b])||a-b)[0];
    }
  }
  const points=winnerTeam===null?0:groups.filter(t=>t!==winnerTeam).reduce((n,t)=>n+totals[t],0);
  if(winnerTeam!==null)scores[winnerTeam]+=points;
  const matchWinner=winnerTeam!==null&&scores[winnerTeam]>=g.target?winnerTeam:null;
  return {...g,status:matchWinner===null?'roundEnd':'matchEnd',turn:null,opening:null,scores,result:{reason,winnerTeam,winnerSeat,matchWinner,points,pipTotals:totals,firstSeat:g.firstSeat}};
}
export function applyAction(g,id,command){
  if(!g||!command||command.gameId!==g.id||command.rev!==g.rev)return {game:g,error:'Outdated move / Jugada desactualizada'};
  const s=g.players.indexOf(id);
  if(g.status!=='playing'||paused(g)||s<0||s!==g.turn||!g.connected[s])return {game:g,error:'Not your turn / No es tu turno'};
  const kind=command.action,hand=g.hands[s];
  const legal=()=>hand.some(id=>legalSides(g.chain,id,g.opening).length>0);
  if(kind==='play'){
    if(!hand.includes(command.tile)||!['left','right'].includes(command.side))return {game:g,error:'Invalid tile / Ficha inválida'};
    const chain=placement(g,command.tile,command.side,s);if(!chain)return {game:g,error:'Tile does not fit / La ficha no encaja'};
    const hands=g.hands.slice();hands[s]=hand.filter(id=>id!==command.tile);
    let next=bump(g,{hands,chain,turn:nextSeat(g,s),opening:null,passes:0,lastAction:{kind:'play',seat:s}});
    if(!hands[s].length)next=endRound(next,'out',s);
    return {game:next};
  }
  if(kind==='draw'){
    if(g.teamMode||!g.pile.length||legal())return {game:g,error:'Draw not allowed / No puedes robar'};
    const pile=g.pile.slice(),tile=pile.pop(),hands=g.hands.slice();hands[s]=[...hand,tile].sort((a,b)=>a-b);
    return {game:bump(g,{hands,pile,lastAction:{kind:'draw',seat:s}})};
  }
  if(kind==='pass'){
    if(g.pile.length||legal())return {game:g,error:'You must play or draw / Debes jugar o robar'};
    let next=bump(g,{turn:nextSeat(g,s),passes:g.passes+1,lastAction:{kind:'pass',seat:s}});
    if(next.passes>=occupied(g).length)next=endRound(next,'blocked');
    return {game:next};
  }
  return {game:g,error:'Unknown action / Acción desconocida'};
}
export function publicView(g){
  if(!g)return null;
  const {id,rev,status,round,players,names,connected,teamMode,scores,target,turn,opening,chain,passes,result,lastAction}=g;
  // Opening tile is known to the table because the first-round rule specifies
  // its face. Only disclose the constraint to the current player via hand packet.
  return {id,rev,status,round,players:[...players],names:{...names},connected:[...connected],teamMode,scores:[...scores],target,turn,chain:chain.map(t=>({...t})),passes,result:result?{...result,pipTotals:[...result.pipTotals]}:null,lastAction:lastAction?{...lastAction}:null,handCounts:g.hands.map(h=>h.length),pileCount:g.pile.length,isPaused:paused(g)};
}
export function privateView(g,id){
  if(!g||!g.players.includes(id))return null;
  return {gameId:g.id,rev:g.rev,hand:ownHand(g,id),opening:g.players[g.turn]===id?g.opening:null};
}
