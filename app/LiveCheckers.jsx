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
export function useCheckers(room,hostId,enabled,relay){
 const host=room.localParticipant.identity===hostId;
 const [game,setGame]=useState(null),[error,setError]=useState(''),ref=useRef(null);
 const command=async data=>{try{if(!relay)throw Error('Game connection unavailable');await relay(data);}catch(e){setError(e.message||'Connection error');}};
 const send=(data)=>room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({...data,gameProtocol:'checkers-v2'})),{reliable:true,topic}).catch(e=>{console.warn('Checkers data:',e);if(data.kind==='claim'||data.kind==='move')setError('Connection error / Error de conexión');});
 const update=g=>{ref.current=g;setGame(g);};
 const broadcast=g=>{update(g);send({kind:'state',game:g});};
 const move=(id,from,to,rev)=>{
 const g=ref.current;if(!g||!g.players.every(Boolean)||g.winner||g.rev!==rev||id!==g.players[g.turn===1?0:1])return;
 if(g.mode==='tic'){if(!Number.isInteger(to)||to<0||to>8||g.board[to])return;const b=g.board.slice();b[to]=g.turn;const win=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(a=>a.every(i=>b[i]===g.turn));broadcast({...g,board:b,turn:-g.turn,rev:g.rev+1,winner:win?g.turn:b.every(Boolean)?2:0,win:win||[]});return;}
 const m=moves(g.board,g.turn,g.forced).find(m=>m[0]===from&&m[1]===to);if(!m)return;
 const b=g.board.slice();b[to]=b[from];b[from]=0;if(m[2]>=0)b[m[2]]=0;
 const crown=Math.abs(b[to])===1&&(g.turn===1?to<8:to>=56);if(crown)b[to]=g.turn*2;
 const more=m[2]>=0&&!crown&&moves(b,g.turn,to).length>0,turn=more?g.turn:-g.turn;
 broadcast({...g,board:b,turn,forced:more?to:-1,rev:g.rev+1,winner:moves(b,turn,more?to:-1).length?0:g.turn});
 };
 const claim=(id,seat,participant)=>{const g=ref.current;if(!g||g.winner||![0,1].includes(seat)||g.players[seat]||g.players.includes(id))return;const p=participant||(id===hostId?room.localParticipant:[...room.remoteParticipants.values()].find(p=>p.identity===id));if(!p||(id!==hostId&&!p.permissions?.canPublish)){send({kind:'reject',id,message:'You must be on camera / Debes estar en cámara'});return;}const players=g.players.slice();players[seat]=id;broadcast({...g,players,names:{...g.names,[id]:p.name||id}});};
 useEffect(()=>{
 if(!enabled){update(null);return;}
 const receive=(bytes,p,k,t)=>{try{const d=JSON.parse(new TextDecoder().decode(bytes));if(!p){if(host&&t===topic&&d.gameProtocol==='checkers-v2'&&d.serverSender){if(d.kind==='claim')claim(d.serverSender,d.seat);if(d.kind==='move')move(d.serverSender,d.from,d.to,d.rev);}return;}if(d.gameProtocol!=='checkers-v2')return;if(d.kind==='state'&&p.identity===hostId&&!host){update(d.game);if(d.game?.players?.includes(room.localParticipant.identity))setError('');}if(d.kind==='reject'&&p.identity===hostId&&d.id===room.localParticipant.identity)setError(d.message);if(host&&d.kind==='claim')claim(p.identity,d.seat,p);if(host&&d.kind==='move')move(p.identity,d.from,d.to,d.rev);}catch{}};
 room.on(RoomEvent.DataReceived,receive);
 const timer=host?setInterval(()=>send({kind:'state',game:ref.current}),1500):null;
 return()=>{room.off(RoomEvent.DataReceived,receive);if(timer)clearInterval(timer);};
 },[room,hostId,enabled,host]);
 return {game,error,open:(mode)=>{if(host)broadcast({mode:mode==='tic'?'tic':'checkers',board:mode==='tic'?Array(9).fill(0):initial(),players:[null,null],names:{},turn:1,forced:-1,rev:0,winner:0});},claim:seat=>{if(host)claim(hostId,seat);else {setError('Waiting for host / Esperando al anfitrión…');command({kind:'claim',seat});}},restart:()=>{const g=ref.current;if(host&&g?.winner)broadcast({...g,board:g.mode==='tic'?Array(9).fill(0):initial(),win:[],players:[null,null],names:{},turn:1,forced:-1,rev:g.rev+1,winner:0});},close:()=>{if(host)broadcast(null);},play:(from,to)=>{const g=ref.current;if(!g)return;if(host)move(hostId,from,to,g.rev);else command({kind:'move',from,to,rev:g.rev});}};
}
export function CheckersBoard({controller,identity,host,es,readonly=false}){
 const {game:g}=controller,[selected,setSelected]=useState(-1);
 useEffect(()=>setSelected(g?.forced??-1),[g?.rev]);
 if(!g)return null;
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
