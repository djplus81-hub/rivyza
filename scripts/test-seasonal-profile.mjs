import test from 'node:test';
import assert from 'node:assert/strict';
import {seasonalProfileTheme,nextSeasonBoundary} from '../app/seasonalProfileTheme.mjs';
import {readFileSync} from 'node:fs';
const local=(y,m,d,h=0)=>new Date(y,m-1,d,h);
test('Christmas and Love & Friendship alternate annually at local midnight',()=>{
 assert.equal(seasonalProfileTheme(local(2026,11,30,23)),null);
 assert.equal(seasonalProfileTheme(local(2026,12,1)),'christmas');
 assert.equal(seasonalProfileTheme(local(2026,12,31,23)),'christmas');
 assert.equal(+nextSeasonBoundary(local(2026,12,31,23)),+local(2027,1,1));
 assert.equal(seasonalProfileTheme(local(2027,1,1)),'love');
 assert.equal(seasonalProfileTheme(local(2027,2,14,23)),'love');
 assert.equal(+nextSeasonBoundary(local(2027,2,14,23)),+local(2027,2,15));
 assert.equal(seasonalProfileTheme(local(2027,2,15)),null);
 assert.equal(+nextSeasonBoundary(local(2027,2,15)),+local(2027,12,1));
 assert.equal(seasonalProfileTheme(local(2027,12,1)),'christmas');
 assert.equal(seasonalProfileTheme(local(2028,1,1)),'love');
});
test('reuses member preference, frame boundary, decoration animation and opt-out',()=>{
 const s=readFileSync(new URL('../app/page.js',import.meta.url),'utf8');
 assert.match(s,/rivyza_christmas_2026/);
 assert.match(s,/data-rv-christmas-end/);
 assert.match(s,/data-season=\{season\}/);
 assert.match(s,/rv-love-rise/);
 assert.match(s,/if\(!season\)return null/);
 assert.match(s,/seasonalProfileTheme\(now\)/);
});
test('Love and Friendship reaches the media divider in owner and visitor profiles',()=>{
 const s=readFileSync(new URL('../app/page.js',import.meta.url),'utf8');
 assert.match(s,/const end=own&&season==="christmas"\?hero\.querySelector\("\[data-rv-christmas-end\]"\):null/);
 assert.match(s,/height=end\?Math\.max\(0,end\.getBoundingClientRect\(\)\.bottom-bounds\.top\):bounds\.height/);
 const visitor=s.indexOf('<RivyzaProfileAchievements lang={appLanguage} own={false} userId={viewedProfile.id}');
 const club=s.indexOf('creatorId={viewedProfile?.id} lang={appLanguage}');
 const tabs=s.indexOf('<section className="profile-content-section">',visitor);
 assert.ok(visitor>=0&&visitor<club&&club<tabs);
 const owner=s.indexOf('<RivyzaProfileAchievements lang={appLanguage} own={true} userId={user.id}');
 const ownerClub=s.indexOf('creatorId={user?.id} lang={appLanguage}');
 const ownerTabs=s.indexOf('<section className="profile-content-section">',owner);
 assert.ok(owner>=0&&owner<ownerClub&&ownerClub<ownerTabs);
});
test('Love frame preserves flower shapes while extending the vine gaps',()=>{
 const s=readFileSync(new URL('../app/page.js',import.meta.url),'utf8');
 assert.match(s,/const LOVE_FRAME_BANDS=\[\[0,270,true\],\[270,400,true\],\[400,530,false\],\[530,655,true\],\[655,805,false\],\[805,900,true\],\[900,977,false\],\[977,1312,true\]\]/);
 assert.match(s,/enabled&&season==="love"&&<RivyzaLoveFrame\/>/);
 assert.match(s,/\.rv-love-frame\{position:absolute;inset:0;display:flex;flex-direction:column/);
 assert.match(s,/\.rv-love-frame>span\{display:block;min-height:0;width:100%;background-image:url\("\/seasonal\/love-friendship\.webp\?v=2"\);background-repeat:no-repeat/);
});
test('Love profile uses the same horizontal and bottom spacing as normal profile',()=>{
 const s=readFileSync(new URL('../app/page.js',import.meta.url),'utf8');
 const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
 assert.match(css,/\.profile-hero\{\s*padding:22px 18px 18px;/);
 assert.match(s,/\.profile-hero:has\(\.rv-xmas-decor\[data-season="love"\]\)\{padding-left:18px!important;padding-right:18px!important;padding-bottom:18px!important;\}/);
});
