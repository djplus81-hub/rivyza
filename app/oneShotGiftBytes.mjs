// Legacy animated assets may include an infinite GIF loop. Strip only the loop
// application extension (all image data stays unchanged), or set WebP ANIM loop=1.
// Return one cycle's duration and a private byte copy suitable for a fresh object URL.
export function oneShotGiftBytes(input) {
  const src=new Uint8Array(input);
  const tag=(p,n)=>String.fromCharCode(...src.subarray(p,p+n));
  let duration=0,frames=0;
  if(tag(0,3)==='GIF'){
    if(src.length<13)throw Error('truncated GIF');
    let p=13,delay=0; if(src[10]&128)p+=3*(2**((src[10]&7)+1));
    if(p>src.length)throw Error('truncated GIF palette');
    const chunks=[src.subarray(0,p)];
    const skip=()=>{for(;;){if(p>=src.length)throw Error('truncated GIF block');const n=src[p++];if(!n)return;if(p+n>src.length)throw Error('truncated GIF data');p+=n;}};
    let trailer=false;
    while(p<src.length){
      const start=p,kind=src[p++];
      if(kind===0x3b){chunks.push(src.subarray(start,p));trailer=true;break;}
      let remove=false;
      if(kind===0x21){
        const label=src[p++];
        if(label===0xf9&&src[p]===4){if(p+5>=src.length)throw Error('truncated GIF control');delay=(src[p+2]+256*src[p+3])*10;}
        if(label===0xff&&src[p]===11){const app=tag(p+1,11);remove=app==='NETSCAPE2.0'||app==='ANIMEXTS1.0';}
        skip();
      }else if(kind===0x2c){
        if(p+9>src.length)throw Error('truncated GIF frame');
        const flags=src[p+8];p+=9;if(flags&128)p+=3*(2**((flags&7)+1));p++;skip();
        duration+=delay<20?100:delay;delay=0;frames++;
      }else throw Error('unknown GIF block');
      if(!remove)chunks.push(src.subarray(start,p));
    }
    if(!trailer||!frames||!duration)throw Error('invalid GIF animation');
    const bytes=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let off=0;
    for(const c of chunks){bytes.set(c,off);off+=c.length;}
    return {bytes,duration,mime:'image/gif'};
  }
  if(tag(0,4)==='RIFF'&&tag(8,4)==='WEBP'){
    const bytes=src.slice(),v=new DataView(bytes.buffer);let anim=false;
    for(let p=12;p+8<=bytes.length;){
      const n=v.getUint32(p+4,true);
      if(n>bytes.length-p-8)throw Error('truncated WebP');
      if(tag(p,4)==='ANIM'&&n>=6){v.setUint16(p+12,1,true);anim=true;}
      if(tag(p,4)==='ANMF'&&n>=16){duration+=bytes[p+20]+256*bytes[p+21]+65536*bytes[p+22];frames++;}
      p+=8+n+(n%2);
    }
    if(!anim||!frames||!duration)throw Error('invalid WebP animation');
    return {bytes,duration,mime:'image/webp'};
  }
  throw Error('unknown animation format');
}
