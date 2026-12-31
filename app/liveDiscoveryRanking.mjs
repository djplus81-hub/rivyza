export const LIVE_CATEGORIES=Object.freeze(['normal','dj']);
export function validLiveCategory(x){return x==null?'normal':LIVE_CATEGORIES.includes(x)?x:null;}
export function tapCount(n){const v=Number(n);return Number.isFinite(v)&&v>0?Math.min(Number.MAX_SAFE_INTEGER,Math.floor(v)):0;}
export function rankActiveLives(rooms){
 return (rooms||[]).filter(r=>r&&typeof r.id==='string').map(r=>({...r,category:r.category==='dj'?'dj':'normal',tap_taps:tapCount(r.tap_taps)})).sort((a,b)=>b.tap_taps-a.tap_taps||(Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)||a.id.localeCompare(b.id));
}
export function visibleLiveHosts(ids,viewer,{liveBlocked=[],blockedOut=[],blockedIn=[],privatePrefs=[],following=[],followers=[]}={}){
 const disallowed=new Set([...liveBlocked.map(x=>x.host_id),...blockedOut.map(x=>x.blocked_id),...blockedIn.map(x=>x.blocker_id)]);
 const priv=new Set(privatePrefs.filter(x=>x.is_private).map(x=>x.user_id));const out=new Set(following.map(x=>x.following_id)),inc=new Set(followers.map(x=>x.follower_id));
 return new Set(ids.filter(id=>id===viewer||(!disallowed.has(id)&&(!priv.has(id)||(out.has(id)&&inc.has(id))))));
}
