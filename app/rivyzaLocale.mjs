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
