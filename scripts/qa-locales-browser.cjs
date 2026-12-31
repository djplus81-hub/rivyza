// Optional local mobile browser QA. Uses only a synthetic user and
// intercepted requests; never run this fixture against production.
// Install Playwright and @sparticuz/chromium in a separate directory,
// set QA_BROWSER_PACKAGES to that package directory and QA_ROOT to the
// isolated test app with the four release languages enabled.
const {createRequire}=require('node:module'),fs=require('fs'),path=require('path');
const packageRoot=process.env.QA_BROWSER_PACKAGES;
if(!packageRoot)throw Error('Set QA_BROWSER_PACKAGES to isolated browser package directory');
const deps=createRequire(path.join(packageRoot,'package.json'));
const chromium=deps('@sparticuz/chromium').default,{chromium:pw}=deps('playwright');
const root=process.env.QA_ROOT;if(!root)throw Error("Set QA_ROOT to an isolated app checkout");const catalogs=Object.fromEntries(['he','zh-Hans'].map(l=>[l,JSON.parse(fs.readFileSync(path.join(root,'app/locales',l+'.json'),'utf8'))]));
const uid='a0000000-0000-4000-8000-000000000001';
const profile={id:uid,username:'qa_tester',display_name:'QA User 用户',bio:'Fixture biography — do not translate',avatar_url:null,show_country:true,country_code:'US',country_name:'United States',private_account:false};
const user={id:uid,aud:'authenticated',role:'authenticated',email:'qa-test@example.invalid',app_metadata:{provider:'email',providers:['email']},user_metadata:{full_name:'QA User 用户'},created_at:'2026-01-01T00:00:00Z'};
function enc(obj){return Buffer.from(JSON.stringify(obj)).toString('base64url')}
const token=enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub:uid,aud:'authenticated',role:'authenticated',exp:Math.floor(Date.now()/1000)+3600,email:user.email})+'.'+Buffer.from('test-only').toString('base64url');
const session={access_token:token,refresh_token:'mock-local-fixture',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer',user};
const header={'content-type':'application/json','access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,DELETE,OPTIONS,HEAD','content-range':'0-0/0'};
(async()=>{
 const browser=await pw.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,'--no-sandbox'],headless:true});
 try{
  for(const lang of ['zh-Hans','he']){
   const cat=catalogs[lang];
   const c=await browser.newContext({viewport:{width:375,height:740},deviceScaleFactor:2});
   await c.addInitScript(({locale,session})=>{if(!localStorage.getItem('rivyza-language'))localStorage.setItem('rivyza-language',locale);if(!location.search.includes('anon'))localStorage.setItem('sb-example-auth-token',JSON.stringify(session));else localStorage.removeItem('sb-example-auth-token');},{locale:lang,session});
   await c.route('https://example.supabase.co/**',async route=>{
    const req=route.request(),u=new URL(req.url()),p=u.pathname;let data=[];
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:header,body:''});
    if(p==='/auth/v1/user')data=user;
    else if(p.includes('/auth/v1/token'))data=session;
    else if(p.includes('/rest/v1/profiles')&&u.searchParams.get('id')==='eq.'+uid)data=req.headers().accept?.includes('vnd.pgrst.object')?profile:[profile];
    else if(p.includes('/rest/v1/rpc/rivyza_is_owner'))data=false;
    else if(p.includes('/rest/v1/rpc/')&&/status|count/i.test(p))data=[];
    if(req.method()==='HEAD')return route.fulfill({status:200,headers:header,body:''});
    return route.fulfill({status:200,headers:header,body:JSON.stringify(data)});
   });
   await c.route('http://127.0.0.1:3413/api/**',route=>{
     const url=new URL(route.request().url());
     const room={id:'qa-room',title:'QA room title (original)',startedAt:'2026-12-29T18:00:00Z',endedAt:'2026-12-29T18:02:00Z',duration:120,likes:2500,giftCount:1,topTap:[],topGifts:[],candidates:[],nextMarkerOffset:null};
     const data=url.pathname==='/api/creator-studio'?(url.searchParams.has('room')?room:{rooms:[room],nextOffset:null}):{rooms:[],notifications:[],ok:true};
     return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
   });
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto('http://127.0.0.1:3413/?anon=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(l=>document.documentElement.lang===l,lang);await p.waitForTimeout(900);
   const entry=await p.locator('body').innerText();console.log('ENTRY',lang,entry.slice(0,140).replaceAll('\n',' | '));
   if(!entry.includes(cat['Create an account']))throw Error('entry translation missing '+lang);
   await p.screenshot({path:'/tmp/qa-entry-'+lang+'.png'});
   await p.goto('http://127.0.0.1:3413/',{waitUntil:'domcontentloaded'});await p.waitForFunction(l=>document.documentElement.lang===l,lang);
   await p.locator('.bottom-nav').first().waitFor({state:'visible',timeout:15000});
   console.log('HOME',lang,(await p.locator('.bottom-nav').first().innerText()).replaceAll('\n',' | '));
   await p.locator('.bottom-nav').first().getByText(cat.Profile,{exact:true}).click();
   await p.getByText(profile.display_name,{exact:false}).first().waitFor({timeout:10000});
   const content=await p.locator('body').innerText();console.log('PROFILE',lang,content.slice(0,240).replaceAll('\n',' | '));
   if(!content.includes(profile.bio)||!content.includes(cat['Edit profile']))throw Error('profile fixture mismatch '+lang);
   const horizontal=await p.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth,dir:document.documentElement.dir}));
   console.log('LAYOUT',lang,horizontal);
   if(horizontal.scroll>horizontal.width+2)throw Error('horizontal overflow '+lang);
   if(horizontal.dir!==(lang==='he'?'rtl':'ltr'))throw Error('document direction mismatch');
   await p.screenshot({path:'/tmp/qa-profile-'+lang+'.png'});
   await p.getByRole('button',{name:'RIVYZA Studio',exact:true}).click();
   await p.getByText(cat['LIVE history'],{exact:true}).waitFor({timeout:8000});
   await p.getByText('QA room title (original)',{exact:true}).click();
   await p.getByText(cat['Large gift moments'],{exact:true}).waitFor({timeout:8000});
   if(!(await p.locator('body').innerText()).includes(cat['No saved video'])&&!(await p.locator('body').innerText()).includes(cat['No events worth 1,000 points or more.']))throw Error('Studio markers missing');
   console.log('STUDIO',lang,'history and detail localized');
   await p.getByRole('button',{name:cat.Back,exact:true}).click();
   await p.getByRole('button',{name:cat.Back,exact:true}).click();
   await p.getByRole('button',{name:cat['Go LIVE'],exact:true}).click();
   await p.getByText(cat['LIVE category'],{exact:true}).waitFor({timeout:8000});
   await p.getByRole('button',{name:cat['🔴 Start my LIVE'],exact:true}).waitFor({timeout:8000});
   console.log('NORMAL LOBBY',lang,'localized; start not pressed');
   await p.getByRole('button',{name:cat['← Back'],exact:true}).click();
   await p.locator('.bottom-nav').first().getByText(cat.Alerts,{exact:true}).click();
   await p.getByText(cat['Activity & followers'],{exact:true}).waitFor({timeout:8000});
   await p.getByText(cat['RIVYZA notifications'],{exact:true}).waitFor({timeout:8000});
   console.log('ALERTS',lang,'localized');
   await p.locator('.bottom-nav').first().getByText(cat.Profile,{exact:true}).click();
   await p.locator('.profile-menu').click();
   const setting=await p.locator('body').innerText();console.log('SETTINGS',lang,setting.slice(0,340).replaceAll('\n',' | '));
   if(!setting.includes(cat.Language))throw Error('language setting not localized');
   await p.getByText(cat.Language,{exact:true}).click();
   console.log('SELECTOR',lang,(await p.locator('.rivyza-sheet-options').innerText()).replaceAll('\n',' | '));
   await p.screenshot({path:'/tmp/qa-settings-'+lang+'.png'});
   const second=lang==='he'?'zh-Hans':'he',secondName=second==='he'?'עברית':'简体中文';
   await p.locator('.rivyza-sheet-options').getByText(secondName,{exact:true}).click();
   await p.waitForFunction(l=>document.documentElement.lang===l,second);
   if(await p.locator('html').getAttribute('dir')!==(second==='he'?'rtl':'ltr'))throw Error('switch direction');
   if(await p.evaluate(()=>localStorage.getItem('rivyza-language'))!==second)throw Error('switch persistence');
   await p.getByText(catalogs[second].Language,{exact:true}).click();
   await p.locator('.rivyza-sheet-options').getByText(lang==='he'?'עברית':'简体中文',{exact:true}).click();
   await p.waitForFunction(l=>document.documentElement.lang===l,lang);
   await p.getByText(cat['Hidden posts'],{exact:true}).first().click();
   await p.getByText(cat['Only you can see this list. Restoring a post allows it to appear again. This does not change who you follow.'],{exact:true}).waitFor({timeout:8000});
   console.log('HIDDEN LIST',lang,'localized');
   await p.locator('.rivyza-sheet-heading button').click();
   const navHome=()=>p.locator('.bottom-nav').first().getByText(cat.Home,{exact:true});
   await navHome().click();
   await p.getByRole('button',{name:cat['Discover people, videos and hashtags']}).click();
   await p.getByRole('dialog',{name:cat.Discover}).waitFor({timeout:8000});
   await p.locator('.rv-discovery-tabs').getByText(cat.Videos,{exact:true}).waitFor({timeout:8000});
   console.log('DISCOVERY',lang,(await p.locator('.rv-discovery-tabs').innerText()).replaceAll('\n',' | '));
   await p.getByRole('dialog',{name:cat.Discover}).getByRole('button',{name:cat.Close}).click();
   await p.locator('.bottom-nav').first().getByText(cat.Friends,{exact:true}).click();
   console.log('FRIENDS',lang,(await p.locator('body').innerText()).slice(0,200).replaceAll('\n',' | '));
   await navHome().click();
   await p.locator('.feed-tabs').getByText(cat.Connections,{exact:true}).click();
   await p.locator('.rivyza-community-tabs').getByText('DJ LIVE',{exact:false}).click();
   await p.getByRole('button',{name:cat['Start DJ LIVE'],exact:false}).waitFor({timeout:8000});
   await p.getByRole('button',{name:cat['Start DJ LIVE'],exact:false}).click();
   await p.getByText(cat['This stream will appear in DJ LIVE.'],{exact:true}).waitFor({timeout:10000});
   await p.getByRole('button',{name:cat['🔴 Start my DJ LIVE'],exact:true}).waitFor({timeout:8000});
   console.log('DJ LOBBY',lang,'localized; start not pressed');
   await p.screenshot({path:'/tmp/qa-dj-lobby-'+lang+'.png'});
   if(errors.length)throw Error(lang+' page errors '+errors.join('; '));await c.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
