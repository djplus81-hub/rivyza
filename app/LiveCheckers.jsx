"use client";
import {useEffect,useRef,useState} from 'react';
import {RoomEvent} from 'livekit-client';
const topic='rivyza-checkers-v1';
const initial=()=>Array.from({length:64},(_,i)=>(Math.floor(i/8)+i%8)%2?(i<24?-1:i>=40?1:0):0);
function moves(b,t,forced=-1){
 const jumps=[],steps=[];
 for(let i=0;i<64;i++){if(Math.sign(b[i])!==t||(forced>=0&&i!==forced))continue;
 const r=i>>3,c=i%8;
 for(const dr of Math.abs(b[i])===2?[-1,1]:[-t])for(const dc of [-1,1]){
 const y=r+dr,x=c+dc;if(y<0||y>7||x<0||x>7)continue;const j=y*8+x;
 if(!b[j]&&forced<0)steps.push([i,j,-1]);
 const yy=y+dr,xx=x+dc;if(Math.sign(b[j])===-t&&yy>=0&&yy<8&&xx>=0&&xx<8&&!b[yy*8+xx])jumps.push([i,yy*8+xx,j]);
 }}
 return jumps.length?jumps:forced>=0?[]:steps;
}

const pc=['#ef526c','#35a9ff','#36d98b','#ffcf43'];
const safe=[0,8,17,25,34,42,51,59];
const startP=()=>({mode:'parcheesi',board:Array(16).fill(-1),players:Array(4).fill(null),names:{},turn:1,forced:-1,rev:0,winner:0,dice:0,bonus:0,started:false});
const nextP=g=>{for(let i=1;i<=4;i++){const t=(g.turn-1+i)%4+1;if(g.players[t-1])return t;}return g.turn;};
const track=(seat,n)=>(seat*17+n)%68;
function pMoves(g,d=g.dice){if(!d)return [];const seat=g.turn-1;return g.board.map((n,i)=>{if(Math.floor(i/4)!==seat||n===75)return -1;if(n===-1)return d===5?i:-1;return n+d<=75?i:-1;}).filter(i=>i>=0);}
function pAction(g,from,to){
 const next=()=>({...g,turn:nextP(g),dice:0,bonus:0,rev:g.rev+1});
 if(from===-1&&!g.dice){const dice=1+Math.floor(Math.random()*6);const h={...g,dice,rev:g.rev+1};return pMoves(h).length?h:{...next(),lastDice:dice};}
 if(!pMoves(g).includes(from)||to!==from)return null;
 const b=g.board.slice(),seat=g.turn-1,n=b[from]===-1?0:b[from]+g.dice;b[from]=n;let captured=false;
 if(n<68&&!safe.includes(track(seat,n)))for(let i=0;i<16;i++)if(Math.floor(i/4)!==seat&&b[i]>=0&&b[i]<68&&track(Math.floor(i/4),b[i])===track(seat,n)){b[i]=-1;captured=true;}
 const won=b.slice(seat*4,seat*4+4).every(v=>v===75);
 return {...g,board:b,dice:0,lastDice:g.dice,turn:g.dice===6||captured||n===75?g.turn:nextP(g),rev:g.rev+1,winner:won?g.turn:0};
}
function ParcheesiBoard({g,controller,identity,host,es,readonly}){
 const count=g.players.filter(Boolean).length;
 const can=!readonly&&!g.winner&&g.started&&g.players[g.turn-1]===identity;
 const legal=can?pMoves(g):[];
 const cells=[[8,18],[8,17],[8,16],[8,15],[8,14],[8,13],[8,12],[8,11],[7,10],[6,10],[5,10],[4,10],[3,10],[2,10],[1,10],[0,10],[0,9],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,8],[7,8],[8,7],[8,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[9,0],[10,0],[10,1],[10,2],[10,3],[10,4],[10,5],[10,6],[10,7],[11,8],[12,8],[13,8],[14,8],[15,8],[16,8],[17,8],[18,8],[18,9],[18,10],[17,10],[16,10],[15,10],[14,10],[13,10],[12,10],[11,10],[10,11],[10,12],[10,13],[10,14],[10,15],[10,16],[10,17],[10,18],[9,18]];
 const center=([x,y])=>[(x+.5)*100/19,(y+.5)*100/19];
 const lane=(seat,j)=>{let x=9,y=17-j;for(let k=0;k<seat;k++)[x,y]=[18-y,x];return [x,y];};
 const point=(i,n)=>{const seat=Math.floor(i/4),j=i%4;if(n<0)return [[21,79],[21,21],[79,21],[79,79]][seat].map((v,k)=>v+(k?Math.floor(j/2):j%2)*11-5.5);return center(n<68?cells[track(seat,n)]:lane(seat,n-68));};
 const name=g.names[g.players[g.winner-1]]||g.players[g.winner-1]||'';
 return <section style={{gridColumn:'1/-1',gridRow:1,width:'100%',background:'#15102c',color:'white',borderRadius:12,padding:4,boxSizing:'border-box'}}>
 <div style={{display:'flex',justifyContent:'space-between'}}><strong>RIVYZA Parchís</strong>{host&&!readonly&&<button onClick={controller.close}>×</button>}</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:3}}>{g.players.map((p,i)=><button key={i} disabled={readonly||g.started||!!p||g.players.includes(identity)} onClick={()=>controller.claim(i)} style={{background:'#241b40',color:'white',border:'2px solid '+pc[i],borderRadius:6,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',boxShadow:g.started&&g.turn===i+1?'0 0 8px '+pc[i]:'none'}}>{p?g.names[p]||p:es?'Puesto '+(i+1):'Seat '+(i+1)}</button>)}</div>
 <div style={{position:'relative',aspectRatio:'1',width:'100%',background:'radial-gradient(circle,#35205a,#10142c)',borderRadius:8}}>
 <svg viewBox="0 0 100 100" style={{width:'100%',height:'100%',display:'block',background:'#eee8fa',borderRadius:8}}>{pc.map((c,i)=><g key={i}><rect x={[0,0,100*11/19,100*11/19][i]} y={[100*11/19,0,0,100*11/19][i]} width={100*8/19} height={100*8/19} fill={c} stroke="#201633" strokeWidth=".5"/><rect x={[8,8,66,66][i]} y={[66,8,8,66][i]} width="26" height="26" rx="3" fill="#211b38" stroke="white" strokeWidth=".5"/>{Array.from({length:4},(_,j)=>{const [x,y]=point(i*4+j,-1);return <circle key={j} cx={x} cy={y} r="4" fill={c} stroke="white" opacity=".65"/>})}</g>)}{cells.map(([x,y],i)=><g key={i}><rect x={x*100/19} y={y*100/19} width={100/19} height={100/19} fill={i%17===0?pc[Math.floor(i/17)]:safe.includes(i)?'#ffe49a':'#f5f0ff'} stroke="#382d50" strokeWidth=".35"/><text x={(x+.5)*100/19} y={(y+.65)*100/19} fontSize="2.5" textAnchor="middle" fill="#241a38">{i+1}</text></g>)}{pc.map((c,i)=>Array.from({length:7},(_,j)=>{const [x,y]=lane(i,j);return <rect key={i+'-'+j} x={x*100/19} y={y*100/19} width={100/19} height={100/19} fill={c} stroke="#382d50" strokeWidth=".35"/>}))}<rect x={8*100/19} y={8*100/19} width={3*100/19} height={3*100/19} rx="1" fill="#24133e" stroke="#b98cff" strokeWidth=".5"/><text x="50" y="49" textAnchor="middle" fill="white" fontSize="3.1" fontWeight="bold">RIVYZA</text><text x="50" y="53" textAnchor="middle" fill="#e2baff" fontSize="3">Parchís</text></svg>
 {g.board.map((n,i)=>{if(g.started&&!g.players[Math.floor(i/4)])return null;const [x,y]=point(i,n);return <button key={i} disabled={!legal.includes(i)} onClick={()=>controller.play(i,i)} aria-label={'Ficha '+(i+1)} style={{position:'absolute',left:x+'%',top:y+'%',transform:'translate(-50%,-50%)',width:'5.5%',aspectRatio:'1',padding:0,borderRadius:'50%',background:pc[Math.floor(i/4)],border:legal.includes(i)?'2px solid white':'1px solid #ffffff88',boxShadow:legal.includes(i)?'0 0 10px white':'0 2px 4px #000',zIndex:legal.includes(i)?3:1}}/>})}
 {g.winner>0&&<div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#10091dbb',zIndex:5}}><div style={{width:'80%',textAlign:'center',padding:12,background:'#35205a',border:'2px solid gold',borderRadius:14,overflowWrap:'anywhere'}}><div>🏆 {es?'¡GANADOR!':'WINNER!'}</div><strong>{name}</strong>{host&&!readonly&&<button style={{display:'block',margin:'8px auto'}} onClick={controller.restart}>{es?'Nueva partida':'New game'}</button>}</div></div>}
 </div><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:4,fontSize:12}}><span>{!g.started?(es?'Jugadores: '+count+'/4 (mín. 2)':'Players: '+count+'/4 (min. 2)'):g.winner?'':(can?(es?'Tu turno':'Your turn'):(g.names[g.players[g.turn-1]]||'') )}{can&&g.dice?(es?' · Elige ficha':' · Choose piece'):''}</span>{host&&!readonly&&!g.started&&<button disabled={count<2} onClick={controller.start} style={{background:'#743ac4',color:'white',borderRadius:8,padding:8}}>{es?'Iniciar partida':'Start game'}</button>}<button disabled={!can||!!g.dice} onClick={()=>controller.play(-1,-1)} style={{background:'#743ac4',color:'white',borderRadius:8,padding:8}}>🎲 {g.dice||g.lastDice||'—'} {es?'Lanzar':'Roll'}</button></div>{controller.error&&<small>{controller.error}</small>}</section>;
}

export function useCheckers(room,hostId,enabled,relay){
 const host=room.localParticipant.identity===hostId;
 const [game,setGame]=useState(null),[error,setError]=useState(''),ref=useRef(null);
 const command=async data=>{try{if(!relay)throw Error('Game connection unavailable');await relay(data);}catch(e){setError(e.message||'Connection error');}};
 const send=(data)=>room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({...data,gameProtocol:'checkers-v2'})),{reliable:true,topic}).catch(e=>{console.warn('Checkers data:',e);if(data.kind==='claim'||data.kind==='move')setError('Connection error / Error de conexión');});
 const update=g=>{ref.current=g;setGame(g);};
 const broadcast=g=>{update(g);send({kind:'state',game:g});};
 const move=(id,from,to,rev)=>{
 const g=ref.current;if(!g||(g.mode==='parcheesi'?!g.started:!g.players.every(Boolean))||g.winner||g.rev!==rev||id!==g.players[g.mode==='parcheesi'?g.turn-1:g.turn===1?0:1])return;
 if(g.mode==='parcheesi'){const h=pAction(g,from,to);if(h)broadcast(h);return;}
 if(g.mode==='tic'){if(!Number.isInteger(to)||to<0||to>8||g.board[to])return;const b=g.board.slice();b[to]=g.turn;const win=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(a=>a.every(i=>b[i]===g.turn));broadcast({...g,board:b,turn:-g.turn,rev:g.rev+1,winner:win?g.turn:b.every(Boolean)?2:0,win:win||[]});return;}
 const m=moves(g.board,g.turn,g.forced).find(m=>m[0]===from&&m[1]===to);if(!m)return;
 const b=g.board.slice();b[to]=b[from];b[from]=0;if(m[2]>=0)b[m[2]]=0;
 const crown=Math.abs(b[to])===1&&(g.turn===1?to<8:to>=56);if(crown)b[to]=g.turn*2;
 const more=m[2]>=0&&!crown&&moves(b,g.turn,to).length>0,turn=more?g.turn:-g.turn;
 broadcast({...g,board:b,turn,forced:more?to:-1,rev:g.rev+1,winner:moves(b,turn,more?to:-1).length?0:g.turn});
 };
 const claim=(id,seat,participant)=>{const g=ref.current;if(!g||g.winner||(g.mode==='parcheesi'&&g.started)||!Number.isInteger(seat)||seat<0||seat>=g.players.length||g.players[seat]||g.players.includes(id))return;const p=participant||(id===hostId?room.localParticipant:[...room.remoteParticipants.values()].find(p=>p.identity===id));if(!p||(id!==hostId&&!p.permissions?.canPublish)){send({kind:'reject',id,message:'You must be on camera / Debes estar en cámara'});return;}const players=g.players.slice();players[seat]=id;broadcast({...g,players,names:{...g.names,[id]:p.name||id}});};
 useEffect(()=>{
 if(!enabled){update(null);return;}
 const receive=(bytes,p,k,t)=>{try{const d=JSON.parse(new TextDecoder().decode(bytes));if(!p){if(host&&t===topic&&d.gameProtocol==='checkers-v2'&&d.serverSender){if(d.kind==='claim')claim(d.serverSender,d.seat);if(d.kind==='move')move(d.serverSender,d.from,d.to,d.rev);}return;}if(d.gameProtocol!=='checkers-v2')return;if(d.kind==='state'&&p.identity===hostId&&!host){update(d.game);if(d.game?.players?.includes(room.localParticipant.identity))setError('');}if(d.kind==='reject'&&p.identity===hostId&&d.id===room.localParticipant.identity)setError(d.message);if(host&&d.kind==='claim')claim(p.identity,d.seat,p);if(host&&d.kind==='move')move(p.identity,d.from,d.to,d.rev);}catch{}};
 room.on(RoomEvent.DataReceived,receive);
 const timer=host?setInterval(()=>send({kind:'state',game:ref.current}),1500):null;
 return()=>{room.off(RoomEvent.DataReceived,receive);if(timer)clearInterval(timer);};
 },[room,hostId,enabled,host]);
 return {game,error,start:()=>{const g=ref.current;if(host&&g?.mode==='parcheesi'&&!g.started&&!g.winner&&g.players.filter(Boolean).length>=2)broadcast({...g,started:true,turn:g.players.findIndex(Boolean)+1,rev:g.rev+1});},open:(mode)=>{if(host)broadcast(mode==='parcheesi'?startP():{mode:mode==='tic'?'tic':'checkers',board:mode==='tic'?Array(9).fill(0):initial(),players:[null,null],names:{},turn:1,forced:-1,rev:0,winner:0});},claim:seat=>{if(host)claim(hostId,seat);else {setError('Waiting for host / Esperando al anfitrión…');command({kind:'claim',seat});}},restart:()=>{const g=ref.current;if(host&&g?.winner)broadcast(g.mode==='parcheesi'?{...startP(),rev:g.rev+1}:{...g,board:g.mode==='tic'?Array(9).fill(0):initial(),win:[],players:[null,null],names:{},turn:1,forced:-1,rev:g.rev+1,winner:0});},close:()=>{if(host)broadcast(null);},play:(from,to)=>{const g=ref.current;if(!g)return;if(host)move(hostId,from,to,g.rev);else command({kind:'move',from,to,rev:g.rev});}};
}
export function CheckersBoard({controller,identity,host,es,readonly=false}){
 const {game:g}=controller,[selected,setSelected]=useState(-1);
 useEffect(()=>setSelected(g?.forced??-1),[g?.rev]);
 if(!g)return null;
 if(g.mode==='parcheesi')return <ParcheesiBoard g={g} controller={controller} identity={identity} host={host} es={es} readonly={readonly}/>;
 const can=!readonly&&g.players.every(Boolean)&&!g.winner&&g.players[g.turn===1?0:1]===identity;
 const tic=g.mode==='tic';
 const legal=can&&!tic?moves(g.board,g.turn,g.forced):[];
 const capture=legal.some(m=>m[2]>=0);
 const active=legal.some(m=>m[0]===selected)?selected:-1;
 const sources=new Set(legal.map(m=>m[0]));
 const destinations=new Set(legal.filter(m=>active<0||m[0]===active).map(m=>m[1]));
 const winnerName=g.winner===2?(es?'Empate':'Draw'):String(g.names?.[g.players[g.winner===1?0:1]]||g.players[g.winner===1?0:1]||'');
 return <section style={{position:'relative',zIndex:20,pointerEvents:readonly?'none':'auto',gridColumn:'1/-1',gridRow:1,width:'100%',boxSizing:'border-box',padding:'4px 0',background:'linear-gradient(145deg,#162b48,#120b25 55%,#39204d)',boxShadow:'inset 0 0 18px #7d42d944,0 0 12px #7639d755',border:'1px solid #ad79ff',borderRadius:14,color:'white'}}>
 <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13}}><strong>{tic?(es?'Tres en raya':'Tic Tac Toe'):(es?'Damas':'Checkers')} · {g.winner===2?(es?'Empate':'Draw'):g.winner?(es?'Ganador: ':'Winner: ')+(g.names?.[g.players[g.winner===1?0:1]]||(g.winner===1?'🔵':'🟣')):(g.turn===1?'🔵':'🟣')+(es?' Turno':' Turn')}</strong>{host&&!readonly&&<button onClick={controller.close} type="button">×</button>}</div>
 <div style={{display:'flex',gap:6,margin:'5px 0'}}>{[0,1].map(i=><button key={i} type="button" disabled={readonly||!!g.players[i]||g.players.includes(identity)} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.claim(i);}} style={{pointerEvents:readonly?'none':'auto',touchAction:'manipulation',flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',padding:'6px 4px',border:'1px solid '+(i?'#ec75ff':'#48d8ff'),borderRadius:8,color:'#fff',background:i?'#49234f':'#153c58',boxShadow:!g.winner&&g.players.every(Boolean)&&i===(g.turn===1?0:1)?'inset 0 0 0 2px #ffe29a,0 0 8px #ffe29a88':'none',fontSize:11}}>{i?'🟣':'🔵'} {g.players[i]?(g.names?.[g.players[i]]||g.players[i]):(es?'Tomar puesto':'Join seat')}</button>)}</div>
 {can&&!tic&&<div role="status" style={{position:'absolute',top:0,left:'50%',transform:'translate(-50%,-105%)',zIndex:6,maxWidth:'95%',width:'max-content',padding:'3px 8px',borderRadius:8,background:'#173b32',color:'#c7ffcb',fontSize:11,fontWeight:700,textAlign:'center',pointerEvents:'none'}}>{g.forced>=0?(es?'Sigue comiendo con la misma ficha':'Keep capturing with the same piece'):capture?(es?'Captura obligatoria · mueve una ficha marcada':'Mandatory capture · move a highlighted piece'):(es?'Tu turno · elige una ficha marcada':'Your turn · choose a highlighted piece')}</div>}
 {controller.error&&<div role="alert" style={{color:'#ffb5b5',fontSize:11}}>{controller.error}</div>}
 <div style={{display:'grid',gridTemplateColumns:tic?'repeat(3,minmax(0,1fr))':'repeat(8,minmax(0,1fr))',width:'100%',maxWidth:'none',boxSizing:'border-box',margin:'4px 0',position:'relative',border:'1px solid #9772cc',borderRadius:5,overflow:'hidden',boxShadow:'0 3px 12px #000b'}}>
 {tic?g.board.map((p,i)=><button key={i} type="button" disabled={!can||!!p} onClick={()=>controller.play(i,i)} style={{aspectRatio:'1',border:'1px solid #a879ff',borderRadius:8,background:g.win?.includes(i)?'#315f58':'linear-gradient(145deg,#21183e,#10172d)',color:p===1?'#54dfff':'#f18aff',fontSize:'clamp(32px,15vw,72px)',fontWeight:900,textShadow:'0 0 12px currentColor'}}>{p===1?'×':p===-1?'○':''}</button>):g.board.map((p,i)=><button key={i} type="button" disabled={!can} onPointerDown={e=>e.stopPropagation()} onClick={()=>{if(legal.some(m=>m[0]===i))setSelected(i);else if(legal.some(m=>m[0]===selected&&m[1]===i))controller.play(selected,i);}} style={{aspectRatio:'1',padding:0,border:active===i?'2px solid #fff':sources.has(i)?'2px solid #facc65':'1px solid #ffffff12',boxShadow:sources.has(i)?'inset 0 0 12px #facc65aa':destinations.has(i)?'inset 0 0 0 2px #78f5a5':'none',background:destinations.has(i)?'#397e76':((i>>3)+i%8)%2?'linear-gradient(145deg,#29213f,#10172d)':'linear-gradient(145deg,#e4dcf3,#9e90bf)',display:'grid',placeItems:'center',opacity:1}}>{p===0&&destinations.has(i)&&<span aria-hidden="true" style={{width:'26%',aspectRatio:'1',borderRadius:'50%',background:'#b4ffce',boxShadow:'0 0 8px #78f5a5'}}/>}{p!==0&&<span style={{position:'relative',zIndex:2,width:'76%',aspectRatio:'1',borderRadius:'50%',background:p>0?'radial-gradient(circle,#1a89ba 0 34%,#74e8ff 36% 40%,#126a9d 43% 58%,#a4f5ff 61%,#1a6a9f 73%)':'radial-gradient(circle,#a32c9b 0 34%,#ffc0ff 36% 40%,#78217e 43% 58%,#f5a0ff 61%,#722477 73%)',border:'1px solid #ffffffaa',boxShadow:'0 3px 4px #000c,inset 0 2px 3px #fff8',display:'grid',placeItems:'center',color:'#fff'}}>{Math.abs(p)===2?'♛':''}</span>}</button>)}
 {g.winner!==0&&<div style={{position:'absolute',inset:0,zIndex:5,display:'grid',placeItems:'center',background:'#10091d88',pointerEvents:readonly?'none':'auto',containerType:'inline-size'}}><div role="status" style={{width:'82%',boxSizing:'border-box',textAlign:'center',padding:'12px 10px',border:'2px solid #e6bd66',borderRadius:18,background:'linear-gradient(145deg,#39205c,#160b2d)',boxShadow:'0 0 24px #c05cff, inset 0 0 16px #e6bd6633',color:'#ffe29a'}}><div style={{fontSize:32}}>🏆</div><strong style={{display:'block',letterSpacing:2}}>{g.winner===2?(es?'PARTIDA EMPATADA':'DRAW GAME'):(es?'¡GANADOR!':'WINNER!')}</strong><div title={winnerName} style={{fontSize:winnerName.length>32?'clamp(12px,4.5cqw,20px)':winnerName.length>18?'clamp(15px,6cqw,26px)':'clamp(18px,8cqw,36px)',fontWeight:900,color:'#fff',textShadow:'0 0 10px #c05cff',overflowWrap:'anywhere',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',lineHeight:1.15,margin:'8px 0'}}>{winnerName}</div>{host&&!readonly&&<button type="button" onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.restart();}} style={{width:'100%',padding:9,border:'1px solid #e6bd66',borderRadius:10,background:'linear-gradient(90deg,#753ac1,#a02be2)',color:'#fff',fontWeight:700}}>{es?'Nueva partida':'New game'}</button>}</div></div>}
 </div></section>;
}
