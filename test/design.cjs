// 화면과 누르는 느낌을 확인한다. SHOTS=폴더 를 주면 화면을 저장한다.
const {chromium}=require('playwright'),path=require('path'),U='file://'+path.resolve(__dirname,'..')+'/index.html',SH=process.env.SHOTS;
(async()=>{const b=await chromium.launch();let n=0,f=0;const ok=(t,v,x='')=>{v?n++:(f++,console.log('FAIL',t,x))};
const two=n=>String(n).padStart(2,'0'),ALL=[0,1,2,3,4,5,6];
const logs=(to,v=1)=>{const o={};for(let d=new Date(Date.UTC(2027,0,1)),i=0;d<new Date(to+'T00:00Z');d.setUTCDate(d.getUTCDate()+1),i++)if(i%5)o[d.toISOString().slice(0,10)]=v;return o};
const plan=(id,g,t,o={})=>({id,type:'plan',goal:g,title:t,kind:'habit',days:ALL,target:1,unit:'',icon:'smile',start:'2027-01-01',end:'2027-12-31',status:'now',log:{},steps:[],made:9,...o});
const busy=(k,log)=>{const G=[['dumbbell','운동하기',0],['book-open','책 읽기',4],['piggy-bank','돈 모으기',2],['graduation-cap','자격증 따기',1],['moon','일찍 자기',6]].slice(0,k),a=[];
  G.forEach(([i,t,c],j)=>{a.push({id:'g'+j,type:'goal',title:t,icon:i,color:c,made:j+1});for(let m=0;m<(j<2?3:2);m++)a.push(plan(`p${j}${m}`,'g'+j,['매일 조금씩 하기','물 마시기','자기 전에 정리하기'][m],{when:'저녁 먹고',made:20+j*3+m,log:log?logs('2027-03-12',m===1?6:1):{},...(m===1?{target:6,unit:'잔',icon:'glass-water'}:{})}))});return a};
async function open(data,o={},at='2027-03-12T03:00:00Z'){const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',...o});c.setDefaultTimeout(4000);const p=await c.newPage();p.on('pageerror',e=>{f++;console.log('ERR',e.message)});
  await p.clock.install({time:new Date(at)});await p.goto(U);if(data){await p.evaluate(d=>{localStorage['plan-2027']=JSON.stringify(d);localStorage['plan-2027-saved']='2027-03-12'},data);await p.reload()}return p}
const T=(p,s)=>p.locator(s).textContent(),shot=(p,n,o)=>SH&&p.screenshot({path:`${SH}/d-${n}.png`,...o});

// 1. 카드: 상자와 상자 사이에 칸이 삐져나오지 않는다
for(const k of[1,2,3,4,5]){const p=await open(busy(k,1));await p.click('#t-share');await p.click('label:has(#sm-now)');for(const z of['card','bg']){await p.click(`label:has(#sz-${z})`);
  ok(`card ${k} ${z}`,await p.evaluate(()=>{const c=document.getElementById('cv'),x=c.getContext('2d'),w=(X,Y)=>{const d=x.getImageData(X,Y,1,1).data;return d[0]+d[1]+d[2]};let bad=0,last=0;
    for(let y=300;y<c.height-130;y++){const inside=w(974,y)>700;if(inside)last=y;if(!inside&&last&&y>last+4&&y<last+20)for(let X=130;X<960;X+=6)if(w(X,y)>120)bad++}return !bad&&last>0}));
  if(SH&&k>2)await p.locator('#cv').screenshot({path:`${SH}/d-card${k}${z}.png`})}await p.context().close()}

// 2. 화면: 보이는 개수, 넘침, 글자 대비
for(const cs of['light','dark']){const p=await open(busy(5,1),{colorScheme:cs});
  ok('7 tiles '+cs,await p.evaluate(()=>{const e=document.getElementById('nav').getBoundingClientRect().top;return[...document.querySelectorAll('.tile')].filter(t=>t.getBoundingClientRect().bottom<=e).length})>=7);
  await p.click('.hit >> nth=0');for(let i=0;i<2;i++)await p.click('.hit >> nth=1');await p.waitForTimeout(700);await shot(p,'today-'+cs);
  const low=()=>p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return[...cv.getImageData(0,0,1,1).data]},L=c=>{const[a,b,d]=c.map(v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a+.7152*b+.0722*d},out=[];
    for(const e of document.querySelectorAll('main *')){if(!e.checkVisibility()||e.closest(':disabled,.last,.hit,canvas')||![...e.childNodes].some(n=>n.nodeType===3&&n.data.trim()))continue;let q=e,bg;for(;q;q=q.parentElement){const s=getComputedStyle(q);if(s.backgroundImage!=='none'&&q.classList.contains('on')){bg=rgb(s.backgroundImage.match(/gradient\((.+?\)|#\w+)/)[1]);break}const c=rgb(s.backgroundColor);if(c[3]===255){bg=c;break}}if(!bg)continue;const a=L(rgb(getComputedStyle(e).color).slice(0,3)),z=L(bg.slice(0,3)),r=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);if(r<4.5)out.push(e.textContent.slice(0,12)+' '+r.toFixed(2))}return out});
  for(const t of['today','goals','log','share']){await p.click('#t-'+t);const l=await low();ok(`contrast ${cs} ${t}`,!l.length,l.slice(0,4));if(t!=='today')await shot(p,t+'-'+cs,{fullPage:t!=='share'});for(const w of[320,1200]){await p.setViewportSize({width:w,height:844});ok(`overflow ${w} ${t}`,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}await p.setViewportSize({width:390,height:844})}
  // 6, 7. 기록은 접혀 있고, 카카오톡 단추는 바로 보인다
  await p.click('#t-log');const h=await p.evaluate(()=>document.documentElement.scrollHeight);ok('log short',h<=1700,h);await p.click('#k-g0');await p.click('#mprev');ok('fold stays open',await p.isVisible('#e-p00'));
  await p.click('#t-share');ok('kakao in view',await p.evaluate(()=>document.getElementById('kakao').getBoundingClientRect().bottom<=document.getElementById('nav').getBoundingClientRect().top));await p.click('label:has(#sz-bg)');ok('kakao in view tall',await p.evaluate(()=>document.getElementById('kakao').getBoundingClientRect().bottom<=document.getElementById('nav').getBoundingClientRect().top));await p.context().close()}

// 3, 8. 체크
{const p=await open(busy(1,1)),party=()=>p.locator('#party i').count();const first=await p.locator('.tile').first().getAttribute('data-id');
  await p.click('#h-p00');ok('last 7',await p.locator('#o-p00 .last i').count()===7&&await p.locator('#o-p00 .last .y').count()<7);await shot(p,'check');ok('stays in place',await p.locator('.tile').first().getAttribute('data-id')===first);
  await p.clock.runFor(2500);ok('last 7 gone',await p.locator('.last').count()===0);for(let i=0;i<6;i++)await p.click('#h-p01');
  await p.click('#h-p01');ok('full stays',await p.locator('.tile.on').count()===2&&(await T(p,'#toast')).includes('한 번 빼기'));await p.click('#toast button');ok('one less',(await T(p,'#h-p01')).includes('5/6'));await p.click('#h-p01');
  await p.click('#t-goals');await p.click('#t-today');ok('done goes last',await p.locator('.tile').first().getAttribute('data-id')==='p02');
  ok('no party yet',await party()===0);await p.click('#h-p02');ok('party',await party()===36);await p.clock.runFor(3000);await p.click('#h-p02');await p.click('#h-p02');ok('party once a day',await party()===0);await p.reload();await p.click('#h-p02');await p.click('#h-p02');ok('party once after reload',await party()===0);await p.context().close()}
{const p=await open([plan('a','','물 마시기')]);await p.click('#h-a');ok('no party for one',await p.locator('#party i').count()===0);await p.click('#h-a');ok('single toggles off',await p.locator('.tile.on').count()===0);await p.context().close()}
{const p=await open(busy(1),{reducedMotion:'reduce'});await p.click('#h-p00');ok('reduced motion',await p.evaluate(()=>document.querySelector('.tile.pop .hit')?.getAnimations({subtree:true}).length===0));await p.context().close()}

// 4. 어느 요일에 시작해도 첫 화면이 비지 않는다
for(let d=7;d<14;d++){const p=await open(null,{},`2027-03-${two(d)}T03:00:00Z`);ok('no tip first',!await p.isVisible('#tip'));await p.click('[data-tpl="0"]');if(d===13)await shot(p,'form');ok('save in view',await p.evaluate(()=>document.querySelector('#gform .main').getBoundingClientRect().bottom<=innerHeight));await p.click('#gform .main');
  const off=![1,3,5].includes(new Date(Date.UTC(2027,2,d)).getUTCDay()),s=await T(p,'#none');ok('first day '+d,off?s.includes('첫날은')&&s.includes('10분 걷기')&&(await T(p,'#toast')).includes('첫날은'):await p.locator('#list .tile').count()===1,s);
  if(d===13){ok('saturday says monday',s.includes('첫날은 월요일이에요'));await shot(p,'saturday');await p.click('[data-try]');ok('try today',await p.locator('#list .tile.on').count()===1&&await p.locator('[data-try]').count()===0);await p.click('#list .hit');ok('undo try',await p.locator('[data-try]').count()===1)}await p.context().close()}

// 쉬는 날 미리 하기: 하나를 눌러도 나머지가 남고 배지를 알린다
{const p=await open([plan('a','','걷기',{days:[1]}),plan('b','','읽기',{days:[1],target:3})]);await p.click('#try-b');ok('try keeps others',await p.locator('[data-try]').count()===1&&(await T(p,'#toast')).includes('첫 체크'));await p.click('#try-a');ok('no empty heading',!(await T(p,'#none')).trim());await p.context().close()}
// light-dark()를 모르는 브라우저
for(const cs of['light','dark']){const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',colorScheme:cs}),p=await c.newPage();p.on('pageerror',e=>{f++;console.log('ERR',e.message)});await p.addInitScript(()=>{CSS.supports=()=>false});await p.clock.install({time:new Date('2027-03-12T03:00:00Z')});await p.goto(U);await p.evaluate(d=>localStorage['plan-2027']=JSON.stringify(d),busy(2,1));await p.reload();
  ok('no light-dark '+cs,await p.evaluate(()=>!document.querySelector('style').textContent.includes('light-dark(')&&![...document.querySelectorAll('[style]')].some(e=>e.getAttribute('style').includes('light-dark('))));const g=await p.evaluate(()=>[getComputedStyle(document.querySelector('.d.full')).backgroundColor,getComputedStyle(document.getElementById('nav')).backgroundColor]);ok('old colors '+cs,g.join()===(cs==='light'?'rgb(47, 122, 87),rgb(255, 255, 255)':'rgb(124, 196, 160),rgb(29, 29, 32)'),g);await shot(p,'old-'+cs);await c.close()}
// 320px
{const p=await open(busy(1,1),{viewport:{width:320,height:640}});await p.evaluate(()=>localStorage.removeItem('plan-2027-saved'));await p.reload();ok('tip one row',await p.evaluate(()=>{const[a,,c]=document.getElementById('tip').children,r=a.getBoundingClientRect(),s=c.getBoundingClientRect();return s.top<r.bottom&&s.left>r.right}));await p.click('#t-share');ok('save label one line',await p.evaluate(()=>document.getElementById('saveimg').offsetHeight<=46));await p.context().close()}

// 5. 안내 카드
{const p=await open(busy(1,1));await p.evaluate(()=>localStorage.removeItem('plan-2027-saved'));await p.reload();ok('tip below list',await p.evaluate(()=>document.getElementById('tip').getBoundingClientRect().top>=document.getElementById('list').getBoundingClientRect().bottom)&&!await p.isVisible('#note'));await p.click('#tip .ico');await p.reload();ok('tip closed',!await p.isVisible('#tip'));
  await p.clock.setFixedTime(new Date('2027-03-20T03:00:00Z'));await p.reload();ok('tip back after a week',await p.isVisible('#tip'));await p.context().close()}
console.log('pass',n,'fail',f);await b.close();process.exit(f?1:0)})().catch(e=>{console.log('CRASH',e.message.slice(0,400));process.exit(1)});
