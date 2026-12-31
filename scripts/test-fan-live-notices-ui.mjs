import assert from 'node:assert/strict';import test from 'node:test';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('owner club appears below Edit Profile and above RIVYZA Studio',()=>{
 const s=read('app/page.js'),edit=s.search(/className="edit-profile-main-btn"(?: data-rv-christmas-end)? onClick=\{\(\)=>setView\("profile"\)\}/),club=s.indexOf('creatorId={user?.id} lang={appLanguage} privateAccount={privateAccount}'),studio=s.indexOf('>RIVYZA Studio</button>');
 assert.ok(edit>=0&&edit<club&&club<studio);
});
test('host connection triggers verified announcement and retries, server restricts host and target notice recipient',()=>{
 const live=read('app/LiveRoom.jsx'),api=read('app/api/live/route.js');
 assert.match(live,/onConnected=\{\(\)=>\{if\(session.host\)void announceLiveStart\(roomId\)/);
 assert.match(live,/api\('announce_start',\{roomId:id\}\)/);
 assert.match(api,/input.action === 'announce_start'/);assert.match(api,/room.host_id!==uid/);assert.match(api,/participant.permission\?\.canPublish!==true/);
 assert.match(api,/rivyza_announce_live_start/);assert.match(api,/eq\('recipient_id',uid\)/);
});
test('notification merges into activity, supports click-to-enter, separately marks recipient read, and opt-out',()=>{
 const s=read('app/page.js'),fan=read('app/RivyzaCommunity.jsx');
 assert.match(s,/kind:"live"/);assert.match(s,/fan_notice_target/);assert.match(s,/enterLiveById\(data.roomId\)/);
 assert.match(s,/\["rivyza_live_start_notices",ids.filter/);
 assert.match(s,/socialNoticesRaw.filter\(n=>n.recipient_id===user\?\.id\)/);
 assert.match(fan,/notify_live:next/);assert.match(fan,/eq\("member_id",userId\)/);
 assert.match(fan,/role="switch" aria-checked=\{notifyLive\}/);
});
