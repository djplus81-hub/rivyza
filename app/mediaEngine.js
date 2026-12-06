// RIVYZA Media Engine 1.0 — browser-side photo optimization.
export async function optimizePhoto(file, {maxEdge=1920, quality=0.86}={}) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size < 160000) return file;
  // Preserve potentially animated WebP and transparent PNG originals.
  if (file.type !== 'image/jpeg') return file;
  let url, canvas;
  try {
    url=URL.createObjectURL(file);
    const image=await new Promise((resolve,reject)=>{
      const img=new Image();
      const timer=setTimeout(()=>reject(new Error('Image decode timeout')),10000);
      img.onload=()=>{clearTimeout(timer);resolve(img)};
      img.onerror=()=>{clearTimeout(timer);reject(new Error('Image decode failed'))};
      img.src=url;
    });
    const w=image.naturalWidth,h=image.naturalHeight;
    if(!w||!h)return file;
    const scale=Math.min(1,maxEdge/Math.max(w,h));
    canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(w*scale));
    canvas.height=Math.max(1,Math.round(h*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)return file;
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>{
      const timer=setTimeout(()=>resolve(null),10000);
      canvas.toBlob(b=>{clearTimeout(timer);resolve(b)},'image/jpeg',quality);
    });
    if(!blob||blob.type!=='image/jpeg'||blob.size>=file.size)return file;
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:blob.type,lastModified:file.lastModified});
  } catch {return file;}
  finally {if(url)URL.revokeObjectURL(url);if(canvas){canvas.width=0;canvas.height=0;}}
}

 // Photo Boost: render the user's selected crop directly at avatar resolution.
export async function renderAvatarCrop(image, crop) {
  if (!image || !crop || ![crop.x,crop.y,crop.width,crop.height].every(Number.isFinite) || crop.width<=0 || crop.height<=0) throw new Error('Invalid avatar crop');
  const canvas=document.createElement('canvas');
  const size=Math.max(1,Math.min(512,Math.round(Math.min(crop.width,crop.height))));
  canvas.width=size;canvas.height=size;
  try {
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Canvas unavailable');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,crop.x,crop.y,crop.width,crop.height,0,0,size,size);
    return await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Avatar encoding timeout')),10000);
      canvas.toBlob(blob=>{clearTimeout(timer);if(blob&&blob.type==='image/jpeg')resolve(blob);else reject(new Error('Avatar encoding failed'));},'image/jpeg',0.86);
    });
  } finally {canvas.width=0;canvas.height=0;}
}

// Smart Cache: bounded browser cache lifetimes for uniquely named media.
export const MEDIA_CACHE_SECONDS=86400;
export const AVATAR_CACHE_SECONDS=3600;
export const STORY_CACHE_SECONDS=3600;
export function mediaCacheControl(bucket){
 return String(bucket==='media'?MEDIA_CACHE_SECONDS:bucket==='avatars'?AVATAR_CACHE_SECONDS:STORY_CACHE_SECONDS);
}

 // Turbo Upload: direct storage, small-file fast path, resumable large transfers.
export async function turboUpload(supabase,bucket,path,file,{onProgress=()=>{},contentType=file.type||'application/octet-stream'}={}){
 if(file.size<=6*1024*1024){
   const {error}=await supabase.storage.from(bucket).upload(path,file,{contentType,upsert:false,cacheControl:mediaCacheControl(bucket)});
   if(error)throw error;
   onProgress(100);return;
 }
 const {Upload}=await import('tus-js-client');
 const {data:{session},error}=await supabase.auth.getSession();
 if(error||!session?.access_token)throw new Error('Session expired');
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
 if(!base)throw new Error('Storage URL missing');
 const url=new URL(base);
 if(/^[a-z0-9-]+\.supabase\.co$/.test(url.hostname))url.hostname=url.hostname.replace('.supabase.co','.storage.supabase.co');
 const endpoint=url.origin+'/storage/v1/upload/resumable';
 await new Promise((resolve,reject)=>{
   const upload=new Upload(file,{
     endpoint,headers:{authorization:'Bearer '+session.access_token,apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY},
     uploadDataDuringCreation:true,chunkSize:6*1024*1024,retryDelays:[0,1000,3000,5000,10000,20000,30000],
     removeFingerprintOnSuccess:true,
     fingerprint:async()=>JSON.stringify(['rivyza-turbo-v1',endpoint,bucket,path,file.name,file.size,file.lastModified]),
     metadata:{bucketName:bucket,objectName:path,contentType,cacheControl:mediaCacheControl(bucket)},
     onProgress:(sent,total)=>onProgress(Math.min(100,Math.round(sent/Math.max(1,total)*100))),
     onError:reject,onSuccess:()=>{onProgress(100);resolve();}
   });
   upload.findPreviousUploads().then(previous=>{
     const match=previous.find(p=>p.metadata?.bucketName===bucket&&p.metadata?.objectName===path);
     if(match)upload.resumeFromPreviousUpload(match);
     upload.start();
   }).catch(()=>upload.start());
 });
}
