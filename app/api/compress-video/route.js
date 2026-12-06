import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
export const runtime='nodejs';
export const maxDuration=300;
export async function POST(req){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 try{
  const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,secret=process.env.WORKER_SECRET;
  if(!url||!anon||!secret)return reply({ok:false},503);
  const bearer=req.headers.get('authorization')||'';
  if(!bearer.startsWith('Bearer '))return reply({ok:false},401);
  const auth=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user}={},error}=await auth.auth.getUser(bearer.slice(7));
  if(error||!user)return reply({ok:false},401);
  const {videoPath}=await req.json();
  if(typeof videoPath!=='string'||videoPath.length>=400||!videoPath.startsWith(user.id+'/')||videoPath.includes('..')||!/^[a-zA-Z0-9_./-]+\.(mp4|webm|mov)$/i.test(videoPath))return reply({ok:false},400);
  const outputPath=user.id+'/optimized-'+randomUUID()+'.mp4';
  const worker=process.env.VIDEO_PROCESSOR_URL||'https://rivyza-video-processor-496345853381.us-east1.run.app';
  const response=await fetch(worker.replace(/\/$/,'')+'/compress',{method:'POST',headers:{'Content-Type':'application/json','x-worker-secret':secret},body:JSON.stringify({videoPath,outputPath}),signal:AbortSignal.timeout(120000),cache:'no-store'});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.ok||![videoPath,outputPath].includes(result.outputPath))return reply({ok:false},502);
  return reply({ok:true,outputPath:result.outputPath});
 }catch(e){console.warn('Media Engine compression unavailable',e?.message);return reply({ok:false},502);}
}
