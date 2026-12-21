'use strict';
const {places,atlas,music}=GUIDE, {pairing,access,forecast}=GuideLogic;
const $=s=>document.querySelector(s), main=$('main');
const featured=['gangmun-sotdae','songjeong','jumunjin-light','baugil-two','central-market'];
const photos=featured.map(id=>places.find(p=>p.id===id));
const titles=[
  ['다리 위에서 만난 동해','Where the bridge meets the sea'],
  ['솔숲을 지나 모래사장으로','From the pines to the sand'],
  ['등대 아래 작은 항구','A port below the lighthouse'],
  ['고개 너머 오래된 숲길','The old road over the pass'],
  ['시장에서 나눠 먹는 저녁','Supper at the market']
];
function read(key,fallback){try{return JSON.parse(localStorage.getItem('kbf2-'+key))??fallback}catch{return fallback}}
function write(k,v){try{localStorage.setItem('kbf2-'+k,JSON.stringify(v));return true}catch{return false}}
let lang=read('lang',0)===1?1:0, hero=0,marked=new Set(read('saved',[]).filter(k=>places.some(p=>p.id===k))),onlySaved=false,region='서울',group='',zone='',category='',q='',noticeTimer;
let font=read('font','base'),size=Number(read('size',16)),currentRequest=0;
const tunes=new Map(),state=p=>{if(!tunes.has(p.id))tunes.set(p.id,{sky:0,mood:0,at:null,msg:'',loading:false});return tunes.get(p.id)};
const tr=(a,b)=>lang?b:a,T=pair=>pair[lang];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const find=id=>places.find(p=>p.id===id);
const district=p=>lang?p.enArea:p.gu?'서울 · '+p.gu+' · '+p.area:p.group?'강릉 · '+p.group+' · '+p.locality:p.region+' · '+p.zone.replace('/',' · ');
const spot=()=>find(location.hash.slice(1)), short=p=>lang?p.enArea.split(' · ').slice(1).join(' · '):p.zone.replace('/',' · ');
const label=p=>T(access(p).observed?p.observed.label:p.status);
const bookmark=on=>`<svg width="19" height="21" viewBox="0 0 20 23" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65"><path d="M3 2.7Q3 1.7 4 1.7H16Q17 1.7 17 2.7V21L10 16.2L3 21Z"/></svg>`;
const out=(url,text,cls='')=>`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ↗</a>`;
const pin=p=>out('https://map.naver.com/p/search/'+encodeURIComponent(p.map),tr('네이버지도','NAVER Map'),'outline');
const image=p=>`<img alt="${esc(p.photo[1])}" src="./assets/${p.photo[0]}" decoding="async">`;
const btnSave=p=>`<button class="save" aria-label="${tr('저장','Save')} ${T(p.name)}" aria-pressed="${marked.has(p.id)}" data-save="${p.id}">${bookmark(marked.has(p.id))}</button>`;
const categories=()=>[['',tr('전체','All')],['food',tr('맛집','Food')],['cafe',tr('카페','Cafés')],['hidden',tr('숨은 명소','Local finds')],['trail',tr('등산·걷기','Trails')],['sight',tr('대표 명소','Sights')]];
const kind=p=>p.kind==='walk'?'sight':p.kind;
const categoryName=p=>categories().find(a=>a[0]===kind(p))[1];
const compact=p=>p.area?tr(p.area,p.areaEn):short(p);
const groupNames={북부:'North',동부:'East',남부:'South',도심:'City',산간:'Inland'};
const groupName=k=>tr(k,groupNames[k]||byGu(k)?.guEn||k);
const fmt=n=>String(n).padStart(2,'0');
function message(s){$('#toast').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').textContent='',2800)}
function changeType(){
  if(!['base','system','serif'].includes(font))font='base';
  document.body.dataset.font=font;
  document.documentElement.style.fontSize=Math.min(21,Math.max(14,size||16))+'px';
}
function settings(){
  const d=$('#settings');
  d.querySelector('section').innerHTML=`<h2>${tr('화면 설정','Reading settings')}</h2>
  <label>${tr('글꼴','Font')}<select id="family">${[['base','Pretendard'],['system',tr('기본 고딕','System')],['serif',tr('명조','Serif')]].map(([a,b])=>`<option value="${a}" ${font===a?'selected':''}>${b}</option>`).join('')}</select></label>
  <label>${tr('글자 크기','Type size')} <output>${size}px</output><input id="size" type="range" min="14" max="21" value="${size}"></label>
  <p>${tr('동네를 걷다가 우연히 마주친 작은 마당.','A courtyard just off the path.')}</p><button class="outline" id="normal">${tr('기본값으로','Reset')}</button>`;
  $('#family').onchange=e=>{font=e.target.value;write('font',font);changeType()};
  $('#size').oninput=e=>{size=Number(e.target.value);$('output').textContent=size+'px';write('size',size);changeType()};
  $('#normal').onclick=()=>{font='base';size=16;write('font',font);write('size',size);changeType();settings()};
  if(!d.open)d.showModal();
}
function musicBlock(p){
  const st=state(p);
  if(st.at&&Math.abs(Date.now()-st.at)>3600000){st.at=null;st.msg=tr('날씨를 다시 확인해 주세요.','Refresh weather to update.')}
  const track=music[pairing(p,st.sky,st.mood)];
  const skies=tr(['맑음','흐림','비','눈'],['Clear','Cloudy','Rain','Snow']);
  const moods=tr(['장소에 맞게','차분하게','가볍게'],['Local pick','Calm','Upbeat']);
  return `<div class="tune" data-tune="${p.id}">
  <div class="chooser"><span>${tr('이곳에서 들을 곡','A song for this place')}</span><select id="mood" aria-label="${tr('기분','Mood')}">${moods.map((n,i)=>`<option value="${i}" ${i===st.mood?'selected':''}>${n}</option>`).join('')}</select></div>
  <div class="weather">${skies.map((n,i)=>`<button aria-pressed="${i===st.sky}" data-sky="${i}">${n}</button>`).join('')}<button id="live" ${st.loading?'disabled':''}>${st.loading?'…':tr('현지 날씨 불러오기 ↻','Local ↻')}</button></div>
  <a class="track" target="_blank" rel="noopener noreferrer" href="${track[2]}"><span class="vinyl"></span><span><b>${esc(track[0])}</b><small>${esc(track[1])}</small></span><span class="listen">↗</span></a>
  <div class="small" role="status">${st.at?tr('지역 예보 반영','Area forecast')+' · '+new Date(st.at+32400000).toISOString().slice(11,16)+' KST · '+out('https://open-meteo.com/','Open-Meteo'):st.msg||tr('직접 선택한 날씨 기준','Weather set manually.')}</div>
  ${spot()?`<p class="comment">${T(p.caption)}</p>`:''}</div>`;
}
function redrawMusic(p){if($('.tune')?.dataset.tune===p.id)$('.tune').outerHTML=musicBlock(p)}
async function localWeather(p){
  const st=state(p), id=++currentRequest;
  st.request=id;st.loading=true;st.at=null;redrawMusic(p);
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
  try{
    const [lat,lon]=p.position;
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=weather_code&timeformat=unixtime`,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error();
    const data=forecast((await r.json()).current);
    if(st.request===id){st.at=data.at;st.sky=data.index;st.msg=''}
  }catch{if(st.request===id)st.msg=tr('지역 날씨를 받지 못했어요. 선택한 날씨를 유지합니다.','Forecast unavailable. Using your selection.')}
  finally{clearTimeout(timer);if(st.request===id){st.loading=false;redrawMusic(p)}}
}
function heroBox(){
  const p=photos[hero];
  return `<div class="spread" data-place="${p.id}">
    ${image(p)}
    <div class="heroCopy"><div class="issue">GANGNEUNG &nbsp; / &nbsp; VOL. 01</div>
    <h1><a href="#${p.id}">${T(titles[hero])}</a></h1>
    <a class="focusLink" href="#${p.id}"><svg width="17" height="19" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8"><path d="M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10Z"/><circle cx="12" cy="10" r="3"/></svg>${tr('강릉','Gangneung')} &nbsp;·&nbsp; ${T(p.name)} &nbsp; →</a></div>
    <div class="pager"><button data-shift="-1" aria-label="${tr('이전 장소','Previous')}">‹</button><span>${fmt(hero+1)} &nbsp;/&nbsp; ${fmt(photos.length)}</span><button data-shift="1" aria-label="${tr('다음 장소','Next')}">›</button></div>
  </div>${musicBlock(p)}`
}
const scope=()=>places.filter(p=>(!onlySaved||marked.has(p.id))&&(!region||region===p.region)&&(!group||p.group===group));
const opt=(a,b,current)=>`<option value="${esc(a)}" ${a===current?'selected':''}>${esc(b)}</option>`;
function filters(){
  if(isSeoul()&&mode!=='places')return seoulFilters();
  const areas=new Map(scope().map(p=>[p.area||p.id,compact(p)]));
  const title=onlySaved?tr('저장한 여행지','Saved places'):region==='강원'?tr('강릉 여행지','Explore Gangneung'):region?tr(region==='서울'?'서울의 장소':region,region==='서울'?'Seoul places':'Jeju'):tr('전국 여행지','Explore Korea');
  const search=tr('동네, 장소, 메뉴 검색','Search areas, places, dishes');
  return `<div class="heading"><h2>${title} <span id="number" aria-live="polite"></span></h2>
    <div class="selects">
      <select id="region" aria-label="${tr('지역','Region')}">${[['',tr('전국','All Korea')],['강원',tr('강릉','Gangneung')],['서울',tr('서울','Seoul')],['제주',tr('제주','Jeju')]].map(([a,b])=>opt(a,b,region)).join('')}</select>
      ${isSeoul()?districtSelect():region==='강원'?`<select id="group" aria-label="${tr('권역','District')}">${opt('',tr('권역 전체','All districts'),group)}${Object.keys(groupNames).map(k=>opt(k,groupName(k),group)).join('')}</select>`:''}
      <select id="zone" aria-label="${tr('동네','Neighborhood')}">${opt('',tr('동네 전체','All areas'),zone)}${[...areas].sort((a,b)=>a[1].localeCompare(b[1],tr('ko','en'))).map(([a,b])=>opt(a,b,zone)).join('')}</select>
      <label class="search"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input id="query" type="search" placeholder="${search}" aria-label="${search}" value="${esc(q)}"></label>
    </div></div>
    <div class="options">${categories().map(([id,n])=>`<button aria-pressed="${category===id}" data-cat="${id}">${n}</button>`).join('')}<button id="clear">↺ &nbsp;${tr('초기화','Reset')}</button></div>
    ${isSeoul()?`<label class="repeatCheck"><input type="checkbox" id="repeatOnly" ${repeatOnly?'checked':''}>${tr('두 플랫폼 모두에 재방문 후기가 있는 식당·카페만','Food & cafés with repeat visits reported on two platforms')}</label>`:''}`;
}
const clean=s=>s.toLowerCase().replace(/[\s·~.,-]/g,'');
const match=p=>clean([p.area,p.areaEn,p.locality,p.group,p.map,p.enArea,p.zone,...p.name,...p.why,...p.warning,...(p.menu||[]),categoryName(p)].join(' ')).includes(clean(q));
const icons={
 food:'M4 2v5q0 4 4 4t4-4V2M8 2v20M19 22V2q-5 3-4 11h4',
 cafe:'M3 6h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6ZM17 7h2a3 3 0 0 1 0 6h-2M2 22h18',
 hidden:'M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2ZM20 2v5m-2.5-2.5h5',
 trail:'M1 20 11 3l10 17ZM7 10l4 2 4-2',
 sight:'M3 20h18M6 20V10h12v10M3 9q6-2 9-6 3 4 9 6ZM12 10v10'
};
function card(p,big){
 const number=fmt(places.filter(x=>x.region===p.region).indexOf(p)+1);
 const meta=`<div class="meta">${p.gu?walkGu(byGu(p.gu))+' · ':''}${compact(p)} <i></i> ${categoryName(p)}</div>`;
 const route=p.kind==='trail'?({
    sogeumgang:tr('왕복 5km · 도보 약 2시간','5 km return · about 2 h'),
    'baugil-eight':tr('9.3km · 약 5시간','9.3 km · about 5 h'),
    'baugil-nine':tr('10.4km · 약 5시간','10.4 km · about 5 h'),
    'baugil-twelve':tr('13.2km · 4~5시간','13.2 km · 4–5 h'),
    'baugil-coast':tr('강문에서 안목까지 · 일부 구간','Gangmun to Anmok · partial route'),
    'baugil-two':tr('약 14km · 6~7시간','About 14 km · 6–7 h'),
    coast:tr('약 3.01km · 해안길','About 3.01 km · coast')
  })[p.id]:'';
 const art=p.photo?`<div class="thumb">${image(p)}</div>`:`<div class="sign ${kind(p)}"><svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" fill="none" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[kind(p)]}"/></svg><span>${number}</span></div>`;
 return `<article class="${big?'postcard':'listing'}"><a href="#${p.id}">${art}<div class="copy">${meta}<h3>${T(p.name)}</h3>${route?`<b class="routeInfo">${route}</b>`:''}<p>${T(p.intro)}</p>${p.id==='tofu'||access(p).observed?`<small class="alert">${label(p)}</small>`:''}</div></a>${btnSave(p)}</article>`
}
function cards(){
  if(isSeoul()&&mode!=='places')return mode==='walks'?trips():cityIndex();
  const shown=scope().filter(p=>(!zone||zone===(p.area||p.id))&&(!category||category===kind(p))&&(!isSeoul()||!repeatOnly||p.repeatSources>=2)&&match(p));
  $('#number').textContent=shown.length;
  if(!shown.length)return `<div class="empty">${onlySaved&&!marked.size?tr('마음에 드는 장소의 책갈피를 눌러 보세요.','Save a place with the bookmark button.'):tr('조건에 맞는 여행지가 없어요.','No matching places.')} <button id="startOver">${tr('처음으로','Start over')}</button></div>`;
  const spread=!onlySaved&&!group&&!zone&&!category&&!q&&region==='강원';
  const top=spread?shown.slice(0,4):[],others=shown.slice(top.length);
  return `${top.length?`<div class="picks">${top.map(p=>card(p,true)).join('')}</div>`:''}<div class="directory">${others.map(p=>card(p,false)).join('')}</div>`
}
function home(){
  main.innerHTML=`${isSeoul()?introSeoul()+seoulTabs():''}${onlySaved||region!=='강원'?'':'<section class="hero">'+heroBox()+'</section>'}<div id="filters">${filters()}</div><div class="cards"></div><button id="up">↑ &nbsp;${tr('검색으로 돌아가기','Back to filters')}</button>`;
  $('.cards').innerHTML=cards()
}
function evidence(p){
  return `<section class="evidence">${p.refs.length?`<h2>${tr('공식 안내','Official resources')}</h2>${p.refs.map(([n,u,,memo])=>`<div class="ref">${out(u,n)}${memo?`<small>${esc(memo)}</small>`:''}</div>`).join('')}`:''}
    <small>${tr('자료 확인일','Reviewed')} · ${p.reviewed}</small>
    ${p.photo?`<div class="line"></div><b>${tr('현지 사진','Archive photo')}</b><p>${esc(p.photo[1])} · ${esc(p.photo[2])}</p>${out('https://commons.wikimedia.org/wiki/File:'+p.photo[3],'Wikimedia Commons')} · ${out(p.photo[5],p.photo[4])}`:''}
  </section>`
}
function notes(p){
  const {season,observed}=access(p);
  return `<section class="check">${p.gu?'':`<span class="location">${tr('가기 전에','Before you go')}</span>`}<h2>${label(p)}</h2>
    ${observed?`<p>${T(p.observed.note)}<br><small>${p.observed.at.slice(0,16).replace('T',' ')} KST</small></p>`:''}
    ${season?`<p>${T(p.season.body)}<br><small>${p.season.start} — ${p.season.end}</small></p>`:''}
    <p>${T(p.warning)}</p>
    ${p.kind==='trail'?`<div class="pinText">${tr('지도 검색','Map search')} · ${esc(p.map)}</div>`:''}
    <div class="actions">${p.url?out(p.url,T(p.action),'primary'):''}${p.booking?out(p.booking,tr('탐방 예약','Reserve'),'outline'):''}${pin(p)}</div>
    <div class="small">${tr('공식 공지와 현장 안내를 우선해 주세요.','Follow the latest official notices and on-site signs.')}</div>
  </section>`
}
function related(p){
  if(!p.area)return '';
  const nearby=places.filter(w=>w.id!==p.id&&w.region===p.region&&w.gu===p.gu&&w.area===p.area);
  const more=places.filter(w=>w.id!==p.id&&w.group===p.group&&w.area!==p.area);
  const list=nearby.length?nearby:more;
  return `<section class="related"><h2>${nearby.length?compact(p):groupName(p.group)} · ${tr('함께 둘러볼 곳','Also in this area')}</h2>${list.slice(0,4).map(w=>`<a href="#${w.id}"><span>${categoryName(w)}</span>${T(w.name)} →</a>`).join('')}</section>`
}
function detail(p){
  main.innerHTML=`<div class="back"><button id="back">← &nbsp;${tr('목록으로','Back to places')}</button><button id="share">${tr('공유','Share')} ↗</button></div><section class="detail">
    <div class="story"><div class="subject">${p.photo?`<div class="feature">${image(p)}${btnSave(p)}</div>`:''}
    <div class="location">${district(p)}</div><h1>${T(p.name)} ${p.photo?'':btnSave(p)}</h1>
    ${p.id==='halla'?'<p class="small">'+tr('사진은 한라산 겨울 전경으로 성판악 코스의 현재 모습과 다를 수 있습니다.','Archive view of Hallasan, not a current route photograph.')+'</p>':''}
    ${p.photo&&p.group?`<p class="small">${esc(p.photo[1])} · ${esc(p.photo[2])}</p>`:''}
    ${lang&&p.gu?`<div lang="ko" class="kname">${p.name[0]} · ${p.area}</div>`:''}<p>${T(p.why)}</p></div>${ordering(p)}${p.walk?`<a class="walkTo" href="#${p.walk}">${walkArea(walks.find(w=>w.id===p.walk))} · ${tr('산책 코스 보기','See the walk')} →</a>`:''}${musicBlock(p)}${related(p)}</div><div class="right">${notes(p)}${evidence(p)}</div></section>`;
}
function render(){
  const p=spot();
  document.documentElement.lang=tr('ko','en');document.title=(p?T(p.name):currentWalk()?walkTitle(currentWalk()):tr('한국의 동네 산책','Korea by neighborhood'))+' · Korea by Feeling';
  $('#language').textContent=tr('EN','한국어');
  $('#type').setAttribute('aria-label',tr('화면 설정','Reading settings'));
  $('#star').innerHTML=bookmark(onlySaved)+' '+marked.size;
  $('#star').setAttribute('aria-label',tr('저장 목록','Saved places'));
  $('#star').setAttribute('aria-pressed',onlySaved);
  $('#note').innerHTML=tr('지역 탐색 시안 · 사진은 촬영 당시 모습입니다. 방문 상태는 출발 전 확인하세요.','Field guide preview · Archive photographs. Confirm conditions before you leave.')+'<br>'+tr('곡은 편집 추천이며 지역 날씨는 산 정상·해상 상황과 다릅니다.','Editorial music picks. Forecasts do not describe summit or sea conditions.')+' '+out('https://open-meteo.com/','Open-Meteo');
  $('#desk').textContent=tr('서울 427개 동 조사 현황 ↗','Seoul research (KO) ↗');
  if(p)detail(p);else if(currentWalk())drawWalk(currentWalk());else home();
  $('#jump').textContent=tr('서울 산책','Seoul');
  $('#national').textContent=tr('전국','Korea');
  $('#jump').setAttribute('aria-current',!onlySaved&&(isSeoul()||currentWalk()||p?.gu)?'page':'false');
}
let previousY=0;
function reset(){document.body.classList.remove('mapOpen');walkFilter='';repeatOnly=false;onlySaved=false;region='서울';group=zone=category=q='';previousY=0;hero=0;mode='walks';slide=0;catalogPage=1}
function goHome(){if(location.hash)location.hash='';else {render();window.scrollTo(0,previousY)}}
function navigate(){
  if(spot()||currentWalk()){if($('.cards'))previousY=window.scrollY;window.scrollTo(0,0)}
  render();main.focus({preventScroll:true});if(!spot()&&!currentWalk())window.scrollTo(0,previousY);
}
function refreshList(){
  catalogPage=1;paintPicker();
  $('#filters').innerHTML=filters();$('.cards').innerHTML=cards();
}
document.addEventListener('input',e=>{
  if(e.target.id==='query'){q=e.target.value;catalogPage=1;$('.cards').innerHTML=cards()}
});
document.addEventListener('change',e=>{
  if(e.target.id==='repeatOnly'){repeatOnly=e.target.checked;$('.cards').innerHTML=cards()}
  if(e.target.id==='region'){repeatOnly=false;region=e.target.value;zone=group=category=q='';mode='places';home();$('#filters').scrollIntoView({block:'start'})}
  if(e.target.id==='group'){group=e.target.value;zone='';refreshList()}
  if(e.target.id==='zone'){zone=e.target.value;refreshList()}
  if(e.target.id==='mood'){const p=find($('.tune').dataset.tune);state(p).mood=Number(e.target.value);redrawMusic(p)}
});
async function share(p){
  const text=location.protocol==='file:'?T(p.name)+' · https://map.naver.com/p/search/'+encodeURIComponent(p.map):location.href.split('?')[0].split('#')[0]+'#'+p.id;
  try{
    if(navigator.share)await navigator.share({text});
    else {await navigator.clipboard.writeText(text);message(tr('복사했어요','Copied'))}
  }catch(e){if(e.name!=='AbortError')window.prompt(tr('복사할 주소','Copy'),text)}
}
document.addEventListener('click',e=>{
  const gu=e.target.closest('[data-gu]');if(gu){pickDistrict(gu.dataset.gu);return}
  const el=e.target.closest('button,a');if(!el)return;
  if(el.hasAttribute('data-show-all')){pickDistrict('');return}
  if(el.id==='mapOpen'){
    const open=document.body.classList.toggle('mapOpen');
    el.setAttribute('aria-expanded',open);
    $(open?'.explorer':'.modes').scrollIntoView({block:'start'});return
  }
  if(el.dataset.layout){routeView=el.dataset.layout;write('walkView',routeView);refreshList();return}
  const {save,shift,cat,sky}=el.dataset;
  if(el.dataset.stop!==undefined){
    const stop=document.querySelectorAll('.stop')[Number(el.dataset.stop)];
    stop.querySelector('h3 a').focus({preventScroll:true});stop.scrollIntoView({block:'center'});
  }
  else if(el.dataset.slide){slide=(slide+Number(el.dataset.slide)+editions.length)%editions.length;$('.edition').outerHTML=introSeoul();if(mode==='walks')$('.cards').innerHTML=cards()}
  else if(el.dataset.mode){mode=el.dataset.mode;walkFilter='';repeatOnly=false;category=q=zone='';$('.modes').outerHTML=seoulTabs();refreshList();$('.modes').scrollIntoView({block:'start'})}
  else if(el.dataset.course!==undefined){walkFilter=el.dataset.course;refreshList()}
  else if(el.dataset.pack){const w=currentWalk();w.route.forEach(id=>marked.add(id));const ok=write('saved',[...marked]);render();message(ok?tr('코스의 장소를 저장했어요.','Saved all stops.'):tr('현재 탭에만 저장돼요.','Saved in this tab.'))}
  else if(el.id==='more'){catalogPage++;$('.cards').innerHTML=cards()}
  else if(el.id==='speak'){pronounce(spot())}
  else if(save){
    if(marked.has(save))marked.delete(save);else marked.add(save);
    if(!write('saved',[...marked]))message(tr('현재 탭에만 저장돼요','Saved for this tab only'));
    if(onlySaved&&!spot()&&!currentWalk()){home()}else{el.outerHTML=btnSave(find(save))}
    $('#star').innerHTML=bookmark(onlySaved)+' '+marked.size;
  }else if(shift){
    hero=(hero+Number(shift)+photos.length)%photos.length;$('.hero').innerHTML=heroBox();
  }else if(cat!==undefined){category=cat;if(cat&&!['food','cafe'].includes(cat))repeatOnly=false;refreshList()}
  else if(el.id==='national'){reset();region='';goHome()}
  else if(el.id==='up')$('#filters').scrollIntoView({block:'start'});
  else if(el.id==='clear'||el.id==='clearResults'){walkFilter='';repeatOnly=false;zone=group=category=q='';refreshList()}
  else if(el.id==='jump'){
    reset();
    if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);
    render();$('.modes').scrollIntoView({block:'start'});
  }
  else if(sky!==undefined){
    const p=find($('.tune').dataset.tune),st=state(p);
    Object.assign(st,{sky:Number(sky),loading:false,at:null,msg:'',request:0});redrawMusic(p);
  }else if(el.id==='live')localWeather(find($('.tune').dataset.tune));
  else if(el.id==='type')settings();
  else if(el.id==='language'){lang=1-lang;write('lang',lang);render()}
  else if(el.id==='star'){const next=!onlySaved;reset();onlySaved=next;if(next)region='';goHome()}
  else if(el.id==='logo'||el.id==='startOver'){e.preventDefault();reset();goHome()}
  else if(el.id==='back')goHome();
  else if(el.id==='share')share(spot());
});
window.addEventListener('hashchange',navigate);
function freshness(){
  const p=spot(); if(p&&$('.check'))$('.check').outerHTML=notes(p);
  if(!p&&$('.alert'))$('.cards').innerHTML=cards();
  const id=$('.tune')?.dataset.tune;
  if(id&&state(find(id)).at)redrawMusic(find(id));
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)freshness()});
setInterval(freshness,60000);

document.addEventListener('keydown',event=>{
 const el=event.target.closest('[data-gu]');
 if(el&&(event.key==='Enter'||event.key===' ')){event.preventDefault();pickDistrict(el.dataset.gu)}
});
for(const type of ['pointerover','focusin','focusout','pointerout'])document.addEventListener(type,e=>{
 const el=e.target.closest('[data-gu]');if(!el||!$('#mapRead'))return;
 $('#mapRead').textContent=mapHint(type==='pointerover'||type==='focusin'?el.dataset.gu:group);
});
routeView=read('walkView','grid')==='compact'?'compact':'grid';
changeType();render();
