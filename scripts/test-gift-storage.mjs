import assert from 'node:assert/strict';
import fs from 'node:fs';
import {giftAssetUrl,GIFT_ASSET_BASE,GIFT_LEGACY_BASE} from '../app/giftStorage.mjs';
import {EXTENDED_LIVE_GIFTS,LIVE_GIFT_GRID,giftSound} from '../app/extendedLiveGifts.mjs';
import {giftMediaPilot} from '../app/giftMediaPilot.mjs';
import nextConfig from '../next.config.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('../docs/gift-storage-manifest.json',import.meta.url),'utf8'));
const paths=new Set(manifest.map(x=>x.path));
assert.equal(paths.size,367);assert.equal(LIVE_GIFT_GRID.length,81);
assert.equal(EXTENDED_LIVE_GIFTS.length,64);
for(const gift of EXTENDED_LIVE_GIFTS){
 for(const f of [gift.file,gift.icon,gift.sound].filter(Boolean))assert(paths.has(f),f);
 if(giftSound(gift))assert.equal(giftSound(gift).src,giftAssetUrl(gift.sound));
 if(giftMediaPilot(gift.type))assert(paths.has(giftMediaPilot(gift.type).file));
}
const legacy=fs.readFileSync(new URL('../app/LegacyGiftPlayback.jsx',import.meta.url),'utf8');
for(const f of [...legacy.matchAll(/'((?:legacy\/)?[A-Za-z_]+\.webp)'/g)].map(m=>m[1]))if(f!=='Butterflv.webp')assert(paths.has(f),f);
assert(legacy.includes('GIFT_LEGACY_BASE+name'));
assert(GIFT_ASSET_BASE.startsWith(GIFT_LEGACY_BASE));
for(const f of manifest)assert(giftAssetUrl(f.path).startsWith(GIFT_ASSET_BASE));
assert.throws(()=>giftAssetUrl('../secret'));assert.throws(()=>giftAssetUrl('https://evil.com/asset'));
for(const f of ['LegacyGiftPlayback.jsx','ExtendedGiftPlayback.jsx','PilotGiftPlayback.jsx','LiveRoom.jsx','extendedLiveGifts.mjs'])assert(!fs.readFileSync(new URL('../app/'+f,import.meta.url),'utf8').includes('/gifts/'),f);
const redirects=await nextConfig.redirects();
assert.deepEqual(redirects,[{source:'/gifts/:path*',destination:GIFT_ASSET_BASE+':path*',permanent:false}]);
assert(!fs.readFileSync(new URL('../package.json',import.meta.url),'utf8').includes('assemble-train'));
console.log('81 gifts / 367 media files all verified against manifest; storage URLs and backwards redirect checked.');
