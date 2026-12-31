import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const dynamic='force-dynamic';
const respond=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization'}});
export async function GET(req){
 try{
  const bearer=req.headers.get('authorization')||'';
  if(!/^Bearer \S+$/.test(bearer))return respond({error:'Sign in required'},401);
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,service=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!anon||!service)return respond({error:'Unavailable'},503);
  const auth=createClient(url,anon,{global:{headers:{Authorization:bearer}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser(bearer.slice(7));if(error||!data?.user)return respond({error:'Sign in required'},401);
  const permission=await auth.rpc('rivyza_is_owner');if(permission.error||permission.data!==true)return respond({error:'Not authorized'},403);
  const raw=new URL(req.url).searchParams.get('offset')||'0';
  if(!/^\d{1,6}$/.test(raw))return respond({error:'Invalid offset'},400);
  const offset=Number(raw);if(offset>100000)return respond({error:'Invalid offset'},400);
  const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:people,error:readError}=await db.from('profiles').select('id,username,display_name,avatar_url,bio').order('created_at',{ascending:false}).order('id').range(offset,offset+199);
  if(readError)return respond({error:'Could not load directory'},503);
  return respond({people:people||[],nextOffset:(people||[]).length===200?offset+200:null});
 }catch{return respond({error:'Could not load directory'},503);}
}
