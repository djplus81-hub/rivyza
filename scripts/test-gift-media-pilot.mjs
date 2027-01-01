import assert from 'node:assert/strict';
import {giftMediaPilot,pilotOpacity} from '../app/giftMediaPilot.mjs';
import {extendedGift} from '../app/extendedLiveGifts.mjs';
const expected={
 imperialharrier:['atlas','Harrier_Imperial_v2.webp',6000],
 aurora:['atlas','Promesa_de_Amor_Corazones_Final.webp',1300],
 obsidianportal:['native','Portal_Obsidiana_Cinematica.webp',2100],
 imperialtree:['native','Despegue_Espacial_Final.webp',2000]
};
for(const [type,[mode,original,coins]] of Object.entries(expected)){
 const p=giftMediaPilot(type),m=extendedGift(type);assert.equal(p.mode,mode);assert.equal(m.file,original);assert.equal(m.coins,coins);assert.equal(m.duration,10000);assert(m.sound.endsWith('.m4a'));assert.equal(p.width,512);assert.equal(p.height,910);
 if(mode==='native'){assert.equal(pilotOpacity(p,0,10),0);assert.equal(pilotOpacity(p,5,10),1);assert(pilotOpacity(p,9.99,10)<.25);}
}
assert.equal(giftMediaPilot('phoenix'),null);assert.equal(giftMediaPilot('panther'),null);assert.equal(giftMediaPilot('unknown'),null);
console.log('Four pilot modes, original metadata and fades verified.');
