// Four intentionally limited pilots. Existing WebP and SFX metadata stay untouched.
const portalAlpha=[0,42,85,127,170,212,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,255,212,170,128,85,43];
const PILOTS=Object.freeze({
  imperialharrier:{file:'Harrier_Imperial_PlaybackAtlas_v1.mp4',mode:'atlas',width:512,height:910},
  aurora:{file:'Promesa_de_Amor_PlaybackAtlas_v1.mp4',mode:'atlas',width:512,height:910},
  obsidianportal:{file:'Portal_Obsidiana_PlaybackNative_v1.mp4',mode:'native',width:512,height:910,alpha:portalAlpha,fps:24},
  imperialtree:{file:'Despegue_Espacial_PlaybackNative_v1.mp4',mode:'native',width:512,height:910,fadeSeconds:.3}
});
export function giftMediaPilot(type){return PILOTS[type]||null;}
export function pilotOpacity(pilot,time,duration){
  if(pilot.alpha?.length){
    const i=Math.max(0,Math.min(pilot.alpha.length-1,Math.floor(time*pilot.fps+.01)));
    return pilot.alpha[i]/255;
  }
  const f=pilot.fadeSeconds||0;
  return f?Math.max(0,Math.min(1,time/f,(duration-time)/f)):1;
}
