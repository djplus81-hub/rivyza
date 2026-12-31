import { createHash } from "node:crypto";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 20;
const MARKER_LIMIT = 100;
export function isUuid(value) { return typeof value === 'string' && UUID.test(value); }
export function readOffset(value) {
  if (value == null) return 0;
  if (!/^\d{1,5}$/.test(value)) throw Object.assign(new Error('Paginación inválida'), {status:400});
  const n = Number(value);
  if (n > 10000) throw Object.assign(new Error('Paginación inválida'), {status:400});
  return n;
}
function fail(error) { if (error) throw new Error('No se pudieron consultar los datos de Studio'); }
function seconds(room) {
  const start = Date.parse(room.created_at), end = Date.parse(room.ended_at);
  return Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, Math.floor((end-start)/1000)) : null;
}
function byProfile(id, profiles) {
  const p = profiles.get(id);
  if (!p) return null;
  return { displayName: p.display_name || p.username || null, avatar: p.avatar_url || null };
}
export async function listHistory(db, uid, offset = 0) {
  if (!isUuid(uid)) throw Object.assign(new Error('No autorizado'), {status:401});
  const {data,error} = await db.from('rivyza_live_rooms')
    .select('id,host_id,title,status,created_at,ended_at')
    .eq('host_id',uid).eq('status','ended')
    .order('created_at',{ascending:false}).order('id',{ascending:false})
    .range(offset,offset+PAGE_SIZE);
  fail(error);
  const owned=(data||[]).filter(row=>row.host_id===uid && row.status==='ended');
  return {
    rooms: owned.slice(0,PAGE_SIZE).map(row=>({
      id:row.id,title:row.title || 'LIVE',startedAt:row.created_at,endedAt:row.ended_at,duration:seconds(row)
    })),
    nextOffset: owned.length>PAGE_SIZE ? offset+PAGE_SIZE : null
  };
}
export async function loadDetails(db, uid, roomId, markerOffset=0) {
  if (!isUuid(uid)) throw Object.assign(new Error('No autorizado'), {status:401});
  if (!isUuid(roomId)) throw Object.assign(new Error('LIVE inválido'), {status:400});
  // Authorize BEFORE fetching private detail and scope reads by owner-controlled room.
  // Return same response for nonexistent and non-owned rooms.
  const {data:room,error:roomError}=await db.from('rivyza_live_rooms')
    .select('id,host_id,title,status,created_at,ended_at')
    .eq('id',roomId).eq('host_id',uid).eq('status','ended').maybeSingle();
  fail(roomError);
  if (!room || room.host_id!==uid || room.status!=='ended') throw Object.assign(new Error('LIVE no disponible'), {status:404});
  const [totals, top, donors, giftCount, markers] = await Promise.all([
    db.from('rivyza_live_like_totals').select('likes_count').eq('room_id',roomId).maybeSingle(),
    db.from('rivyza_live_like_users').select('user_id,likes_count').eq('room_id',roomId).order('likes_count',{ascending:false}).limit(10),
    db.rpc('rivyza_live_gift_senders',{p_room:roomId,p_recipient:uid}),
    db.from('rivyza_live_test_gifts').select('event_id',{count:'exact',head:true}).eq('room_id',roomId).eq('recipient_id',uid),
    db.from('rivyza_live_test_gifts').select('event_id,recipient_id,coins,sent_at').eq('room_id',roomId)
      .gte('coins',1000).order('sent_at',{ascending:false}).order('event_id').order('recipient_id')
      .range(markerOffset, markerOffset+MARKER_LIMIT)
  ]);
  // Mark unavailable details as unavailable rather than presenting false zeros.
  const rawMarkers=markers.error?[]:(markers.data||[]);
  const rows=rawMarkers.slice(0,MARKER_LIMIT);
  const profileIds=[...new Set([
    ...(top.error?[]:(top.data||[])).map(p=>p.user_id),
    ...rows.flatMap(r=>[r.recipient_id,String(r.event_id||'').split(':')[0]])
  ].filter(isUuid))];
  const profileMap=new Map();
  if(profileIds.length){
    const {data,error}=await db.from('profiles').select('id,display_name,username,avatar_url').in('id',profileIds);
    if(!error)for(const p of data||[])profileMap.set(p.id,p);
  }
  const candidates=markers.error?null:rows.filter(r=>Number(r.coins)>=1000).map(r=>({
    key:createHash("sha256").update(`${r.event_id}:${r.recipient_id}`).digest("hex").slice(0,24),
    sentAt:r.sent_at, offsetSeconds:Math.max(0,Math.floor((Date.parse(r.sent_at)-Date.parse(room.created_at))/1000)),
    testPoints:Number(r.coins), sender:byProfile(String(r.event_id||'').split(':')[0],profileMap),
    recipient:byProfile(r.recipient_id,profileMap),
    // This is a historical event, not a recorded clip. No media, consent or recording inferred.
    mediaStatus:'not_recorded'
  }));
  return {
    id:room.id,title:room.title||'LIVE',startedAt:room.created_at,endedAt:room.ended_at,duration:seconds(room),
    likes:totals.error?null:Number(totals.data?.likes_count||0),
    giftCount:giftCount.error?null:giftCount.count,
    topTap:top.error?null:(top.data||[]).map(p=>({...byProfile(p.user_id,profileMap),count:Number(p.likes_count||0)})),
    topGifts:donors.error?null:(Array.isArray(donors.data)?donors.data:[]).slice(0,10).map(p=>({
      displayName:p.display_name||p.username||p.name||null,avatar:p.avatar_url||p.avatar||null,count:Number(p.coins||0)
    })),
    candidates, nextMarkerOffset:rawMarkers.length>MARKER_LIMIT?markerOffset+MARKER_LIMIT:null,
    recordingEnabled:false
  };
}
