import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { readOffset,listHistory,loadDetails } from './studio-data.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Vary':'Authorization'}});

export async function GET(request){
  try{
    if(process.env.RIVYZA_LIVE_BETA_ENABLED!=='true')return json({error:'LIVE aún está en preparación'},503);
    const bearer=request.headers.get('authorization')||'';
    if(!/^Bearer \S+$/.test(bearer))return json({error:'Inicia sesión'},401);
    const url=process.env.NEXT_PUBLIC_SUPABASE_URL, anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const service=process.env.SUPABASE_SERVICE_ROLE_KEY;
    if(!url||!anon||!service)return json({error:'Studio no está configurado'},503);
    const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error}=await client.auth.getUser(bearer.slice(7));
    if(error||!data?.user)return json({error:'Inicia sesión'},401);
    const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
    const params=new URL(request.url).searchParams;
    const offset=readOffset(params.get('offset'));
    const room=params.get('room');
    // Owner comes only from verified Supabase auth, never a query/path/body supplied user id.
    const result=room===null?await listHistory(db,data.user.id,offset):await loadDetails(db,data.user.id,room,offset);
    return json(result);
  }catch(e){
    return json({error:e.status?e.message:'No se pudo consultar RIVYZA Studio'},e.status||500);
  }
}
