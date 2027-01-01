import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadLocaleCatalog,uiText} from '../app/rivyzaLocale.mjs';
import {gameMessage} from '../app/gameLocale.mjs';
import {createLobby,publicView} from '../app/liveDominoEngine.mjs';
import {createChessGame} from '../app/ChessGame.mjs';
const require=createRequire(import.meta.url),babel=require('next/dist/compiled/babel/core');
function board(name,exportName){
 const url=new URL('../app/'+name,import.meta.url),code=readFileSync(url,'utf8');
 const out=babel.transformSync(code,{filename:name,babelrc:false,configFile:false,presets:[[require('next/dist/compiled/babel/preset-react'),{runtime:'automatic'}]],plugins:[require('next/dist/compiled/babel/plugin-transform-modules-commonjs')]}).code;
 const module={exports:{}};
 new Function('require','module','exports',out)(createRequire(url),module,module.exports);
 return module.exports[exportName];
}
const Chess=board('LiveChess.jsx','ChessBoard'),Domino=board('LiveDomino.jsx','DominoBoard'),Checkers=board('LiveCheckers.jsx','CheckersBoard');
const general={players:[null,null],names:{},turn:1,forced:-1,rev:0,winner:0};
const controllers=[
 [Chess,{game:createChessGame('chess-fixture'),connected:true},'Ajedrez','Chess'],
 [Domino,{game:publicView(createLobby('domino-fixture')),hand:[],handReady:false},'RIVYZA Dominó','RIVYZA Dominoes'],
 [Checkers,{game:{...general,mode:'checkers',board:Array(64).fill(0)}},'Damas','Checkers'],
 [Checkers,{game:{...general,mode:'tic',board:Array(9).fill(0)}},'Tres en raya','Tic Tac Toe'],
 [Checkers,{game:{...general,mode:'dots',board:Array(40).fill(0),boxes:Array(16).fill(0)}},'Puntos y Cuadros','Dots and Boxes'],
 [Checkers,{game:{...general,mode:'parcheesi',board:Array(16).fill(-1),players:Array(4).fill(null),dice:0,bonus:0,started:false}},'RIVYZA Parchís','RIVYZA Parcheesi']
];
test('all six game boards render in four locales; their spatial layout stays LTR',async()=>{
 for(const lang of ['es','en','zh-Hans','he']){
  await loadLocaleCatalog(lang);
  for(const [Component,controller,es,en] of controllers){
   const rendered=renderToStaticMarkup(React.createElement(Component,{controller,identity:'spectator',host:false,es:lang==='es',lang,readonly:true}));
   assert.ok(rendered.includes(uiText(lang,es,en).replaceAll("'","&#x27;")),[lang,en].join(': '));
   assert.match(rendered,/<section dir="ltr"/);
  }
 }
});
test('only exact known game feedback is localized; user/unknown strings are untouched',async()=>{
 for(const lang of ['zh-Hans','he']){
  await loadLocaleCatalog(lang);
  assert.equal(gameMessage(lang,'Not your turn / No es tu turno'),uiText(lang,'No es tu turno','Not your turn'));
  assert.equal(gameMessage(lang,'DJ Plus / a player name'),'DJ Plus / a player name');
 }
 assert.equal(gameMessage('en','Connection error / Error de conexión'),'Connection error');
 assert.equal(gameMessage('es','Connection error / Error de conexión'),'Error de conexión');
});

test('gift display localization does not change price, ID or protocol names',async()=>{
 const {giftDisplayName,giftSendNotice,LEGACY_GIFT_NAMES}=await import('../app/giftLocale.mjs');
 const {extendedGift}=await import('../app/extendedLiveGifts.mjs');
 const gift=extendedGift('diamondthrone'),before=JSON.stringify(gift);
 for(const lang of ['es','en','zh-Hans','he']){
  const c=await loadLocaleCatalog(lang);
  const display=giftDisplayName(lang,gift);
  if(c)assert.match(display,lang==='he'?/[\u0590-\u05FF]/:/[\u3400-\u9FFF]/);
  assert.ok(giftSendNotice(lang,gift).includes(display));
  for(let i=0;i<17;i++)if(c)assert.match(giftDisplayName(lang,null,i),lang==='he'?/[\u0590-\u05FF]/:/[\u3400-\u9FFF]/);
 }
 assert.equal(JSON.stringify(gift),before);assert.equal(gift.coins,2750);
});

test('LIVE ranking and DJ directory render nonempty active rooms in every locale',async()=>{
 const Strip=board('LiveDiscoveryRanking.jsx','LiveRankingStrip'),Directory=board('LiveDiscoveryRanking.jsx','DjLiveDirectory');
 const rooms=[{id:'room-fixture',host_id:'other-fixture',host_name:'QA LIVE',title:'Fixture LIVE',category:'dj',tap_taps:123,created_at:'2026-12-31T00:00:00Z'}];
 for(const lang of ['es','en','zh-Hans','he']){
  await loadLocaleCatalog(lang);
  for(const Component of [Strip,Directory]){
   const rendered=renderToStaticMarkup(React.createElement(Component,{rooms,viewer:'viewer-fixture',lang,onEnter:()=>{},onStartDj:()=>{}}));
   assert.ok(rendered.includes('QA LIVE'),lang);
   assert.ok(rendered.includes('123'),lang);
  }
 }
});
