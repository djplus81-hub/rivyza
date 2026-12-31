import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {LANGUAGE_OPTIONS,localizedText} from '../app/rivyzaLocale.mjs';
const json=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const manifest=json('./i18n-inventory.json'),keys=manifest.messages.map(m=>m.en);
const catalog=Object.fromEntries(['zh-Hans','he'].map(l=>[l,json('../app/locales/'+l+'.json')]));
test('staged catalogs cover the exact static UI inventory; not publicly enabled',()=>{
 assert.equal(manifest.staged,true);
 assert.equal(new Set(keys).size,1643);
 assert.equal(LANGUAGE_OPTIONS.filter(x=>x.enabled).length,2);
 for(const l of Object.keys(catalog)){
  assert.deepEqual(Object.keys(catalog[l]).sort(),keys.slice().sort());
  for(const k of keys){
   const v=catalog[l][k];assert.equal(typeof v,'string');assert.ok(v.trim());
   assert.equal(k.match(/^\s*/)[0],v.match(/^\s*/)[0]);
   assert.equal(k.match(/\s*$/)[0],v.match(/\s*$/)[0]);
  }
  assert.equal(catalog[l].en,'en');assert.equal(catalog[l]['en-US'],'en-US');
 }
});
test('example translations from navigation, LIVE, and gaming preserve brand and direction',()=>{
 for(const locale of Object.keys(catalog)){
  const expected=locale==='he'?/[\u0590-\u05FF]/:/[\u3400-\u9FFF]/;
  for(const key of ['For You','Private account','Stream as DJ','Chess','Tap a matching tile'])assert.match(localizedText(locale,'',key,catalog),expected);
  assert.match(catalog[locale]['Do you want to end LIVE for everyone?'],/LIVE/);
 }
 assert.equal(LANGUAGE_OPTIONS.find(o=>o.code==='he').dir,'rtl');
});

test('all translated templates have the same named placeholders as the source',()=>{
 const keys=v=>[...v.matchAll(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g)].map(m=>m[1]).sort();
 for(const k of Object.keys(catalog.he)){
  if(!keys(k).length)continue;
  for(const l of Object.keys(catalog))assert.deepEqual(keys(catalog[l][k]),keys(k),l+': '+k);
 }
});
