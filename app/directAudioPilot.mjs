// This UUID is the already-existing platform OWNER used by the Control API.
// Client eligibility only displays the opt-in; authenticated token response is authoritative.
const PLATFORM_OWNER='17c0e628-7ec1-4d2d-89b5-9c7b83f7f525';
export function isMusicPilotOwner(uid){return typeof uid==='string'&&uid===PLATFORM_OWNER;}
export function canAuthorizeMusicPilot({uid,hostId,publish,preview}={}){
  return isMusicPilotOwner(uid)&&uid===hostId&&publish===true&&preview!==true;
}
export function directAudioMode(selected){return selected===true||selected==='music'?'music':selected==='conversation'?'conversation':null;}
export function useDirectMixedCapture(session,selected){
  return directAudioMode(selected)!==null&&session?.musicPilot===true&&session?.host===true&&session?.publish===true;
}
export const DIRECT_MIX_CAPTURE=Object.freeze({
  sampleRate:48000,channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false
});
// The owner-only checkbox now tests raw audio without echo cancellation at 128 kb/s.
// The internal conversation mode key is retained for compatibility with stored diagnostics.
export const CONVERSATION_MIX_CAPTURE=Object.freeze({...DIRECT_MIX_CAPTURE});
export function directCaptureOptions(mode){return directAudioMode(mode)==='conversation'?CONVERSATION_MIX_CAPTURE:DIRECT_MIX_CAPTURE;}
// Historical music-only trial remains archived at 256 kb/s. The only
// selectable private comparison (conversation) now requests 128 kb/s.
export const DIRECT_MIX_BITRATE=256000;
export const CONVERSATION_MIX_BITRATE=128000;
export function directAudioBitrate(mode){return directAudioMode(mode)==='conversation'?CONVERSATION_MIX_BITRATE:DIRECT_MIX_BITRATE;}

export function inspectDirectMixedCapture(publication,mode='music'){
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
  for(const k of ['noiseSuppression','autoGainControl'])
    if(settings[k]!==undefined&&settings[k]!==false)return {status:'rejected',reason:k,...diagnostic};
  const expected=directCaptureOptions(mode).echoCancellation;
  const actual=settings.echoCancellation;
  // Validate the actual requested capture setting. 'remote-only' does not
  // confirm AEC is OFF; never silently reinterpret unsupported constraints.
  const confirmed=expected?(actual===true||actual==='all'):actual===false;
  if(actual!==undefined&&!confirmed&&actual!=='remote-only')return {status:'rejected',reason:'echoCancellation',...diagnostic};
  if(!confirmed)return {status:'unverified',reason:'echoCancellation',...diagnostic};
  const all=settings.noiseSuppression===false&&settings.autoGainControl===false;
  return {status:all?'verified':'partial',...diagnostic};
}
