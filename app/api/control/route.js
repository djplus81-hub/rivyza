import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const dynamic='force-dynamic';
const OWNER='17c0e628-7ec1-4d2d-89b5-9c7b83f7f525';
const reply=(data,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(req){
 try{
 const token=req.headers.get('authorization')||'';
 if(!token.startsWith('Bearer '))return reply({error:'No autorizado'},401);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const auth=createClient(url,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token.slice(7));
 if(error||![OWNER,'0281f14b-3f59-4db1-87a9-da5f4b437b43'].includes(data.user?.id))return reply({error:'No autorizado'},403);
 const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const [users,live,profiles,rooms,gifts]=await Promise.all([
 db.from('profiles').select('id',{count:'exact',head:true}),
 db.from('rivyza_live_rooms').select('id',{count:'exact',head:true}).eq('status','live'),
 db.from('profiles').select('id,username,display_name,avatar_url').limit(100),
 db.from('rivyza_live_rooms').select('id,title,host_id,created_at').eq('status','live').limit(100),
 db.from('rivyza_live_test_gifts').select('event_id',{count:'exact',head:true})
 ]);
 if([users,live,profiles,rooms,gifts].some(q=>q.error))return reply({error:'No se pudieron consultar las estadísticas'},500);
 return reply({role:data.user.id===OWNER?'owner':'moderator',users:users.count,live:live.count,profiles:profiles.data,rooms:rooms.data,testGifts:gifts.count});
 }catch{return reply({error:'Servicio no disponible'},500);}
}

export async function POST(req){
 try{
 const token=req.headers.get('authorization')||'';
 if(!token.startsWith('Bearer '))return reply({error:'No autorizado'},401);
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const auth=createClient(url,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token.slice(7));
 if(error||![OWNER,'0281f14b-3f59-4db1-87a9-da5f4b437b43'].includes(data.user?.id))return reply({error:'No autorizado'},403);
 const input=await req.json();
 if(input.action!=='live_warning'||!/^([a-f0-9-]{36})$/i.test(input.roomId||''))return reply({error:'Solicitud inválida'},400);
 const message=String(input.message||'').trim();
 if(!message||message.length>400)return reply({error:'Mensaje inválido'},400);
 const db=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:room,error:re}=await db.from('rivyza_live_rooms').select('id,status').eq('id',input.roomId).maybeSingle();
 if(re||room?.status!=='live')return reply({error:'LIVE no disponible'},404);
 const {RoomServiceClient}=await import('livekit-server-sdk');
 const svc=new RoomServiceClient(process.env.LIVEKIT_URL.replace(/^wss:/,'https:').replace(/^ws:/,'http:'),process.env.LIVEKIT_API_KEY,process.env.LIVEKIT_API_SECRET);
 await svc.sendData('rivyza-'+room.id,new TextEncoder().encode(JSON.stringify({message,expiresAt:Date.now()+30000})),0,{topic:'rivyza-official-warning-v1'});
 return reply({ok:true});
 }catch{return reply({error:'No se pudo enviar el aviso'},500);}
}
