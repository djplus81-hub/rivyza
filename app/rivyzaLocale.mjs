// Application-language preference. New locales remain staged until coverage and
// layout are verified; never expose a partly translated UI as a finished locale.
export const LANGUAGE_KEY = 'rivyza-language';
export const DEFAULT_LANGUAGE = 'es';
export const LANGUAGE_OPTIONS = Object.freeze([
  Object.freeze({code:'es',nativeName:'Español',format:'es-US',dir:'ltr',enabled:true}),
  Object.freeze({code:'en',nativeName:'English',format:'en-US',dir:'ltr',enabled:true}),
  Object.freeze({code:'zh-Hans',nativeName:'简体中文',format:'zh-CN',dir:'ltr',enabled:false}),
  Object.freeze({code:'he',nativeName:'עברית',format:'he-IL',dir:'rtl',enabled:false})
]);
const definitions = new Map(LANGUAGE_OPTIONS.map(x=>[x.code,x]));
export function normalizeLanguage(value) {
  if (typeof value !== 'string') return null;
  const name=value.trim().replace(/_/g,'-').toLowerCase();
  if (name==='english'||/^en(?:-|$)/.test(name)) return 'en';
  if (name==='spanish'||name==='español'||/^es(?:-|$)/.test(name)) return 'es';
  if (name==='zh'||name==='zh-cn'||name==='zh-hans'||name.startsWith('zh-hans-')||name==='zh-sg') return 'zh-Hans';
  if (/^(?:he|iw)(?:-|$)/.test(name)) return 'he';
  return null;
}
export function getLanguageDefinition(value) {
  return definitions.get(normalizeLanguage(value)) || definitions.get(DEFAULT_LANGUAGE);
}
export function publicLanguage(value) {
  const definition=getLanguageDefinition(value);
  return definition.enabled?definition.code:DEFAULT_LANGUAGE;
}
export function readAppLanguage(storage) {
  if (!storage) return DEFAULT_LANGUAGE;
  try {
    for (const key of [LANGUAGE_KEY,'rivyza_language','language']) {
      const value=storage.getItem(key);
      if (value==null||value==='') continue;
      const normalized=normalizeLanguage(value);
      // A canonical choice wins; an unavailable new language falls back safely.
      if (normalized) return publicLanguage(normalized);
      if (key===LANGUAGE_KEY) return DEFAULT_LANGUAGE;
    }
  } catch {}
  return DEFAULT_LANGUAGE;
}
export function saveAppLanguage(storage,value) {
  const chosen=publicLanguage(value);
  try { storage?.setItem(LANGUAGE_KEY,chosen); } catch {}
  return chosen;
}
export function applyDocumentLanguage(doc,value) {
  const locale=getLanguageDefinition(publicLanguage(value));
  if (doc?.documentElement) {
    doc.documentElement.lang=locale.code;
    doc.documentElement.dir=locale.dir;
  }
}
// Locale-aware literal lookup (for use as additional translations are wired).
// The English canonical key is UI copy, never a database/protocol identifier.
export function localizedText(locale,spanish,english,catalogs={}) {
  const code=normalizeLanguage(locale)||DEFAULT_LANGUAGE;
  if(code==='es')return spanish;
  if(code==='en')return english;
  const table=catalogs[code];
  if(table&&Object.hasOwn(table,english)&&typeof table[english]==='string')return table[english];
  return english;
}

// Keep additional locale data out of the default ES/EN JavaScript bundle. Only
// a selected, enabled locale will load from the public preference flow.
const loadedCatalogs=Object.create(null);
const pendingCatalogs=new Map();
const stagedLoaders={
 'zh-Hans':()=>import('./locales/zh-Hans.json',{with:{type:'json'}}),
 he:()=>import('./locales/he.json',{with:{type:'json'}})
};
export function loadLocaleCatalog(value) {
 const code=normalizeLanguage(value);
 if(!code||!Object.hasOwn(stagedLoaders,code))return Promise.resolve(null);
 if(Object.hasOwn(loadedCatalogs,code))return Promise.resolve(loadedCatalogs[code]);
 if(pendingCatalogs.has(code))return pendingCatalogs.get(code);
 const task=stagedLoaders[code]().then(mod=>{
   const catalog=mod.default;
   if(!catalog||typeof catalog!=='object')throw Error('Invalid locale catalog');
   loadedCatalogs[code]=Object.freeze(catalog);
   return loadedCatalogs[code];
 }).finally(()=>pendingCatalogs.delete(code));
 pendingCatalogs.set(code,task);
 return task;
}
export function uiText(locale,spanish,english) {
 return localizedText(locale,spanish,english,loadedCatalogs);
}
// Explicit copy objects only. Never pass user input, database rows, or
// protocol identifiers to this function.
export function uiCopy(locale,spanish,english) {
 const code=normalizeLanguage(locale)||DEFAULT_LANGUAGE;
 if(code==='es') return spanish;
 if(code==='en') return english;
 if(typeof spanish==='string'&&typeof english==='string')return uiText(code,spanish,english);
 if(spanish&&english&&typeof spanish==='object'&&typeof english==='object'&&!Array.isArray(spanish)&&!Array.isArray(english)){
   return Object.fromEntries(Object.keys(english).map(key=>[key,Object.hasOwn(spanish,key)?uiCopy(code,spanish[key],english[key]):english[key]]));
 }
 return english;
}
export function localeFormat(value){return getLanguageDefinition(value).format;}

// Format only explicitly named placeholders; never evaluate a translated string
// as code and never pass user-provided values back into translation lookup.
export function uiTemplate(locale,spanish,english,values={}){
 return uiText(locale,spanish,english).replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(match,key)=>Object.hasOwn(values,key)?String(values[key]??''):match);
}
export function isolateUserText(value){return '\u2068'+String(value??'')+'\u2069';}
