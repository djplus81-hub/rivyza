import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rankDiscovery,hasPersonalSignals,clearDiscovery,readDiscovery,writeDiscovery} from '../app/discovery.mjs';
test('hide only exact ID, same author and hashtag stay eligible, hidden-only does not personalize',()=>{
 const now=Date.now(), rows=[{id:'a',user_id:'1',visibility:'public',caption:'#test',created_at:new Date(now).toISOString()},{id:'b',user_id:'1',visibility:'public',caption:'#test',created_at:new Date(now-1000).toISOString()},{id:'c',user_id:'2',visibility:'public',caption:'#test',created_at:new Date(now-2000).toISOString()}];
 const state={version:1,personalized:true,signals:[{id:'a',author:'1',tags:['test'],hidden:true,updated:now}]};
 assert.equal(hasPersonalSignals(state),false);assert.deepEqual(rankDiscovery(rows,state,[],now).map(p=>p.id),['b','c']);
 const storage={s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v}};
 writeDiscovery('owner',state,storage);clearDiscovery('owner',storage);
 assert.equal(readDiscovery('owner',storage).signals[0].hidden,true);
 assert.equal(readDiscovery('owner',storage).personalized,false);
});
