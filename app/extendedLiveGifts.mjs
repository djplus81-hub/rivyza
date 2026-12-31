// New centrally played LIVE gifts. Keep the existing 17 gifts and their rendering unchanged.
// Slot is the zero-based index of the existing price grid; duplicate prices are intentional.
// Sound effects start at 1000 coins, except the fictional release certificate's original stamping effect.
export const EXTENDED_LIVE_GIFTS = Object.freeze([
  {slot:17,type:'phoenix',coins:450,es:'Fénix de fuego',en:'Fire Phoenix',articleEs:'un',articleEn:'a',icon:'18_fenix_450.png',file:'Fenix_de_Fuego.webp',duration:6400,width:88,height:76,cap:435},
  {slot:18,type:'tiger',coins:475,es:'Tigre blanco',en:'White Tiger',articleEs:'un',articleEn:'a',icon:'19_tigre_475.png',file:'Tigre_Blanco.webp',duration:6400,width:89,height:78,cap:450},
  {slot:19,type:'treasure',coins:500,es:'Tesoro imperial',en:'Imperial Treasure',articleEs:'un',articleEn:'an',icon:'20_tesoro_500.png',file:'Tesoro_Imperial.webp',duration:6000,width:90,height:79,cap:465},
  {slot:20,type:'icewolf',coins:500,es:'Lobo de hielo',en:'Ice Wolf',articleEs:'un',articleEn:'an',icon:'21_lobo_500.png',file:'Lobo_de_Hielo.webp',duration:6000,width:90,height:79,cap:465},
  {slot:21,type:'piano',coins:510,es:'Piano de gala',en:'Gala Piano',articleEs:'un',articleEn:'a',icon:'22_piano_510.png',file:'Piano_de_Gala.webp',duration:6666,width:91,height:81,cap:480},
  {slot:22,type:'supercar',coins:520,es:'Súper auto',en:'Supercar',articleEs:'un',articleEn:'a',icon:'23_auto_520.png',file:'Super_Auto_520_v4.webp',duration:6500,width:92,height:83,cap:495},
  {slot:23,type:'hummingbird',coins:530,es:'Colibrí esmeralda',en:'Emerald Hummingbird',articleEs:'un',articleEn:'an',icon:'24_colibri_530.png',file:'Colibri_Esmeralda.webp',duration:6400,width:93,height:85,cap:510},
  {slot:24,type:'eagle',coins:540,es:'Águila real',en:'Golden Eagle',articleEs:'un',articleEn:'a',icon:'25_aguila_540.png',file:'Aguila_Real.webp',duration:6400,width:94,height:86,cap:525},
  {slot:25,type:'mask',coins:550,es:'Máscara veneciana',en:'Venetian Mask',articleEs:'una',articleEn:'a',icon:'26_mascara_550.png',file:'Mascara_Veneciana.webp',duration:7000,width:94,height:87,cap:540},
  {slot:26,type:'luxurywatch',coins:560,es:'Reloj de lujo',en:'Luxury Watch',articleEs:'un',articleEn:'a',icon:'27_reloj_560.png',file:'Reloj_Lujo.webp',duration:7000,width:95,height:88,cap:550},
  {slot:27,type:'swans',coins:575,es:'Cisnes de cristal',en:'Crystal Swans',articleEs:'unos',articleEn:'a pair of',icon:'28_cisnes_575.png',file:'Cisnes_Cristal.webp',duration:7000,width:95,height:89,cap:560},
  {slot:28,type:'orchid',coins:590,es:'Orquídea celestial',en:'Celestial Orchid',articleEs:'una',articleEn:'a',icon:'29_orquidea_590.png',file:'Orquidea_Celestial.webp',duration:7000,width:96,height:90,cap:570},
  {slot:29,type:'diamondtornado',coins:600,es:'Tornado de diamantes',en:'Diamond Tornado',articleEs:'un',articleEn:'a',icon:'30_tornado_600.png',file:'Tornado_Diamantes.webp',duration:7000,width:96,height:91,cap:580},
  {slot:30,type:'elephant',coins:600,es:'Gran elefante',en:'Majestic Elephant',articleEs:'un',articleEn:'a',icon:'31_elefante_600.png',file:'Gran_Elefante.webp',duration:7000,width:96,height:91,cap:580},
  {slot:31,type:'horse',coins:650,es:'Corcel negro',en:'Black Stallion',articleEs:'un',articleEn:'a',icon:'32_corcel_650.png',file:'Corcel_Negro.webp',duration:7000,width:97,height:92,cap:590},
  {slot:32,type:'peacockcrown',coins:700,es:'Corona de plumas',en:'Feather Crown',articleEs:'una',articleEn:'a',icon:'33_corona_plumas_700.png',file:'Corona_Plumas.webp',duration:7000,width:98,height:93,cap:600},
  {slot:33,type:'carriage',coins:750,es:'Carroza de ensueño',en:'Dream Carriage',articleEs:'una',articleEn:'a',icon:'34_carroza_750.png',file:'Carroza_Ensuenio.webp',duration:8000,width:98,height:94,cap:610},
  {slot:34,type:'jellyfish',coins:800,es:'Medusa de luz',en:'Jellyfish of Light',articleEs:'una',articleEn:'a',icon:'35_medusa_800.png',file:'Medusa_Luz.webp',duration:8000,width:98,height:95,cap:620},
  {slot:35,type:'polarbear',coins:850,es:'Oso polar',en:'Polar Bear',articleEs:'un',articleEn:'a',icon:'36_oso_850.png',file:'Oso_Polar.webp',duration:8000,width:98,height:95,cap:630},
  {slot:36,type:'emeraldcomet',coins:900,es:'Cometa esmeralda',en:'Emerald Comet',articleEs:'un',articleEn:'an',icon:'37_cometa_900.png',file:'Cometa_Esmeralda.webp',duration:8000,width:99,height:96,cap:640},
  {slot:37,type:'ballerina',coins:925,es:'Bailarina de cristal',en:'Crystal Ballerina',articleEs:'una',articleEn:'a',icon:'38_bailarina_925.png',file:'Bailarina_Cristal.webp',duration:8000,width:99,height:97,cap:650},
  {slot:38,type:'unicorn',coins:950,es:'Unicornio astral',en:'Astral Unicorn',articleEs:'un',articleEn:'an',icon:'39_unicornio_950.png',file:'Unicornio_Astral.webp',duration:8000,width:99,height:98,cap:660},
  {slot:39,type:'hourglass',coins:1000,es:'Reloj del tiempo',en:'Hourglass of Time',articleEs:'un',articleEn:'an',icon:'40_reloj_tiempo_1000.png',file:'Reloj_del_Tiempo.webp',duration:8000,fullscreen:true,sound:'Reloj_del_Tiempo_SFX_v2.m4a',soundGain:0.48},
  {slot:40,type:'panther',coins:1000,es:'Pantera de neón',en:'Neon Panther',articleEs:'una',articleEn:'a',icon:'41_pantera_1000.png',file:'Pantera_Neon.webp',duration:8000,fullscreen:true,sound:'Pantera_Neon_SFX_v2.m4a',soundGain:0.48},
  {slot:41,type:'rubywaterfall',coins:1050,es:'Catarata de rubíes',en:'Ruby Waterfall',articleEs:'una',articleEn:'a',icon:'Catarata_Rubies_Jardin_icon.png',file:'Catarata_Rubies_Jardin_v3.webp',duration:8000,fullscreen:true,sound:'Catarata_Rubies_Jardin_SFX.m4a',soundGain:0.48},
  {slot:42,type:'ghostship',coins:1100,es:'Barco Imperial RIVYZA',en:'RIVYZA Imperial Ship',articleEs:'un',articleEn:'a',icon:'Barco_Imperial_RIVYZA_icon.png',file:'Barco_Imperial_RIVYZA.webp',duration:10000,fullscreen:true,sound:'Barco_Imperial_RIVYZA_SFX.m4a',soundGain:0.50},
  {slot:43,type:'cosmicflowers',coins:1150,es:'Flores del universo',en:'Flowers of the Universe',articleEs:'unas',articleEn:'some',icon:'44_flores_1150.png',file:'Flores_Universo.webp',duration:8500,fullscreen:true,sound:'Flores_Universo_SFX_v2.m4a',soundGain:0.50},
  {slot:44,type:'scorpion',coins:1200,es:'Escorpión de obsidiana',en:'Obsidian Scorpion',articleEs:'un',articleEn:'an',icon:'45_escorpion_1200.png',file:'Escorpion_Obsidiana.webp',duration:9000,fullscreen:true,sound:'Escorpion_Obsidiana_SFX_v2.m4a',soundGain:0.50},
  {slot:45,type:'peacock',coins:1250,es:'Pavo real imperial',en:'Imperial Peacock',articleEs:'un',articleEn:'an',icon:'46_pavo_1250.png',file:'Pavo_Real_Imperial.webp',duration:9000,fullscreen:true,sound:'Pavo_Real_Imperial_SFX_v2.m4a',soundGain:0.50},
  {slot:46,type:'aurora',coins:1300,es:'Mar de auroras',en:'Sea of Auroras',articleEs:'un',articleEn:'a',icon:'Mar_Auroras_Cinematica_icon.png',file:'Mar_Auroras_Cinematica_v3.webp',duration:9000,fullscreen:true,sound:'Mar_Auroras_SFX_v2.m4a',soundGain:0.50},
  {slot:47,type:'starbridge',coins:1350,es:'Puente de estrellas',en:'Bridge of Stars',articleEs:'un',articleEn:'a',icon:'48_puente_1350.png',file:'Puente_Estrellas.webp',duration:9000,fullscreen:true,sound:'Puente_Estrellas_SFX_v2.m4a',soundGain:0.50},
  {slot:48,type:'astralclock',coins:1400,es:'Gran reloj astral',en:'Grand Astral Clock',articleEs:'un',articleEn:'a',icon:'49_reloj_astral_1400.png',file:'Gran_Reloj_Astral.webp',duration:9000,fullscreen:true,sound:'Gran_Reloj_Astral_SFX_v2.m4a',soundGain:0.50},
  {slot:49,type:'icefortress',coins:1500,es:'Fortaleza de hielo',en:'Ice Fortress',articleEs:'una',articleEn:'an',icon:'50_fortaleza_1500.png',file:'Fortaleza_Hielo.webp',duration:9000,fullscreen:true,sound:'Fortaleza_Hielo_SFX_v2.m4a',soundGain:0.50},
  {slot:50,type:'grifo',coins:1600,es:'Grifo de oro',en:'Golden Griffin',articleEs:'un',articleEn:'a',icon:'51_grifo_1600.png',file:'Grifo_de_Oro.webp',duration:10000,fullscreen:true,sound:'Grifo_de_Oro_SFX_v2.m4a',soundGain:0.52},
  {slot:51,type:'angelwings',coins:1700,es:'Alas de ángel',en:'Angel Wings',articleEs:'unas',articleEn:'a pair of',icon:'52_alas_1700.png',file:'Alas_de_Angel.webp',duration:10000,fullscreen:true,sound:'Alas_de_Angel_SFX_v2.m4a',soundGain:0.52},
  {slot:52,type:'fireworks',coins:1800,es:'Fuegos de gala',en:'Gala Fireworks',articleEs:'unos',articleEn:'some',icon:'53_fuegos_1800.png',file:'Fuegos_Gala.webp',duration:10000,fullscreen:true,sound:'Fuegos_Gala_SFX_v2.m4a',soundGain:0.52},
  {slot:53,type:'diamondgalaxy',coins:1900,es:'Galaxia de diamantes',en:'Diamond Galaxy',articleEs:'una',articleEn:'a',icon:'54_galaxia_1900.png',file:'Galaxia_Diamantes.webp',duration:10000,fullscreen:true,sound:'Galaxia_Diamantes_SFX_v2.m4a',soundGain:0.52},
  {slot:55,type:'obsidianportal',coins:2100,es:'Portal de obsidiana',en:'Obsidian Portal',articleEs:'un',articleEn:'an',icon:'56_portal_2100.png',file:'Portal_Obsidiana.webp',duration:10000,fullscreen:true,sound:'Portal_Obsidiana_SFX_v2.m4a',soundGain:0.52},
  {slot:56,type:'suntemple',coins:2200,es:'Templo del sol',en:'Sun Temple',articleEs:'un',articleEn:'a',icon:'57_templo_2200.png',file:'Templo_Sol.webp',duration:10000,fullscreen:true,sound:'Templo_Sol_SFX_v2.m4a',soundGain:0.52},
  {slot:57,type:'enchantedgarden',coins:2300,es:'Jardín encantado',en:'Enchanted Garden',articleEs:'un',articleEn:'an',icon:'58_jardin_2300.png',file:'Jardin_Encantado_Cascada_v2.webp',duration:10000,fullscreen:true,sound:'Jardin_Encantado_SFX_v2.m4a',soundGain:0.52},
  {slot:58,type:'mantaray',coins:2400,es:'Mantarraya galáctica',en:'Galactic Manta Ray',articleEs:'una',articleEn:'a',icon:'59_mantarraya_2400.png',file:'Mantarraya_Galactica.webp',duration:10000,fullscreen:true,sound:'Mantarraya_Galactica_SFX_v2.m4a',soundGain:0.52},
  {slot:59,type:'aurorafire',coins:2500,es:'Aurora de fuego',en:'Aurora of Fire',articleEs:'una',articleEn:'an',icon:'60_aurora_fuego_2500.png',file:'Aurora_de_Fuego.webp',duration:11000,fullscreen:true,sound:'Aurora_de_Fuego_SFX_v2.m4a',soundGain:0.55},
  {slot:60,type:'diamondthrone',coins:2750,es:'Trono de diamantes',en:'Diamond Throne',articleEs:'un',articleEn:'a',icon:'61_trono_2750.png',file:'Trono_de_Diamantes.webp',duration:11000,fullscreen:true,sound:'Trono_de_Diamantes_SFX_v2.m4a',soundGain:0.55},
  {slot:61,type:'jewelvolcano',coins:3000,es:'Volcán de gemas',en:'Jewel Volcano',articleEs:'un',articleEn:'a',icon:'62_volcan_3000.png',file:'Volcan_Gemas.webp',duration:12000,fullscreen:true,sound:'Volcan_Gemas_SFX_v2.m4a',soundGain:0.55},
  {slot:62,type:'futuristiccity',coins:3250,es:'Ciudad futurista',en:'Futuristic City',articleEs:'una',articleEn:'a',icon:'63_ciudad_3250.png',file:'Ciudad_Futurista.webp',duration:12000,fullscreen:true,sound:'Ciudad_Futurista_SFX_v2.m4a',soundGain:0.55},
  {slot:63,type:'palace',coins:3500,es:'Palacio celestial',en:'Celestial Palace',articleEs:'un',articleEn:'a',icon:'64_palacio_3500.png',file:'Palacio_Celestial.webp',duration:12000,fullscreen:true,sound:'Palacio_Celestial_SFX_v2.m4a',soundGain:0.55},
  {slot:64,type:'crystalcolossus',coins:3750,es:'Coloso de cristal',en:'Crystal Colossus',articleEs:'un',articleEn:'a',icon:'65_coloso_3750.png',file:'Coloso_Cristal.webp',duration:12000,fullscreen:true,sound:'Coloso_Cristal_SFX_v2.m4a',soundGain:0.55},
  {slot:65,type:'aurorakingdom',coins:4000,es:'Reino de auroras',en:'Aurora Kingdom',articleEs:'un',articleEn:'an',icon:'66_reino_4000.png',file:'Reino_Auroras_Suave_v4.webp',duration:12000,fullscreen:true,sound:'Reino_Auroras_SFX_v2.m4a',soundGain:0.55},
  {slot:66,type:'royalorbit',coins:4250,es:'Órbita real',en:'Royal Orbit',articleEs:'una',articleEn:'a',icon:'67_orbita_4250.png',file:'Orbita_Real.webp',duration:13000,fullscreen:true,sound:'Orbita_Real_SFX_v3.m4a',soundGain:0.55},
  {slot:67,type:'infiniteportal',coins:4500,es:'Portal infinito',en:'Infinite Portal',articleEs:'un',articleEn:'an',icon:'68_portal_infinito_4500.png',file:'Portal_Infinito.webp',duration:13000,fullscreen:true,sound:'Portal_Infinito_SFX_v2.m4a',soundGain:0.55},
  {slot:68,type:'imperialeclipse',coins:4750,es:'Eclipse imperial',en:'Imperial Eclipse',articleEs:'un',articleEn:'an',icon:'69_eclipse_4750.png',file:'Eclipse_Imperial.webp',duration:13000,fullscreen:true,sound:'Eclipse_Imperial_SFX_v2.m4a',soundGain:0.55},
  {slot:69,type:'supernova',coins:5000,es:'Supernova RIVYZA',en:'RIVYZA Supernova',articleEs:'una',articleEn:'a',icon:'70_supernova_5000.png',file:'Supernova_5000.webp',duration:13000,fullscreen:true,sound:'Supernova_5000_v2.m4a',soundGain:0.55},
  {slot:70,type:'imperialtrain',coins:5250,es:'Tren Imperial de Oro',en:'Imperial Gold Train',articleEs:'un',articleEn:'an',icon:'tren_imperial_icon.png',file:'Tren_Imperial_HD_v4.webp',duration:10000,fullscreen:true,sound:'Tren_Imperial_Realista_v2_SFX.m4a',soundGain:0.55},
  {slot:71,type:'imperialrubyheart',coins:5500,es:'Corazón Imperial de Rubí',en:'Imperial Ruby Heart',articleEs:'un',articleEn:'an',icon:'Corazon_Imperial_Rubi_icon.png',file:'Corazon_Imperial_Rubi.webp',duration:10000,fullscreen:true,sound:'Corazon_Imperial_Rubi_SFX.m4a',soundGain:0.65},
  {slot:72,type:'imperialharrier',coins:6000,es:'Harrier Imperial',en:'Imperial Harrier',articleEs:'un',articleEn:'an',icon:'Harrier_Imperial_icon.png',file:'Harrier_Imperial_v2.webp',duration:10000,fullscreen:true,sound:'Harrier_Imperial_SFX.m4a',soundGain:0.65},
  {slot:73,type:'imperialfireroses',coins:6500,es:'Jardín Imperial de Rosas de Fuego',en:'Imperial Garden of Fire Roses',articleEs:'un',articleEn:'an',icon:'Jardin_Imperial_Rosas_Fuego_icon.png',file:'Jardin_Imperial_Rosas_Fuego.webp',duration:10000,fullscreen:true,sound:'Jardin_Imperial_Rosas_Fuego_SFX.m4a',soundGain:0.65},
  {slot:74,type:'libertygate',coins:2001,es:'Puerta de la Libertad',en:'Gate of Freedom',articleEs:'una',articleEn:'a',icon:'Puerta_Libertad_icon.png',file:'Puerta_Libertad.webp',duration:10000,fullscreen:true,sound:'Puerta_Libertad_SFX.m4a',soundGain:0.65},
  {slot:75,type:'libertycertificate',coins:801,es:'Carta de Liberación',en:'Release Certificate',articleEs:'una',articleEn:'a',icon:'Carta_Liberacion_icon.png',file:'Carta_Liberacion.webp',duration:10000,width:96,height:96,cap:650,sound:'Carta_Liberacion_SFX.m4a',soundGain:0.65},
  {slot:76,type:'jungleanimalparty',coins:7000,es:'Fiesta Animal en la Selva',en:'Jungle Animal Party',articleEs:'una',articleEn:'a',icon:'Fiesta_Animal_Selva_icon.png',file:'Fiesta_Animal_Selva.webp',duration:10000,fullscreen:true,sound:'Fiesta_Animal_Selva_SFX.m4a',soundGain:0.65},
  {slot:77,type:'impactrain',coins:7500,es:'Lluvia de Impactos',en:'Rain of Impacts',articleEs:'una',articleEn:'a',icon:'Lluvia_Impactos_icon.png',file:'Lluvia_Impactos_v2.webp',duration:8000,fullscreen:true,sound:'Lluvia_Impactos_SFX.m4a',soundGain:0.65},
  {slot:78,type:'militaryhelicopter',coins:8000,es:'Helicóptero Militar',en:'Military Helicopter',articleEs:'un',articleEn:'a',icon:'Helicoptero_Militar_icon.png',file:'Helicoptero_Militar.webp',duration:10000,fullscreen:true,sound:'Helicoptero_Militar_SFX.m4a',soundGain:0.65},
  {slot:79,type:'imperialcruise',coins:9500,es:'Crucero Imperial RIVYZA',en:'RIVYZA Imperial Cruise',articleEs:'un',articleEn:'a',icon:'Crucero_Imperial_RIVYZA_icon.png',file:'Crucero_Imperial_RIVYZA.webp',duration:10000,fullscreen:true,sound:'Crucero_Imperial_RIVYZA_SFX.m4a',soundGain:0.65},
  {slot:80,type:'celestialrivyza',coins:10000,es:'Reino Celestial RIVYZA',en:'RIVYZA Celestial Kingdom',articleEs:'un',articleEn:'a',icon:'Reino_Celestial_RIVYZA_icon.png',file:'Reino_Celestial_RIVYZA.webp',duration:10000,fullscreen:true,sound:'Reino_Celestial_RIVYZA_SFX.m4a',soundGain:0.65},
  {slot:54,type:'imperialtree',coins:2000,es:'Árbol de la Vida Imperial',en:'Imperial Tree of Life',articleEs:'un',articleEn:'an',icon:'Arbol_Vida_Imperial_Icono.png',file:'Arbol_Vida_Imperial_v2.webp',duration:12000,fullscreen:true,sound:'Arbol_Vida_Imperial_SFX.m4a',soundGain:0.55}
].map(Object.freeze));

