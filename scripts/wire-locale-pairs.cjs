const fs=require('fs'),path=require('path');
const babel=require('next/dist/compiled/babel/core');
const root=path.resolve(__dirname,'..'),catalog=JSON.parse(fs.readFileSync(path.join(root,'app/locales/he.json'),'utf8'));
const localeNames=new Set(['lang','appLanguage','language','uiLang','locale']);
const lit=n=>n?.type==='StringLiteral'?n.value:n?.type==='TemplateLiteral'&&!n.expressions.length?n.quasis[0].value.cooked:null;
function dir(p,node,allowBinding=true){
 if(!node)return null;
 if(node.type==='UnaryExpression'&&node.operator==='!'){const v=dir(p,node.argument,allowBinding);return v?{name:v.name,equals:v.equals==='es'?'en':'es'}:null;}
 if(node.type==='Identifier'&&allowBinding&&['es','en'].includes(node.name)){
   const b=p.scope.getBinding(node.name);if(b&&b.path.isVariableDeclarator())return dir(p,b.path.node.init,false);
 }
 if(node.type==='BinaryExpression'&&['===','==','!==','!='].includes(node.operator)){
   let name=node.left.type==='Identifier'?node.left.name:null,code=lit(node.right);
   if(!name||!code){name=node.right.type==='Identifier'?node.right.name:null;code=lit(node.left);}
   if(localeNames.has(name)&&['es','en'].includes(code))return {name,equals:['===','=='].includes(node.operator)?code:code==='es'?'en':'es'};
 }
 return null;
}
const report={};let total=0;
for(const name of [...fs.readdirSync(path.join(root,'app')).filter(x=>/\.(?:js|jsx|mjs)$/.test(x)),'control/page.js']){
 if(name==='rivyzaLocale.mjs'||name==='extendedLiveGifts.mjs')continue;
 const f=path.join(root,'app',name),source=fs.readFileSync(f,'utf8'),edits=[];
 babel.transformSync(source,{filename:f,babelrc:false,configFile:false,ast:false,code:false,parserOpts:{plugins:['jsx']},plugins:[()=>({visitor:{
  ConditionalExpression(p){
   const n=p.node,d=dir(p,n.test),a=lit(n.consequent),b=lit(n.alternate);
   if(!d||a===null||b===null||a===b)return;
   const [es,en]=d.equals==='es'?[a,b]:[b,a];
   if(!Object.hasOwn(catalog,en)||['es','en','es-US','en-US','English','Español','ltr','rtl','es-ES'].includes(en))return;
   // No translation of protocol keys or value-based language decisions; only
   // known, paired display copy explicitly appearing in the locale catalog.
   if((p.parentPath.isObjectProperty()&&['id','type','kind','action','mode','value','topic','key','category','status','lang','locale'].includes(p.parentPath.node.key?.name))||p.parentPath.isBinaryExpression()||p.parentPath.isMemberExpression())return;
   edits.push({start:n.start,end:n.end,code:'uiText('+d.name+','+JSON.stringify(es)+','+JSON.stringify(en)+')',en});
  }
 }})]});
 if(!edits.length)continue;
 let updated=source;
 for(const e of edits.slice().sort((a,b)=>b.start-a.start))updated=updated.slice(0,e.start)+e.code+updated.slice(e.end);
 if(!/^import .*\buiText\b.*rivyzaLocale/m.test(updated)){
   const m=updated.match(/^['"]use client['"];?\s*\n/);
   const pos=m?m[0].length:0,relative=name.includes('/')?'../':'./';
   updated=updated.slice(0,pos)+'import {uiText} from "'+relative+'rivyzaLocale.mjs";\n'+updated.slice(pos);
 }
 report[name]={count:edits.length,keys:[...new Set(edits.map(e=>e.en))]};total+=edits.length;
 if(process.argv.includes('--write'))fs.writeFileSync(f,updated);
}
console.log(JSON.stringify({total,report},null,2));
