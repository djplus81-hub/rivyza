import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const babel=require('next/dist/compiled/babel/core');
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('English dictionary covers static single-argument t() copy in the main UI',()=>{
 const source=read('app/page.js');let translations=[],calls=[];
 babel.transformSync(source,{filename:'page.js',babelrc:false,configFile:false,code:false,ast:false,parserOpts:{plugins:['jsx']},plugins:[()=>({visitor:{
  VariableDeclarator(path){const n=path.node;if(n.id.name==='RIVYZA_EN')translations=n.init.properties.map(p=>[p.key.value,p.value.value]);},
  CallExpression(path){const n=path.node;if(n.callee.name==='t'&&n.arguments.length===1&&n.arguments[0].type==='StringLiteral')calls.push(n.arguments[0].value);}
 }})]});
 const dictionary=new Map(translations);
 assert.equal(translations.length,dictionary.size,'Duplicate dictionary keys');
 assert.ok(translations.length>=600,'Expected the expanded English catalog');
 assert.deepEqual([...new Set(calls)].filter(k=>!dictionary.has(k)),[],'Missing static English copy');
});
test('LIVE, private calls and Control Center receive the main app language',()=>{
 const source=read('app/page.js'),live=read('app/LiveRoom.jsx'),calls=read('app/PrivateCalls.jsx'),control=read('app/control/page.js');
 assert.match(source,/<LiveRoom language=\{appLanguage\}/);
 assert.match(source,/<CallButtons peer=\{socialPeer\} lang=\{appLanguage\}/);
 assert.match(source,/<Control language=\{appLanguage\}/);
 assert.match(live,/readAppLanguage\(window\.localStorage\)/);
 assert.match(calls,/<CallScreen key=\{call\.id\} \{\.\.\.\{call,supabase,userId,name,act,lang\}\}/);
 assert.match(control,/readAppLanguage\(window\.localStorage\)/);
});
