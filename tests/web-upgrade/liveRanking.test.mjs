import test from 'node:test';
import assert from 'node:assert/strict';
import {rankActiveLives,validLiveCategory,tapCount,visibleLiveHosts} from '../../app/liveDiscoveryRanking.mjs';
test('rank confirmed current-session Tap Tap descending with deterministic ties',()=>{
 const r=rankActiveLives([{id:'a',tap_taps:2,category:'dj'},{id:'b',tap_taps:'99',category:'normal'},{id:'c',tap_taps:99,category:'dj',created_at:'2026-12-31T10:00:00Z'},{id:'d',tap_taps:-5,category:'bad'}]);
 assert.deepEqual(r.map(x=>x.id),['c','b','a','d']);
 assert.equal(r[3].tap_taps,0);assert.equal(r[3].category,'normal');
 assert.equal(validLiveCategory(undefined),'normal');assert.equal(validLiveCategory('dj'),'dj');assert.equal(validLiveCategory('admin'),null);assert.equal(tapCount('bad'),0);
});
test('visibility excludes host blocks and account blocks in both directions; private users require mutual connection',()=>{
 const allowed=visibleLiveHosts(['me','a','b','c','d','e','f','g'],'me',{liveBlocked:[{host_id:'a'}],blockedOut:[{blocked_id:'b'}],blockedIn:[{blocker_id:'c'}],privatePrefs:[{user_id:'d',is_private:true},{user_id:'e',is_private:true},{user_id:'f',is_private:true}],following:[{following_id:'e'},{following_id:'f'}],followers:[{follower_id:'f'}]});
 assert.deepEqual([...allowed],['me','f','g']);
});
