const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:834,height:1090},deviceScaleFactor:2,isMobile:true,hasTouch:true});
const user={id:'11111111-1111-1111-1111-111111111111',aud:'authenticated',role:'authenticated',email:'test@example.com',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
const j=o=>Buffer.from(JSON.stringify(o)).toString('base64url'),exp=Math.floor(Date.now()/1000)+9999;
const s={access_token:`${j({alg:'HS256'})}.${j({sub:user.id,exp,role:'authenticated'})}.x`,refresh_token:'r',token_type:'bearer',expires_in:9999,expires_at:exp,user};
await c.route('https://example.supabase.co/**',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:r.request().url().includes('/entitlements')?JSON.stringify([{plan:'lifetime',status:'active',expires_at:null}]):r.request().url().includes('/auth/v1/user')?JSON.stringify(user):r.request().url().includes('/rpc/')?'true':'[]'}));
await c.addCookies([{name:'sb-example-auth-token',value:'base64-'+Buffer.from(JSON.stringify(s)).toString('base64url'),domain:'localhost',path:'/'}]);
await c.addInitScript(s=>{localStorage.setItem('sb-example-auth-token',JSON.stringify(s));localStorage.setItem('sonopass_selected_modality','vascular');localStorage.setItem('sonopass_migration_v1','true');localStorage.setItem('sonopass_stats',JSON.stringify(s.st));localStorage.setItem('sonopass_onboarding',JSON.stringify({examFocus:'vascular',examDate:'2027-02-12',completedAt:'2026-12-01',dailyGoal:10}))},{...s,st:JSON.parse(require('fs').readFileSync('promo/stats.json'))});
await c.addInitScript(()=>{const f=()=>{const e=document.createElement('style');e.textContent='nextjs-portal{display:none!important}*{scrollbar-width:none}';document.head&&document.head.append(e)};document.addEventListener('DOMContentLoaded',f)});
const U='http://localhost:3177';const go=async(n,u,w=2500,f)=>{const p=await c.newPage();try{await p.goto(U+u,{timeout:60000});await p.waitForTimeout(w);if(f)await f(p);await p.screenshot({path:`promo/ipad-${n}.png`});console.log(n,p.url())}catch(e){console.log(n,'ERR',e.message.slice(0,120))}await p.close()};
const L=process.argv.slice(2);const all={
home:()=>go('home','/dashboard',4000),
path:()=>go('path','/lessons',5000,async p=>{await p.screenshot({path:'promo/path-full.png',fullPage:true})}),
lesson:()=>go('lesson','/lessons/lesson?id=vasc-carotid-anatomy',5000),
play:()=>go('play','/lessons/lesson?id=vasc-carotid-anatomy',5000,async p=>{await p.click('[aria-label="Play video lesson"]');await p.waitForTimeout(2500);console.log(JSON.stringify(await p.evaluate(()=>{const r=document.querySelector('video').getBoundingClientRect();return[r.x,r.y,r.width,r.height]})))}),
quiz:()=>go('quiz','/lessons/lesson?id=vasc-carotid-anatomy',5000,async p=>{for(let i=0;i<9;i++){const t=await p.innerText('body');if(/quick check/i.test(t)&&await p.locator('button:has-text("Continue")').count()==0)break;const b=p.locator('button:has-text("Continue"),button:has-text("Start"),button:has-text("Quick check")').last();if(!await b.count())break;await b.click();await p.waitForTimeout(700)}console.log((await p.innerText('body')).slice(0,300))}),
check:()=>go('check','/lessons/checkpoint?part=arteries',5000),
mocks:()=>go('mocks','/exam/mock-exams',4000),
mock:()=>go('mock','/exam/mock-1',4000,async p=>{const b=p.locator('button:has-text("Start"),button:has-text("Begin")').first();if(await b.count()){await b.click();await p.waitForTimeout(1500)}}),
prog:()=>go('prog','/progress',4000)};
await Promise.all((L.length?L:Object.keys(all)).map(k=>all[k]()));await b.close()})()
