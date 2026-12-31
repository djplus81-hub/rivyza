import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import webpush from 'web-push';
import { timingSafeEqual } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const json = (body,status=200) => NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
function authorized(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(req.headers.get('authorization') || '');
  const b = Buffer.from('Bearer '+secret);
  return a.length===b.length && timingSafeEqual(a,b);
}
function validSubscription(sub) {
  try {
    const url = new URL(sub.endpoint);
    return url.protocol==='https:' && !url.port && !url.username && !url.password &&
      (url.hostname==='fcm.googleapis.com' || url.hostname==='web.push.apple.com' ||
       url.hostname.endsWith('.push.apple.com') || url.hostname==='updates.push.services.mozilla.com');
  } catch { return false; }
}

export async function GET(req) {
  if (!authorized(req)) return json({error:'Unauthorized'},401);
  // Must be explicitly enabled after validation. Never schedule or send by default.
  if (process.env.RIVYZA_EVENTS_PUSH_ENABLED !== '1') return json({enabled:false});
  const {VAPID_SUBJECT,NEXT_PUBLIC_VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,
    NEXT_PUBLIC_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY} = process.env;
  if (![VAPID_SUBJECT,NEXT_PUBLIC_VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY,NEXT_PUBLIC_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY].every(Boolean)) {
    return json({error:'Configuration unavailable'},503);
  }
  try {
    const db = createClient(NEXT_PUBLIC_SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    webpush.setVapidDetails(VAPID_SUBJECT,NEXT_PUBLIC_VAPID_PUBLIC_KEY,VAPID_PRIVATE_KEY);
    const {data:due,error} = await db.rpc('rivyza_claim_live_event_reminders',{p_limit:20});
    if(error) return json({error:'Reminder claim unavailable'},503);
    let sent=0, failed=0;
    // Claims have already been made atomically. Do not loop or reschedule indefinitely.
    await Promise.all((due||[]).map(async entry=>{
      const [{data:event,error:eventError},{data:registration,error:registrationError}] = await Promise.all([
        db.from('rivyza_live_events').select('id,title,status,host_id,starts_at').eq('id',entry.event_id).maybeSingle(),
        db.from('rivyza_live_event_registrations').select('event_id').eq('event_id',entry.event_id).eq('user_id',entry.user_id).eq('reminder_requested',true).maybeSingle()
      ]);
      if(eventError||registrationError||!event||event.status!=='scheduled'||!registration||new Date(event.starts_at).getTime()<Date.now()) return;
      const [blockedOut,blockedIn,priv,follow,followBack] = await Promise.all([
        db.from('rivyza_user_blocks').select('blocked_id').eq('blocker_id',entry.user_id).eq('blocked_id',event.host_id).maybeSingle(),
        db.from('rivyza_user_blocks').select('blocked_id').eq('blocker_id',event.host_id).eq('blocked_id',entry.user_id).maybeSingle(),
        db.from('rivyza_account_preferences').select('is_private').eq('user_id',event.host_id).maybeSingle(),
        db.from('follows').select('following_id').eq('follower_id',entry.user_id).eq('following_id',event.host_id).maybeSingle(),
        db.from('follows').select('following_id').eq('follower_id',event.host_id).eq('following_id',entry.user_id).maybeSingle()
      ]);
      if([blockedOut,blockedIn,priv,follow,followBack].some(r=>r.error) || blockedOut.data || blockedIn.data || (priv.data?.is_private&&(!follow.data||!followBack.data)))return;
      const {data:devices,error:deviceError}=await db.from('rivyza_push_subscriptions').select('subscription').eq('user_id',entry.user_id).limit(5);
      if(deviceError){failed++;return;}
      await Promise.all((devices||[]).map(async({subscription})=>{
        if(!validSubscription(subscription)){failed++;return;}
        try {
          await webpush.sendNotification(subscription,JSON.stringify({title:'RIVYZA LIVE',body:String(event.title).slice(0,100)+' · LIVE pronto / starting soon'}),{TTL:600,timeout:5000});
          sent++;
        } catch {failed++;}
      }));
    }));
    return json({enabled:true,claimed:(due||[]).length,sent,failed});
  }catch{return json({error:'Reminder dispatch unavailable'},503);}
}
