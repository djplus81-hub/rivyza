// Public static catalog media lives in Supabase Storage, not in the web build.
// Filenames are immutable within this prefix: publish changed media under a new name.
export const GIFT_LEGACY_BASE='https://yxdwzsdyxejikekunojs.supabase.co/storage/v1/object/public/rivyza-gift-animations/';
export const GIFT_ASSET_BASE=GIFT_LEGACY_BASE+'catalog-v1/';
export function giftAssetUrl(path){
  if(typeof path!=='string'||!path.split('/').every(part=>/^[A-Za-z0-9_.-]+$/.test(part)&&part!=='.'&&part!=='..'))throw new TypeError('Invalid gift asset name');
  return GIFT_ASSET_BASE+path.split('/').map(encodeURIComponent).join('/');
}
