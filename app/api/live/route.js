import {validateRequiredLiveCategory,canResumeRequiredLiveCategory} from '../../liveLaunchIntent.mjs';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { AccessToken, RoomServiceClient, IngressClient } from 'livekit-server-sdk';
import { cleanupAbsentHosts } from './cleanup-hosts';
import { extendedGiftAction } from '../../extendedLiveGifts.mjs';
import {validLiveCategory,rankActiveLives,visibleLiveHosts} from '../../liveDiscoveryRanking.mjs';
import {canAuthorizeMusicPilot} from '../../directAudioPilot.mjs';
import {CAPTAIN_GUEST_WARX,isCaptainGuestWarx,validateCaptainGuestInvite,validateWarxGuestRoster,warxRosterRooms,warxScoringTeams,deriveWarxBoostPlan,activateWarxBoost,battleGiftPoints} from '../../warxRoster.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

async function authenticate(req) {
  const bearer = req.headers.get('authorization') || '';
  if (!bearer.startsWith('Bearer ')) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error('Supabase no está configurado');
  const client = createClient(url, anon, {
    global: { headers: { Authorization: bearer } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getUser(bearer.slice(7));
  if (error || !data.user) return null;
  return { user: data.user, client };
}

function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en Vercel');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function isModerator(db, hostId, uid) {
  const { data, error } = await db.from('rivyza_live_permanent_moderators').select('user_id').eq('host_id', hostId).eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return Boolean(data);
}
function roomService() {
  const url = process.env.LIVEKIT_URL;
  if (!url || !process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) throw new Error('LiveKit no está configurado');
  return new RoomServiceClient(url.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:'), process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET);
}
async function liveParticipant(roomId, guestId) {
  return (await roomService().listParticipants(`rivyza-${roomId}`)).find(p => p.identity === guestId);
}
function cameraCapacity(slots) { return slots === 5 ? 4 : slots === 3 ? 7 : slots; }
function effectivePositions(metadata, members, hostId, slots) {
  slots = cameraCapacity(slots);
  const ids = [...new Set([hostId,...members.filter(p=>p.permission?.canPublish).map(p=>p.identity)])].sort((a,b)=>a===hostId?-1:b===hostId?1:a.localeCompare(b));
  const result={}, used=new Set();
  for(const [id,n] of Object.entries(metadata.rivyzaLayout?.positions||{})){if(Number.isInteger(n)&&n>=0&&n<slots&&!used.has(n)){result[id]=n;used.add(n);}}
  for(const id of ids){if(result[id]!==undefined)continue;const n=metadata.rivyzaLayout?.positions?.[id] ?? (id===hostId?0:undefined);if(Number.isInteger(n)&&n>=0&&n<slots&&!used.has(n)){result[id]=n;used.add(n);}}
  for(const id of ids){if(result[id]!==undefined)continue;const n=Array.from({length:slots},(_,i)=>i).find(i=>!used.has(i));if(n!==undefined){result[id]=n;used.add(n);}}
  return result;
}

async function getRoom(db, id) {
  const { data, error } = await db.from('rivyza_live_rooms')
    .select('id,host_id,title,status,created_at').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function GET(req) {
  try {
    if (process.env.RIVYZA_LIVE_BETA_ENABLED !== 'true') return json({ error: 'LIVE aún está en preparación' }, 503);
    const auth = await authenticate(req);
    if (!auth) return json({ error: 'Inicia sesión' }, 401);
    const db = adminClient();
    const params = new URL(req.url).searchParams;
    if (params.get('mode') === 'rewards') {
      const {data:room,error:re}=await db.from('rivyza_live_rooms').select('id,host_id,status,created_at,ended_at').eq('id',params.get('room')).maybeSingle();
      if(re)throw re;
      if(!room||room.host_id!==auth.user.id)return json({error:'No autorizado'},403);
      if(room.status!=='ended')return json({error:'LIVE active'},409);
      const [likes,gifts,totals,events]=await Promise.all([
        db.from('rivyza_live_like_users').select('user_id,likes_count').eq('room_id',room.id).order('likes_count',{ascending:false}).limit(100),
        db.rpc('rivyza_live_gift_senders',{p_room:room.id,p_recipient:room.host_id}),
        db.from('rivyza_live_like_totals').select('likes_count').eq('room_id',room.id).maybeSingle(),
        db.from('rivyza_live_test_gifts').select('event_id,coins').eq('room_id',room.id).eq('recipient_id',room.host_id).limit(1000)
      ]);
      const ids=(likes.data||[]).map(x=>x.user_id);
      const profiles=ids.length?await db.from('profiles').select('id,display_name,username,avatar_url').in('id',ids):{data:[]};
      const byId=new Map((profiles.data||[]).map(x=>[x.id,x]));
      return json({duration:Math.max(0,Math.floor((Date.parse(room.ended_at)-Date.parse(room.created_at))/1000)),likes:totals.error?null:Number(totals.data?.likes_count||0),top:likes.error?null:(likes.data||[]).map(x=>({...x,...byId.get(x.user_id)})),gifts:gifts.error?null:gifts.data||[],giftCount:events.error?null:events.data.length,earnings:0});
    }
    if (params.get('mode') === 'gift_senders') {
      const room=await getRoom(db,params.get('room'));
      const recipient=params.get('recipient');
      if(!room||room.status!=='live')return json({error:'El LIVE ya terminó'},404);
      if(!recipient||!(/^[a-f0-9-]{36}$/i).test(recipient))return json({error:'Destinatario inválido'},400);
      const {data:blocked,error:be}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',auth.user.id).maybeSingle();
      if(be)throw be;if(blocked)return json({error:'No autorizado'},403);
      const members=await roomService().listParticipants(`rivyza-${room.id}`);
      if(!members.some(p=>p.identity===auth.user.id))return json({error:'No autorizado'},403);
      const {data,error}=await db.rpc('rivyza_live_gift_senders',{p_room:room.id,p_recipient:recipient});
      if(error)throw error;
      return json({senders:data||[]});
    }
    if (params.get('mode') === 'gift_totals') {
      const room=await getRoom(db,params.get('room'));
      if(!room||room.status!=='live')return json({error:'El LIVE ya terminó'},404);
      const {data:blocked,error:be}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',auth.user.id).maybeSingle();
      if(be)throw be;if(blocked)return json({error:'No autorizado'},403);
      const {data,error}=await db.rpc('rivyza_live_test_gift_totals',{p_room:room.id});
      if(error)throw error;
      return json({totals:Object.fromEntries((data||[]).map(x=>[x.recipient_id,Number(x.coins)]))});
    }
    if (params.get('mode') === 'layout') {
      const room = await getRoom(db, params.get('room'));
      if (!room || room.status !== 'live') return json({error:'El LIVE ya terminó'},404);
      const {data:blocked,error} = await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',auth.user.id).maybeSingle();
      if(error) throw error;
      if(blocked) return json({error:'No autorizado'},403);
      const [info] = await roomService().listRooms([`rivyza-${room.id}`]);
      if(!info) return json({error:'Sala no disponible'},409);
      const metadata = JSON.parse(info.metadata || '{}');
      const saved = metadata.rivyzaLayout || {slots:10,positions:{}};
      const members = await roomService().listParticipants(`rivyza-${room.id}`);
      return json({layout:{...saved,positions:effectivePositions(metadata,members,room.host_id,saved.slots)}});
    }
    if (params.get('mode') === 'likes_top') {
      const room = await getRoom(db, params.get('room'));
      if (!room || room.status !== 'live') return json({error:'El LIVE ya terminó'},404);
      const {data:blocked,error:blockError} = await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',auth.user.id).maybeSingle();
      if (blockError) throw blockError;
      if (blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const {data:leaders,error} = await db.from('rivyza_live_like_users')
        .select('user_id,likes_count').eq('room_id',room.id)
        .order('likes_count',{ascending:false}).order('user_id',{ascending:true}).limit(8);
      if (error) throw error;
      const ids=(leaders||[]).map(p=>p.user_id);
      let profiles=[];
      if (ids.length) {
        const result=await db.from('profiles').select('id,display_name,username,avatar_url').in('id',ids);
        if (result.error) throw result.error;
        profiles=result.data||[];
      }
      const byId=new Map(profiles.map(p=>[p.id,p]));
      return json({top:(leaders||[]).map(p=>({...p,...byId.get(p.user_id)}))});
    }
    if (params.get('mode') === 'likes') {
      const room = await getRoom(db, params.get('room'));
      if (!room || room.status !== 'live') return json({error:'El LIVE ya terminó'},404);
      const {data:blocked,error:blockError} = await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',auth.user.id).maybeSingle();
      if (blockError) throw blockError;
      if (blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const {data,error} = await db.from('rivyza_live_like_totals').select('likes_count').eq('room_id',room.id).maybeSingle();
      if (error) throw error;
      return json({count:Number(data?.likes_count || 0)});
    }
    if (params.get('mode') === 'fan_notice_target') {
      const uid=auth.user.id,id=params.get('notice');
      if(!id||!/^[a-f0-9-]{36}$/i.test(id))return json({error:'LIVE_UNAVAILABLE'},404);
      const {data:notice,error:ne}=await db.from('rivyza_live_start_notices').select('actor_id,live_room_id').eq('id',id).eq('recipient_id',uid).maybeSingle();
      if(ne)throw ne;
      if(!notice)return json({error:'LIVE_UNAVAILABLE'},404);
      const room=await getRoom(db,notice.live_room_id);
      if(!room||room.host_id!==notice.actor_id||room.status!=='live')return json({error:'LIVE_UNAVAILABLE'},404);
      const hostId=room.host_id;
      const [liveBlocked,blockedOut,blockedIn,privatePrefs,following,followers]=await Promise.all([
        db.from('rivyza_live_blocks').select('host_id').eq('host_id',hostId).eq('user_id',uid),
        db.from('rivyza_user_blocks').select('blocked_id').eq('blocker_id',uid).eq('blocked_id',hostId),
        db.from('rivyza_user_blocks').select('blocker_id').eq('blocked_id',uid).eq('blocker_id',hostId),
        db.from('rivyza_account_preferences').select('user_id,is_private').eq('user_id',hostId),
        db.from('follows').select('following_id').eq('follower_id',uid).eq('following_id',hostId),
        db.from('follows').select('follower_id').eq('following_id',uid).eq('follower_id',hostId)
      ]);
      if([liveBlocked,blockedOut,blockedIn,privatePrefs,following,followers].some(r=>r.error))return json({error:'LIVE_UNAVAILABLE'},503);
      if(!visibleLiveHosts([hostId],uid,{liveBlocked:liveBlocked.data||[],blockedOut:blockedOut.data||[],blockedIn:blockedIn.data||[],privatePrefs:privatePrefs.data||[],following:following.data||[],followers:followers.data||[]}).has(hostId))return json({error:'LIVE_UNAVAILABLE'},404);
      return json({roomId:room.id});
    }
    if (params.get('mode') === 'status') {
      await cleanupAbsentHosts(db);
      const room = await getRoom(db, params.get('room'));
      return json({ live: room?.status === 'live' });
    }
    if (params.get('mode') === 'blocked') {
      const room = await getRoom(db, params.get('room'));
      if (!room || (room.host_id !== auth.user.id && !(await isModerator(db,room.host_id,auth.user.id)))) return json({error:'No autorizado'},403);
      const {data: blocked,error} = await db.from('rivyza_live_blocks').select('user_id,created_at,reason,blocked_by').eq('host_id',room.host_id).order('created_at',{ascending:false});
      if(error) throw error;
      const ids=(blocked||[]).map(x=>x.user_id);
      let profiles=[];
      if(ids.length){const r=await db.from('profiles').select('id,display_name,username').in('id',ids);if(r.error) throw r.error;profiles=r.data||[];}
      const byId=new Map(profiles.map(p=>[p.id,p]));
      return json({blocked:(blocked||[]).map(b=>({...b,...byId.get(b.user_id)}))});
    }
    if (params.get('mode') === 'media_requests') {
      const room=await getRoom(db,params.get('room'));const uid=auth.user.id;
      if(!room || room.status!=='live')return json({requests:[]});
      const {data:rows,error}=await db.from('rivyza_live_media_requests').select('id,kind,sender_id,participant_sid').eq('room_id',room.id).eq('guest_id',uid).eq('used',false).gt('expires_at',new Date().toISOString()).order('created_at');
      if(error)throw error;if(!rows?.length)return json({requests:[]});
      const guest=await liveParticipant(room.id,uid);if(!guest?.permission?.canPublish)return json({requests:[]});
      const requests=[];
      for(const row of rows){
        if(row.participant_sid!==guest.sid || (row.sender_id!==room.host_id && !(await isModerator(db,room.host_id,row.sender_id))))continue;
        const {data:profile,error:pe}=await db.from('profiles').select('display_name,username').eq('id',row.sender_id).maybeSingle();if(pe)throw pe;
        requests.push({id:row.id,kind:row.kind,from:profile?.display_name||profile?.username||'RIVYZA'});
      }
      return json({requests});
    }
    if (params.get('mode') === 'incoming_invite') {
      const room = await getRoom(db, params.get('room'));
      if (!room || room.status !== 'live') return json({error:'El LIVE ya terminó'},404);
      const uid = auth.user.id;
      const {data:blocked,error:blockError} = await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if (blockError) throw blockError;
      if (blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const {data:inv,error} = await db.from('rivyza_live_invites').select('id,inviter_id,participant_sid').eq('room_id',room.id).eq('guest_id',uid).eq('used',false).gt('expires_at',new Date().toISOString()).maybeSingle();
      if (error) throw error;
      if (!inv || (inv.inviter_id !== room.host_id && !(await isModerator(db,room.host_id,inv.inviter_id)))) return json({invite:null});
      const guest = await liveParticipant(room.id,uid);
      if (!guest || guest.sid !== inv.participant_sid || guest.permission?.canPublish) return json({invite:null});
      const {data:profile,error:profileError} = await db.from('profiles').select('display_name,username').eq('id',inv.inviter_id).maybeSingle();
      if (profileError) throw profileError;
      return json({invite:{inviteId:inv.id,fromId:inv.inviter_id,from:profile?.display_name || profile?.username || 'RIVYZA'}});
    }
    if (params.get('mode') === 'requests') {
      const room = await getRoom(db, params.get('room'));
      if (!room || room.status !== 'live' || (room.host_id !== auth.user.id && !(await isModerator(db, room.host_id, auth.user.id)))) return json({ error: 'No autorizado' }, 403);
      const { data, error } = await db.from('rivyza_live_camera_requests')
        .select('user_id,status,created_at').eq('room_id', room.id).order('created_at');
      if (error) throw error;
      // Pending requests are valid only while the requester is actually in the LiveKit room.
      // LiveKit is the source of truth for presence; Supabase stores the request decision.
      const pending = (data || []).filter(item => item.status === 'pending');
      if (pending.length) {
        const connected = new Set((await roomService().listParticipants(`rivyza-${room.id}`)).map(p => p.identity));
        const absent = pending.filter(item => !connected.has(item.user_id)).map(item => item.user_id);
        if (absent.length) {
          const { error: cleanupError } = await db.from('rivyza_live_camera_requests')
            .update({ status: 'rejected' }).eq('room_id', room.id).eq('status', 'pending').in('user_id', absent);
          if (cleanupError) throw cleanupError;
        }
        return json({ requests: (data || []).filter(item => item.status !== 'pending' || connected.has(item.user_id)) });
      }
      return json({ requests: data || [] });
    }
    await cleanupAbsentHosts(db);
    // Rank by the authoritative current-session Tap Tap aggregate, not gifts,
    // cached client values, historical totals, or fabricated viewer counts.
    const {data,error}=await db.rpc('rivyza_ranked_active_rooms',{p_viewer:auth.user.id,p_limit:200});
    if(error)throw error;
    const {data:obs,error:oe}=await db.from('rivyza_obs_test_sessions').select('host_id,room_name,orientation').eq('enabled',true);
    if(oe)console.warn('OBS discovery unavailable',oe.code);
    const activeObs=(await Promise.all((obs||[]).map(async s=>{
      const members=await roomService().listParticipants(s.room_name).catch(()=>[]);
      return members.some(p=>p.identity===`obs-${s.host_id}`&&p.tracks?.length)?{id:`obs-${s.host_id}`,host_id:s.host_id,title:'RIVYZA Studio OBS',obs:true,orientation:s.orientation}:null;
    }))).filter(Boolean);
    const combined=[...(data||[]),...activeObs.filter(s=>!(data||[]).some(r=>r.host_id===s.host_id))];
    const candidateIds=[...new Set(combined.map(r=>r.host_id))];
    // Normal rooms are already server-filtered by the RPC. Apply the same
    // privacy policy to OBS sessions before they enter the discovery list.
    let allowed=new Set(candidateIds);
    if(candidateIds.length){
      const uid=auth.user.id;
      const [lb,bo,bi,pp,fo,fi]=await Promise.all([
        db.from('rivyza_live_blocks').select('host_id').eq('user_id',uid).in('host_id',candidateIds),
        db.from('rivyza_user_blocks').select('blocked_id').eq('blocker_id',uid).in('blocked_id',candidateIds),
        db.from('rivyza_user_blocks').select('blocker_id').eq('blocked_id',uid).in('blocker_id',candidateIds),
        db.from('rivyza_account_preferences').select('user_id,is_private').in('user_id',candidateIds),
        db.from('follows').select('following_id').eq('follower_id',uid).in('following_id',candidateIds),
        db.from('follows').select('follower_id').eq('following_id',uid).in('follower_id',candidateIds)
      ]);
      const failed=[lb,bo,bi,pp,fo,fi].find(x=>x.error);if(failed)throw failed.error;
      allowed=visibleLiveHosts(candidateIds,uid,{liveBlocked:lb.data||[],blockedOut:bo.data||[],blockedIn:bi.data||[],privatePrefs:pp.data||[],following:fo.data||[],followers:fi.data||[]});
    }
    const visible=rankActiveLives(combined.filter(r=>allowed.has(r.host_id)));
    const ids = [...new Set(visible.map(r => r.host_id))];
    let profiles = [];
    if (ids.length) {
      const { data: rows, error: profileError } = await db.from('profiles')
        .select('id,display_name,username,avatar_url').in('id', ids);
      if (profileError) throw profileError;
      profiles = rows || [];
    }
    const byId = new Map(profiles.map(p => [p.id, p]));
    return json({ rooms: visible.map(r => ({
      ...r,
      host_name: byId.get(r.host_id)?.display_name || byId.get(r.host_id)?.username || 'Usuario RIVYZA',
      host_avatar: byId.get(r.host_id)?.avatar_url || null,
    })) });
  } catch (e) { return json({ error: e.message || 'Error de LIVE' }, 500); }
}

async function getWarxRoom(db,id){const {data,error}=await db.from('rivyza_live_rooms').select('id,host_id').eq('id',id).eq('status','live').maybeSingle();if(error)throw error;return data;}
async function approvedWarxRoster(db,roomId,captain,teamSize,guestIds,otherIds=[]){
  if(!Array.isArray(guestIds)||guestIds.length>2)return false;
  if(!guestIds.length)return validateWarxGuestRoster({captain,teamSize,guestIds,allowedIds:[],otherIds});
  const [approved,members]=await Promise.all([
    db.from('rivyza_live_camera_requests').select('user_id').eq('room_id',roomId).eq('status','approved').in('user_id',guestIds),
    roomService().listParticipants('rivyza-'+roomId)
  ]);
  if(approved.error)throw approved.error;
  const publishing=new Set(members.filter(p=>p.permission?.canPublish).map(p=>p.identity));
  const allowedIds=(approved.data||[]).map(p=>p.user_id).filter(id=>publishing.has(id));
  return validateWarxGuestRoster({captain,teamSize,guestIds,allowedIds,otherIds});
}
async function warxRosterBlocked(db,captains,ids){
  const [live,user]=await Promise.all([
    db.from('rivyza_live_blocks').select('host_id,user_id').in('host_id',captains).in('user_id',ids),
    db.from('rivyza_user_blocks').select('blocker_id,blocked_id').in('blocker_id',ids).in('blocked_id',ids)
  ]);
  if(live.error)throw live.error;if(user.error)throw user.error;
  return Boolean(live.data?.length||user.data?.length);
}
async function publicWarxCaptains(db,captains){
  // Cross-room battle video must not expose a private captain's LIVE to another audience.
  const {data,error}=await db.from('rivyza_account_preferences').select('user_id,is_private').in('user_id',captains);
  if(error)throw error;return !(data||[]).some(p=>p.is_private===true);
}
async function warxRosterNames(db,ids){
  if(!ids.length)return {};
  const {data,error}=await db.from('profiles').select('id,display_name,username').in('id',ids);if(error)throw error;
  return Object.fromEntries((data||[]).map(p=>[p.id,p.display_name||p.username||'Host']));
}
export async function POST(req) {
  try {
    if (process.env.RIVYZA_LIVE_BETA_ENABLED !== 'true') return json({ error: 'LIVE aún está en preparación' }, 503);
    const auth = await authenticate(req);
    if (!auth) return json({ error: 'Inicia sesión' }, 401);
    const input = await req.json();
    const db = adminClient();
    const uid = auth.user.id;
    if (input.action === 'warx') {
      const own=await getWarxRoom(db,input.roomId);
      if(!own||own.host_id!==uid)return json({error:'Host only'},403);
      const table=()=>db.from('rivyza_warx_battles');
      if(input.command==='invite'){
        const teams=input.teams;
        const guestFormat=input.format===CAPTAIN_GUEST_WARX;
        const invitation=guestFormat?validateCaptainGuestInvite(input,uid):null;
        if(guestFormat&&!invitation)return json({error:'Invalid captain or guest roster'},400);
        if(!guestFormat&&(!Array.isArray(teams)||teams.length!==2||!teams.every(t=>Array.isArray(t)&&[1,2].includes(t.length))||teams[0].length!==teams[1].length))return json({error:'Invalid teams'},400);
        const ids=guestFormat?invitation.captains:teams.flat();
        if(new Set(ids).size!==ids.length||!ids.includes(uid)||!ids.every(id=>typeof id==='string'&&/^[0-9a-f-]{36}$/i.test(id)))return json({error:'Invalid hosts'},400);
        const {data:rooms,error}=await db.from('rivyza_live_rooms').select('id,host_id').eq('status','live').in('host_id',ids);if(error)throw error;
        const roomIds=ids.map(id=>rooms.find(r=>r.host_id===id)?.id);
        if(roomIds.some(id=>!id)||!roomIds.includes(own.id))return json({error:'Host no longer live'},409);
        const captainRooms=Object.fromEntries(ids.map((id,i)=>[id,roomIds[i]]));
        if(guestFormat){
          if(!await publicWarxCaptains(db,ids))return json({error:'WARX requires public LIVE captains'},403);
          if(!await approvedWarxRoster(db,own.id,uid,invitation.teamSize,invitation.guestIds,[ids[1]]))return json({error:'Select approved guests currently in your LIVE'},409);
          if(await warxRosterBlocked(db,ids,teams.flat()))return json({error:'Battle unavailable'},403);
        }else{
          const {data:blocks,error:be}=await db.from('rivyza_live_blocks').select('host_id,user_id').in('host_id',ids).in('user_id',ids);if(be)throw be;if(blocks?.length)return json({error:'Battle unavailable'},403);
        }
        const {data:busy,error:ee}=await table().select('state').overlaps('host_ids',ids).gt('created_at',new Date(Date.now()-360000).toISOString());if(ee)throw ee;
        if(busy.some(r=>r.state.phase==='invite'&&r.state.deadline>Date.now()||r.state.phase==='running'&&r.state.end>Date.now()||['ready','countdown'].includes(r.state.phase)&&r.state.deadline>Date.now()))return json({error:'Host busy'},409);
        const names=await warxRosterNames(db,guestFormat?teams.flat():ids);
        const id=crypto.randomUUID(),state={id,teams,rooms:guestFormat?warxRosterRooms(teams,captainRooms):captainRooms,names,accepted:[uid],phase:'invite',deadline:Date.now()+30000,scores:[0,0]};
        if(guestFormat)Object.assign(state,{format:CAPTAIN_GUEST_WARX,teamSize:invitation.teamSize,captains:ids,boostPlan:deriveWarxBoostPlan(id),boostWindow:null});
        const {error:ie}=await table().insert({id,creator_id:uid,room_ids:roomIds,host_ids:ids,state});if(ie)throw ie;return json({state:guestFormat?{...state,serverNow:Date.now()}:state});
      }
      const {data:rows,error}=await table().select('*').contains('room_ids',[own.id]).order('created_at',{ascending:false}).limit(1);if(error)throw error;
      const b=rows?.[0];if(!b)return json({state:null});
      const old=b.state;let state={...old};const now=Date.now();const guestFormat=isCaptainGuestWarx(old);
      if(!b.host_ids.includes(uid))return json({error:'Host only'},403);
      if(old.phase==='invite'&&now>old.deadline)state.phase='cancelled';
      if(old.phase==='ready'&&now>old.deadline)state.phase='cancelled';
      if(old.phase==='countdown'&&now>=old.startAt){state.phase='running';state.end=old.startAt+300000;}
      if(old.phase==='running'){
        const start=old.end-300000;
        const scores=await Promise.all(warxScoringTeams(old).map(async team=>{
          let total=0;
          for(const host of team){
            let offset=0;
            for(;;){
              const {data:gifts,error:ge}=await db.from('rivyza_live_test_gifts').select('coins,event_id,sent_at').eq('room_id',old.rooms?.[host]||b.room_ids[b.host_ids.indexOf(host)]).eq('recipient_id',host).gte('sent_at',new Date(start).toISOString()).lt('sent_at',new Date(Math.min(now,old.end)).toISOString()).order('event_id').range(offset,offset+499);
              if(ge)throw ge;
              total+=(gifts||[]).reduce((sum,g)=>sum+battleGiftPoints(g.coins,g.sent_at,guestFormat?old.boostWindow:null),0);
              if(!gifts||gifts.length<500)break;
              offset+=500;
            }
          }
          return total;
        }));
        state.scores=scores;
        const rankings=await Promise.all(warxScoringTeams(old).map(async team=>{
          const totals=new Map();
          for(const host of team){
            for(let offset=0;;offset+=500){
              const {data:gifts,error:ge}=await db.from('rivyza_live_test_gifts').select('coins,event_id').eq('room_id',old.rooms[host]).eq('recipient_id',host).gte('sent_at',new Date(start).toISOString()).lt('sent_at',new Date(Math.min(now,old.end)).toISOString()).order('event_id').range(offset,offset+499);if(ge)throw ge;
              for(const g of gifts||[]){const id=g.event_id.split(':')[0];if(/^[0-9a-f-]{36}$/i.test(id))totals.set(id,(totals.get(id)||0)+Number(g.coins||0));}
              if(!gifts||gifts.length<500)break;
            }
          }
          const top=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,3);
          if(!top.length)return [];
          const {data:people,error:pe}=await db.from('profiles').select('id,display_name,username,avatar_url').in('id',top.map(x=>x[0]));if(pe)throw pe;
          return top.map(([id,coins])=>({id,coins,name:people?.find(p=>p.id===id)?.display_name||people?.find(p=>p.id===id)?.username||'Supporter',avatar:people?.find(p=>p.id===id)?.avatar_url||null}));
        }));
        state.supporters=rankings;
        if(now>=old.end)state.phase='done';
      }
      if(input.command==='answer'&&input.id===b.id&&state.phase==='invite'){
        if(input.accept!==true)state.phase='cancelled';
        else {
          if(guestFormat&&!state.accepted.includes(uid)){
            const side=state.captains.indexOf(uid);if(side<0)return json({error:'Captain only'},403);
            const guests=input.guestIds||[],other=state.teams[1-side];
            if(!await approvedWarxRoster(db,own.id,uid,state.teamSize,guests,other))return json({error:'Select approved guests currently in your LIVE'},409);
            const next=state.teams.map((t,i)=>i===side?[uid,...guests]:t);
            if(!await publicWarxCaptains(db,state.captains)||await warxRosterBlocked(db,state.captains,next.flat()))return json({error:'Battle unavailable'},403);
            state.teams=next;state.rooms=warxRosterRooms(next,state.rooms);
            state.names={...state.names,...await warxRosterNames(db,guests)};
          }
          state.accepted=[...new Set([...state.accepted,uid])];if(b.host_ids.every(id=>state.accepted.includes(id))){state.phase='ready';state.ready=[];state.deadline=now+120000;}
        }
      }
      if(input.command==='ready'&&input.id===b.id&&state.phase==='ready'&&b.host_ids.includes(uid)){
        if(guestFormat){
          const side=state.captains.indexOf(uid);
          if(side<0||!await approvedWarxRoster(db,own.id,uid,state.teamSize,state.teams[side].slice(1),state.teams[1-side]))return json({error:'WARX guests must still be in camera'},409);
        }
        state.ready=[...new Set([...(state.ready||[]),uid])];
        if(b.host_ids.every(id=>state.ready.includes(id))){
          if(guestFormat){
            const valid=await Promise.all(state.captains.map((id,i)=>approvedWarxRoster(db,state.rooms[id],id,state.teamSize,state.teams[i].slice(1),state.teams[1-i])));
            if(valid.some(x=>!x)||!await publicWarxCaptains(db,state.captains)||await warxRosterBlocked(db,state.captains,state.teams.flat()))return json({error:'WARX roster changed; restart the invitation'},409);
          }
          state.phase='countdown';state.startAt=now+4000;state.deadline=state.startAt+300000;
          if(guestFormat)state.boostWindow=activateWarxBoost(state.boostPlan,state.startAt);
        }
      }
      if(input.command==='rematch'){
        if(input.id!==b.id||old.phase!=='done'||!b.host_ids.includes(uid))return json({error:'Battle not ready for rematch'},409);
        const {data:live,error:le}=await db.from('rivyza_live_rooms').select('id,host_id').eq('status','live').in('id',b.room_ids);if(le)throw le;
        if(!b.host_ids.every(id=>live?.some(r=>r.host_id===id&&r.id===old.rooms?.[id])))return json({error:'Opponent no longer live'},409);
        const {data:blocks,error:be}=await db.from('rivyza_live_blocks').select('host_id,user_id').in('host_id',b.host_ids).in('user_id',b.host_ids);if(be)throw be;if(blocks?.length)return json({error:'Battle unavailable'},403);
        if(guestFormat){
          const valid=await Promise.all(old.captains.map((id,i)=>approvedWarxRoster(db,old.rooms[id],id,old.teamSize,old.teams[i].slice(1),old.teams[1-i])));
          if(valid.some(x=>!x)||!await publicWarxCaptains(db,old.captains)||await warxRosterBlocked(db,old.captains,old.teams.flat()))return json({error:'WARX roster changed; start a new invitation'},409);
        }
        state={...old,phase:'ready',ready:[],deadline:now+120000,end:null,startAt:null,scores:[0,0],supporters:[[],[]]};
        if(guestFormat){state.boostPlan=deriveWarxBoostPlan(crypto.randomUUID());state.boostWindow=null;}
      }
      if(input.command==='leave'&&input.id===b.id)state.phase='cancelled';
      if(JSON.stringify(state)!==JSON.stringify(old)){
        const {data:updated,error:ue}=await table().update(input.command==='rematch'?{state,created_at:new Date(now).toISOString()}:{state}).eq('id',b.id).eq('state',JSON.stringify(old)).select('state').maybeSingle();if(ue)throw ue;if(!updated)return json({error:'Retry battle action'},409);
      }
      return json({state:state.phase==='cancelled'?null:guestFormat?{...state,serverNow:Date.now()}:state});
    }
    if (input.action === 'start') {
      const category=validLiveCategory(input.category);
      if(!category||!validateRequiredLiveCategory(input.requireCategory,category))return json({error:'Categoría LIVE inválida'},400);
      await cleanupAbsentHosts(db);
      // OBS enabled is a reservation, not proof of an active RTMP signal.
      const {data:obs,error:obsError}=await db.from('rivyza_obs_test_sessions')
        .select('enabled,ingress_id,room_name').eq('host_id',uid).maybeSingle();
      if(obsError) throw obsError;
      if(obs?.enabled){
        if(!obs.ingress_id) return json({error:'OBS está preparando la conexión. Intenta nuevamente.'},409);
        try {
          const endpoint=process.env.LIVEKIT_URL.replace(/^wss:/,'https:').replace(/^ws:/,'http:');
          const ingress=new IngressClient(endpoint,process.env.LIVEKIT_API_KEY,process.env.LIVEKIT_API_SECRET);
          const entries=await ingress.listIngress({ingressId:obs.ingress_id});
          const entry=entries.find(item=>item.ingressId===obs.ingress_id);
          const status=entry?.state?.status;
          // Only confirmed inactive or completed ingress can release the reservation.
          // Buffering, publishing and unknown states must not be treated as stopped.
          if(entry && ![0,4,'ENDPOINT_INACTIVE','ENDPOINT_COMPLETE'].includes(status))
            return json({error:'Termina OBS primero o espera a que se desconecte la señal.'},409);
          const svc=roomService();
          const rooms=await svc.listRooms([obs.room_name]);
          if(rooms.some(r=>r.name===obs.room_name)){
            const members=await svc.listParticipants(obs.room_name);
            if(members.some(p=>p.identity===`obs-${uid}`)) return json({error:'Termina OBS primero o espera a que se desconecte la señal.'},409);
          }
        } catch(e) {
          console.warn('OBS state verification failed',e?.name);
          return json({error:'No se pudo verificar OBS. Intenta nuevamente.'},503);
        }
        const {data:released,error:releaseError}=await db.from('rivyza_obs_test_sessions')
          .update({enabled:false}).eq('host_id',uid).eq('enabled',true)
          .eq('ingress_id',obs.ingress_id).select('host_id').maybeSingle();
        if(releaseError) throw releaseError;
        if(!released) return json({error:'El estado de OBS cambió. Intenta nuevamente.'},409);
      }
      // Todos los usuarios autenticados pueden iniciar su propio LIVE.
      // Las sanciones LIVE deberán validarse aquí cuando se habilite el control disciplinario.
      // Rejoin an existing LIVE instead of violating the one-LIVE-per-host constraint.
      const { data: existing, error: existingError } = await db.from('rivyza_live_rooms')
        .select('id,category').eq('host_id', uid).eq('status', 'live').order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (existingError) throw existingError;
      if (existing) {if(!canResumeRequiredLiveCategory(input.requireCategory,existing.category))return json({error:'DJ_LIVE_ALREADY_NORMAL'},409);return json({ roomId: existing.id, resumed: true });}
      const { data, error } = await db.from('rivyza_live_rooms')
        .insert({ host_id: uid, title: String(input.title || 'RIVYZA LIVE').slice(0, 80), category })
        .select('id').single();
      if (error) throw error;
      return json({ roomId: data.id });
    }
    if (!input.roomId || typeof input.roomId !== 'string') return json({ error: 'Sala inválida' }, 400);
    const room = await getRoom(db, input.roomId);
    if (!room || room.status !== 'live') return json({ error: 'El LIVE ya terminó' }, 404);
    const extended=extendedGiftAction(input.action);
    if(extended||input.action==='test_star'||input.action==='test_heart'||input.action==='test_rose'||input.action==='test_diamond'||input.action==='test_crown'||input.action==='test_rocket'||input.action==='test_fire'||input.action==='test_rainbow'||input.action==='test_trophy'||input.action==='test_planet'||input.action==='test_butterfly'||input.action==='test_earthquake'||input.action==='test_lion'||['test_guitar','test_motorcycle','test_dolphin','test_dragon'].includes(input.action)){
      const giftType=extended?extended.type:['test_guitar','test_motorcycle','test_dolphin','test_dragon'].includes(input.action)?input.action.slice(5):input.action==='test_lion'?'lion':input.action==='test_earthquake'?'earthquake':input.action==='test_butterfly'?'butterfly':input.action==='test_planet'?'planet':input.action==='test_trophy'?'trophy':input.action==='test_rainbow'?'rainbow':input.action==='test_fire'?'fire':input.action==='test_rocket'?'rocket':input.action==='test_crown'?'crown':input.action==='test_diamond'?'diamond':input.action==='test_rose'?'rose':input.action==='test_heart'?'heart':'star';
      const coinValue=extended?extended.coins:giftType==='guitar'?200:giftType==='motorcycle'?250:giftType==='dolphin'?300:giftType==='dragon'?350:giftType==='lion'?150:giftType==='earthquake'?400:giftType==='butterfly'?100:giftType==='planet'?30:giftType==='trophy'?25:giftType==='rainbow'?20:giftType==='fire'?18:giftType==='rocket'?15:giftType==='crown'?10:giftType==='diamond'?7:giftType==='rose'?5:giftType==='heart'?3:1;
      const {data:blocked,error}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if(error)throw error;
      if(blocked)return json({error:'No autorizado'},403);
      const svc=roomService(), name=`rivyza-${room.id}`;
      const members=await svc.listParticipants(name);
      const sender=members.find(p=>p.identity===uid);
      if(!sender)return json({error:'Debes estar dentro del LIVE'},403);
      const targets=[...new Set(Array.isArray(input.targets)?input.targets:[])].filter(id=>id!==uid&&members.some(p=>p.identity===id&&(id===room.host_id||p.permission?.canPublish))).slice(0,14);
      if(!targets.length)return json({error:'Selecciona un destinatario'},400);
      const requestId=typeof input.requestId==='string'&&/^[a-f0-9-]{36}$/i.test(input.requestId)?input.requestId:crypto.randomUUID();
      const event={type:giftType,id:uid+':'+requestId,senderId:uid,sender:sender.name||'Usuario',targets,coinValue};
      const {error:giftError}=await db.from('rivyza_live_test_gifts').upsert(targets.map(id=>({room_id:room.id,event_id:event.id,recipient_id:id,coins:coinValue})),{onConflict:'room_id,event_id,recipient_id',ignoreDuplicates:true});
      if(giftError)throw giftError;
      const {data:totals,error:totalsError}=await db.rpc('rivyza_live_test_gift_totals',{p_room:room.id});
      if(totalsError)throw totalsError;
      event.totals=Object.fromEntries((totals||[]).map(x=>[x.recipient_id,Number(x.coins)]));
      const {data:battleRows,error:battleError}=await db.from('rivyza_warx_battles').select('state,room_ids').contains('room_ids',[room.id]).order('created_at',{ascending:false}).limit(1);if(battleError)throw battleError;
      const battle=battleRows?.[0];const linked=battle&&['running','done'].includes(battle.state?.phase)&&targets.some(id=>battle.state.teams.flat().includes(id));
      const destinations=linked?[...new Set([room.id,...battle.room_ids])]:[room.id];
      await Promise.allSettled(destinations.map(id=>svc.sendData('rivyza-'+id,new TextEncoder().encode(JSON.stringify(id===room.id?event:{...event,totals:undefined})),0,{topic:'rivyza-test-gift-server-v1'})));
      return json({event});
    }
    if(input.action==='laser_crown'){
      const v=input.value;if(![1,30,100].includes(v))return json({error:'Invalid crown'},400);
      const svc=roomService(),name='rivyza-'+room.id;
      const members=await svc.listParticipants(name);
      if(!members.some(p=>p.identity===uid))return json({error:'Debes estar dentro del LIVE'},403);
      const {data:blocked,error:be}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if(be)throw be;if(blocked)return json({error:'No autorizado'},403);
      const {data:profile,error:pe}=await db.from('profiles').select('display_name,username,avatar_url').eq('id',uid).maybeSingle();if(pe)throw pe;
      if(uid===room.host_id)return json({error:'No puedes enviarte regalos a ti mismo'},400);
      const requestId=typeof input.requestId==='string'&&/^[a-f0-9-]{36}$/i.test(input.requestId)?input.requestId:crypto.randomUUID();
      const event={type:'rivyza-laser',id:uid+':'+requestId,v,name:profile?.display_name||profile?.username||'RIVYZA',avatar:profile?.avatar_url||null};
      const {error:giftError}=await db.from('rivyza_live_test_gifts').upsert({room_id:room.id,event_id:event.id,recipient_id:room.host_id,coins:v},{onConflict:'room_id,event_id,recipient_id',ignoreDuplicates:true});
      if(giftError)throw giftError;
      await svc.sendData(name,new TextEncoder().encode(JSON.stringify(event)),0,{topic:'rivyza-laser-crown'});
      return json({ok:true});
    }
    if(input.action==='checkers_command'){
      const svc=roomService(),name='rivyza-'+room.id;
      const members=await svc.listParticipants(name);
      const sender=members.find(p=>p.identity===uid);
      if(!sender||!(uid===room.host_id||sender.permission?.canPublish))return json({error:'Debes estar en cámara'},403);
      const d=input.command||{};
      let command;
      if(d.kind==='claim'&&[0,1,2,3].includes(d.seat))command={kind:'claim',seat:d.seat};
      else if(d.kind==='move'&&((d.from===-1&&[-1,1,2,3,4,5,6].includes(d.to))||[d.from,d.to].every(n=>Number.isInteger(n)&&n>=0&&n<64))&&Number.isInteger(d.rev)&&d.rev>=0)command={kind:'move',from:d.from,to:d.to,rev:d.rev};
      else return json({error:'Invalid command'},400);
      await svc.sendData(name,new TextEncoder().encode(JSON.stringify({...command,gameProtocol:'checkers-v2',serverSender:uid})),0,{topic:'rivyza-checkers-v1',destinationIdentities:[room.host_id]});
      return json({ok:true});
    }
    const isHost = room.host_id === uid;
    const moderator = !isHost && await isModerator(db, room.host_id, uid);
    const canModerate = isHost || moderator;
    if (input.action === 'media_request_create') {
      if(!canModerate)return json({error:'No autorizado'},403);
      if(!input.guestId || input.guestId===uid || input.guestId===room.host_id || !['mic','camera'].includes(input.kind))return json({error:'Solicitud inválida'},400);
      const members=await roomService().listParticipants(`rivyza-${room.id}`);
      const guest=members.find(p=>p.identity===input.guestId);
      if(!members.some(p=>p.identity===uid) || !guest?.permission?.canPublish)return json({error:'Participante no disponible'},409);
      const {data:blocked,error:be}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).in('user_id',[uid,input.guestId]);if(be)throw be;if(blocked?.length)return json({error:'No autorizado'},403);
      const {error}=await db.from('rivyza_live_media_requests').upsert({id:crypto.randomUUID(),room_id:room.id,guest_id:input.guestId,sender_id:uid,kind:input.kind,participant_sid:guest.sid,created_at:new Date().toISOString(),expires_at:new Date(Date.now()+60000).toISOString(),used:false},{onConflict:'room_id,guest_id,kind'});
      if(error)throw error;return json({ok:true});
    }
    if(input.action==='media_request_resolve'){
      const {data:row,error}=await db.from('rivyza_live_media_requests').select('*').eq('id',input.requestId).eq('room_id',room.id).eq('guest_id',uid).eq('used',false).gt('expires_at',new Date().toISOString()).maybeSingle();if(error)throw error;if(!row)return json({error:'Solicitud vencida'},409);
      if(input.accept){const guest=await liveParticipant(room.id,uid);if(!guest?.permission?.canPublish || guest.sid!==row.participant_sid || (row.sender_id!==room.host_id && !(await isModerator(db,room.host_id,row.sender_id))))return json({error:'Solicitud no disponible'},409);}
      const {data:claimed,error:ce}=await db.from('rivyza_live_media_requests').update({used:true}).eq('id',row.id).eq('used',false).select('id').maybeSingle();if(ce)throw ce;if(!claimed)return json({error:'Solicitud utilizada'},409);return json({ok:true});
    }
    if (input.action === 'like') {
      const {data:blocked,error:blockError} = await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if (blockError) throw blockError;
      if (blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const amount = Number(input.amount);
      if (!Number.isInteger(amount) || amount < 1 || amount > 30) return json({error:'Cantidad de likes inválida'},400);
      if (typeof input.requestId !== 'string' || !/^[0-9a-f-]{36}$/i.test(input.requestId)) return json({error:'Solicitud inválida'},400);
      const {data,error} = await db.rpc('rivyza_live_add_likes',{
        p_room:room.id,p_user:uid,p_request:input.requestId,p_amount:amount
      });
      if (error) throw error;
      return json({count:Number(data || 0)});
    }
    if (input.action === 'background') {
      if (!isHost) return json({error:'No autorizado'},403);
      if (!['neon','original','hearts','stars','butterflies','petals','black','blue','purple'].includes(input.background)) return json({error:'Fondo inválido'},400);
      const svc=roomService();const [info]=await svc.listRooms([`rivyza-${room.id}`]);
      let metadata={};try{metadata=JSON.parse(info?.metadata||'{}')}catch{}
      const layout={...(metadata.rivyzaLayout||{slots:10,positions:{}}),background:input.background};
      await svc.updateRoomMetadata(`rivyza-${room.id}`,JSON.stringify({...metadata,rivyzaLayout:layout}));return json({ok:true,layout});
    }
    if (input.action === 'layout') {
      if (!canModerate) return json({error:'No autorizado'},403);
      const svc = roomService();
      const [info] = await svc.listRooms([`rivyza-${room.id}`]);
      let metadata = {}; try { metadata = JSON.parse(info?.metadata || '{}'); } catch {}
      const previous = metadata.rivyzaLayout || {slots:10,positions:{}};
      const slots = input.slots;
      const positions = input.positions;
      if (!Number.isInteger(slots) || slots < 1 || slots > 14 || !positions || typeof positions !== 'object' || Array.isArray(positions)) return json({error:'Distribución inválida'},400);
      const members = await svc.listParticipants(`rivyza-${room.id}`);
      const ids = new Set(members.filter(p=>p.identity===room.host_id || p.permission?.canPublish).map(p=>p.identity));
      if(slots===5 && new Set([...ids,room.host_id]).size>4) return json({error:'Gaming Room: máximo cuatro participantes en cámara. Baja a los invitados adicionales primero.'},409);
      // Include host even during a brief connection gap.
      ids.add(room.host_id);
      const clean = Object.fromEntries(Object.entries(positions).filter(([id])=>ids.has(id)||Object.hasOwn(previous.positions||{},id)));
      if (Object.values(clean).some(n=>!Number.isInteger(n)||n<0||n>=cameraCapacity(slots)) || new Set(Object.values(clean)).size !== Object.values(clean).length) return json({error:'Posiciones inválidas'},400);
      if (!isHost && (slots !== previous.slots || (clean[room.host_id] ?? 0) !== (previous.positions[room.host_id] ?? 0))) return json({error:'Solo el dueño puede mover su cámara o cambiar la cantidad'},403);
      const layout={...previous,slots,positions:clean};
      await svc.updateRoomMetadata(`rivyza-${room.id}`, JSON.stringify({...metadata,rivyzaLayout:layout}));
      return json({ok:true,layout});
    }
    if (input.action === 'announce_start') {
      if(room.host_id!==uid)return json({error:'No autorizado'},403);
      // Announce only when the actual host has joined LiveKit. Reconnects
      // are safe; the database claims the room exactly once.
      const participant=await liveParticipant(room.id,uid);
      if(!participant||participant.permission?.canPublish!==true)return json({error:'LIVE_HOST_NOT_READY'},409);
      const {data,error}=await db.rpc('rivyza_announce_live_start',{p_room_id:room.id,p_host_id:uid});
      if(error)throw error;
      return json({ok:true,count:Number(data||0)});
    }
    if (input.action === 'enter') {
      if (!isHost) {
        const {error} = await db.from('rivyza_live_camera_requests').update({status:'rejected'}).eq('room_id',room.id).eq('user_id',uid);
        if(error) throw error;
        const connected = await liveParticipant(room.id,uid);
        if(connected) await roomService().updateParticipant(`rivyza-${room.id}`,uid,undefined,{canPublish:false,canSubscribe:true,canPublishData:true});
      }
      return json({ok:true});
    }
    if (input.action === 'block_guest' || input.action === 'unblock_guest') {
      if(!canModerate) return json({error:'No autorizado'},403);
      if(!input.guestId || input.guestId===room.host_id || (input.action==='block_guest' && input.guestId===uid)) return json({error:'Usuario inválido'},400);
      if(input.action==='block_guest') {
        const {error}=await db.from('rivyza_live_blocks').upsert({host_id:room.host_id,user_id:input.guestId,blocked_by:uid,reason:String(input.reason||'Bloqueo del LIVE').slice(0,300)},{onConflict:'host_id,user_id'});
        if(error) throw error;
        const {error:requestError}=await db.from('rivyza_live_camera_requests').update({status:'rejected'}).eq('room_id',room.id).eq('user_id',input.guestId);
        if(requestError) throw requestError;
        const guest=await liveParticipant(room.id,input.guestId);
        if(guest) await roomService().removeParticipant(`rivyza-${room.id}`,input.guestId);
      } else {
        const {error}=await db.from('rivyza_live_blocks').delete().eq('host_id',room.host_id).eq('user_id',input.guestId);
        if(error) throw error;
      }
      return json({ok:true});
    }
    if (input.action === 'moderator_add'  || input.action === 'moderator_remove') {
      if (!isHost) return json({ error: 'Solo el anfitrión asigna moderadores' }, 403);
      if (!input.guestId || input.guestId === room.host_id) return json({ error: 'Usuario inválido' }, 400);
      if (input.action === 'moderator_add' ) {
        const { error } = await db.from('rivyza_live_permanent_moderators').upsert({ host_id: room.host_id, user_id: input.guestId, assigned_by: uid }, { onConflict: 'host_id,user_id' });
        if (error) throw error;
      } else {
        const { error } = await db.from('rivyza_live_permanent_moderators').delete().eq('host_id', room.host_id).eq('user_id', input.guestId);
        if (error) throw error;
      }
      return json({ ok: true });
    }
    if (['mute_all_guests','lower_all_guests'].includes(input.action)) {
      if (room.host_id !== uid) return json({error:'No autorizado'},403);
      const svc=roomService(), name=`rivyza-${room.id}`;
      const guests=(await svc.listParticipants(name)).filter(p=>p.identity!==room.host_id && p.identity!==uid && p.permission?.canPublish);
      const results=await Promise.allSettled(guests.map(async guest=>{
        if(input.action==='mute_all_guests'){
          await Promise.all((guest.tracks||[]).filter(t=>t.type===0 && !t.muted).map(t=>svc.mutePublishedTrack(name,guest.identity,t.sid,true)));
        }else{
          const {error}=await db.from('rivyza_live_camera_requests').update({status:'rejected'}).eq('room_id',room.id).eq('user_id',guest.identity);
          if(error) throw error;
          await svc.updateParticipant(name,guest.identity,undefined,{canPublish:false,canSubscribe:true,canPublishData:true});
        }
      }));
      return json({ok:true, affected:results.filter(r=>r.status==='fulfilled').length, failed:results.filter(r=>r.status==='rejected').length});
    }
    if (['mute_guest', 'camera_off_guest', 'lower_guest', 'kick_guest'].includes(input.action)) {
      if (!canModerate) return json({ error: 'No tienes permisos de moderación' }, 403);
      if (!input.guestId || input.guestId === room.host_id || input.guestId === uid) return json({ error: 'No puedes administrar esa cámara' }, 403);
      if(input.action === 'kick_guest' && !String(input.reason || '').trim()) return json({error:'Selecciona un motivo'},400);
      const guest = await liveParticipant(room.id, input.guestId);
      if (input.action === 'mute_guest' || input.action === 'camera_off_guest') {
        if (!guest) return json({ error: 'Participante desconectado' }, 404);
        const kind = input.action === 'mute_guest' ? 0 : 1;
        const track = guest.tracks?.find(t => t.type === kind && !t.muted);
        if (!track) return json({ error: 'Ese dispositivo ya está apagado' }, 409);
        await roomService().mutePublishedTrack(`rivyza-${room.id}`, input.guestId, track.sid, true);
      } else {
        const { error } = await db.from('rivyza_live_camera_requests').update({ status: 'rejected' }).eq('room_id', room.id).eq('user_id', input.guestId);
        if (error) throw error;
        if (guest) {
          if (input.action === 'lower_guest') await roomService().updateParticipant(`rivyza-${room.id}`, input.guestId, undefined, {canPublish:false,canSubscribe:true,canPublishData:true});
          else await roomService().removeParticipant(`rivyza-${room.id}`, input.guestId);
        }
        if (input.action === 'kick_guest') {
          const reason = String(input.reason || '').trim();
          if (!reason) return json({ error: 'Selecciona un motivo' }, 400);
          const { error: reportError } = await db.from('rivyza_live_expulsion_reports').insert({room_id:room.id,host_id:room.host_id,reported_user_id:input.guestId,reported_by:uid,reason,details:String(input.details || '').slice(0,1000)});
          if (reportError) throw reportError;
        }
      }
      return json({ ok:true });
    }
    if (input.action === 'stop') {
      if (room.host_id !== uid) return json({ error: 'No autorizado' }, 403);
      const { error } = await db.from('rivyza_live_rooms').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', room.id);
      if (error) throw error;
      try { await roomService().deleteRoom(`rivyza-${room.id}`); }
      catch (e) { console.error('Could not delete ended LiveKit room', room.id, e); }
      return json({ ok: true });
    }
    if (input.action === 'moderator_join') {
      if (!moderator || isHost) return json({error:'No autorizado'},403);
      const {data:blocked,error:blockError}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if(blockError) throw blockError;
      if(blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const svc=roomService();
      const members=await svc.listParticipants(`rivyza-${room.id}`);
      const guest=members.find(p=>p.identity===uid);
      if(!guest) return json({error:'Participante desconectado'},409);
      if(guest.permission?.canPublish) return json({ok:true});
      const [info]=await svc.listRooms([`rivyza-${room.id}`]);
      let metadata={};try{metadata=JSON.parse(info?.metadata||'{}');}catch{}
      const occupied=new Set(members.filter(p=>p.permission?.canPublish).map(p=>p.identity));occupied.add(room.host_id);
      if(occupied.size >= cameraCapacity(metadata.rivyzaLayout?.slots||10)) return json({error:'No hay cámaras disponibles'},409);
      const {error:requestError}=await db.from('rivyza_live_camera_requests').upsert({room_id:room.id,user_id:uid,status:'pending'},{onConflict:'room_id,user_id'});
      if(requestError) throw requestError;
      const {error}=await db.rpc('rivyza_live_approve_camera_server',{p_room:room.id,p_guest:uid});
      if(error) {await db.from('rivyza_live_camera_requests').update({status:'rejected'}).eq('room_id',room.id).eq('user_id',uid).eq('status','pending');throw error;}
      return json({ok:true});
    }
    if (['invite_create','invite_accept','invite_decline'].includes(input.action)) {
      const target = input.action === 'invite_create' ? input.guestId : uid;
      if (!target || target === room.host_id) return json({error:'Usuario inválido'},400);
      const {data:blocked,error:blockError}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',target).maybeSingle();
      if(blockError) throw blockError;
      if(blocked) return json({error:'No tienes acceso a este LIVE'},403);
      if(input.action==='invite_create') {
        if(!canModerate || target===uid) return json({error:'No autorizado'},403);
        const guest=await liveParticipant(room.id,target);
        if(!guest || guest.permission?.canPublish) return json({error:'Espectador no disponible'},409);
        const slot = input.slot ?? null;
        if(slot!==null){const svc=roomService();const [info]=await svc.listRooms([`rivyza-${room.id}`]);let meta={};try{meta=JSON.parse(info?.metadata||'{}')}catch{}const count=cameraCapacity(meta.rivyzaLayout?.slots||10);const members=await svc.listParticipants(`rivyza-${room.id}`);if(!Number.isInteger(slot)||slot<0||slot>=count||Object.values(effectivePositions(meta,members,room.host_id,count)).includes(slot))return json({error:'Cámara no disponible'},409);}
        const {data,error}=await db.from('rivyza_live_invites').upsert({room_id:room.id,guest_id:target,inviter_id:uid,participant_sid:guest.sid,slot_index:slot,id:crypto.randomUUID(),expires_at:new Date(Date.now()+120000).toISOString(),used:false},{onConflict:'room_id,guest_id'}).select('id').single();
        if(error) throw error;
        return json({inviteId:data.id});
      }
      const {data:inv,error:invError}=await db.from('rivyza_live_invites').select('*').eq('id',input.inviteId).eq('room_id',room.id).eq('guest_id',uid).eq('used',false).gt('expires_at',new Date().toISOString()).maybeSingle();
      if(invError) throw invError;
      if(!inv) return json({error:'Invitación vencida o utilizada'},409);
      if(input.action==='invite_accept') {
        if(inv.inviter_id!==room.host_id && !(await isModerator(db,room.host_id,inv.inviter_id))) return json({error:'Invitación no autorizada'},403);
        const guest=await liveParticipant(room.id,uid);
        if(!guest || guest.sid!==inv.participant_sid || guest.permission?.canPublish) return json({error:'Invitación ya no disponible'},409);
        const svc=roomService();
        const [info]=await svc.listRooms([`rivyza-${room.id}`]);
        let metadata={};try{metadata=JSON.parse(info?.metadata||'{}');}catch{}
        const slots=cameraCapacity(metadata.rivyzaLayout?.slots||10);
        const members=await svc.listParticipants(`rivyza-${room.id}`);
        const occupied=new Set(members.filter(p=>p.permission?.canPublish).map(p=>p.identity));occupied.add(room.host_id);
        if(occupied.size>=slots) return json({error:'No hay cámaras disponibles'},409);
        if(inv.slot_index!=null && (inv.slot_index>=slots || Object.values(effectivePositions(metadata,members,room.host_id,slots)).includes(inv.slot_index))) return json({error:'La cámara seleccionada ya no está disponible'},409);
      }
      const {data:claimed,error:claimError}=await db.from('rivyza_live_invites').update({used:true}).eq('id',inv.id).eq('used',false).select('id').maybeSingle();
      if(claimError) throw claimError;
      if(!claimed) return json({error:'Invitación utilizada'},409);
      if(input.action==='invite_decline') return json({ok:true});
      const {error:requestError}=await db.from('rivyza_live_camera_requests').upsert({room_id:room.id,user_id:uid,status:'pending'},{onConflict:'room_id,user_id'});
      if(requestError) throw requestError;
      const {error}=await db.rpc('rivyza_live_approve_camera_server',{p_room:room.id,p_guest:uid});
      if(error) {
        await db.from('rivyza_live_camera_requests').update({status:'rejected'}).eq('room_id',room.id).eq('user_id',uid).eq('status','pending');
        throw error;
      }
      if(inv.slot_index!=null){
        const svc=roomService();const [info]=await svc.listRooms([`rivyza-${room.id}`]);let meta={};try{meta=JSON.parse(info?.metadata||'{}')}catch{}
        const layoutSlots=meta.rivyzaLayout?.slots||10;const slots=cameraCapacity(layoutSlots);const members=await svc.listParticipants(`rivyza-${room.id}`);const positions=effectivePositions(meta,members.filter(p=>p.identity!==uid),room.host_id,slots);
        if(inv.slot_index<slots&&!Object.values(positions).includes(inv.slot_index)){positions[uid]=inv.slot_index;await svc.updateRoomMetadata(`rivyza-${room.id}`,JSON.stringify({...meta,rivyzaLayout:{...meta.rivyzaLayout,slots:layoutSlots,positions}}));}
      }
      return json({ok:true});
    }
    if (input.action === 'request') {
      const {data: blocked,error: blockError}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if(blockError) throw blockError;
      if(blocked) return json({error:'No tienes acceso a este LIVE'},403);
      if (room.host_id === uid) return json({ error: 'Ya eres el anfitrión' }, 400);
      const { error } = await db.from('rivyza_live_camera_requests')
        .upsert({ room_id: room.id, user_id: uid, status: 'pending' }, { onConflict: 'room_id,user_id' });
      if (error) throw error;
      return json({ ok: true });
    }
    if (input.action === 'cancel_request') {
      // A viewer leaving the room withdraws their own pending request.
      const { error } = await db.from('rivyza_live_camera_requests')
        .update({ status: 'rejected' }).eq('room_id', room.id).eq('user_id', uid).eq('status', 'pending');
      if (error) throw error;
      return json({ ok: true });
    }
    if (input.action === 'leave_camera') {
      if (room.host_id === uid) return json({ error: 'El anfitrión no puede bajar de cámara' }, 403);
      const { error } = await db.from('rivyza_live_camera_requests')
        .update({ status: 'rejected' }).eq('room_id', room.id).eq('user_id', uid);
      if (error) throw error;
      const connected=await liveParticipant(room.id,uid);
      if(connected?.permission?.canPublish) await roomService().updateParticipant(`rivyza-${room.id}`,uid,undefined,{canPublish:false,canSubscribe:true,canPublishData:true});
      return json({ ok: true });
    }
    if (input.action === 'reject') {
      if (!canModerate) return json({ error: 'No autorizado' }, 403);
      const { error } = await db.from('rivyza_live_camera_requests').update({ status: 'rejected' })
        .eq('room_id', room.id).eq('user_id', input.guestId).eq('status', 'pending');
      if (error) throw error;
      return json({ ok: true });
    }
    if (input.action === 'approve') {
      if (!canModerate) return json({ error: 'No autorizado' }, 403);
      if (!input.guestId) return json({ error: 'Usuario inválido' }, 400);
      const connected = await liveParticipant(room.id, input.guestId);
      if (!connected) return json({ error: 'La persona ya no está en el LIVE' }, 409);
      const {data:pending,error:pendingError} = await db.from('rivyza_live_camera_requests').select('status').eq('room_id',room.id).eq('user_id',input.guestId).maybeSingle();
      if(pendingError) throw pendingError;
      if(pending?.status !== 'pending') return json({error:'La solicitud ya no está pendiente'},409);
      // Count camera permissions and connected approvals awaiting token refresh.
      // A full room must not consume or reject a pending request.
      const svc = roomService();
      const [info] = await svc.listRooms([`rivyza-${room.id}`]);
      let metadata = {}; try { metadata = JSON.parse(info?.metadata || '{}'); } catch {}
      const members = await svc.listParticipants(`rivyza-${room.id}`);
      const memberIds = new Set(members.map(p => p.identity));
      const occupied = new Set(members.filter(p => p.permission?.canPublish).map(p => p.identity));
      occupied.add(room.host_id);
      const {data:approved,error:approvedError} = await db.from('rivyza_live_camera_requests').select('user_id').eq('room_id',room.id).eq('status','approved');
      if (approvedError) throw approvedError;
      for (const row of approved || []) if (memberIds.has(row.user_id)) occupied.add(row.user_id);
      if (occupied.size >= cameraCapacity(metadata.rivyzaLayout?.slots || 10)) return json({error:'Todas las cámaras están ocupadas. La solicitud sigue pendiente.'},409);
      // Authorization is verified above. The service-role-only RPC serializes approvals.
      const { error } = await db.rpc('rivyza_live_approve_camera_server', { p_room: room.id, p_guest: input.guestId });
      if (error) throw error;
      return json({ ok: true });
    }
    if (input.action === 'token') {
      const {data: blocked,error: blockError}=await db.from('rivyza_live_blocks').select('user_id').eq('host_id',room.host_id).eq('user_id',uid).maybeSingle();
      if(blockError) throw blockError;
      if(blocked) return json({error:'No tienes acceso a este LIVE'},403);
      const { data: guest, error } = await db.from('rivyza_live_camera_requests')
        .select('status').eq('room_id', room.id).eq('user_id', uid).maybeSingle();
      if (error) throw error;
      const preview = input.preview === true;
      if(input.warxId!==undefined){
        // Link the read-only opponent preview to an active battle and a viewer already in its other LIVE.
        if(!preview||typeof input.warxId!=='string'||typeof input.sourceRoomId!=='string'||input.sourceRoomId===room.id)return json({error:'Invalid WARX preview'},400);
        const {data:b,error:bx}=await db.from('rivyza_warx_battles').select('state,room_ids').eq('id',input.warxId).maybeSingle();if(bx)throw bx;
        if(!b||!isCaptainGuestWarx(b.state)||!['ready','countdown','running','done'].includes(b.state.phase)||!b.room_ids.includes(room.id)||!b.room_ids.includes(input.sourceRoomId))return json({error:'WARX preview unavailable'},403);
        if(!await publicWarxCaptains(db,b.state.captains))return json({error:'WARX preview unavailable'},403);
        const source=await getWarxRoom(db,input.sourceRoomId);if(!source)return json({error:'WARX preview unavailable'},403);
        const members=await roomService().listParticipants('rivyza-'+source.id);
        if(!members.some(p=>p.identity===uid))return json({error:'Join the linked LIVE first'},403);
        if(await warxRosterBlocked(db,[room.host_id],[uid,room.host_id]))return json({error:'WARX preview unavailable'},403);
      }
      const publish = !preview && (room.host_id === uid || guest?.status === 'approved');
      const { data: moderators, error: modError } = await db.from('rivyza_live_permanent_moderators').select('user_id').eq('host_id', room.host_id);
      if (modError) throw modError;
      const moderatorIds = (moderators || []).map(x => x.user_id);
      const mod = moderatorIds.includes(uid);
      const key = process.env.LIVEKIT_API_KEY;
      const secret = process.env.LIVEKIT_API_SECRET;
      const serverUrl = process.env.LIVEKIT_URL;
      if (!key || !secret || !serverUrl) return json({ error: 'Faltan las claves de LiveKit en Vercel' }, 503);
      const { data: publicProfile } = await db.from('profiles').select('display_name,username').eq('id', uid).maybeSingle();
      const token = new AccessToken(key, secret, {
        identity: preview ? `preview-${uid}-${crypto.randomUUID()}` : uid, name: publicProfile?.display_name || publicProfile?.username || 'Usuario RIVYZA', ttl: '15m',
      });
      token.addGrant({ roomJoin: true, room: `rivyza-${room.id}`, canPublish: publish, canSubscribe: true, canPublishData: !preview, hidden: preview });
      return json({ token: await token.toJwt(), serverUrl, publish, host: room.host_id === uid, hostId: room.host_id, moderator: mod, moderatorIds, requestStatus:guest?.status || null, musicPilot:canAuthorizeMusicPilot({uid,hostId:room.host_id,publish,preview}) });
    }
    return json({ error: 'Acción inválida' }, 400);
  } catch (e) { return json({ error: e.message || 'No se pudo procesar LIVE' }, 500); }
}