// Premium ceiling and planned tiers. Only fully implemented catalog entries are visible.
export const MAX_LIVE_GIFT_COINS=10000;
export const PREMIUM_PRICE_TIERS=Object.freeze([5500,6000,6500,7000,7500,8000,8500,9000,9500,10000]);
const LEGACY_GIFT_COINS=Object.freeze([1,3,5,7,10,15,18,20,25,30,100,150,200,250,300,350,400]);
export const LIVE_GIFT_GRID=Object.freeze([
  ...LEGACY_GIFT_COINS.map((price,j)=>({price,j})),
  ...EXTENDED_LIVE_GIFTS.filter(g=>g.coins<=MAX_LIVE_GIFT_COINS).map(g=>({price:g.coins,j:g.slot}))
].sort((a,b)=>a.price-b.price||a.j-b.j).map(Object.freeze));

const byType = new Map(EXTENDED_LIVE_GIFTS.map(g=>[g.type,g]));
const bySlot = new Map(EXTENDED_LIVE_GIFTS.map(g=>[g.slot,g]));
export const extendedGift = type=>byType.get(type);
export const extendedGiftAt = slot=>bySlot.get(slot);
export const extendedGiftAction = action=>{const gift=typeof action==='string'&&action.startsWith('test_')?byType.get(action.slice(5)):undefined;return gift&&gift.coins<=MAX_LIVE_GIFT_COINS?gift:undefined;};
export const giftSound = gift=>(gift?.coins>=1000||gift?.type==='libertycertificate')&&typeof gift.sound==='string'&&/^[a-zA-Z0-9_-]+\.m4a$/.test(gift.sound)?{src:'/gifts/'+gift.sound,gain:Math.min(1,Math.max(0,Number.isFinite(gift.soundGain)?gift.soundGain:0.55))}:null;

