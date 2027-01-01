// One anonymous diagnostic record, stored locally only on the owner's test device.
// Never store raw device labels, track IDs, audio, IP addresses, or room/account IDs.
const KEY='rivyza-private-audio-test-v1';
const states=['requested','verified','partial','unverified','rejected','returned-normal','capture-error','not-started'];
const captureStates=['pending','verified','partial','unverified','rejected'];
const reasons=['processor','echoCancellation','noiseSuppression','autoGainControl','reconnect','disconnect','not-authorized','manual','capture-error','not-started'];
const fields=['sampleRate','channelCount','echoCancellation','noiseSuppression','autoGainControl'];
function settings(value={}){return Object.fromEntries(fields.filter(k=>typeof value?.[k]==='boolean'||Number.isFinite(value?.[k])||(k==='echoCancellation'&&['all','remote-only'].includes(value?.[k]))).map(k=>[k,value[k]]));}
export function makeAudioTrialRecord(previous,patch={},now=Date.now()){
  const p=previous||{},next={version:1,startedAt:Number.isFinite(p.startedAt)?p.startedAt:now,updatedAt:now,state:states.includes(p.state)?p.state:'requested',requestedKbps:256};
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
  for(const k of ['measuredKbps','peakKbps','packetsSent','packetsLost','jitterMs','codecClockHz','codecChannels']){
    if(Number.isFinite(p[k])&&p[k]>=0)next[k]=p[k];
    if(Number.isFinite(patch[k])&&patch[k]>=0)next[k]=patch[k];
  }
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
    if(Number.isFinite(v.packetsSent)&&v.packetsSent>=0)out.packetsSent=v.packetsSent;
    const remote=report.get?.(v.remoteId);
    if(Number.isFinite(remote?.packetsLost)&&remote.packetsLost>=0)out.packetsLost=remote.packetsLost;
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
