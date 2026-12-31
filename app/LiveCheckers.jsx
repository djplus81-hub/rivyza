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

const pc=['#20c85a','#ed243b','#168bff','#ffcf43'];
const safe=[0,8,17,25,34,42,51,59];
const startP=()=>({mode:'parcheesi',board:Array(16).fill(-1),players:Array(4).fill(null),names:{},turn:1,forced:-1,rev:0,winner:0,dice:0,bonus:0,started:false});
const nextP=g=>{for(let i=1;i<=4;i++){const t=(g.turn-1+i)%4+1;if(g.players[t-1])return t;}return g.turn;};
const exits=[56,39,22,5];
const track=(seat,n)=>(exits[seat]-1+n)%68+1;
const pDice=g=>g.remaining||[];
function pMoves(g,d=g.dice){if(!d)return [];const seat=g.turn-1;return g.board.map((n,i)=>Math.floor(i/4)===seat&&(n===-1?d===5:n<71&&n+d<=71)?i:-1).filter(i=>i>=0);}
function pAction(g,from,to){
 const finish=h=>({...h,remaining:[],dice:0,turn:h.dicePair?.[0]===h.dicePair?.[1]?h.turn:nextP(h)});
 const advance=h=>{const remaining=pDice(h).filter(d=>pMoves(h,d).length);return remaining.length?{...h,remaining,dice:remaining[0]}:finish(h);};
 if(from===-1&&!g.dice){const pair=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)];return advance({...g,remaining:pair.slice().sort((a,b)=>(b===5)-(a===5)),dicePair:pair,rollId:g.rev+1,rev:g.rev+1});}
 if(from===-1&&to>=1&&to<=6&&pDice(g).includes(to))return {...g,dice:to,rev:g.rev+1};
 if(to!==from)return null;
 const die=pMoves(g).includes(from)?g.dice:pDice(g).find(d=>pMoves(g,d).includes(from));if(!die)return null;
 const b=g.board.slice(),seat=g.turn-1,n=b[from]===-1?0:b[from]+die;b[from]=n;
 if(n<64&&![5,12,17,22,29,34,39,46,51,56,63,68].includes(track(seat,n)))for(let i=0;i<16;i++)if(Math.floor(i/4)!==seat&&b[i]>=0&&b[i]<64&&track(Math.floor(i/4),b[i])===track(seat,n))b[i]=-1;
 const remaining=pDice(g).slice();remaining.splice(remaining.indexOf(die),1);
 const h={...g,board:b,remaining,rev:g.rev+1,winner:b.slice(seat*4,seat*4+4).every(v=>v===71)?g.turn:0};
 return h.winner?{...h,dice:0,remaining:[]}:advance(h);
}
function ParcheesiBoard({g,controller,identity,host,es,readonly}){
 const [rolling,setRolling]=useState(false);
 useEffect(()=>{if(!g.rollId)return;setRolling(true);const t=setTimeout(()=>setRolling(false),1600);return()=>clearTimeout(t);},[g.rollId]);
 const count=g.players.filter(Boolean).length;
 const can=!readonly&&!g.winner&&g.started&&g.players[g.turn-1]===identity;
 const legal=can&&!rolling?[...new Set(pDice(g).flatMap(d=>pMoves(g,d)))]:[];
 const point=(i,n)=>{const seat=Math.floor(i/4),j=i%4;if(n<0)return [[20,79],[20,18],[79,18],[79,79]][seat].map((v,k)=>v+(k?Math.floor(j/2):j%2)*11-5.5);
 const num=track(seat,n),a=[40.5,50,59.5],top=[3.8,8,12.2,16.4,20.6,24.8,29,33.2],bottom=[63.1,67.1,71.1,75.1,79.1,83.1,87.1,91.1],left=[4,8.5,13,17.5,22,26.5,31,35.5],right=[64.5,69,73.5,78,82.5,87,91.5,96];
 if(n>=64){const k=n-64;if(k===7)return [[43,50],[50,43],[57,50],[50,57]][seat];return [[left[k+1],50],[50,top[k+1]],[right[6-k],50],[50,bottom[6-k]]][seat];}
 if(num<=8)return [a[2],bottom[8-num]];if(num<=16)return [right[num-9],58];if(num===17)return [right[7],50];if(num<=25)return [right[25-num],40];if(num<=33)return [a[2],top[33-num]];if(num===34)return [50,top[0]];if(num<=42)return [a[0],top[num-35]];if(num<=50)return [left[50-num],40];if(num===51)return [left[0],50];if(num<=59)return [left[num-52],58];if(num<=67)return [a[0],bottom[num-60]];return [50,bottom[7]];};
 const name=g.names[g.players[g.winner-1]]||g.players[g.winner-1]||'';
 return <section style={{position:'relative',zIndex:40,pointerEvents:readonly?'none':'auto',gridColumn:'1/-1',gridRow:1,width:'100%',background:'#15102c',color:'white',borderRadius:12,padding:4,boxSizing:'border-box'}}>
 <div style={{display:'flex',justifyContent:'space-between'}}><strong>{es?"RIVYZA Parchís":"RIVYZA Parcheesi"}</strong>{host&&!readonly&&<button onClick={controller.close}>×</button>}</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:3}}>{g.players.map((p,i)=><button key={i} disabled={readonly||g.started||!!p||g.players.includes(identity)} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.claim(i);}} style={{touchAction:'manipulation',background:'#241b40',color:'white',border:'2px solid '+pc[i],borderRadius:6,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',boxShadow:g.started&&g.turn===i+1?'0 0 8px '+pc[i]:'none'}}>{p?g.names[p]||p:es?'Puesto '+(i+1):'Seat '+(i+1)}</button>)}</div>
 <div style={{position:'relative',aspectRatio:'1',width:'100%',background:'radial-gradient(circle,#35205a,#10142c)',borderRadius:8}}>
 <img src="https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-games/rivyza-parchis-board.png?v=20261203-2" alt={es?"RIVYZA Parchís":"RIVYZA Parcheesi"} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'fill',borderRadius:8,pointerEvents:'none'}}/>
 {!g.started&&<div style={{position:'absolute',left:'50%',top:'34%',transform:'translate(-50%,-100%)',zIndex:6,display:'flex',alignItems:'center',gap:5,padding:4,borderRadius:12,background:'linear-gradient(135deg,#170c38f5,#30145af5)',border:'1px solid #e8c36b',boxShadow:'0 0 12px #a64dff88',whiteSpace:'nowrap',maxWidth:'94%'}}><span role="status" style={{fontSize:'clamp(10px,2.8vw,13px)',fontWeight:700,color:'#f8e3a6',padding:'0 4px'}}>{es?'Jugadores':'Players'} {count}/4</span>{host&&!readonly&&<button type="button" disabled={count<2} title={count<2?(es?'Seleccionen al menos dos puestos':'Choose at least two seats'):undefined} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.preventDefault();e.stopPropagation();controller.start();}} style={{touchAction:'manipulation',background:count<2?'linear-gradient(135deg,#49356d,#27385e)':'linear-gradient(135deg,#a42cff,#245bff)',color:count<2?'#d4c9ed':'#fff',border:'1px solid #f2cf79',borderRadius:8,padding:'6px 10px',fontSize:'clamp(10px,3vw,14px)',fontWeight:800,boxShadow:count<2?'none':'0 0 9px #a34dff',flexShrink:0}}>{es?'Iniciar partida':'Start Game'}</button>}</div>}

 <style>{'@keyframes rvDiceSpin{0%{transform:rotate(-35deg) scale(.8)}50%{transform:rotate(35deg) scale(1.15)}100%{transform:rotate(0)}}'}</style>
 <button type="button" aria-label={es?'Lanzar dos dados':'Roll two dice'} disabled={!can||!!g.dice||rolling} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.play(-1,-1);}} style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:'26%',aspectRatio:'1',borderRadius:'50%',border:'none',background:'transparent',zIndex:4,touchAction:'manipulation',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',gap:4}}>{rolling&&g.dicePair?.map((d,i)=><span key={i} style={{position:'absolute',left:i===0?'-22%':'92%',top:'32%',fontSize:'clamp(25px,9vw,48px)',fontWeight:900,lineHeight:1,color:'#fff',background:'transparent',textShadow:'0 0 4px #fff,0 0 10px #ff40e9,0 0 18px #804dff',animation:'rvDiceSpin .25s 2'}}>{d}</span>)}</button>
 {g.board.map((n,i)=>{if(g.started&&!g.players[Math.floor(i/4)])return null;const [x,y]=point(i,n);return <button key={i} type="button" disabled={!legal.includes(i)} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.play(i,i);}} aria-label={'Ficha '+(i+1)} style={{position:'absolute',left:x+'%',top:y+'%',transform:'translate(-50%,-50%)',width:'5.5%',minWidth:24,minHeight:24,aspectRatio:'1',padding:0,borderRadius:'50%',background:'radial-gradient(circle at 30% 22%,#fff 0%, '+pc[Math.floor(i/4)]+' 25%, '+pc[Math.floor(i/4)]+' 48%, #101020 100%)',border:legal.includes(i)?'2px solid white':'1px solid #ffd76a',boxShadow:legal.includes(i)?'0 0 10px white':'0 2px 4px #000, inset 0 -2px 2px #0008',touchAction:'manipulation',transition:'left .22s ease-out, top .22s ease-out',pointerEvents:legal.includes(i)?'auto':'none',zIndex:legal.includes(i)?9:1}}/>})}
 {g.winner>0&&<div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#10091dbb',zIndex:5}}><div style={{width:'80%',textAlign:'center',padding:12,background:'#35205a',border:'2px solid gold',borderRadius:14,overflowWrap:'anywhere'}}><div>🏆 {es?'¡GANADOR!':'WINNER!'}</div><strong>{name}</strong>{host&&!readonly&&<button style={{display:'block',margin:'8px auto'}} onClick={controller.restart}>{es?'Nueva partida':'New game'}</button>}</div></div>}
 </div><div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:4,fontSize:12}}><span>{!g.started?(count<2?(es?'Elijan 2 puestos':'Choose 2 seats'):''):g.winner?'':(can?(es?'Tu turno':'Your turn'):(g.names[g.players[g.turn-1]]||'') )}{can&&g.dice?(es?' · Elige ficha':' · Choose piece'):''}</span><span>{g.dicePair?g.dicePair.join(' + ')+' = '+(g.dicePair[0]+g.dicePair[1]):(es?'Toca la R para lanzar':'Tap R to roll')}</span></div>{can&&g.dice>0&&<div style={{display:'flex',justifyContent:'center',gap:8}}>{[...new Set(pDice(g))].map(d=><button key={d} onClick={()=>controller.play(-1,d)} style={{background:g.dice===d?'#743ac4':'#241b40',color:'white',border:'1px solid gold',borderRadius:8,padding:'5px 14px'}}>{d}</button>)}</div>}{controller.error&&<small>{controller.error}</small>}</section>;
}

