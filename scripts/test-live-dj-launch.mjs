import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {liveStartOptions,validateRequiredLiveCategory,canResumeRequiredLiveCategory} from '../app/liveLaunchIntent.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('DJ directory launch is always DJ; normal creator retains category choices',()=>{
 assert.deepEqual(liveStartOptions('dj','normal'),{category:'dj',title:'DJ LIVE',requireCategory:'dj'});
 assert.deepEqual(liveStartOptions('dj','dj'),{category:'dj',title:'DJ LIVE',requireCategory:'dj'});
 assert.deepEqual(liveStartOptions(null,'normal'),{category:'normal',title:'LIVE'});
 assert.deepEqual(liveStartOptions(null,'dj'),{category:'dj',title:'DJ LIVE'});
});
test('server rejects a mismatched required category or resuming a normal LIVE from DJ directory',()=>{
 assert.equal(validateRequiredLiveCategory('dj','normal'),false);
 assert.equal(validateRequiredLiveCategory('dj','dj'),true);
 assert.equal(validateRequiredLiveCategory(undefined,'normal'),true);
 assert.equal(validateRequiredLiveCategory('normal','normal'),false);
 assert.equal(canResumeRequiredLiveCategory('dj','normal'),false);
 assert.equal(canResumeRequiredLiveCategory('dj','dj'),true);
 assert.equal(canResumeRequiredLiveCategory(undefined,'normal'),true);
});
test('directory button opens a DJ-only lobby, not a live session until Start; exit returns to DJ LIVE',()=>{
 const page=read('app/page.js'),directory=read('app/LiveDiscoveryRanking.jsx'),live=read('app/LiveRoom.jsx'),api=read('app/api/live/route.js');
 assert.match(directory,/viewer&&onStartDj&&<button/);
 assert.match(page,/onStartDj=\{\(\)=>openLiveCreator\(false,false,'dj'\)\}/);
 assert.match(page,/launchCategory=\{liveLaunchCategory\}/);
 assert.match(page,/if\(backToDj\)\{setConnectionsTab\('dj'\);setConnectionsSearch\(''\);setView\('connections'\)/);
 assert.match(live,/djOnly\?<div[^\n]+Esta transmisión aparecerá en DJ LIVE/);
 assert.match(live,/onClick=\{start\}[^\n]+Start my DJ LIVE/);
 assert.match(live,/api\('start', liveStartOptions\(launchCategory,liveCategory\)\)/);
 assert.match(api,/validateRequiredLiveCategory\(input.requireCategory,category\)/);
 assert.match(api,/canResumeRequiredLiveCategory\(input.requireCategory,existing.category\)/);
});
