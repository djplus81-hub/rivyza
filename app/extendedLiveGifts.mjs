// New centrally played LIVE gifts. Keep the existing 17 gifts and their rendering unchanged.
// Slot is the zero-based index of the existing price grid; duplicate prices are intentional.
// Set sound (an original effect audio file) only for gifts of 1000+ coins.
export const EXTENDED_LIVE_GIFTS = Object.freeze([
  {slot:17,type:'phoenix',coins:450,es:'Fénix de fuego',en:'Fire Phoenix',articleEs:'un',articleEn:'a',icon:'18_fenix_450.png',file:'Fenix_de_Fuego.webp',duration:6400,width:88,height:76,cap:435},
  {slot:18,type:'tiger',coins:475,es:'Tigre blanco',en:'White Tiger',articleEs:'un',articleEn:'a',icon:'19_tigre_475.png',file:'Tigre_Blanco.webp',duration:6400,width:89,height:78,cap:450},
  {slot:19,type:'treasure',coins:500,es:'Tesoro imperial',en:'Imperial Treasure',articleEs:'un',articleEn:'an',icon:'20_tesoro_500.png',file:'Tesoro_Imperial.webp',duration:6000,width:90,height:79,cap:465},
  {slot:20,type:'icewolf',coins:500,es:'Lobo de hielo',en:'Ice Wolf',articleEs:'un',articleEn:'an',icon:'21_lobo_500.png',file:'Lobo_de_Hielo.webp',duration:6000,width:90,height:79,cap:465},
  {slot:21,type:'piano',coins:510,es:'Piano de gala',en:'Gala Piano',articleEs:'un',articleEn:'a',icon:'22_piano_510.png',file:'Piano_de_Gala.webp',duration:6666,width:91,height:81,cap:480},
  {slot:22,type:'supercar',coins:520,es:'Súper auto',en:'Supercar',articleEs:'un',articleEn:'a',icon:'23_auto_520.png',file:'Super_Auto_520.webp',duration:6500,width:92,height:83,cap:495},
  {slot:23,type:'hummingbird',coins:530,es:'Colibrí esmeralda',en:'Emerald Hummingbird',articleEs:'un',articleEn:'an',icon:'24_colibri_530.png',file:'Colibri_Esmeralda.webp',duration:6400,width:93,height:85,cap:510},
  {slot:24,type:'eagle',coins:540,es:'Águila real',en:'Golden Eagle',articleEs:'un',articleEn:'a',icon:'25_aguila_540.png',file:'Aguila_Real.webp',duration:6400,width:94,height:86,cap:525},
  {slot:39,type:'hourglass',coins:1000,es:'Reloj del tiempo',en:'Hourglass of Time',articleEs:'un',articleEn:'an',icon:'40_reloj_tiempo_1000.png',file:'Reloj_del_Tiempo.webp',duration:8000,fullscreen:true,sound:'Reloj_del_Tiempo_SFX.m4a',soundGain:0.48},
  {slot:63,type:'palace',coins:3500,es:'Palacio celestial',en:'Celestial Palace',articleEs:'un',articleEn:'a',icon:'64_palacio_3500.png',file:'Palacio_Celestial.webp',duration:12000,fullscreen:true,sound:'Palacio_Celestial_SFX.m4a',soundGain:0.55},
  {slot:69,type:'supernova',coins:5000,es:'Supernova RIVYZA',en:'RIVYZA Supernova',articleEs:'una',articleEn:'a',icon:'70_supernova_5000.png',file:'Supernova_5000.webp',duration:13000,fullscreen:true,sound:'Supernova_5000.m4a',soundGain:0.55}
].map(Object.freeze));

const byType = new Map(EXTENDED_LIVE_GIFTS.map(g=>[g.type,g]));
const bySlot = new Map(EXTENDED_LIVE_GIFTS.map(g=>[g.slot,g]));
export const extendedGift = type=>byType.get(type);
export const extendedGiftAt = slot=>bySlot.get(slot);
export const extendedGiftAction = action=>typeof action==='string'&&action.startsWith('test_')?byType.get(action.slice(5)):undefined;
export const giftSound = gift=>gift?.coins>=1000&&typeof gift.sound==='string'&&/^[a-zA-Z0-9_-]+\.m4a$/.test(gift.sound)?{src:'/gifts/'+gift.sound,gain:Math.min(1,Math.max(0,Number.isFinite(gift.soundGain)?gift.soundGain:0.55))}:null;
