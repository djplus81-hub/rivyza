import assert from 'node:assert/strict';
import test from 'node:test';
import {LANGUAGE_KEY,LANGUAGE_OPTIONS,normalizeLanguage,getLanguageDefinition,publicLanguage,readAppLanguage,saveAppLanguage,applyDocumentLanguage,localizedText,loadLocaleCatalog,uiText,uiCopy,localeFormat} from '../app/rivyzaLocale.mjs';
function storage(initial={}){const map=new Map(Object.entries(initial));return{getItem:key=>map.get(key)??null,setItem:(key,val)=>map.set(key,val)}}
test('canonical preference wins over old LIVE key and browser defaults',()=>{
  assert.equal(readAppLanguage(storage({[LANGUAGE_KEY]:'en',rivyza_language:'es'})),'en');
  assert.equal(readAppLanguage(storage({[LANGUAGE_KEY]:'es',language:'en'})),'es');
  assert.equal(readAppLanguage(storage()),'es');
  assert.equal(readAppLanguage(null),'es');
});
test('legacy keys and region aliases remain compatible',()=>{
  assert.equal(readAppLanguage(storage({rivyza_language:'english'})),'en');
  assert.equal(readAppLanguage(storage({language:'es-US'})),'es');
  assert.equal(normalizeLanguage('en_CA'),'en');
  assert.equal(normalizeLanguage('zh-CN'),'zh-Hans');
  assert.equal(normalizeLanguage('iw-IL'),'he');
  assert.equal(normalizeLanguage('zh-Hant'),null);
});
test('four release languages can be selected; unsupported languages fall back',()=>{
  assert.deepEqual(LANGUAGE_OPTIONS.filter(x=>x.enabled).map(x=>x.code),['es','en','zh-Hans','he']);
  assert.equal(publicLanguage('zh-Hans'),'zh-Hans');
  assert.equal(publicLanguage('he'),'he');
  assert.equal(getLanguageDefinition('he').dir,'rtl');
  assert.equal(getLanguageDefinition('zh-Hans').format,'zh-CN');
  const s=storage();assert.equal(saveAppLanguage(s,'he'),'he');
  assert.equal(s.getItem(LANGUAGE_KEY),'he');
});
test('storage failure is nonfatal and saved selection is canonical',()=>{
  const unavailable={getItem(){throw Error('no storage')},setItem(){throw Error('no storage')}};
  assert.equal(readAppLanguage(unavailable),'es');assert.equal(saveAppLanguage(unavailable,'en'),'en');
  const s=storage();assert.equal(saveAppLanguage(s,'en-GB'),'en');assert.equal(s.getItem(LANGUAGE_KEY),'en');
});
test('document language agrees with public locale and supports RTL',()=>{
  const doc={documentElement:{}};applyDocumentLanguage(doc,'en');assert.deepEqual(doc.documentElement,{lang:'en',dir:'ltr'});
  applyDocumentLanguage(doc,'he');assert.deepEqual(doc.documentElement,{lang:'he',dir:'rtl'});
});
test('literal dictionary lookups preserve exact text and fallback',()=>{
  const dict={'zh-Hans':{'Go LIVE':'开始直播'},he:{'Go LIVE':'התחלת שידור LIVE'}};
  assert.equal(localizedText('es','Iniciar LIVE','Go LIVE',dict),'Iniciar LIVE');
  assert.equal(localizedText('en','Iniciar LIVE','Go LIVE',dict),'Go LIVE');
  assert.equal(localizedText('zh-Hans','Iniciar LIVE','Go LIVE',dict),'开始直播');
  assert.equal(localizedText('he','Iniciar LIVE','Go LIVE',dict),'התחלת שידור LIVE');
  assert.equal(localizedText('he','Perfil','Profile',dict),'Profile');
  assert.equal(localizedText('he','x','__proto__',dict),'__proto__');
});

test('staged catalogs are loaded only on demand and target copy, not user data',async()=>{
 assert.equal(await loadLocaleCatalog('es'),null);
 assert.equal(await loadLocaleCatalog('en'),null);
 assert.equal(uiText('es','Editar perfil','Edit profile'),'Editar perfil');
 assert.equal(uiText('en','Editar perfil','Edit profile'),'Edit profile');
 for(const code of ['zh-Hans','he']){
  const first=loadLocaleCatalog(code);assert.equal(first,loadLocaleCatalog(code));
  const loaded=await first;assert.equal(Object.keys(loaded).length,1643);
  assert.equal(uiText(code,'Editar perfil','Edit profile'),loaded['Edit profile']);
  assert.equal(uiCopy(code,{label:'Publicaciones ocultas'},{label:'Hidden posts'}).label,loaded['Hidden posts']);
  assert.equal(uiText(code,'Modo Amor y Amistad','Love & Friendship Mode'),loaded['Love & Friendship Mode']);
  assert.equal(uiText(code,'@DJ Plus','@DJ Plus'),'@DJ Plus');
  assert.equal(publicLanguage(code),code);
 }
 assert.equal(localeFormat('he'),'he-IL');
 assert.equal(localeFormat('zh-Hans'),'zh-CN');
});

test('dynamic UI placeholders retain the intended values without translating names',async()=>{
 const {uiTemplate,isolateUserText}=await import('../app/rivyzaLocale.mjs');
 const name='DJ Plus {literal}';
 for(const lang of ['zh-Hans','he']){
  await loadLocaleCatalog(lang);
  const result=uiTemplate(lang,'Administrar {name}','Manage {name}',{name:isolateUserText(name)});
  assert.ok(result.includes(name));assert.ok(result.includes('\u2068'));assert.ok(result.includes('\u2069'));
  assert.ok(uiTemplate(lang,'El archivo supera el límite de {limit} MB.','File exceeds the {limit} MB limit.',{limit:500}).includes('500'));
 }
});
