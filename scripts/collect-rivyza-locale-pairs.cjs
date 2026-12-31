const fs=require('fs'),path=require('path'),{createRequire}=require('module');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const babel=createRequire(path.join(root,'package.json'))('next/dist/compiled/babel/core');
const messages=new Map(),fileCounts={};
function add(es,en,file,node,origin){
 if(typeof es!=='string'||typeof en!=='string'||!es.trim()||!en.trim()||!/[a-zA-ZÀ-ž]/.test(en)||en.length>1200||es.length>1200)return;
 const key=en, previous=messages.get(key)||{en,es,origins:[]};
 if(previous.es!==es){previous.alternatives??=[];if(!previous.alternatives.includes(es))previous.alternatives.push(es)}
 previous.origins.push({file,line:node.loc?.start.line||0,origin});messages.set(key,previous);
 fileCounts[file]=(fileCounts[file]||0)+1;
}
const literal=n=>n?.type==='StringLiteral'?n.value:n?.type==='TemplateLiteral'&&!n.expressions.length?n.quasis[0].value.cooked:null;
function key(n){return n?.type==='Identifier'?n.name:literal(n)}
function props(n){return n?.type==='ObjectExpression'?new Map(n.properties.filter(p=>p.type==='ObjectProperty'&&!p.computed).map(p=>[key(p.key),p.value])):null}
function pairObj(es,en,file,node,origin){const a=props(es),b=props(en);if(!a||!b)return;for(const [k,v] of a){const w=b.get(k);if(!w)continue;const s=literal(v),e=literal(w);if(s!==null&&e!==null)add(s,e,file,v,origin+'.'+k);else pairObj(v,w,file,v,origin+'.'+k)}}
function localeDirection(n){
 if(n?.type==='Identifier'&&['es','en'].includes(n.name))return n.name;
 if(n?.type==='UnaryExpression'&&n.operator==='!'&&localeDirection(n.argument))return localeDirection(n.argument)==='es'?'en':'es';
 if(n?.type==='BinaryExpression'&&['===','==','!==','!='].includes(n.operator)){
  let name=key(n.left),value=literal(n.right);
  if(name==null||value==null){name=key(n.right);value=literal(n.left)}
  if(['lang','appLanguage','language','locale','uiLang'].includes(name)&&['es','en'].includes(value))return ['===','=='].includes(n.operator)?value:value==='es'?'en':'es';
 }
 return null;
}
function walk(n,file){
 if(!n||typeof n!=='object')return;
 if(Array.isArray(n)){for(const x of n)walk(x,file);return}
 if(n.type==='VariableDeclarator'&&['RIVYZA_EN','OBS_EN'].includes(n.id?.name)){const p=props(n.init);if(p) for(const [s,v] of p)add(s,literal(v),file,v,'RIVYZA_EN')}
 if(n.type==='ConditionalExpression'){const dir=localeDirection(n.test),a=literal(n.consequent),b=literal(n.alternate);if(dir&&a!==null&&b!==null)add(dir==='es'?a:b,dir==='en'?a:b,file,n,'conditional');else if(dir)pairObj(dir==='es'?n.consequent:n.alternate,dir==='en'?n.consequent:n.alternate,file,n,'conditional object')}
 if(n.type==='CallExpression'&&['tr','tx','t'].includes(n.callee?.name)&&n.arguments.length===2)add(literal(n.arguments[0]),literal(n.arguments[1]),file,n,'tr')
 if(n.type==='CallExpression'&&['label','callText','localizedText','uiText','uiTemplate'].includes(n.callee?.name)&&n.arguments.length>=3)add(literal(n.arguments[1]),literal(n.arguments[2]),file,n,'label(lang,es,en)');
 if(n.type==='ObjectExpression'){
  const p=props(n);
  if(file==='control/page.js'&&p.size>=20&&[...p.values()].every(x=>literal(x)!==null))for(const [s,v] of p)add(s,literal(v),file,v,'control dictionary');
  if(p?.has('es')&&p?.has('en')){const a=p.get('es'),b=p.get('en');add(literal(a),literal(b),file,n,'es/en');pairObj(a,b,file,n,'es/en')}
  if(p)for(const [k,v] of p)if(k?.endsWith('En')&&p.has(k.slice(0,-2)))add(literal(p.get(k.slice(0,-2))),literal(v),file,n,'labelEn');
 }
 for(const [k,v] of Object.entries(n))if(!['loc','start','end','extra','comments','leadingComments','trailingComments','innerComments','tokens','errors'].includes(k))walk(v,file)
}
for(const name of [...fs.readdirSync(path.join(root,'app')).filter(x=>/\.(?:js|jsx|mjs)$/.test(x)),'control/page.js']){
 const filename=path.join(root,'app',name);
 const ast=babel.parseSync(fs.readFileSync(filename,'utf8'),{filename,babelrc:false,configFile:false,parserOpts:{plugins:['jsx']}});
 walk(ast,name)
}
const list=[...messages.values()].sort((a,b)=>a.en.localeCompare(b.en));
console.log(JSON.stringify({total:list.length,fileCounts,messages:list},null,2));
