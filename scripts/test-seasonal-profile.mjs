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
