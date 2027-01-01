// Display-only, visually reviewed artwork allowlist. Unknown/replaced icons
// remain on the original isolated-gift layout until reviewed.
const SQUARE_SCENE_ICONS=new Set([
  "Corazon_Imperial_Rubi_icon.png",
  "Harrier_Imperial_icon.png",
  "Jardin_Imperial_Rosas_Fuego_icon.png",
  "Puerta_Libertad_icon.png",
  "Fiesta_Animal_Selva_icon.png",
  "Lluvia_Impactos_icon.png",
  "Helicoptero_Militar_icon.png",
  "Crucero_Imperial_RIVYZA_icon.png",
  "Reino_Celestial_RIVYZA_icon.png",
]);
const PORTRAIT_SCENE_ICONS=new Set([
  "Camaleon_Prismatico_icon.png",
  "Barco_Imperial_RIVYZA_icon.png",
  "Promesa_de_Amor_Corazones_icon.png",
  "Parque_Natural_icon.png",
  "Gran_Ilusionista_Mascara_icon.png",
  "Despegue_Espacial_icon.png",
  "Volcan_Gemas_Cinematico_icon.png",
  "60_aurora_fuego_2500.png",
  "Reloj_Tiempo_Impacto_icon_sin_bordes.png",
  "Pantera_Neon_Cinematica_icon_sin_bordes.png",
  "Flores_Universo_Cinematica_icon_sin_bordes.png",
  "Escorpion_Obsidiana_Espejo_icon_sin_bordes.png",
  "Panda_DJ_Futurista_icon_sin_bordes.png",
  "Tiburon_Colosal_icon_sin_bordes.png",
  "Grifo_Oro_Cinematica_icon_sin_bordes.png",
  "Angel_Celestial_icon_sin_bordes.png",
  "Montana_Rusa_Animal_icon_sin_bordes.png",
  "Astronauta_Cosmico_icon_sin_bordes.png",
  "Portal_Obsidiana_Cinematica_icon_sin_bordes.png",
  "Templo_Sol_Cinematica_icon_sin_bordes.png",
  "Jardin_Encantado_Cinematica_icon_sin_bordes.png",
  "Trono_de_Diamantes_Realista_icon.png",
  "Ciudad_Futurista_Cinematica_icon_sin_bordes.png",
  "Palacio_Celestial_Cinematica_icon_sin_bordes.png",
  "Coloso_Cristal_Realista_icon_sin_bordes.png",
  "Reino_de_Auroras_Realista_icon.png",
  "Orbita_Real_Realista_icon.png",
  "Portal_Infinito_Cinematica_icon_sin_bordes.png",
  "Eclipse_Imperial_Cinematica_icon_sin_bordes.png",
  "Supernova_RIVYZA_Cinematica_icon_sin_bordes.png",
]);
export const giftTraySceneAspect=icon=>SQUARE_SCENE_ICONS.has(icon)?'1 / 1':PORTRAIT_SCENE_ICONS.has(icon)?'4 / 5':null;

// Explicitly requested transparent gifts use the same outer frame as their existing row, without cropping their artwork.
export const giftTrayContainAspect=icon=>icon==='Mantarraya_Galactica_Burbujas_icon.png'?'4 / 5':icon==='tren_imperial_icon.png'?'1 / 1':null;
