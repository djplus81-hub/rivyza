// This UUID is the already-existing platform OWNER used by the Control API.
// Client eligibility only displays the opt-in; authenticated token response is authoritative.
const PLATFORM_OWNER='17c0e628-7ec1-4d2d-89b5-9c7b83f7f525';
export function isMusicPilotOwner(uid){return typeof uid==='string'&&uid===PLATFORM_OWNER;}
export function canAuthorizeMusicPilot({uid,hostId,publish,preview}={}){
  return isMusicPilotOwner(uid)&&uid===hostId&&publish===true&&preview!==true;
}
export function useDirectMixedCapture(session,selected){
  return selected===true&&session?.musicPilot===true&&session?.host===true&&session?.publish===true;
}
export const DIRECT_MIX_CAPTURE=Object.freeze({
  sampleRate:48000,channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false
});
export const DIRECT_MIX_BITRATE=256000;

export function inspectDirectMixedCapture(publication){
  const track=publication?.track;
  if(!track)return {status:'pending',settings:{}};
  let s={};
  try{
    // In LiveKit 2.23.0 this returns the actual device input, not a processed result.
    s=track.getSourceTrackSettings?.()||track.mediaStreamTrack?.getSettings?.()||{};
  }catch{}
  const settings=Object.fromEntries(['sampleRate','channelCount','echoCancellation','noiseSuppression','autoGainControl'].filter(k=>typeof s[k]==='number'||typeof s[k]==='boolean'||typeof s[k]==='string').map(k=>[k,s[k]]));
  let processor=false;try{processor=Boolean(track.getProcessor?.());}catch{}
  let inputHint='unknown';try{const label=track.mediaStreamTrack?.label;if(!processor&&typeof label==='string'&&label.trim())inputHint=/r[øo]de|rodecaster/i.test(label)?'rode-label':'other-label';}catch{}
  const diagnostic={settings,processorActive:processor,inputHint};
  if(processor)return {status:'rejected',reason:'processor',...diagnostic};
  for(const k of ['echoCancellation','noiseSuppression','autoGainControl'])
    if(settings[k]!==undefined&&settings[k]!==false)return {status:'rejected',reason:k,...diagnostic};
  if(settings.echoCancellation!==false)return {status:'unverified',reason:'echoCancellation',...diagnostic};
  const all=[settings.echoCancellation,settings.noiseSuppression,settings.autoGainControl].every(v=>v===false);
  return {status:all?'verified':'partial',...diagnostic};
}
