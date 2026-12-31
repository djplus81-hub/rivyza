import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  defaultDiscovery,readDiscovery,choosePersonalization,rememberDiscovery,clearDiscovery,
  extractHashtags,exactHashtag,rankDiscovery,discoveryEligible,hiddenPosts,recentHashtags
} from "../../app/discovery.mjs";
const makeStore=()=>{const map=new Map();return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};};
const now=Date.now(),iso=ms=>new Date(ms).toISOString(),day=86400000;
const post=(id,user_id,caption,age=0,visibility="public")=>({id,user_id,caption,visibility,created_at:iso(now-age*day)});

test("no opt in means no likes/favorites are recorded; accounts isolated",()=>{
  const s=makeStore(),p=post("1","music","A #Bachata");
  assert.equal(rememberDiscovery("viewer",p,"liked",true,s),false);
  assert.deepEqual(readDiscovery("viewer",s),defaultDiscovery());
  choosePersonalization("viewer",true,s);
  assert.equal(rememberDiscovery("viewer",p,"liked",true,s),true);
  assert.equal(readDiscovery("viewer",s).signals[0].liked,true);
  assert.deepEqual(readDiscovery("other-viewer",s),defaultDiscovery());
});

test("signals are idempotent and a removal clears them",()=>{
  const s=makeStore(),p=post("1","music","#bachata");
  choosePersonalization("viewer",true,s);
  rememberDiscovery("viewer",p,"liked",true,s);
  rememberDiscovery("viewer",p,"liked",true,s);
  rememberDiscovery("viewer",p,"saved",true,s);
  assert.equal(readDiscovery("viewer",s).signals.length,1);
  rememberDiscovery("viewer",p,"liked",false,s);
  assert.equal(readDiscovery("viewer",s).signals[0].saved,true);
  rememberDiscovery("viewer",p,"saved",false,s);
  assert.equal(readDiscovery("viewer",s).signals.length,0);
});

test("opt out deletes interests; explicit hidden posts can persist, reset restores chronological",()=>{
  const s=makeStore(),p=post("1","music","#bachata");
  choosePersonalization("viewer",true,s);
  rememberDiscovery("viewer",p,"liked",true,s);
  rememberDiscovery("viewer",p,"hidden",true,s);
  const off=choosePersonalization("viewer",false,s);
  assert.equal(off.personalized,false);
  assert.equal(off.signals[0].liked,false);
  assert.deepEqual(off.signals[0].tags,[]);
  assert.equal(hiddenPosts(off).has("1"),true);
  assert.deepEqual(clearDiscovery("viewer",s),defaultDiscovery());
});

test("private, blocked and hidden posts are excluded in chronology and personalization",()=>{
  const s=makeStore();
  const p=[post("a","x","public"),post("b","blocker","blocked"),post("c","private","private",0,"friends"),post("d","hider","hidden")];
  rememberDiscovery("viewer",p[3],"hidden",true,s);
  const state=readDiscovery("viewer",s);
  assert.deepEqual(discoveryEligible(p,state,["blocker"]).map(x=>x.id),["a"]);
  assert.deepEqual(rankDiscovery(p,{...state,personalized:true},["blocker"],now).map(x=>x.id),["a"]);
  choosePersonalization("viewer",true,s);
  assert.equal(rememberDiscovery("viewer",p[2],"liked",true,s),false);
});

test("no signals preserves chronological order; explicit hashtag affinity ranks a related post",()=>{
  const s=makeStore(),rows=[post("p1","a","Recent #News",0),post("p2","b","Next recent #News",1),post("p3","c","Earlier #Jazz",2),post("p4","d","Early #Bachata",3)];
  assert.deepEqual(rankDiscovery(rows,defaultDiscovery()),rows);
  choosePersonalization("viewer",true,s);
  rememberDiscovery("viewer",post("signal","d","#bachata",0),"liked",true,s);
  rememberDiscovery("viewer",post("signal","d","#bachata",0),"saved",true,s);
  const ranked=rankDiscovery(rows,readDiscovery("viewer",s),[],now);
  assert.equal(ranked[0].id,"p4");
  assert.equal(new Set(ranked.map(x=>x.id)).size,rows.length);
});

test("Unicode hashtags normalized, duplicate counted once per post, old/private/blocked filtered",()=>{
  assert.deepEqual(extractHashtags("#Música #MÚSICA #dJ_plus! #Bachata"),["música","dj_plus","bachata"]);
  assert.equal(exactHashtag("  #Báchata_2 "),"báchata_2");
  assert.equal(exactHashtag("#contains spaces"),"");
  const rows=[post("p1","a","#Música #música #dance",1),post("p2","b","#música",2),post("p3","blocker","#música #No",1),post("p4","c","#old",9),post("p5","c","#private",1,"friends")];
  assert.deepEqual(recentHashtags(rows,defaultDiscovery(),["blocker"],now),[{tag:"música",count:2},{tag:"dance",count:1}]);
});

test("SQL draft limits discovery to authenticated callers, public posts and both directions of blocking",()=>{
  const sql=fs.readFileSync(new URL("../../supabase/RIVYZA_DISCOVERY.sql",import.meta.url),"utf8");
  assert.match(sql,/security invoker/i);
  assert.match(sql,/p\.visibility='public'/);
  assert.match(sql,/auth\.uid\(\) is not null/);
  assert.match(sql,/b\.blocker_id=auth\.uid\(\) and b\.blocked_id=p_author/);
  assert.match(sql,/b\.blocker_id=p_author and b\.blocked_id=auth\.uid\(\)/);
  assert.match(sql,/a\.is_private=true/);
  assert.match(sql,/f\.follower_id=auth\.uid\(\) and f\.following_id=p_author/);
  assert.match(sql,/f\.follower_id=p_author and f\.following_id=auth\.uid\(\)/);
  assert.match(sql,/revoke all on function public\.rivyza_discovery_posts.*from public, anon/i);
});
