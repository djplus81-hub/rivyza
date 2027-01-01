import {directAudioBitrate,directCaptureOptions} from './directAudioPilot.mjs';
// One anonymous diagnostic record, stored locally only on the owner's test device.
// Never store raw device labels, track IDs, audio, IP addresses, or room/account IDs.
const KEY='rivyza-private-audio-test-v1';
const states=['requested','verified','partial','unverified','rejected','returned-normal','capture-error','not-started'];
const captureStates=['pending','verified','partial','unverified','rejected'];
const reasons=['processor','echoCancellation','noiseSuppression','autoGainControl','reconnect','disconnect','not-authorized','manual','capture-error','not-started'];
const profiles=['music','conversation'];
const issueSources=['audioinput','videoinput','audiooutput','media-unknown','room-or-publish','transport-reconnect','transport-disconnect'];
const mediaFailures=['PermissionDenied','NotFound','DeviceInUse','Other'];
const fields=['sampleRate','channelCount','echoCancellation','noiseSuppression','autoGainControl'];
function settings(value={}){return Object.fromEntries(fields.filter(k=>typeof value?.[k]==='boolean'||Number.isFinite(value?.[k])||(k==='echoCancellation'&&['all','remote-only'].includes(value?.[k]))).map(k=>[k,value[k]]));}
export function makeAudioTrialRecord(previous,patch={},now=Date.now()){
  const p=previous||{},next={version:1,startedAt:Number.isFinite(p.startedAt)?p.startedAt:now,updatedAt:now,state:states.includes(p.state)?p.state:'requested',requestedKbps:[128,256].includes(p.requestedKbps)?p.requestedKbps:256,redRequested:true,profile:profiles.includes(p.profile)?p.profile:'music'};
  if(profiles.includes(patch.profile))next.profile=patch.profile;
  // Old stored conversation trials requested 256; retain that recorded value.
  // New attempts use the current mode's requested bitrate, not measured RTP.
  if(!previous||next.profile!==p.profile){
    next.requestedKbps=directAudioBitrate(next.profile)/1000;
    next.requestedEchoCancellation=directCaptureOptions(next.profile).echoCancellation;
  }else{
    // Prior conversation records without this field were from the AEC ON comparison.
    next.requestedEchoCancellation=typeof p.requestedEchoCancellation==='boolean'?p.requestedEchoCancellation:p.profile==='conversation';
  }
  if(issueSources.includes(p.issueSource))next.issueSource=p.issueSource;
  if(mediaFailures.includes(p.mediaFailure))next.mediaFailure=p.mediaFailure;
  if(Number.isFinite(p.issueAt))next.issueAt=p.issueAt;
  if(Number.isFinite(p.genericErrorAt))next.genericErrorAt=p.genericErrorAt;
  if(patch.issueSource==='room-or-publish')next.genericErrorAt=now;
  // LiveKit emits specific device failure, then Promise.all rejects with generic
  // onError. Keep the specific source if both events describe the same failure.
  if(issueSources.includes(patch.issueSource)&&!(patch.issueSource==='room-or-publish'&&['audioinput','videoinput','audiooutput','media-unknown'].includes(p.issueSource)&&now-(p.issueAt||0)<1500)){
    next.issueSource=patch.issueSource;next.issueAt=now;
    if(mediaFailures.includes(patch.mediaFailure))next.mediaFailure=patch.mediaFailure;else delete next.mediaFailure;
  }
  if(states.includes(patch.state))next.state=patch.state;
  if(captureStates.includes(p.captureStatus))next.captureStatus=p.captureStatus;
  if(captureStates.includes(patch.captureStatus))next.captureStatus=patch.captureStatus;
  if(reasons.includes(p.reason))next.reason=p.reason;
  if(reasons.includes(patch.reason))next.reason=patch.reason;else if(['verified','partial'].includes(patch.state))delete next.reason;
  next.settings=settings(p.settings);
  if(patch.settings)next.settings=settings(patch.settings);
  if(typeof p.processorActive==='boolean')next.processorActive=p.processorActive;
  if(typeof patch.processorActive==='boolean')next.processorActive=patch.processorActive;
  if(['rode-label','other-label','unknown'].includes(p.inputHint))next.inputHint=p.inputHint;
  if(['rode-label','other-label','unknown'].includes(patch.inputHint))next.inputHint=patch.inputHint;
  for(const k of ['measuredKbps','peakKbps','packetsSent','packetsLost','jitterMs','codecClockHz','codecChannels','rttMs','peakJitterMs','peakRttMs','firstRtpMs','startupMinKbps','startupPeakJitterMs','startupPacketsLost','samples','startupSamples','stallIntervals']){
    if(Number.isFinite(p[k])&&p[k]>=0)next[k]=p[k];
    if(Number.isFinite(patch[k])&&patch[k]>=0)next[k]=patch[k];
  }
  if(Number.isFinite(patch.jitterMs))next.peakJitterMs=Math.max(next.peakJitterMs||0,patch.jitterMs);
  if(Number.isFinite(patch.rttMs))next.peakRttMs=Math.max(next.peakRttMs||0,patch.rttMs);
  if(Number.isFinite(patch.measuredKbps))next.peakKbps=Math.max(next.peakKbps||0,patch.measuredKbps);
  if(typeof p.codec==='string'&&/^audio\/[a-z0-9-]{1,24}$/i.test(p.codec))next.codec=p.codec;
  if(typeof patch.codec==='string'&&/^audio\/[a-z0-9-]{1,24}$/i.test(patch.codec))next.codec=patch.codec;
  if(typeof p.opusStereo==='boolean')next.opusStereo=p.opusStereo;
  if(typeof patch.opusStereo==='boolean')next.opusStereo=patch.opusStereo;
  return next;
}
export function readAudioTrialRecord(storage,now=Date.now()){
  try{const raw=JSON.parse(storage?.getItem(KEY)||'null');
    if(!raw||raw.version!==1||!Number.isFinite(raw.startedAt)||!Number.isFinite(raw.updatedAt)||now-raw.updatedAt>7*86400000)return null;
    return makeAudioTrialRecord(raw,{},raw.updatedAt);
  }catch{return null;}
}
export function writeAudioTrialRecord(storage,record){try{if(record)storage?.setItem(KEY,JSON.stringify(makeAudioTrialRecord(record,{},record.updatedAt)));else storage?.removeItem(KEY);}catch{}}
export function readMusicSenderStats(track,report){
  const out={};
  if(Number.isFinite(track?.currentBitrate)&&track.currentBitrate>0)out.measuredKbps=Math.round(track.currentBitrate/1000);
  for(const v of report?.values?.()||[]){
    const kind=v.kind||v.mediaType;
    if(v.type!=='outbound-rtp'||(kind&&kind!=='audio'))continue;
    if(Number.isFinite(v.timestamp))out.rtpTimestamp=v.timestamp;
    if(Number.isFinite(v.bytesSent)&&v.bytesSent>=0)out.bytesSent=v.bytesSent;
    if(Number.isFinite(v.packetsSent)&&v.packetsSent>=0)out.packetsSent=v.packetsSent;
    const remote=report.get?.(v.remoteId);
    if(Number.isFinite(remote?.packetsLost)&&remote.packetsLost>=0)out.packetsLost=remote.packetsLost;
    if(Number.isFinite(remote?.roundTripTime)&&remote.roundTripTime>=0)out.rttMs=Math.round(remote.roundTripTime*1000);
    if(Number.isFinite(remote?.jitter)&&remote.jitter>=0)out.jitterMs=Math.round(remote.jitter*10000)/10;
    const codec=report.get?.(v.codecId);
    if(typeof codec?.mimeType==='string'&&/^audio\/[a-z0-9-]{1,24}$/i.test(codec.mimeType))out.codec=codec.mimeType;
    if(Number.isFinite(codec?.clockRate))out.codecClockHz=codec.clockRate;
    if(Number.isFinite(codec?.channels))out.codecChannels=codec.channels;
    const stereo=typeof codec?.sdpFmtpLine==='string'?codec.sdpFmtpLine.match(/(?:^|;)\s*stereo\s*=\s*([01])(?:;|$)/):null;
    if(stereo)out.opusStereo=stereo[1]==='1';
    break;
  }
  return out;
}

 // All deltas are calculated in memory. The local record stores only aggregate
 // scalar values; timestamps, cumulative bytes and RTP IDs are never persisted.
 export function accumulateMusicSenderStats(previous,stats,elapsedMs,active=true){
   const old=previous||{},out={...stats};
   delete out.bytesSent;delete out.rtpTimestamp;
   const elapsed=Math.max(0,elapsedMs);
   const startup=elapsed<=12000;
   const count=(old.samples||0)+1;
   out.samples=count;
   const hasPackets=Number.isFinite(stats.packetsSent)&&stats.packetsSent>0;
   if(!Number.isFinite(old.firstRtpMs)&&hasPackets)out.firstRtpMs=elapsed;
   else if(Number.isFinite(old.firstRtpMs))out.firstRtpMs=old.firstRtpMs;
   const last=old.last||{};
   const interval=stats.rtpTimestamp-last.rtpTimestamp;
   // Counter reset/new publication is not a packet loss or stall.
   const continuous=Number.isFinite(interval)&&interval>0&&Number.isFinite(stats.bytesSent)&&Number.isFinite(last.bytesSent)&&stats.bytesSent>=last.bytesSent&&stats.packetsSent>=last.packetsSent;
   if(continuous){
     out.measuredKbps=Math.round((stats.bytesSent-last.bytesSent)*8/interval);
     out.stallIntervals=(old.stallIntervals||0)+(active&&interval>=500&&stats.packetsSent===last.packetsSent?1:0);
   }else if(Number.isFinite(old.stallIntervals))out.stallIntervals=old.stallIntervals;
   if(startup){
     out.startupSamples=(old.startupSamples||0)+1;
     if(continuous&&active)out.startupMinKbps=Number.isFinite(old.startupMinKbps)?Math.min(old.startupMinKbps,out.measuredKbps):out.measuredKbps;
     if(Number.isFinite(stats.jitterMs))out.startupPeakJitterMs=Math.max(old.startupPeakJitterMs||0,stats.jitterMs);
     if(continuous&&Number.isFinite(stats.packetsLost)&&Number.isFinite(last.packetsLost)&&stats.packetsLost>=last.packetsLost)
       out.startupPacketsLost=(old.startupPacketsLost||0)+stats.packetsLost-last.packetsLost;
   }
   const state={...old,...out,last:stats};
   return {state,patch:out};
 }
 export function classifyMusicDeviceFailure(kind,failure){
    return {issueSource:['audioinput','videoinput','audiooutput'].includes(kind)?kind:'media-unknown',...(mediaFailures.includes(failure)?{mediaFailure:failure}:{}),...(kind==='audioinput'?{state:'capture-error',reason:'capture-error'}:{})};
 }
