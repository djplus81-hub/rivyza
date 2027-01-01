// Controlled playback for every 1000+ coin full-screen gift. Existing WebP and SFX metadata stay untouched and remain fallback.
const portalAlpha=[0,42,85,127,170,212,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,212,170,128,85,43];
const PILOTS=Object.freeze({
  imperialharrier:{file:'Harrier_Imperial_PlaybackAtlas_v1.mp4',mode:'atlas',width:512,height:910},
  aurora:{file:'Promesa_de_Amor_PlaybackAtlas_v1.mp4',mode:'atlas',width:512,height:910},
  obsidianportal:{file:'Portal_Obsidiana_PlaybackNative_v1.mp4',mode:'native',width:512,height:910,alpha:portalAlpha,fps:24},
  imperialtree:{file:'Despegue_Espacial_PlaybackNative_v1.mp4',mode:'native',width:512,height:910,fadeSeconds:.3},
  hourglass:{"file":"Reloj_Tiempo_Impacto_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,25],[83,51],[125,76],[166,102],[208,127],[250,153],[291,178],[333,204],[375,229],[416,255],[7625,229],[7666,204],[7708,178],[7750,153],[7791,128],[7833,102],[7875,77],[7916,51],[7958,26],[7999,0]]},
  panther:{"file":"Pantera_Neon_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,32],[83,64],[125,96],[166,127],[208,159],[250,191],[291,223],[333,255],[7708,223],[7750,191],[7791,159],[7833,128],[7875,96],[7916,64],[7958,32],[7999,0]]},
  rubywaterfall:{"file":"Camaleon_Prismatico_Final_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[55,51],[111,102],[166,153],[222,204],[277,255],[9777,204],[9833,153],[9888,102],[9944,51],[9999,0]]},
  ghostship:{"file":"Barco_Imperial_RIVYZA_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,2],[50,19],[100,48],[150,86],[200,128],[250,169],[300,207],[350,236],[400,253],[450,255],[9250,254],[9300,248],[9350,236],[9400,220],[9450,200],[9500,177],[9550,153],[9600,128],[9650,102],[9700,78],[9750,55],[9800,35],[9850,19],[9900,7],[9950,1]]},
  cosmicflowers:{"file":"Flores_Universo_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,25],[83,51],[125,76],[166,102],[208,127],[250,153],[291,178],[333,204],[375,229],[416,255],[8125,229],[8166,204],[8208,178],[8250,153],[8291,128],[8333,102],[8375,77],[8416,51],[8458,26],[8500,0]]},
  scorpion:{"file":"Escorpion_Obsidiana_Espejo_Nitido_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,25],[83,51],[125,76],[166,102],[208,127],[250,153],[291,178],[333,204],[375,229],[416,255],[8625,229],[8666,204],[8708,178],[8750,153],[8791,128],[8833,102],[8875,77],[8916,51],[8958,26],[8999,0]]},
  peacock:{"file":"Panda_DJ_Futurista_Nitido_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,36],[83,73],[125,109],[166,146],[208,182],[250,219],[291,255],[9750,219],[9791,182],[9833,146],[9875,109],[9916,73],[9958,36],[9999,0]]},
  starbridge:{"file":"Parque_Natural_Optimizado_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  astralclock:{"file":"Gran_Ilusionista_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"fadeSeconds":0.2916666666666667},
  icefortress:{"file":"Tiburon_Colosal_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"fadeSeconds":0.2916666666666667},
  grifo:{"file":"Grifo_Oro_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,21],[83,42],[125,64],[166,85],[208,106],[250,127],[291,149],[333,170],[375,191],[416,212],[458,234],[500,255],[9541,234],[9583,212],[9625,191],[9666,170],[9708,149],[9750,128],[9791,106],[9833,85],[9875,64],[9916,43],[9958,21],[9999,0]]},
  angelwings:{"file":"Angel_Celestial_Nitido_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,36],[83,73],[125,109],[166,146],[208,182],[250,219],[291,255],[9750,219],[9791,182],[9833,146],[9875,109],[9916,73],[9958,36],[9999,0]]},
  fireworks:{"file":"Montana_Rusa_Animal_Final_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,36],[83,73],[125,109],[166,146],[208,182],[250,219],[291,255],[9750,219],[9791,182],[9833,146],[9875,109],[9916,73],[9958,36],[9999,0]]},
  diamondgalaxy:{"file":"Astronauta_Cosmico_Nitido_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,25],[83,51],[125,76],[166,102],[208,127],[250,153],[291,178],[333,204],[375,229],[416,255],[9625,229],[9666,204],[9708,178],[9750,153],[9791,128],[9833,102],[9875,77],[9916,51],[9958,26],[9999,0]]},
  suntemple:{"file":"Templo_Sol_Nitido_Adaptativo_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,25],[83,51],[125,76],[166,102],[208,127],[250,153],[291,178],[333,204],[375,229],[416,255],[9624,229],[9665,204],[9707,178],[9749,153],[9790,128],[9832,102],[9874,77],[9915,51],[9957,26],[9998,0]]},
  enchantedgarden:{"file":"Jardin_Encantado_Cinematica_final_PlaybackNative_v1.mp4","mode":"native","width":480,"height":854,"alphaPoints":[[0,0],[55,51],[111,102],[166,153],[222,204],[277,255],[9833,204],[9888,153],[9944,102],[9999,0]]},
  mantaray:{"file":"Mantarraya_Galactica_Burbujas_Final_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  aurorafire:{"file":"Aurora_de_Fuego_PlaybackAtlas_v2.mp4","mode":"atlas","width":432,"height":768},
  diamondthrone:{"file":"Trono_de_Diamantes_Realista_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,0],[50,32],[100,64],[150,96],[200,128],[250,159],[300,191],[350,223],[400,255],[9400,234],[9450,212],[9500,191],[9550,170],[9600,149],[9650,128],[9700,106],[9750,85],[9800,64],[9850,42],[9900,21],[9950,0]]},
  jewelvolcano:{"file":"Volcan_Gemas_Cinematico_Final_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,36],[83,73],[125,109],[166,146],[208,182],[250,219],[291,255],[9750,219],[9791,182],[9833,146],[9875,109],[9916,73],[9958,36],[9999,0]]},
  futuristiccity:{"file":"Ciudad_Futurista_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,42],[83,85],[125,127],[166,170],[208,212],[250,255],[9791,212],[9833,170],[9875,128],[9916,85],[9958,43],[9999,0]]},
  palace:{"file":"Palacio_Celestial_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,42],[83,85],[125,127],[166,170],[208,212],[250,255],[9791,212],[9833,170],[9875,128],[9916,85],[9958,43],[9999,0]]},
  crystalcolossus:{"file":"Coloso_Cristal_Realista_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,2],[50,19],[100,48],[150,86],[200,128],[250,169],[300,207],[350,236],[400,253],[450,255],[9250,254],[9300,248],[9350,236],[9400,220],[9450,200],[9500,177],[9550,153],[9600,128],[9650,102],[9700,78],[9750,55],[9800,35],[9850,19],[9900,7],[9950,1]]},
  aurorakingdom:{"file":"Reino_de_Auroras_Realista_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,0],[50,32],[100,64],[150,96],[200,128],[250,159],[300,191],[350,223],[400,255],[9400,234],[9450,212],[9500,191],[9550,170],[9600,149],[9650,128],[9700,106],[9750,85],[9800,64],[9850,42],[9900,21],[9950,0]]},
  royalorbit:{"file":"Orbita_Real_Realista_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,0],[50,32],[100,64],[150,96],[200,128],[250,159],[300,191],[350,223],[400,255],[9400,234],[9450,212],[9500,191],[9550,170],[9600,149],[9650,128],[9700,106],[9750,85],[9800,64],[9850,42],[9900,21],[9950,0]]},
  infiniteportal:{"file":"Portal_Infinito_Cinematica_PlaybackNative_v2.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[41,42],[83,85],[125,127],[166,170],[208,212],[250,255],[9791,212],[9833,170],[9875,128],[9916,85],[9958,43],[9999,0]]},
  imperialeclipse:{"file":"Eclipse_Imperial_Nitido_Premium_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[50,32],[100,64],[150,96],[200,127],[250,159],[300,191],[350,223],[400,255],[9650,223],[9700,191],[9750,159],[9800,128],[9850,96],[9900,64],[9950,32],[10000,0]]},
  supernova:{"file":"Supernova_RIVYZA_Cinematica_PlaybackNative_v1.mp4","mode":"native","width":480,"height":854,"alphaPoints":[[0,0],[50,51],[100,102],[150,153],[200,204],[250,255],[9800,204],[9850,153],[9900,102],[9950,51],[10000,0]]},
  imperialtrain:{"file":"Tren_Imperial_HD_v4_PlaybackAtlas_v2.mp4","mode":"atlas","width":540,"height":960},
  imperialrubyheart:{"file":"Corazon_Imperial_Rubi_PlaybackNative_v1.mp4","mode":"native","width":540,"height":960,"alphaPoints":[[0,0],[56,9],[111,32],[167,66],[222,106],[278,149],[333,189],[389,223],[444,246],[500,255],[9111,251],[9167,242],[9222,229],[9278,212],[9333,193],[9389,172],[9444,149],[9500,125],[9556,102],[9611,79],[9667,58],[9722,39],[9778,23],[9833,11],[9889,3],[9944,0]]},
  imperialfireroses:{"file":"Jardin_Imperial_Rosas_Fuego_PlaybackNative_v1.mp4","mode":"native","width":512,"height":910,"alphaPoints":[[0,0],[56,28],[111,57],[167,85],[222,113],[278,142],[333,170],[389,198],[444,227],[500,255],[9111,252],[9167,236],[9222,220],[9278,205],[9333,189],[9389,173],[9444,157],[9500,142],[9556,126],[9611,110],[9667,94],[9722,79],[9778,63],[9833,47],[9889,31],[9944,16],[10000,0]]},
  libertygate:{"file":"Puerta_Libertad_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  jungleanimalparty:{"file":"Fiesta_Animal_Selva_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  impactrain:{"file":"Lluvia_Impactos_v2_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  militaryhelicopter:{"file":"Helicoptero_Militar_PlaybackAtlas_v2.mp4","mode":"atlas","width":512,"height":910},
  imperialcruise:{"file":"Crucero_Imperial_RIVYZA_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,2],[50,19],[100,48],[150,86],[200,128],[250,169],[300,207],[350,236],[400,253],[450,255],[9250,254],[9300,248],[9350,236],[9400,220],[9450,200],[9500,177],[9550,153],[9600,128],[9650,102],[9700,78],[9750,55],[9800,35],[9850,19],[9900,7],[9950,1]]},
  celestialrivyza:{"file":"Reino_Celestial_RIVYZA_PlaybackNative_v1.mp4","mode":"native","width":720,"height":1280,"alphaPoints":[[0,2],[50,19],[100,48],[150,86],[200,128],[250,169],[300,207],[350,236],[400,253],[450,255],[9250,254],[9300,248],[9350,236],[9400,220],[9450,200],[9500,177],[9550,153],[9600,128],[9650,102],[9700,78],[9750,55],[9800,35],[9850,19],[9900,7],[9950,1]]}
});
export function giftMediaPilot(type){return PILOTS[type]||null;}
export function pilotOpacity(pilot,time,duration){
  // Native video can retain per-frame global opacity from the original WebP.
  // This is keyed to actual media time (not a wall-clock timer), including VFR source frames.
  if(pilot.alphaPoints?.length){
    const points=pilot.alphaPoints,t=Math.max(0,time*1000);let lo=0,hi=points.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(points[mid][0]<=t)lo=mid+1;else hi=mid;}
    return points[Math.max(0,lo-1)][1]/255;
  }
  if(pilot.alpha?.length){
    const i=Math.max(0,Math.min(pilot.alpha.length-1,Math.floor(time*pilot.fps+.01)));
    return pilot.alpha[i]/255;
  }
  const f=pilot.fadeSeconds||0;
  return f?Math.max(0,Math.min(1,time/f,(duration-time)/f)):1;
}
