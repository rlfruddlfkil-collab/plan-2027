// 톡캘린더 알림, 연속 계산, 기록 보호 시험. 카카오 서버는 흉내 낸 것이라 실제 전송은 확인하지 않는다.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const R=path.resolve(__dirname,'..'),SH=process.env.SHOTS,O='https://plan.example/plan-2027/';
let n=0,f=0;const ok=(t,v,x='')=>{v?n++:(f++,console.log('FAIL',t,x))};
(async()=>{const b=await chromium.launch();
const open=async(opt={},now='2027-03-12T03:00:00Z')=>{const c=await b.newContext({viewport:{width:390,height:780},timezoneId:'Asia/Seoul',serviceWorkers:'block',...opt});c.setDefaultTimeout(4000);
  const K={cals:{},ev:{},calls:[],n:0,challenge:'',fail:0,tokens:0,deny:false,back:null};
  await c.route('https://plan.example/**',r=>{const u=new URL(r.request().url()).pathname.replace('/plan-2027/','/');const p=R+(u==='/'?'/index.html':u);if(!fs.existsSync(p))return r.fulfill({status:404});
    if(p.endsWith('index.html'))return r.fulfill({contentType:'text/html',body:fs.readFileSync(p,'utf8').replace(/const KAKAO_REST='[^']*'/,"const KAKAO_REST='testkey'")});r.fulfill({path:p})});
  const H={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},J=(r,o,s=200)=>r.fulfill({status:s,headers:H,contentType:'application/json',body:JSON.stringify(o)});
  await c.route('https://kauth.kakao.com/**',r=>{const q=r.request(),u=new URL(q.url());if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
    if(u.pathname==='/oauth/authorize'){K.auth=Object.fromEntries(u.searchParams);const back=new URL(u.searchParams.get('redirect_uri'));if(K.deny)back.searchParams.set('error','access_denied');else back.searchParams.set('code','c1');back.searchParams.set('state',K.back||u.searchParams.get('state'));return r.fulfill({contentType:'text/html',body:`<script>location.replace(${JSON.stringify(back.href)})</script>`})}
    const d=Object.fromEntries(new URLSearchParams(q.postData()));K.tokens++;K.tok=d;if(d.grant_type==='authorization_code'&&crypto.createHash('sha256').update(d.code_verifier).digest('base64url')!==K.auth.code_challenge)return J(r,{error_code:'PKCE'},400);
    if(d.grant_type==='refresh_token'&&K.dead)return J(r,{error_code:'KOE322'},400);J(r,{access_token:'a'+K.tokens,expires_in:21599,refresh_token:'r1',refresh_token_expires_in:5184000})});
  await c.route('https://kapi.kakao.com/**',async r=>{const q=r.request(),u=new URL(q.url());if(q.method()==='OPTIONS')return r.fulfill({status:200,headers:H});
    const d=Object.fromEntries(q.method()==='POST'?new URLSearchParams(q.postData()||''):u.searchParams),p=u.pathname;K.calls.push(q.method()+' '+p);if(K.fail)return J(r,{msg:'x',code:-401},K.fail);if(K.expire){K.expire=0;return J(r,{code:-401},401)}
    if(p.endsWith('/calendars'))return J(r,{calendars:[{id:'primary'},...Object.entries(K.cals).map(([id,name])=>({id,name}))]});
    if(p.endsWith('/create/calendar')){const id='user_'+ ++K.n;K.cals[id]=d.name;return J(r,{calendar_id:id})}
    if(p.endsWith('/delete/calendar')){if(!K.cals[d.calendar_id])return J(r,{},404);delete K.cals[d.calendar_id];for(const i in K.ev)if(K.ev[i].cal===d.calendar_id)delete K.ev[i];return J(r,{calendar_id:d.calendar_id})}
    if(p.endsWith('/create/event')){const id='e'+ ++K.n,e=JSON.parse(d.event);if([...e.title].length>50||!K.cals[d.calendar_id])return J(r,{},400);K.ev[id]={cal:d.calendar_id,...e};return J(r,{event_id:id})}
    if(p.endsWith('/update/event/host')){if(!K.ev[d.event_id])return J(r,{},404);Object.assign(K.ev[d.event_id],JSON.parse(d.event));return J(r,{event_id:d.event_id})}
    if(p.endsWith('/delete/event')){delete K.ev[d.event_id];return J(r,{})}J(r,{id:1})});
  const p=await c.newPage();p.on('pageerror',e=>{f++;console.log('ERR',e.message)});await p.clock.install({time:new Date(now)});return{c,p,K}};
const T=(p,s)=>p.locator(s).first().textContent(),settle=async p=>{await p.clock.runFor(1500);await p.waitForTimeout(350)};
const plan=(o={})=>({id:'p1',type:'plan',goal:'g',title:'물 마시기',kind:'habit',days:[0,1,2,3,4,5,6],target:1,start:'2027-01-01',end:'2027-12-31',status:'now',log:{},steps:[],made:2,...o}),goal={id:'g',type:'goal',title:'운동하기',color:0,icon:'target',made:1};
const logs=(a,z,skip=[])=>{const l={};for(let d=new Date(a+'T00:00Z');d<=new Date(z+'T00:00Z');d.setUTCDate(d.getUTCDate()+1)){const k=d.toISOString().slice(0,10);if(!skip.includes(k))l[k]=1}return l};
const put=(p,l)=>p.evaluate(l=>localStorage['plan-2027']=JSON.stringify(l),l),num=async p=>{await p.click('#t-log');return parseInt(await T(p,'#stat b'))};

const A=(async()=>{const{p,K,c}=await open();await p.goto(O);await put(p,[goal,plan(),plan({id:'p2',title:'10분 걷기',days:[1,3,5],made:3})]);await p.reload();
  await p.click('#t-share');ok('login shown',await p.isVisible('#talkin')&&!await p.isVisible('#talktime'));if(SH)await p.locator('#talkbox').screenshot({path:SH+'/k1.png'});
  await p.click('#talkin');await p.waitForURL(O);await settle(p);ok('pkce',K.auth.code_challenge_method==='S256'&&K.auth.scope==='talk_calendar'&&K.auth.redirect_uri===O);ok('url clean',p.url()===O);ok('connected',await p.isVisible('#talktime'),await T(p,'#talkmsg'));
  const E=()=>Object.values(K.ev),on=k=>E().find(e=>e.time.start_at.startsWith(k));await settle(p);ok('14 days',E().length===14,E().length);ok('9pm KST',!!on('2027-03-12T12:00:00Z'));ok('today title',on('2027-03-12').title==='오늘 할 일 2개, 체크했나요?',on('2027-03-12').title);ok('tue one',on('2027-03-16').title.includes('1개'));ok('reminder',on('2027-03-12').reminders[0]===0);
  if(SH)await p.locator('#talkbox').screenshot({path:SH+'/k2.png'});
  await p.click('#t-today');let m=K.calls.length;await p.locator('.tile:has-text("10분 걷기") .hit').click();await settle(p);ok('title after check',on('2027-03-12').title==='오늘 2개 중 1개 했어요. 남은 것: 물 마시기',on('2027-03-12').title);ok('one call per check',K.calls.length-m===1,K.calls.slice(m));
  await p.locator('.tile:has-text("물 마시기") .hit').click();await settle(p);ok('all done',on('2027-03-12').title==='오늘 2개 다 했어요');
  m=K.calls.length;await p.reload();await settle(p);ok('no repeat',K.calls.length===m,K.calls.slice(m));
  await p.click('#t-share');await p.fill('#talktime','20:30');await settle(p);await settle(p);ok('time change',E().length===14&&!!on('2027-03-12T11:30:00Z'));
  K.expire=1;const tk=K.tokens;await p.click('#t-today');await p.locator('.hit').first().click();await settle(p);ok('refresh on 401',K.tokens===tk+1&&K.tok.grant_type==='refresh_token'&&on('2027-03-12').title.includes('1개 했어요'));
  await c.setOffline(false);K.fail=500;await p.locator('.hit').first().click();await settle(p);await p.click('#t-share');ok('fail message',(await T(p,'#talkmsg')).includes('다시 해 볼게요'));K.fail=0;await p.click('#t-today');await settle(p);ok('recovers',on('2027-03-12').title.includes('다 했어요'));await p.click('#t-share');ok('message cleared',!(await T(p,'#talkmsg')).includes('다시 해 볼게요'));
  ok('token not in backup',!(await p.evaluate(()=>{document.getElementById('backup').click();return localStorage['plan-2027']})).includes('r1'));await p.click('#ddata [data-close]');
  await p.click('#talkoff');await p.waitForTimeout(300);ok('off',E().length===0&&!Object.keys(K.cals).length&&K.calls.at(-1)==='POST /v1/user/unlink'&&await p.isVisible('#talkin')&&!(await p.evaluate(()=>localStorage['plan-2027-talk'])));
  K.cals.user_old='2027 목표';await p.click('#talkin');await p.waitForURL(O);await settle(p);await settle(p);ok('replaces old calendar',!K.cals.user_old&&Object.keys(K.cals).length===1);
  K.dead=1;K.expire=1;await p.click('#t-today');await p.locator('.hit').first().click();await settle(p);await p.click('#t-share');ok('login lost',(await T(p,'#talkmsg')).includes('끊겼어요')&&await p.isVisible('#talkin'))})();
const B=(async()=>{const{p,K}=await open();await p.goto(O);await p.click('#t-share');K.deny=true;await p.click('#talkin');await p.waitForURL(O);await p.waitForTimeout(200);ok('deny',(await T(p,'#talkmsg')).includes('취소')&&K.tokens===0);K.deny=false;K.back='evil';await p.click('#talkin');await p.waitForURL(O);await p.waitForTimeout(200);ok('bad state',(await T(p,'#talkmsg')).includes('돌아온 창')&&K.tokens===0)
  K.back=null;K.fail=403;await p.click('#talkin');await p.waitForURL(O);await p.waitForTimeout(300);ok('not member',(await T(p,'#talkmsg')).includes('등록된 사람'));ok('no half login',await p.isVisible('#talkin'))})();
const C=(async()=>{const{p}=await open();await p.goto(O);const go=async l=>{await put(p,[goal,...l]);await p.reload();return num(p)},z='2027-03-11';
  ok('streak plain',await go([plan({log:logs('2027-03-02',z)})])===10);
  ok('one free day a week',await go([plan({log:logs('2027-03-01',z,['2027-03-09'])})])===10);ok('pass text',(await T(p,'#pass')).includes('썼어요'));
  ok('two misses break',await go([plan({log:logs('2027-03-01',z,['2027-03-08','2027-03-10'])})])===2);
  const L=logs('2027-02-20',z,['2027-03-01','2027-03-03']);const before=await go([plan({log:L})]);await p.click('#t-goals');await p.click('#l-p1');await p.click('#i-next');await p.click('#i-x');ok('pause keeps streak',await num(p)===before,before);
  await p.clock.setFixedTime(new Date('2027-03-20T03:00:00Z'));await p.reload();ok('still same while resting',await num(p)===before);await p.click('#t-goals');await p.click('#l-p1');await p.click('#i-now');await p.click('#i-x');ok('resume keeps streak',await num(p)===before,await num(p));
  await p.clock.setFixedTime(new Date('2027-03-12T03:00:00Z'));const mwf={};for(const k of Object.keys(logs('2027-02-15',z)))if([1,3,5].includes(new Date(k).getUTCDay()))mwf[k]=1;const s0=await go([plan({days:[1,3,5],log:mwf})]);
  await p.click('#t-goals');await p.click('#l-p1');await p.click('#i-edit');for(const d of[0,2,4,6])await p.click(`label:has(#w${d})`);await p.fill('#f-target','3');await p.click('#pform .main');const s1=await num(p);ok('rule change keeps streak',s0>5&&s1===s0,[s0,s1]);
  await p.click('#t-today');ok('new rule today',(await T(p,'.hit')).includes('0/3'));await go([plan({log:logs('2027-03-02','2027-03-10')})]);await p.click('#t-today');ok('rest line',(await T(p,'#rest')).includes('9일 연속'),await T(p,'#rest'));
  await p.evaluate(()=>localStorage['plan-2027']='[{"id":"x",');await p.reload();ok('broken restored',(await T(p,'#note')).includes('멀쩡했던')&&await p.locator('.tile').count()===1);ok('broken kept',await p.evaluate(()=>localStorage['plan-2027-broken'])==='[{"id":"x",')
  await p.click('.hit');await p.reload();ok('saves again, backup nudge',(await T(p,'#note')).includes('백업한 지'),await T(p,'#note'));
  await p.click('#t-share');ok('never backed up',(await T(p,'#lastb')).includes('없어요'));await p.click('#backup');const[d]=await Promise.all([p.waitForEvent('download'),p.click('#bfile')]);const file=await d.path();ok('backup date',(await T(p,'#lastb')).includes('오늘'));
  await p.evaluate(()=>{localStorage.removeItem('plan-2027');localStorage.removeItem('plan-2027-good')});await p.reload();await p.click('#t-share');await p.click('#backup');await p.setInputFiles('#bpick',{name:'b.json',mimeType:'application/json',buffer:fs.readFileSync(file)});await p.waitForTimeout(200);ok('file restore',(await T(p,'#bmsg')).includes('2개'));if(SH)await p.screenshot({path:SH+'/k3.png'})})();
const D=(async()=>{const{p}=await open({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'});await p.goto(O);ok('home hint',(await T(p,'#note')).includes('홈 화면'));await p.click('#note button');await p.waitForTimeout(100);if(SH)await p.screenshot({path:SH+'/k4.png'});ok('no old data text',!await p.isVisible('#homeold'));await p.click('#homeok');await p.reload();ok('hint once',!await p.isVisible('#note'));
  for(const w of[320,390])for(const t of['today','goals','log','share']){await p.setViewportSize({width:w,height:780});await p.click('#t-'+t);ok('overflow '+w+t,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}})();
for(const r of await Promise.allSettled([A,B,C,D]))if(r.status==='rejected'){f++;console.log('CRASH',r.reason.message.slice(0,400))}
console.log('pass',n,'fail',f);await b.close();process.exit(f?1:0)})();
