import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {loadLocaleCatalog,uiText} from '../app/rivyzaLocale.mjs';
const source=readFileSync(new URL('../app/page.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8');
const section=source.slice(source.indexOf('if(view==="livePreview"){'),source.indexOf('if(view==="connections"){'));
test('empty discovery offers a semantic create-LIVE action, only without a discovery error',()=>{
  assert.equal((section.match(/className="live-preview-create-cta"/g)||[]).length,1);
  assert.match(section,/\{!discoverLiveError&&discoverLiveRooms\.length===0&&<div[^>]+>\s*<div[^>]+>\s*<button type="button" className="live-preview-create-cta" onClick=\{\(\)=>openLiveCreator\(\)\}>/);
  assert.match(section,/\{discoverLiveError&&<div[^>]+><p role="alert">\{discoverLiveError\}<\/p><\/div>\}/);
  assert.match(section,/\{discoverLiveRooms\.map\(/);
  assert.doesNotMatch(section,/live-preview-badge/);
});
test('new action opens same existing creator as unchanged header, not a direct start',()=>{
  const header=section.slice(0,section.indexOf('</header>'));
  assert.match(header,/className="rivyza-start-live"[^>]+onClick=\{\(\)=>openLiveCreator\(\)\}/);
  const handler=source.slice(source.indexOf('async function openLiveCreator('),source.indexOf('function resetUpload()'));
  assert.match(handler,/setView\("liveStudio"\)/);
  assert.doesNotMatch(handler,/fetch\(|api\(|setCameraEnabled\(/);
  assert.match(css,/\.live-preview-create-cta\{[\s\S]*?min-height:52px/);
  assert.match(css,/\.live-preview-create-cta:focus-visible\{/);
});
test('all four release languages use the existing creator translation',async()=>{
  await Promise.all(['he','zh-Hans'].map(loadLocaleCatalog));
  assert.equal(uiText('es','Crea tu LIVE ahora','Go LIVE'),'Crea tu LIVE ahora');
  assert.equal(uiText('en','Crea tu LIVE ahora','Go LIVE'),'Go LIVE');
  assert.match(uiText('zh-Hans','Crea tu LIVE ahora','Go LIVE'),/[\u3400-\u9fff]/);
  assert.match(uiText('he','Crea tu LIVE ahora','Go LIVE'),/[\u0590-\u05ff]/);
});
