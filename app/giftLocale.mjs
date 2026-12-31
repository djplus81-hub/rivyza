import {uiText,uiTemplate,normalizeLanguage} from './rivyzaLocale.mjs';
// Only the displayed names are translated. Gift IDs, prices, assets and
// protocol payloads stay in extendedLiveGifts.mjs without changes.
export const LEGACY_GIFT_NAMES=Object.freeze([
 ['Estrella R','R Star'],['Corazón Real','Royal Heart'],['Ramo de Rosas','Rose Bouquet'],['Diamante R','R Diamond'],
 ['Corona VIP','VIP Crown'],['Cohete R','R Rocket'],['Fuego R','R Fire'],['Arcoíris R','R Rainbow'],
 ['Trofeo R','R Trophy'],['Planeta R','R Planet'],['Mariposa','Butterfly'],['León dorado','Golden Lion'],
 ['Guitarra neón','Neon Guitar'],['Motocicleta','Motorcycle'],['Delfín de cristal','Crystal Dolphin'],
 ['Dragón esmeralda','Emerald Dragon'],['Terremoto','Earthquake']
]);
export function giftDisplayName(locale,gift,index){
 if(gift)return uiText(locale,gift.es,gift.en);
 const name=LEGACY_GIFT_NAMES[index];
 return name?uiText(locale,...name):uiText(locale,'Regalo ','Gift ')+(index+1);
}
export function giftSendNotice(locale,gift){
 const code=normalizeLanguage(locale)||'es';
 if(code==='es')return 'envió '+gift.articleEs+' '+gift.es;
 if(code==='en')return 'sent '+gift.articleEn+' '+gift.en;
 return uiTemplate(locale,'envió {gift}','sent {gift}',{gift:giftDisplayName(locale,gift)});
}
