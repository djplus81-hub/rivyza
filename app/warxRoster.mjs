export const CAPTAIN_GUEST_WARX='captains-guests-v1';
export const WARX_TEAM_SIZES=Object.freeze([1,2,3]);
export const WARX_DURATION_MS=300000;
export const WARX_BOOST_DURATION_MS=30000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validId=x=>typeof x==='string'&&uuid.test(x);
export const isCaptainGuestWarx=state=>state?.format===CAPTAIN_GUEST_WARX;
export function validateCaptainGuestInvite(input,uid){
 const teams=input?.teams,size=input?.teamSize;
 if(input?.format!==CAPTAIN_GUEST_WARX||!WARX_TEAM_SIZES.includes(size)||!Array.isArray(teams)||teams.length!==2)return null;
 if(!Array.isArray(teams[0])||!Array.isArray(teams[1])||teams[0][0]!==uid||teams[0].length<1||teams[0].length>size||teams[1].length!==1)return null;
 const ids=teams.flat();if(!ids.every(validId)||new Set(ids).size!==ids.length)return null;
 return {captains:[uid,teams[1][0]],guestIds:teams[0].slice(1),teamSize:size};
}
export function validateWarxGuestRoster({captain,teamSize,guestIds,allowedIds,otherIds=[]}){
 if(!validId(captain)||!WARX_TEAM_SIZES.includes(teamSize)||!Array.isArray(guestIds)||guestIds.length>teamSize-1)return false;
 if(!guestIds.every(validId)||new Set(guestIds).size!==guestIds.length)return false;
 const allowed=new Set(allowedIds||[]),forbidden=new Set([captain,...otherIds]);
 return guestIds.every(id=>allowed.has(id)&&!forbidden.has(id));
}
export function warxRosterRooms(teams,captainRooms){
 return Object.fromEntries(teams.flatMap(team=>team.map(id=>[id,captainRooms[team[0]]])));
}
export function warxScoringTeams(state){
 // WARX gift routing still rewards the local room captain; camera guests only appear on their team.
 if(isCaptainGuestWarx(state))return (state.captains||[]).map(id=>[id]);
 return state?.teams||[[],[]];
}
export function deriveWarxBoostPlan(seed){
 // Server UUID only, never client supplied. Approximately 25% x2, 8% x3, 67% ordinary.
 if(!validId(seed))return null;
 const raw=seed.replace(/-/g,''),bucket=parseInt(raw.slice(0,8),16)%100;
 const factor=bucket<8?3:bucket<33?2:1;
 if(factor===1)return null;
 return {factor,offsetMs:(60+(parseInt(raw.slice(8,12),16)%121))*1000,durationMs:WARX_BOOST_DURATION_MS};
}
export function activateWarxBoost(plan,startAt){
 if(!plan||![2,3].includes(plan.factor)||!Number.isFinite(startAt)||!Number.isInteger(plan.offsetMs)||plan.offsetMs<60000||plan.offsetMs>180000||plan.durationMs!==WARX_BOOST_DURATION_MS)return null;
 return {factor:plan.factor,startAt:startAt+plan.offsetMs,endAt:startAt+plan.offsetMs+plan.durationMs};
}
export function battleGiftPoints(coins,sentAt,window){
 const amount=Number(coins||0);if(!Number.isFinite(amount)||amount<0)return 0;
 const at=typeof sentAt==='number'?sentAt:Date.parse(sentAt);
 const valid=window&&[2,3].includes(window.factor)&&Number.isFinite(window.startAt)&&Number.isFinite(window.endAt)&&window.endAt-window.startAt===WARX_BOOST_DURATION_MS;
 return valid&&Number.isFinite(at)&&at>=window.startAt&&at<window.endAt?amount*window.factor:amount;
}
export function activeWarxBoost(state,serverNow){
 const w=state?.boostWindow;
 if(!isCaptainGuestWarx(state)||state.phase!=='running'||!w||![2,3].includes(w.factor)||w.endAt-w.startAt!==WARX_BOOST_DURATION_MS||serverNow<w.startAt||serverNow>=w.endAt)return null;
 return {factor:w.factor,seconds:Math.max(1,Math.ceil((w.endAt-serverNow)/1000))};
}
export function warxTeamSlots(state,side){
 const team=state?.teams?.[side]||[];
 if(!isCaptainGuestWarx(state))return [...team];
 const n=WARX_TEAM_SIZES.includes(state.teamSize)?state.teamSize:1;
 return Array.from({length:n},(_,i)=>team[i]||null);
}
