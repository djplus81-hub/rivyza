import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isMusicPilotOwner,canAuthorizeMusicPilot,useDirectMixedCapture,DIRECT_MIX_CAPTURE,CONVERSATION_MIX_CAPTURE,directAudioMode,directCaptureOptions,DIRECT_MIX_BITRATE,CONVERSATION_MIX_BITRATE,directAudioBitrate,inspectDirectMixedCapture} from '../app/directAudioPilot.mjs';
const OWNER='17c0e628-7ec1-4d2d-89b5-9c7b83f7f525';
assert(isMusicPilotOwner(OWNER));assert(!isMusicPilotOwner('guest'));
assert(canAuthorizeMusicPilot({uid:OWNER,hostId:OWNER,publish:true,preview:false}));
for(const p of [{uid:'guest',hostId:OWNER,publish:true},{uid:'otherHost',hostId:'otherHost',publish:true},{uid:OWNER,hostId:'otherHost',publish:true},{uid:OWNER,hostId:OWNER,publish:false},{uid:OWNER,hostId:OWNER,publish:true,preview:true}])assert(!canAuthorizeMusicPilot(p));
const session={host:true,publish:true,musicPilot:true};
assert(useDirectMixedCapture(session,true));assert(!useDirectMixedCapture(session,false));assert(!useDirectMixedCapture({...session,musicPilot:false},true));assert(!useDirectMixedCapture({...session,host:false},true));assert(!useDirectMixedCapture({...session,publish:false},true));
assert.deepEqual(DIRECT_MIX_CAPTURE,{sampleRate:48000,channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false});
assert.equal(DIRECT_MIX_BITRATE,256000);assert.equal(CONVERSATION_MIX_BITRATE,128000);
assert.equal(directAudioBitrate('music'),256000);assert.equal(directAudioBitrate('conversation'),128000);
assert.deepEqual(CONVERSATION_MIX_CAPTURE,{...DIRECT_MIX_CAPTURE,echoCancellation:false});
assert.equal(directCaptureOptions('conversation'),CONVERSATION_MIX_CAPTURE);
assert.equal(directCaptureOptions('music'),DIRECT_MIX_CAPTURE);
assert.equal(directAudioMode(false),null);assert.equal(directAudioMode('unknown'),null);
for(const mode of ['music','conversation']){
  assert(useDirectMixedCapture(session,mode));assert(!useDirectMixedCapture({...session,musicPilot:false},mode));assert(!useDirectMixedCapture({...session,host:false},mode));
}
function pub(source,processor=null){return {track:{getSourceTrackSettings:()=>({...source,deviceId:'PRIVATE'}),mediaStreamTrack:{getSettings:()=>({echoCancellation:true,deviceId:'OTHER_PRIVATE'})},getProcessor:()=>processor}};}
const s={sampleRate:48000,channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false};
const good=inspectDirectMixedCapture(pub(s));
assert.equal(good.status,'verified');assert(!JSON.stringify(good).includes('PRIVATE'));
assert.equal(inspectDirectMixedCapture(pub({...s,noiseSuppression:undefined})).status,'partial');
assert.equal(inspectDirectMixedCapture(pub({...s,echoCancellation:undefined})).status,'unverified');
for(const k of ['echoCancellation','noiseSuppression','autoGainControl'])assert.equal(inspectDirectMixedCapture(pub({...s,[k]:true})).status,'rejected');
assert.equal(inspectDirectMixedCapture(pub(s,{})).reason,'processor');
const conv={...s,echoCancellation:false};assert.equal(inspectDirectMixedCapture(pub(conv),'conversation').status,'verified');
assert.equal(inspectDirectMixedCapture(pub({...conv,echoCancellation:true}),'conversation').status,'rejected');
assert.equal(inspectDirectMixedCapture(pub({...conv,echoCancellation:'all'}),'conversation').status,'rejected');
assert.equal(inspectDirectMixedCapture(pub({...conv,noiseSuppression:undefined}),'conversation').status,'partial');
assert.equal(inspectDirectMixedCapture(pub({...conv,echoCancellation:undefined}),'conversation').status,'unverified');
assert.equal(inspectDirectMixedCapture(pub({...conv,echoCancellation:'remote-only'}),'conversation').status,'unverified');
assert.equal(inspectDirectMixedCapture(pub({...conv,autoGainControl:true}),'conversation').status,'rejected');

const live=fs.readFileSync(new URL('../app/LiveRoom.jsx',import.meta.url),'utf8');
const api=fs.readFileSync(new URL('../app/api/live/route.js',import.meta.url),'utf8');
assert(live.includes('const [directRequested,setDirectRequested]=useState(false)'));
assert(live.includes('const directAudio=useDirectMixedCapture(session,directRequested)'));
assert(/const LIVE_AUDIO_CAPTURE = \{[\s\S]*?echoCancellation: true,[\s\S]*?noiseSuppression: false,[\s\S]*?autoGainControl: false/.test(live));
assert(live.includes('audioPreset: { maxBitrate: 128000 }'));
assert(live.includes('audioPreset:{maxBitrate:CONVERSATION_MIX_BITRATE}'));
assert(live.includes('requestedMaxBitrate:directAudio?directAudioBitrate(directMode):128000'));
assert(live.includes("options={directMode==='conversation'?LIVE_CONVERSATION_AUDIO_ROOM_OPTIONS:directAudio?LIVE_DIRECT_AUDIO_ROOM_OPTIONS:LIVE_AUDIO_ROOM_OPTIONS}"));
assert(live.includes('audio={session.publish ? (directAudio?directCaptureOptions(directMode):LIVE_AUDIO_CAPTURE) : false}'));
assert(live.includes('const canUseVoiceEffects = !directAudio && Boolean('));
assert(live.includes('setMicrophoneEnabled(!localParticipant.isMicrophoneEnabled, captureOptions)'));
assert(live.includes('setMicrophoneEnabled(false).catch(()=>{}).finally'));
assert(live.includes('const fresh=await api(\'token\',{roomId})'));
assert(live.includes('musicPilot={session.musicPilot===true&&session.host===true&&session.publish===true}'));
assert(api.includes('musicPilot:canAuthorizeMusicPilot({uid,hostId:room.host_id,publish,preview})'));
assert.equal((live.match(/<RoomAudioRenderer\s*\/>/g)||[]).length,1);
assert(!live.includes('createIndependentMusicSender'));
assert(live.includes('rivyza-camera-layout-grid'));assert(live.includes('red: true'));assert(live.includes('onMediaDeviceFailure={(failure,kind)=>'));
console.log('Owner/private opt-in, capture validation, raw/direct defaults, normal guest defaults and single-renderer wiring verified.');

