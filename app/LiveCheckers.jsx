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
 const g=ref.current;if(!g||g.winner||g.rev!==rev||id!==g.players[g.turn===1?0:1])return;
 const m=moves(g.board,g.turn,g.forced).find(m=>m[0]===from&&m[1]===to);if(!m)return;
 const b=g.board.slice();b[to]=b[from];b[from]=0;if(m[2]>=0)b[m[2]]=0;
 const crown=Math.abs(b[to])===1&&(g.turn===1?to<8:to>=56);if(crown)b[to]=g.turn*2;
 const more=m[2]>=0&&!crown&&moves(b,g.turn,to).length>0,turn=more?g.turn:-g.turn;
 broadcast({...g,board:b,turn,forced:more?to:-1,rev:g.rev+1,winner:moves(b,turn,more?to:-1).length?0:g.turn});
 };
 useEffect(()=>{
 if(!enabled){update(null);return;}
 const receive=(bytes,p,k,t)=>{if(t!==topic||!p)return;try{const d=JSON.parse(new TextDecoder().decode(bytes));if(d.kind==='state'&&p.identity===hostId&&!host)update(d.game);if(host&&d.kind==='move')move(p.identity,d.from,d.to,d.rev);}catch{}};
 room.on(RoomEvent.DataReceived,receive);
 const timer=host?setInterval(()=>send({kind:'state',game:ref.current}),1500):null;
 return()=>{room.off(RoomEvent.DataReceived,receive);if(timer)clearInterval(timer);};
 },[room,hostId,enabled,host]);
 return {game,open:guest=>{if(host&&guest)broadcast({board:initial(),players:[hostId,guest],turn:1,forced:-1,rev:0,winner:0});},close:()=>{if(host)broadcast(null);},play:(from,to)=>{const g=ref.current;if(!g)return;if(host)move(hostId,from,to,g.rev);else send({kind:'move',from,to,rev:g.rev});}};
}
export function CheckersBoard({controller,identity,host,es,readonly=false}){
 const {game:g}=controller,[selected,setSelected]=useState(-1);
 useEffect(()=>setSelected(g?.forced??-1),[g?.rev]);
 if(!g)return null;
 const can=!readonly&&!g.winner&&g.players[g.turn===1?0:1]===identity;
 const legal=can?moves(g.board,g.turn,g.forced):[];
 return <section style={{gridColumn:'1/-1',gridRow:1,width:'100%',boxSizing:'border-box',padding:6,background:'#17132f',border:'1px solid #8759db',borderRadius:10,color:'white'}}>
 <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',fontSize:13}}><strong>{es?'Damas':'Checkers'} · {g.winner?(es?'Ganador: ':'Winner: ')+(g.winner===1?'🔵':'🟣'):(g.turn===1?'🔵':'🟣')+(es?' Turno':' Turn')}</strong>{host&&!readonly&&<button onClick={controller.close} type="button">×</button>}</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(8,minmax(0,1fr))',width:'100%',maxWidth:320,margin:'4px auto'}}>
 {g.board.map((p,i)=><button key={i} type="button" disabled={!can} onClick={()=>{if(legal.some(m=>m[0]===i))setSelected(i);else if(legal.some(m=>m[0]===selected&&m[1]===i))controller.play(selected,i);}} style={{aspectRatio:'1',padding:0,border:selected===i?'2px solid #fff':'1px solid #ffffff12',background:legal.some(m=>m[0]===selected&&m[1]===i)?'#397e76':((i>>3)+i%8)%2?'#31214e':'#b7a3d7',display:'grid',placeItems:'center',opacity:1}}>{p!==0&&<span style={{width:'76%',aspectRatio:'1',borderRadius:'50%',background:p>0?'radial-gradient(circle at 35% 25%,#a5f5ff,#168bd5 65%)':'radial-gradient(circle at 35% 25%,#ffc4ff,#b72baf 65%)',border:'2px solid #ffffff88',boxShadow:'0 2px 3px #0008',display:'grid',placeItems:'center',color:'#fff'}}>{Math.abs(p)===2?'♛':''}</span>}</button>)}
 </div></section>;
}