const dotsStart=()=>({mode:'dots',board:Array(40).fill(0),boxes:Array(16).fill(0),players:[null,null],names:{},turn:1,rev:0,winner:0});
const dotsEdges=i=>{const r=Math.floor(i/4),c=i%4;return [r*4+c,(r+1)*4+c,20+r*5+c,20+r*5+c+1];};
function dotsMove(g,to){if(!Number.isInteger(to)||to<0||to>=40||g.board[to])return null;const board=g.board.slice(),boxes=g.boxes.slice();board[to]=g.turn;let scored=0;boxes.forEach((v,i)=>{if(!v&&dotsEdges(i).every(e=>board[e])){boxes[i]=g.turn;scored++;}});const score=boxes.reduce((a,b)=>a+b,0);return {...g,board,boxes,turn:scored?g.turn:-g.turn,rev:g.rev+1,winner:boxes.every(Boolean)?Math.sign(score)||2:0};}
function DotsBoard({g,controller,identity,host,es,readonly}){
 const can=!readonly&&!g.winner&&g.players.every(Boolean)&&g.players[g.turn===1?0:1]===identity;
 const [selection,setSelection]=useState(null);
 const selected=can&&selection?.rev===g.rev?selection.n:null;
 useEffect(()=>{setSelection(null);},[g.rev,can]);
 const selectDot=n=>{if(!can)return;if(selected===null){setSelection({n,rev:g.rev});return;}if(selected===n){setSelection(null);return;}const r=Math.floor(selected/5),c=selected%5,rr=Math.floor(n/5),cc=n%5;if(Math.abs(r-rr)+Math.abs(c-cc)!==1){setSelection({n,rev:g.rev});return;}const edge=r===rr?r*4+Math.min(c,cc):20+Math.min(r,rr)*5+c;if(g.board[edge])return;setSelection(null);controller.play(edge,edge);};
 const colors=['#00dfff','#ff38d9'],color=v=>colors[v===1?0:1],xs=[15.8,32.9,50,66.9,84.3],ys=[31,44.5,57.8,71,84];
 const label=i=>g.names[g.players[i]]||g.players[i]||(es?'Tomar puesto':'Join seat');
 return <section style={{gridColumn:'1/-1',gridRow:1,position:'relative',zIndex:40,background:'#130c29',color:'white',borderRadius:12,padding:4,pointerEvents:readonly?'none':'auto'}}>
 <div style={{display:'flex',justifyContent:'space-between'}}><strong>{es?'Puntos y Cuadros':'Dots and Boxes'}</strong>{host&&!readonly&&<button onClick={controller.close}>×</button>}</div>
 <div style={{display:'flex',gap:6}}>{[0,1].map(i=><button key={i} disabled={readonly||!!g.players[i]||g.players.includes(identity)} onClick={()=>controller.claim(i)} style={{flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',background:'#211438',color:'white',border:'1px solid '+colors[i],borderRadius:8,padding:6}}>{label(i)} · {g.boxes.filter(v=>v===(i?-1:1)).length}</button>)}</div>
 <div style={{position:'relative',width:'100%',aspectRatio:'1169 / 1279',background:'url(https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-games/rivyza-dots-and-boxes-board.png) center / 100% 100% no-repeat',borderRadius:8,overflow:'hidden'}}>
 {g.boxes.map((v,i)=>v!==0&&<div key={i} style={{position:'absolute',left:xs[i%4]+'%',top:ys[Math.floor(i/4)]+'%',width:(xs[i%4+1]-xs[i%4])+'%',height:(ys[Math.floor(i/4)+1]-ys[Math.floor(i/4)])+'%',background:color(v)+'44',display:'grid',placeItems:'center',color:color(v),fontSize:25,textShadow:'0 0 8px currentColor',pointerEvents:'none'}}>♛</div>)}
 {g.board.map((v,i)=>{if(!v)return null;const h=i<20,r=h?Math.floor(i/4):Math.floor((i-20)/5),c=h?i%4:(i-20)%5;return <div key={i} style={{position:'absolute',left:xs[c]+'%',top:ys[r]+'%',width:h?(xs[c+1]-xs[c])+'%':'4px',height:h?'4px':(ys[r+1]-ys[r])+'%',transform:h?'translateY(-50%)':'translateX(-50%)',background:'#fff',borderRadius:4,boxShadow:'0 0 4px '+color(v)+',0 0 9px '+color(v)+',0 0 14px '+color(v),pointerEvents:'none'}}/>})}
 {ys.flatMap((y,r)=>xs.map((x,c)=>{const n=r*5+c;return <button key={n} type="button" aria-label={(es?'Punto ':'Dot ')+(n+1)} aria-pressed={selected===n} disabled={!can} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();selectDot(n);}} style={{position:'absolute',left:x+'%',top:y+'%',width:'12%',height:'11%',transform:'translate(-50%,-50%)',border:selected===n?'2px solid white':'0',borderRadius:'50%',padding:0,background:selected===n?'#ffffff22':'transparent',boxShadow:selected===n?'0 0 12px '+color(g.turn):'none',touchAction:'manipulation',zIndex:2}}/>}))}

 {g.winner!==0&&<div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',background:'#10091dbb'}}><div style={{background:'#28154b',border:'2px solid gold',borderRadius:14,padding:16,textAlign:'center'}}><strong>{g.winner===2?(es?'Empate':'Draw'):'🏆 '+label(g.winner===1?0:1)}</strong>{host&&!readonly&&<button style={{display:'block',margin:'10px auto'}} onClick={controller.restart}>{es?'Nueva partida':'New game'}</button>}</div></div>}
 </div><div role="status" style={{fontSize:12,padding:4}}>{g.winner?'':!g.players.every(Boolean)?(es?'Esperando 2 jugadores':'Waiting for 2 players'):can?(selected===null?(es?'Tu turno · selecciona la primera R':'Your turn · select the first R'):(es?'Selecciona la segunda R':'Select the second R')):label(g.turn===1?0:1)} {controller.error}</div></section>;
}

export function useCheckers(room,hostId,enabled,relay){
 const host=room.localParticipant.identity===hostId;
 const [game,setGame]=useState(null),[error,setError]=useState(''),ref=useRef(null);
 const command=async data=>{const packet=new TextEncoder().encode(JSON.stringify({...data,gameProtocol:'checkers-v2'}));const direct=()=>room.localParticipant.publishData(packet,{reliable:true,topic});const results=await Promise.allSettled([direct(),relay?relay(data):Promise.reject(Error('Relay unavailable'))]);if(results.every(r=>r.status==='rejected'))setError('Connection error / Error de conexión');};
 const send=(data)=>room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify({...data,gameProtocol:'checkers-v2'})),{reliable:true,topic}).catch(e=>{console.warn('Checkers data:',e);if(data.kind==='claim'||data.kind==='move')setError('Connection error / Error de conexión');});
 const update=g=>{ref.current=g;setGame(g);};
 const broadcast=g=>{update(g);send({kind:'state',game:g});};
 const move=(id,from,to,rev)=>{
 const g=ref.current;if(!g||(g.mode==='parcheesi'?!g.started:!g.players.every(Boolean))||g.winner)return;
 if(g.rev!==rev||id!==g.players[g.mode==='parcheesi'?g.turn-1:g.turn===1?0:1]){if(g.mode==='parcheesi')send({kind:'state',game:g});return;}
 if(g.mode==='parcheesi'){const h=pAction(g,from,to);if(h)broadcast(h);else {send({kind:'state',game:g});const message='Invalid move. Choose a highlighted piece / Movimiento inválido. Elige una ficha marcada';if(id===hostId)setError(message);else send({kind:'reject',id,message});}return;}
 if(g.mode==='dots'){const h=dotsMove(g,to);if(h)broadcast(h);return;}
 if(g.mode==='tic'){if(!Number.isInteger(to)||to<0||to>8||g.board[to])return;const b=g.board.slice();b[to]=g.turn;const win=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(a=>a.every(i=>b[i]===g.turn));broadcast({...g,board:b,turn:-g.turn,rev:g.rev+1,winner:win?g.turn:b.every(Boolean)?2:0,win:win||[]});return;}
 const m=moves(g.board,g.turn,g.forced).find(m=>m[0]===from&&m[1]===to);if(!m)return;
 const b=g.board.slice();b[to]=b[from];b[from]=0;if(m[2]>=0)b[m[2]]=0;
 const crown=Math.abs(b[to])===1&&(g.turn===1?to<8:to>=56);if(crown)b[to]=g.turn*2;
 const more=m[2]>=0&&!crown&&moves(b,g.turn,to).length>0,turn=more?g.turn:-g.turn;
 broadcast({...g,board:b,turn,forced:more?to:-1,rev:g.rev+1,winner:moves(b,turn,more?to:-1).length?0:g.turn});
 };
 const claim=(id,seat,participant)=>{const g=ref.current;if(!g||g.winner||(g.mode==='parcheesi'&&g.started)||!Number.isInteger(seat)||seat<0||seat>=g.players.length)return;if(g.players[seat]===id)return;if(g.players[seat]||g.players.includes(id)){send({kind:'reject',id,message:'Seat unavailable / Puesto no disponible'});return;}const p=participant||(id===hostId?room.localParticipant:[...room.remoteParticipants.values()].find(p=>p.identity===id));if(!p||(id!==hostId&&!p.permissions?.canPublish)){send({kind:'reject',id,message:'You must be on camera / Debes estar en cámara'});return;}const players=g.players.slice();players[seat]=id;broadcast({...g,players,names:{...g.names,[id]:p.name||id}});};
 useEffect(()=>{
 if(!enabled){update(null);return;}
 const receive=(bytes,p,k,t)=>{try{const d=JSON.parse(new TextDecoder().decode(bytes));if(!p){if(host&&t===topic&&d.gameProtocol==='checkers-v2'&&d.serverSender){if(d.kind==='claim')claim(d.serverSender,d.seat);if(d.kind==='move')move(d.serverSender,d.from,d.to,d.rev);}return;}if(d.gameProtocol!=='checkers-v2')return;if(d.kind==='state'&&p.identity===hostId&&!host){update(d.game);if(d.game?.players?.includes(room.localParticipant.identity))setError('');}if(d.kind==='reject'&&p.identity===hostId&&d.id===room.localParticipant.identity)setError(d.message);if(host&&d.kind==='claim')claim(p.identity,d.seat,p);if(host&&d.kind==='move')move(p.identity,d.from,d.to,d.rev);}catch{}};
 room.on(RoomEvent.DataReceived,receive);
 const timer=host?setInterval(()=>send({kind:'state',game:ref.current}),1500):null;
 return()=>{room.off(RoomEvent.DataReceived,receive);if(timer)clearInterval(timer);};
 },[room,hostId,enabled,host]);
 return {game,error,start:()=>{const g=ref.current;if(host&&g?.mode==='parcheesi'&&!g.started&&!g.winner&&g.players.filter(Boolean).length>=2)broadcast({...g,started:true,turn:g.players.findIndex(Boolean)+1,rev:g.rev+1});},open:(mode)=>{if(host)broadcast(mode==='dots'?dotsStart():mode==='parcheesi'?startP():{mode:mode==='tic'?'tic':'checkers',board:mode==='tic'?Array(9).fill(0):initial(),players:[null,null],names:{},turn:1,forced:-1,rev:0,winner:0});},claim:seat=>{if(host)claim(hostId,seat);else {setError('Joining seat / Ocupando puesto…');command({kind:'claim',seat});}},restart:()=>{const g=ref.current;if(host&&g?.winner)broadcast(g.mode==='dots'?{...dotsStart(),rev:g.rev+1}:g.mode==='parcheesi'?{...startP(),rev:g.rev+1}:{...g,board:g.mode==='tic'?Array(9).fill(0):initial(),win:[],players:[null,null],names:{},turn:1,forced:-1,rev:g.rev+1,winner:0});},close:()=>{if(host)broadcast(null);},play:(from,to)=>{const g=ref.current;if(!g)return;if(host)move(hostId,from,to,g.rev);else command({kind:'move',from,to,rev:g.rev});}};
}
export function CheckersBoard({controller,identity,host,es,readonly=false}){
 const {game:g}=controller,[selected,setSelected]=useState(-1);
 useEffect(()=>setSelected(g?.forced??-1),[g?.rev]);
 if(!g)return null;
 if(g.mode==='dots')return <DotsBoard g={g} controller={controller} identity={identity} host={host} es={es} readonly={readonly}/>;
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
 <div style={{display:'grid',gridTemplateColumns:tic?'repeat(3,minmax(0,1fr))':'repeat(8,minmax(0,1fr))',width:'100%',maxWidth:'none',boxSizing:'border-box',margin:'4px 0',position:'relative',border:tic?'none':'1px solid #9772cc',borderRadius:5,overflow:'hidden',boxShadow:'0 3px 12px #000b',aspectRatio:tic?'1169 / 1279':'1169 / 1449',background:tic?'url(https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-games/rivyza-tictactoe-board.png) center / 100% 100% no-repeat':'url(https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-games/rivyza-checkers-board.png) center / 100% 100% no-repeat'}}>
 {tic?g.board.map((p,i)=><button key={i} type="button" aria-label={(es?'Casilla ':'Cell ')+(i+1)} disabled={!can||!!p} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.play(i,i);}} style={{position:'absolute',left:(8+28.3*(i%3))+'%',top:(24+21.9*Math.floor(i/3))+'%',width:'27.5%',height:'21%',padding:0,border:g.win?.includes(i)?'2px solid #fff':'none',borderRadius:12,background:p?'radial-gradient(ellipse,#10071ddd,#10071d55 65%,transparent 85%)':'transparent',display:'grid',placeItems:'center',opacity:1,touchAction:'manipulation'}}>{p!==0&&<svg viewBox="0 0 100 100" style={{width:'76%',height:'76%',overflow:'visible',filter:'drop-shadow(0 0 4px '+(p===1?'#00cfff':'#ff00cc')+') drop-shadow(0 0 8px '+(p===1?'#00aaff':'#ff00aa')+')'}}>{[18,12,4].map((w,j)=><g key={j} fill="none" stroke={j===2?'#fff':p===1?(j===0?'#0077ff':'#32dfff'):(j===0?'#d0009c':'#ff58e8')} strokeWidth={w} strokeLinecap="round">{p===1?<path d="M24 24 L76 76 M76 24 L24 76"/>:<circle cx="50" cy="50" r="32"/>}</g>)}</svg>}</button>):g.board.map((p,i)=><button key={i} type="button" disabled={!can} onPointerDown={e=>e.stopPropagation()} onClick={()=>{if(legal.some(m=>m[0]===i))setSelected(i);else if(legal.some(m=>m[0]===selected&&m[1]===i))controller.play(selected,i);}} style={{position:'absolute',left:(5.9+88.3*(i%8)/8)+'%',top:(17.9+71.3*Math.floor(i/8)/8)+'%',width:(88.3/8)+'%',height:(71.3/8)+'%',padding:0,border:active===i?'2px solid #fff':sources.has(i)?'2px solid #facc65':'1px solid #ffffff12',boxShadow:sources.has(i)?'inset 0 0 12px #facc65aa':destinations.has(i)?'inset 0 0 0 2px #78f5a5':'none',background:destinations.has(i)?'#397e76':((i>>3)+i%8)%2?'linear-gradient(145deg,#350b48,#12051e)':'linear-gradient(145deg,#f4f2ff,#b9b7d8 50%,#e6e5f5)',display:'grid',placeItems:'center',opacity:1}}>{p===0&&destinations.has(i)&&<span aria-hidden="true" style={{width:'26%',aspectRatio:'1',borderRadius:'50%',background:'#b4ffce',boxShadow:'0 0 8px #78f5a5'}}/>}{p!==0&&<span style={{position:'relative',zIndex:2,width:'76%',aspectRatio:'1',borderRadius:'50%',background:p>0?'radial-gradient(circle at 42% 35%,#123d87 0%,#071a48 45%,#36eaff 49%,#0079ff 55%,#001d58 65%,#70edff 72%,#0054d8 78%)':'radial-gradient(circle at 42% 35%,#8a1235 0%,#410519 45%,#ff95b4 49%,#ff174d 55%,#590015 65%,#ffb0c3 72%,#db0034 78%)',border:'1px solid '+(p>0?'#8ffaff':'#ff9db5'),boxShadow:'0 2px 2px #000,0 0 5px '+(p>0?'#00bfff':'#ff174d')+',inset 0 2px 3px #fff8',display:'grid',placeItems:'center',color:Math.abs(p)===2?'#ffe08a':'#fff',fontWeight:900,fontStyle:'italic',fontSize:'clamp(9px,3vw,20px)',textShadow:'0 0 4px currentColor'}}>{Math.abs(p)===2?'♛':'R'}</span>}</button>)}
 {g.winner!==0&&<div style={{position:'absolute',inset:0,zIndex:5,display:'grid',placeItems:'center',background:'#10091d88',pointerEvents:readonly?'none':'auto',containerType:'inline-size'}}><div role="status" style={{width:'82%',boxSizing:'border-box',textAlign:'center',padding:'12px 10px',border:'2px solid #e6bd66',borderRadius:18,background:'linear-gradient(145deg,#39205c,#160b2d)',boxShadow:'0 0 24px #c05cff, inset 0 0 16px #e6bd6633',color:'#ffe29a'}}><div style={{fontSize:32}}>🏆</div><strong style={{display:'block',letterSpacing:2}}>{g.winner===2?(es?'PARTIDA EMPATADA':'DRAW GAME'):(es?'¡GANADOR!':'WINNER!')}</strong><div title={winnerName} style={{fontSize:winnerName.length>32?'clamp(12px,4.5cqw,20px)':winnerName.length>18?'clamp(15px,6cqw,26px)':'clamp(18px,8cqw,36px)',fontWeight:900,color:'#fff',textShadow:'0 0 10px #c05cff',overflowWrap:'anywhere',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',lineHeight:1.15,margin:'8px 0'}}>{winnerName}</div>{host&&!readonly&&<button type="button" onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();controller.restart();}} style={{width:'100%',padding:9,border:'1px solid #e6bd66',borderRadius:10,background:'linear-gradient(90deg,#753ac1,#a02be2)',color:'#fff',fontWeight:700}}>{es?'Nueva partida':'New game'}</button>}</div></div>}
 </div></section>;
}
