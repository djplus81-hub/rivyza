import assert from 'node:assert/strict';
import {giftMediaPilot,pilotOpacity} from '../app/giftMediaPilot.mjs';
import {EXTENDED_LIVE_GIFTS,extendedGift} from '../app/extendedLiveGifts.mjs';
const expected={
 imperialharrier:['atlas','Harrier_Imperial_v2.webp',6000],
 aurora:['atlas','Promesa_de_Amor_Corazones_Final.webp',1300],
 obsidianportal:['native','Portal_Obsidiana_Cinematica.webp',2100],
 imperialtree:['native','Despegue_Espacial_Final.webp',2000],
 icefortress:['native','Tiburon_Colosal_Nitido.webp',1500],
 astralclock:['native','Gran_Ilusionista_Mascara_Final.webp',1400]
};
for(const [type,[mode,original,coins]] of Object.entries(expected)){
 const p=giftMediaPilot(type),m=extendedGift(type);assert.equal(p.mode,mode);assert.equal(m.file,original);assert.equal(m.coins,coins);assert.equal(m.duration,10000);assert(m.sound.endsWith('.m4a'));assert.equal(p.width,512);assert.equal(p.height,910);
 if(mode==='native'){assert.equal(pilotOpacity(p,0,10),0);assert.equal(pilotOpacity(p,5,10),1);assert(pilotOpacity(p,9.99,10)<.25);}
}
const all=EXTENDED_LIVE_GIFTS.filter(g=>g.coins>=1000&&g.fullscreen);
assert.equal(all.length,41);
const files=new Set();let atlas=0,native=0;
for(const g of EXTENDED_LIVE_GIFTS){
 const p=giftMediaPilot(g.type);
 if(g.coins<1000||!g.fullscreen){assert.equal(p,null,`Small or non-fullscreen gift changed: ${g.type}`);continue;}
 assert(p,`Missing premium gift ${g.type}`);assert(p.width>0&&p.height>0);
 assert(/^[A-Za-z0-9_]+\.mp4$/.test(p.file));assert(!files.has(p.file));files.add(p.file);
 assert(g.file.endsWith('.webp'));assert(g.sound.endsWith('.m4a'));
 if(p.mode==='atlas'){atlas++;assert(!p.alphaPoints);}
 else{native++;assert.equal(p.mode,'native');}
 if(p.alphaPoints){
   assert(p.alphaPoints.length>0);
   let prev=-1;
   for(const [ms,alpha] of p.alphaPoints){assert(ms>prev);prev=ms;assert(Number.isInteger(alpha)&&alpha>=0&&alpha<=255);assert(Math.abs(pilotOpacity(p,(ms+.01)/1000,g.duration/1000)-alpha/255)<.0001);}
 }
}
assert.equal(atlas,10);assert.equal(native,31);
assert.equal(giftMediaPilot('unknown'),null);
console.log('41 premium mappings (31 native, 10 atlas), original catalog metadata, timing, and unchanged small gifts verified.');
