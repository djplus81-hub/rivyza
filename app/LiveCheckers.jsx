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
export function useCheckers(room,hostId,enabled){
 const host=room.localParticipant.identity===hostId;
 const [game,setGame]=useState(null),ref=useRef(null);
 const send=(data)=>room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(data)),{reliable:true,topic}).catch(()=>{});
 const update=g=>{ref.current=g;setGame(g);};
 const broadcast=g=>{update(g);send({kind:'state',game:g});};
 const move=(id,from,to,rev)=>{
 const g=ref.current;if(!g||!g.players.every(Boolean)||g.winner||g.rev!==rev||id!==g.players[g.turn===1?0:1])return;
 const m=moves(g.board,g.turn,g.forced).find(m=>m[0]===from&&m[1]===to);if(!m)return;
 const b=g.board.slice();b[to]=b[from];b[from]=0;if(m[2]>=0)b[m[2]]=0;
 const crown=Math.abs(b[to])===1&&(g.turn===1?to<8:to>=56);if(crown)b[to]=g.turn*2;
 const more=m[2]>=0&&!crown&&moves(b,g.turn,to).length>0,turn=more?g.turn:-g.turn;
 broadcast({...g,board:b,turn,forced:more?to:-1,rev:g.rev+1,winner:moves(b,turn,more?to:-1).length?0:g.turn});
 };
 const claim=(id,seat)=>{const g=ref.current;if(!g||g.rev!==0||![0,1].includes(seat)||g.players[seat]||g.players.includes(id))return;const p=id===hostId?room.localParticipant:room.remoteParticipants.get(id);if(!p||(id!==hostId&&!p.permissions?.canPublish))return;const players=g.players.slice();players[seat]=id;broadcast({...g,players,names:{...g.names,[id]:p.name||id}});};
 useEffect(()=>{
 if(!enabled){update(null);return;}
 const receive=(bytes,p,k,t)=>{if(t!==topic||!p)return;try{const d=JSON.parse(new TextDecoder().decode(bytes));if(d.kind==='state'&&p.identity===hostId&&!host)update(d.game);if(host&&d.kind==='claim')claim(p.identity,d.seat);if(host&&d.kind==='move')move(p.identity,d.from,d.to,d.rev);}catch{}};
 room.on(RoomEvent.DataReceived,receive);
 const timer=host?setInterval(()=>send({kind:'state',game:ref.current}),1500):null;
 return()=>{room.off(RoomEvent.DataReceived,receive);if(timer)clearInterval(timer);};
 },[room,hostId,enabled,host]);
 return {game,open:()=>{if(host)broadcast({board:initial(),players:[null,null],names:{},turn:1,forced:-1,rev:0,winner:0});},claim:seat=>{if(host)claim(hostId,seat);else send({kind:'claim',seat});},close:()=>{if(host)broadcast(null);},play:(from,to)=>{const g=ref.current;if(!g)return;if(host)move(hostId,from,to,g.rev);else send({kind:'move',from,to,rev:g.rev});}};
}
export function CheckersBoard({controller,identity,host,es,readonly=false}){
 const {game:g}=controller,[selected,setSelected]=useState(-1);
 useEffect(()=>setSelected(g?.forced??-1),[g?.rev]);
 if(!g)return null;
 const can=!readonly&&g.players.every(Boolean)&&!g.winner&&g.players[g.turn===1?0:1]===identity;
 const legal=can?moves(g.board,g.turn,g.forced):[];
 return <section style={{gridColumn:'1/-1',gridRow:1,width:'100%',boxSizing:'border-box',padding:6,background:'linear-gradient(145deg,#162b48,#120b25 55%,#39204d)',boxShadow:'inset 0 0 18px #7d42d944,0 0 12px #7639d755',border:'1px solid #ad79ff',borderRadius:14,color:'white'}}>
 <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13}}><strong>{es?'Damas':'Checkers'} · {g.winner?(es?'Ganador: ':'Winner: ')+(g.winner===1?'🔵':'🟣'):(g.turn===1?'🔵':'🟣')+(es?' Turno':' Turn')}</strong>{host&&!readonly&&<button onClick={controller.close} type="button">×</button>}</div>
 <div style={{display:'flex',gap:6,margin:'5px 0'}}>{[0,1].map(i=><button key={i} type="button" disabled={readonly||!!g.players[i]||g.players.includes(identity)} onClick={()=>controller.claim(i)} style={{flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',padding:'6px 4px',border:'1px solid '+(i?'#ec75ff':'#48d8ff'),borderRadius:8,color:'#fff',background:i?'#49234f':'#153c58',fontSize:11}}>{i?'🟣':'🔵'} {g.players[i]?(g.names?.[g.players[i]]||g.players[i]):(es?'Tomar puesto':'Join seat')}</button>)}</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(8,minmax(0,1fr))',width:'100%',maxWidth:320,margin:'4px auto',position:'relative',border:'3px solid #9772cc',borderRadius:5,overflow:'hidden',boxShadow:'0 3px 12px #000b'}}>
 {g.board.map((p,i)=><button key={i} type="button" disabled={!can} onPointerDown={e=>e.stopPropagation()} onClick={()=>{if(legal.some(m=>m[0]===i))setSelected(i);else if(legal.some(m=>m[0]===selected&&m[1]===i))controller.play(selected,i);}} style={{aspectRatio:'1',padding:0,border:selected===i?'2px solid #fff':'1px solid #ffffff12',background:legal.some(m=>m[0]===selected&&m[1]===i)?'#397e76':((i>>3)+i%8)%2?'linear-gradient(145deg,#29213f,#10172d)':'linear-gradient(145deg,#e4dcf3,#9e90bf)',display:'grid',placeItems:'center',opacity:1}}>{p!==0&&<span style={{position:'relative',zIndex:2,width:'76%',aspectRatio:'1',borderRadius:'50%',background:p>0?'radial-gradient(circle,#1a89ba 0 34%,#74e8ff 36% 40%,#126a9d 43% 58%,#a4f5ff 61%,#1a6a9f 73%)':'radial-gradient(circle,#a32c9b 0 34%,#ffc0ff 36% 40%,#78217e 43% 58%,#f5a0ff 61%,#722477 73%)',border:'1px solid #ffffffaa',boxShadow:'0 3px 4px #000c,inset 0 2px 3px #fff8',display:'grid',placeItems:'center',color:'#fff'}}>{Math.abs(p)===2?'♛':''}</span>}</button>)}
 <div aria-hidden="true" style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:'29%',aspectRatio:'1',pointerEvents:'none',zIndex:1,opacity:.72}}><svg viewBox="0 0 120 120" width="100%" height="100%"><defs><linearGradient id="rv-checkers-emblem" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6ef3ff"/><stop offset=".5" stopColor="#a78bfa"/><stop offset="1" stopColor="#ff55d8"/></linearGradient></defs><path d="M60 5 108 30 108 90 60 115 12 90 12 30Z" fill="#17132f" fillOpacity=".38" stroke="url(#rv-checkers-emblem)" strokeWidth="2"/><path d="M35 30H64Q86 30 86 50Q86 65 70 70L90 91H68L48 69V91H35ZM48 43V57H64Q73 57 73 50Q73 43 64 43Z" fill="url(#rv-checkers-emblem)" stroke="#e7dfff" strokeWidth=".7"/><path d="M39 22 48 10 60 20 72 10 81 22" fill="none" stroke="url(#rv-checkers-emblem)" strokeWidth="3" strokeLinejoin="round"/></svg></div>
 </div></section>;
}
