"use client";
import {useEffect,useState,useCallback} from 'react';
import {createClient} from '@supabase/supabase-js';
import {ShieldCheck,Users,Video,Gift,RefreshCw,Lock} from 'lucide-react';
const card={background:'#15192c',border:'1px solid #303653',borderRadius:18,padding:18};
export default function Control(){
 const [client]=useState(()=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
 const [data,setData]=useState(null),[status,setStatus]=useState('Cargando…');
 const [target,setTarget]=useState(null),[details,setDetails]=useState(null),[reason,setReason]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[search,setSearch]=useState('');
 const owner='17c0e628-7ec1-4d2d-89b5-9c7b83f7f525';
 async function rpc(fn,args){const {data,error}=await client.rpc(fn,args);if(error)throw error;return data;}
 async function open(p){setTarget(p);setDetails(null);setError('');setReason('');try{const [strikes,cases,live]=await Promise.all(['strikes','cases','live_status'].map(n=>rpc('rivyza_admin_'+n,{p_target:p.id})));setDetails({strikes,cases,live});}catch(e){setError(e.message);}}
 async function act(fn,args){if(!target||target.id===owner||busy||reason.trim().length<10)return;if(!window.confirm('Confirmar acción administrativa para @'+target.username+'?'))return;setBusy(true);setError('');try{await rpc(fn,args);await open(target);}catch(e){setError(e.message);}finally{setBusy(false);}}
 const load=useCallback(async()=>{setData(null);setStatus('Verificando acceso…');try{
 const {data:{session}}=await client.auth.getSession();
 if(!session){setStatus('Acceso privado. Inicia sesión en RIVYZA.');return;}
 const r=await fetch('/api/control',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store'});
 if(!r.ok){setStatus(r.status===403||r.status===401?'Acceso no autorizado':'No se pudieron cargar los datos');return;}
 setData(await r.json());setStatus('');
 }catch{setStatus('Servicio no disponible');}},[client]);
 useEffect(()=>{load();const {data:{subscription}}=client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'){setData(null);setTarget(null);setDetails(null);setStatus('Vuelve a verificar el acceso');}});return()=>subscription.unsubscribe();},[client,load]);
 return <main style={{minHeight:'100dvh',background:'#090b16',color:'#fff',padding:'max(22px,env(safe-area-inset-top)) 20px 40px',fontFamily:'system-ui'}}>
 <div style={{maxWidth:940,margin:'auto'}}><a href="/" style={{color:'#71d9ff'}}>‹ Volver a RIVYZA</a>
 {!data?<section style={{...card,marginTop:25}}><Lock/><p>{status}</p><button onClick={load}>Verificar acceso</button></section>:<>
 <header style={{margin:'26px 0',display:'flex',alignItems:'center',gap:12}}><ShieldCheck size={40} color="#35caff"/><div><h1 style={{margin:0,color:'#35caff'}}>RIVYZA</h1><strong style={{color:'#e69bff'}}>CONTROL CENTER</strong></div><button aria-label="Actualizar" onClick={load} style={{marginLeft:'auto',background:'#20253b',color:'white',border:0,borderRadius:12,padding:12}}><RefreshCw/></button></header>
 <p>Acceso exclusivo · DJ Plus</p>
 <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
 {[[Users,'Perfiles registrados',data.users,'#35caff'],[Video,'LIVE registrados como activos',data.live,'#ff5b9e'],[Gift,'Registros de regalos de prueba',data.testGifts,'#ffcc54']].map(([Icon,label,value,color])=><section key={label} style={card}><Icon color={color}/><h2 style={{color,margin:'8px 0'}}>{value}</h2><small>{label}</small></section>)}</div>
 <section style={{...card,marginTop:18}}><h2>Usuarios</h2><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar nombre o usuario" style={{width:'100%',padding:12,background:'#090b16',color:'white',border:'1px solid #303653',borderRadius:10}}/><small>Hasta 100 perfiles</small>{data.profiles.filter(p=>((p.display_name||'')+' '+(p.username||'')).toLowerCase().includes(search.toLowerCase())).map(p=><button key={p.id} onClick={()=>open(p)} style={{display:'block',width:'100%',textAlign:'left',padding:'12px 0',background:'transparent',color:'white',border:0,borderBottom:'1px solid #303653'}}>{p.display_name||p.username} <small style={{color:'#aab4d0'}}>@{p.username} ›</small></button>)}</section>
 {target&&<section style={{...card,marginTop:18}}><button onClick={()=>{setTarget(null);setDetails(null)}}>Cerrar ficha</button><h2>{target.display_name||target.username}</h2><p>@{target.username}</p>{error&&<p role="alert" style={{color:'#ff7890'}}>{error}</p>}{details&&<><h3>Estado LIVE</h3><p>{details.live?.manual_suspended?'Suspendido manualmente':'Sin suspensión manual'} · {(details.strikes||[]).filter(x=>x.status==='active').length}/3 X activas</p><h3>Historial de infracciones</h3>{(details.strikes||[]).map(x=><div key={x.id}><p>{x.status} · {x.reason} · {new Date(x.created_at).toLocaleString()}</p>{x.status==='active'&&target.id!==owner&&<button disabled={busy||reason.trim().length<10} onClick={()=>act('rivyza_admin_remove_strike',{p_strike:x.id,p_reason:reason.trim()})}>Retirar X</button>}</div>)}<h3>Reportes y apelaciones</h3>{(details.cases||[]).map(c=><p key={c.id}>{c.kind} · {c.status} · {c.body}</p>)}{target.id!==owner&&<><textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motivo obligatorio (10 caracteres)" style={{width:'100%',padding:12,background:'#090b16',color:'white'}}/><div style={{display:'grid',gap:10,marginTop:12}}><button disabled={busy||reason.trim().length<10||(details.strikes||[]).filter(x=>x.status==='active').length>=3} onClick={()=>act('rivyza_admin_add_strike',{p_target:target.id,p_reason:reason.trim()})}>Asignar X y notificar</button><button disabled={busy||reason.trim().length<10} onClick={()=>act('rivyza_admin_set_live_suspension',{p_target:target.id,p_suspend:!details.live?.manual_suspended,p_reason:reason.trim()})}>{details.live?.manual_suspended?'Restaurar LIVE':'Suspender LIVE'}</button><button disabled={busy||reason.trim().length<10} onClick={()=>act('rivyza_admin_send_notice',{p_target:target.id,p_body:reason.trim()})}>Enviar aviso oficial</button></div></>}</>}</section>}
 <section style={{...card,marginTop:18}}><h2>Transmisiones LIVE</h2>{data.rooms.length?data.rooms.map(r=><p key={r.id}>{r.title||'LIVE'} · {new Date(r.created_at).toLocaleString()}</p>):<p>No hay LIVE registrados como activos.</p>}</section>
 <p style={{color:'#aab4d0'}}>Moderación de LIVE e infracciones. Otras restricciones y economía real pendientes.</p>
 </>}</div></main>;
}
