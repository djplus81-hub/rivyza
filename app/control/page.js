"use client";
import {useEffect,useState,useCallback} from 'react';
import {createClient} from '@supabase/supabase-js';
import {ShieldCheck,Users,Video,Gift,RefreshCw,Lock} from 'lucide-react';
const card={background:'#15192c',border:'1px solid #303653',borderRadius:18,padding:18};
export default function Control(){
 const [client]=useState(()=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
 const [data,setData]=useState(null),[status,setStatus]=useState('Cargando…');
 const load=useCallback(async()=>{setData(null);setStatus('Verificando acceso…');try{
 const {data:{session}}=await client.auth.getSession();
 if(!session){setStatus('Acceso privado. Inicia sesión en RIVYZA.');return;}
 const r=await fetch('/api/control',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store'});
 if(!r.ok){setStatus(r.status===403||r.status===401?'Acceso no autorizado':'No se pudieron cargar los datos');return;}
 setData(await r.json());setStatus('');
 }catch{setStatus('Servicio no disponible');}},[client]);
 useEffect(()=>{load();const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'){setData(null);setStatus('Vuelve a verificar el acceso');}});return()=>subscription.unsubscribe();},[client,load]);
 return <main style={{minHeight:'100dvh',background:'#090b16',color:'#fff',padding:'max(22px,env(safe-area-inset-top)) 20px 40px',fontFamily:'system-ui'}}>
 <div style={{maxWidth:940,margin:'auto'}}><a href="/" style={{color:'#71d9ff'}}>‹ Volver a RIVYZA</a>
 {!data?<section style={{...card,marginTop:25}}><Lock/><p>{status}</p><button onClick={load}>Verificar acceso</button></section>:<>
 <header style={{margin:'26px 0',display:'flex',alignItems:'center',gap:12}}><ShieldCheck size={40} color="#35caff"/><div><h1 style={{margin:0,color:'#35caff'}}>RIVYZA</h1><strong style={{color:'#e69bff'}}>CONTROL CENTER</strong></div><button aria-label="Actualizar" onClick={load} style={{marginLeft:'auto',background:'#20253b',color:'white',border:0,borderRadius:12,padding:12}}><RefreshCw/></button></header>
 <p>Acceso exclusivo · DJ Plus</p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
 {[[Users,'Perfiles registrados',data.users,'#35caff'],[Video,'LIVE registrados como activos',data.live,'#ff5b9e'],[Gift,'Registros de regalos de prueba',data.testGifts,'#ffcc54']].map(([Icon,label,value,color])=><section key={label} style={card}><Icon color={color}/><h2 style={{color,margin:'8px 0'}}>{value}</h2><small>{label}</small></section>)}</div>
 <section style={{...card,marginTop:18}}><h2>Usuarios</h2><small>Hasta 100 perfiles</small>{data.profiles.map(p=><div key={p.id} style={{padding:'12px 0',borderBottom:'1px solid #303653'}}>{p.display_name||p.username} <small style={{color:'#aab4d0'}}>@{p.username}</small></div>)}</section>
 <section style={{...card,marginTop:18}}><h2>Transmisiones LIVE</h2>{data.rooms.length?data.rooms.map(r=><p key={r.id}>{r.title||'LIVE'} · {new Date(r.created_at).toLocaleString()}</p>):<p>No hay LIVE registrados como activos.</p>}</section>
 <p style={{color:'#aab4d0'}}>Panel inicial de consulta. Economía real, moderación y configuración global pendientes.</p>
 </>}</div></main>;
}
