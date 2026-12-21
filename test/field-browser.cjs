const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
const toURL=file=>require('node:url').pathToFileURL(require('node:path').resolve('field-guide/'+file)).href;
fs.mkdirSync('reports',{recursive:true});
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await b.newPage({viewport:{width:1380,height:1120},reducedMotion:'reduce'});
 const errors=[];page.setDefaultTimeout(7000);
 page.on('pageerror',e=>errors.push(e.message));
 let weather='rain';
 await page.route('https://api.open-meteo.com/**',route=>weather==='error'?route.abort():route.fulfill({headers:{'access-control-allow-origin':'*'},json:{current:{weather_code:51,time:Math.round(Date.now()/1000)}}}));
 const layout=async name=>{
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode()))});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+name);
 };
 const shot=async(name,fullPage=false)=>{
    await layout(name);await page.screenshot({path:'reports/'+name+'.png',fullPage});
 };
 const click=s=>page.click(s), count=s=>page.locator(s).count(), url=toURL('index.html');
 await page.goto(url);

 const nums=await page.evaluate(()=>[GUIDE.places.length,GUIDE.places.filter(p=>p.gu).length,GUIDE.places.filter(p=>p.repeatSources>=2).length]);
 const amount=async(n)=>assert.equal(Number(await page.textContent('#number')),n);
 await shot('seoul-cover');await amount(75);
 assert.ok(await page.evaluate(()=>document.fonts.check('16px Pretendard')));
 const short=await page.evaluate(()=>GUIDE.walks.filter(w=>w.minutes<=15).length);
 assert.ok(short>0&&short<75);
 await click('[data-course="short"]');await amount(short);
 await click('[data-course="long"]');await amount(75-short);
 for(const key of ['alley','green','culture']){
   await click('[data-course="'+key+'"]');
   const n=await count('.routeChoice');
   assert.ok(n>0&&n<75);await amount(n);
 }
 await click('#clear');await amount(75);
 assert.equal(await count('.cityMap [data-gu]'),25);
 await page.locator('[data-gu="마포구"]').press('Enter');await amount(3);
 assert.equal(await page.inputValue('#group'),'마포구');
 await click('[data-layout="compact"]');assert.equal(await count('.compact .routeChoice'),3);
 await page.reload();await page.waitForSelector('.compact .routeChoice');
 await click('[data-layout="grid"]');await click('#clear');await amount(75);
 await click('.whyVerified summary');assert.equal(await count('.whyVerified[open]'),1);
 assert.match(await page.textContent('.whyVerified p'),/재게시/);
 await click('.whyVerified summary');
 await click('[data-slide="1"]');assert.equal(await page.getAttribute('.tourGo','href'),'#walk-jongno');
 await click('[data-slide="-1"]');
 assert.equal(await count('#group option'),26);
 assert.equal(await count('.districtShelf'),25);
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.smallMap')].every(svg=>svg.querySelector('circle:last-child').getAttribute('fill')==='#b54b27')));
 await page.selectOption('#group','동작구');await amount(3);
 assert.equal(await count('.routeChoice'),3);
 await page.selectOption('#group','강동구');await amount(3);
 await page.locator('#filters').evaluate(el=>el.scrollIntoView());await shot('seoul-compare');
 await click('.routeChoice a[href="#walk-gangdong-amsa"]');await page.waitForSelector('.walkPeers');
 assert.equal(await count('.walkPeers a'),3);
 await page.locator('.quickProof summary').first().click();assert.ok(await count('.quickProof[open]'));assert.match(await page.textContent('.quickProof[open] summary'), /2개 플랫폼/);
 await click('.walkPeers a[href="#walk-gangdong-seongnae"]');
 await page.waitForSelector('.walkPeers a[aria-current][href="#walk-gangdong-seongnae"]');
 assert.equal(await page.getAttribute('.stop h3 a','href'),'#e-hiddenbrown');
 await click('.stop h3 a');await page.waitForSelector('.walkTo');
 assert.equal(await page.getAttribute('.walkTo','href'),'#walk-gangdong-seongnae');
 await click('#back');await page.waitForSelector('.cards');await amount(3);
 await click('#clear');await page.fill('#query','Bangi-dong');await amount(1);
 await page.fill('#query','비지 뼈전골');await amount(1);
 await click('#clear');await page.fill('#query','정동국시');await amount(1);
 await click('#clear');await click('[data-mode="catalog"]');await amount(729);
 assert.equal(await count('.index section'),24);await click('#more');assert.equal(await count('.index section'),48);
 await click('[data-cat="park"]');await amount(154);
 await click('[data-cat="market"]');await amount(575);
 await click('[data-mode="places"]');await amount(nums[1]);
 await page.check('#repeatOnly');await amount(nums[2]);
 await click('#clear');await page.selectOption('#group','중구');await page.fill('#query','정동국시');await amount(1);
 await click('#logo');await page.setViewportSize({width:390,height:844});await shot('seoul-phone');
 await click('#mapOpen');await shot('seoul-mapPicker');
 await click('[data-gu="마포구"]');await amount(3);assert.equal(await page.getAttribute('#mapOpen','aria-expanded'),'false');await shot('seoul-mapo');
 await click('#logo');
 await click('.tourGo');await page.waitForSelector('.walkview');assert.equal(await count('.stop'),4);
 await page.locator('.walkleft h1').evaluate(el=>el.scrollIntoView());await shot('seoul-map');
 await click('[data-stop="2"]');assert.equal(await page.getAttribute(':focus','href'),'#jd-guksi');
 await page.locator('.stops').evaluate(el=>el.scrollIntoView());await shot('seoul-walk');
 await click('[data-pack]');await click('.stop h3 a[href="#jd-guksi"]');
 await page.waitForSelector('.proof');await page.waitForFunction(()=>document.querySelector('#toast').textContent==='');
 await page.locator('.order').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-16));await shot('seoul-meal');
 assert.ok((await page.textContent('.korean')).includes('주세요'));
 assert.equal(await count('.evidenceCount'),1);
 await click('#language');assert.match(await page.textContent('.kname'),/정동국시/);await page.locator('.order').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-16));await shot('seoul-order');await click('#language');
 await page.reload();await click('#star');await page.waitForSelector('.cards');await amount(4);
 await click('#logo');await click('#national');await amount(nums[0]);
 await page.selectOption('#region','강원');await amount(50);
  await click('[data-shift="1"]');await page.waitForSelector('[data-tune="songjeong"]');
 assert.equal(await page.textContent('.track b'),'wave');
 await click('[data-sky="2"]');assert.equal(await page.textContent('.track b'),'비도 오고 그래서');
 await click('[data-sky="0"]');await click('#live');await page.waitForSelector('.tune a[href*="open-meteo"]');
 assert.equal(await page.textContent('.track b'),'비도 오고 그래서');
 weather='error';await click('[data-sky="3"]');await click('#live');await page.waitForFunction(()=>document.querySelector('.tune .small').textContent.includes('못했어요'));
 assert.equal(await page.textContent('.track b'),'밤편지');
 await page.selectOption('#mood','2');await click('[data-shift="-1"]');
 console.log('PASS photo credits/data, weather selection, mocked API success and failure');
 await page.selectOption('#group','북부');assert.equal(await count('article'),13);
 await page.selectOption('#zone','주문진');assert.equal(await count('article'),6);
 await click('[data-cat="cafe"]');assert.equal(await count('article'),1);
 await click('#clear');assert.equal(await count('article'),50);
 await page.fill('#query','흑임자');assert.ok(await count('article')>=1);
 await page.fill('#query','no-such-place');assert.equal(await count('article'),0);
 await page.fill('#query','');await click('[data-cat="food"]');assert.equal(await count('article'),12);
 await click('article a[href="#tofu"]');await page.waitForSelector('.evidence');
 assert.ok((await page.textContent('.check')).includes('수요일'));

 await click('#back');await page.waitForSelector('.cards');await amount(12);
 await click('#logo');await click('#type');await page.selectOption('#family','serif');await page.locator('#size').fill('21');await click('.close');
 await page.reload();assert.equal(await page.getAttribute('body','data-font'),'serif');
 for(const lang of ['ko','en']){
    if(lang==='en')await click('#language');
    for(const width of [320,390,768,1200]){
      await page.setViewportSize({width,height:828});await layout('home '+lang+width);
      for(const [id,selector] of [['walk-jung','.walkview'],['jd-guksi','.proof'],['halla','.check']]){
       await page.goto(url+'#'+id);await page.waitForSelector(selector);await layout(lang+id+width);
      }
      await page.goto(url);await page.waitForSelector('.edition');
    }
 }
 console.log('PASS filters, saved, English and Korean, 21px, four widths');
 await click('#type');await click('#normal');await click('.close');
 await page.setViewportSize({width:390,height:844});
 for(const lang of ['en','ko']){
    if(lang==='ko')await click('#language');
    const issues=await page.evaluate(()=>{
      const bad=[];
      for(const p of GUIDE.places){
        detail(p);
        if(!document.querySelector('.check')||!document.querySelector('a[href*="map.naver.com"]')||
           document.querySelectorAll('.evidence .ref a').length!==p.refs.length||
           (p.menu&&!document.querySelector('.proof'))||document.documentElement.scrollWidth>innerWidth+1||
           /undefined|\[object Object\]/.test(document.querySelector('main').innerText))bad.push(p.id);
      }
      for(const w of GUIDE.walks){
         drawWalk(w);
         if(document.querySelectorAll('.walkPeers a').length!==3||document.querySelectorAll('.quickProof').length<2||document.querySelectorAll('.routeKeys button').length!==w.route.length||!document.querySelector('.trace')||document.querySelectorAll('.byFoot a[href*="map.kakao.com/link/by/walk/"]').length!==w.route.length-1||document.querySelectorAll('.stop').length!==w.route.length||document.documentElement.scrollWidth>innerWidth+1||document.querySelector('main').innerText.includes('undefined'))bad.push(w.id);
      }
      render();
      return bad;
    });assert.deepEqual(issues,[],lang+': '+issues.join(' '));
 }
 await page.setViewportSize({width:1230,height:860});
 await page.goto(toURL('desk.html'));await page.waitForSelector('#rows .row');
 assert.equal(await count('#rows .row'),427);await shot('seoul-desk');
 const [download]=await Promise.all([page.waitForEvent('download'),click('#export')]);
 await download.saveAs('reports/seoul-coverage.csv');
 assert.equal(fs.readFileSync('reports/seoul-coverage.csv','utf8').trim().split('\n').length,428);
 await click('[data-a="마포구"]');await page.fill('#search','망원');assert.ok(await count('#rows .row')>=2);
 await page.selectOption('#status','summary');assert.equal(await count('#rows .row'),25);await shot('seoul-summary');
 await page.selectOption('#status','legs');assert.equal(await count('#rows .row'),75);await shot('seoul-districts-walking');
 await page.selectOption('#status','places');assert.equal(await count('#rows .row'),nums[1]);
 await page.selectOption('#status','food');assert.ok(await count('#rows .row')>=150);
 const [foodList]=await Promise.all([page.waitForEvent('download'),click('#export')]);
 await foodList.saveAs('reports/seoul-meals.csv');
 await page.setViewportSize({width:375,height:812});await layout('desk');
 const panels=[['phone','서울 동네 산책'],['mapPicker','지도에서 동네 찾기'],['newMeal','다시 찾은 손님의 이야기']];
 await page.setViewportSize({width:390,height:844});await page.goto(url);await page.waitForSelector('#group');
 await page.selectOption('#group','강동구');
 await page.locator('.courseChoices').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-16));await shot('seoul-choices');
 await page.goto(url+'#walk-gangdong-amsa');await page.waitForSelector('.walkmap');
 await page.locator('.walkleft h1').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-48));await shot('seoul-newMap');
 await page.locator('.stops').evaluate(el=>el.scrollIntoView());await shot('seoul-newWalk');
 await page.goto(url+'#walk-jangan-skewers');await page.waitForSelector('.walkview');
 assert.ok((await page.textContent('.stops')).includes('정화'));
 await page.locator('.quickProof summary').last().click();
 await page.locator('.quickProof[open]').evaluate(el=>el.scrollIntoView({block:'center'}));await shot('seoul-returns');
 await page.goto(url+'#dc-gobau');await page.waitForSelector('.proof');await page.locator('.order').evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-16));await shot('seoul-newMeal');
 await page.setViewportSize({width:1380,height:1070});await page.goto(url+'#walk-gangdong-amsa');await page.waitForSelector('.walkmap');await shot('seoul-desktop-walk');
  const gallery=await b.newPage({viewport:{width:1320,height:1040},deviceScaleFactor:1});
 await gallery.goto(toURL('index.html'));
 await gallery.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8">
 <style>
 @font-face{font-family:P;src:url("assets/PretendardVariable.woff2")}
 body{background:#f2f0e9;color:#172038;font-family:P;margin:0;padding:39px 48px}
 header,main{display:flex;align-items:baseline;justify-content:space-between}header{padding-bottom:23px;border-bottom:1px solid #becfcb}
 strong{font:700 32px Georgia;letter-spacing:-1.5px}strong i{font-weight:400;margin-left:9px}
 header span{font:640 15px P;letter-spacing:2px}
 section{width:390px}h2{font:650 20px P;letter-spacing:-.04em;margin:20px 0 15px}b{color:#154fc3;margin-right:12px;font:italic 21px Georgia}
 img{display:block;width:390px;height:844px;border-radius:18px;box-shadow:0 5px 15px #0d303409}
 </style><header><strong>Korea by Feeling <i> / Seoul</i></strong><span>서울 동네 산책 / 25개 구 · 75코스</span></header>
 <main>${panels.map(([src,label],i)=>`<section><h2><b>0${i+1}</b>${label}</h2><img src="../reports/seoul-${src}.png"></section>`).join('')}</main></html>`);
 await gallery.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()))});
 await gallery.screenshot({path:'reports/seoul-walking-preview.png'});
 await gallery.close();

 assert.deepEqual(errors,[]);console.log('PASS',nums[0],'places, 75 routes in both languages, 427 administrative neighborhoods, exports, no page errors');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
