'use strict';
let walkFilter="",repeatOnly=false,mode='walks',slide=0,catalogPage=1;
const walks=GUIDE.walks,districts=walks.filter(w=>w.primary),byGu=gu=>districts.find(w=>w.gu===gu);
const currentWalk=()=>walks.find(w=>w.id===location.hash.slice(1));
const walkTitle=w=>tr(w.title,w.titleEn);
const walkGu=w=>tr(w.gu,w.guEn);
const walkArea=w=>tr(w.area,w.areaEn);
const editions=['중구','종로구','용산구','마포구','성북구'];
const guideName=w=>w.route.map(id=>T(find(id).name)).join(' → ');
const isSeoul=()=>region==='서울'&&!onlySaved;
const districtSelect=()=>`<select id="group" aria-label="${tr('자치구','District')}">${opt('',tr('서울 25개 구','All districts'),group)}${[...districts].sort((a,b)=>walkGu(a).localeCompare(walkGu(b),tr('ko','en'))).map(w=>opt(w.gu,walkGu(w),group)).join('')}</select>`;
const markerIcon=`<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>`;
const searchIcon=`<svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>`;
const arrowIcon=`<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>`;
const labelShift={'은평구':[-11,0],'성북구':[3,0],'동대문구':[-2,0],'중구':[1,1],'용산구':[2,-6],'강남구':[-8,0],'서초구':[-7,-9],'강북구':[-14,8],'도봉구':[-3,3],'영등포구':[-5,2],'서대문구':[-7,-3],'광진구':[0,-2]};
function districtPicker(){
 const map=GUIDE.districtMap;
 const label=tr('구를 눌러 코스를 골라보세요','Choose a district');
 return `<section class="explorer" aria-label="${label}">
   <div class="explorerHead"><h2>${tr('어디를 걸을까요?','Where to walk?')}</h2><button type="button" data-show-all>${tr('서울 전체','All Seoul')} ↗</button></div>
   <svg class="cityMap" viewBox="-6 -8 752 ${map.height+16}" role="group" aria-label="${label}">
    ${districts.map(w=>{
      const {at,shape}=map.areas[w.gu],offset=labelShift[w.gu]||[0,0];
      const x=at[0]+offset[0],y=at[1]+offset[1]+(lang?({'성동구':-11,'광진구':9}[w.gu]||0):0),name=tr(w.gu,w.guEn.replace(/-gu$/,''));
      const size=lang?(name.length>7?19:21):Math.min(25,95/name.length);
      const split=lang&&/^(Yeong|Dong|Seo)(deungpo|daemun)$/.exec(name);
      const caption=split?`<tspan x="${x}" dy="-.48em">${split[1]}-</tspan><tspan x="${x}" dy="1em">${split[2]}</tspan>`:name;
      return `<g tabindex="0" role="button" data-gu="${w.gu}" aria-label="${walkGu(w)}" aria-pressed="${group===w.gu}"><path d="${shape}"/><text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dy=".34em">${caption}</text></g>`;
    }).join('')}
   </svg>
   <div class="mapBase"><span aria-live="polite" id="mapRead">${mapHint()}</span><a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></div>
  </section>`;
}
function mapHint(gu=group){
 const current=byGu(gu);
 return current?walkGu(current)+' · '+tr('코스 3개','3 walks'):tr('25개 구 · 75개 동네 산책','25 districts · 75 local walks');
}
function paintPicker(){
 const map=$('.cityMap');if(!map)return;
 map.querySelectorAll('[data-gu]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.gu===group));
 $('#mapRead').textContent=mapHint();
}
function pickDistrict(gu){
 group=gu;category=q=walkFilter=zone='';repeatOnly=false;
 paintPicker();refreshList();
 if(window.matchMedia('(max-width: 800px)').matches){
   document.body.classList.remove('mapOpen');$('#mapOpen').setAttribute('aria-expanded','false');
 }
 $('.modes').scrollIntoView({block:'start'});
}
function introSeoul(){
 const w=byGu(editions[slide]);
 const headings={
  '중구':['돌담길 끝,<br>정동의 점심','Lunch beyond<br>the palace wall'],
  '종로구':['화가의 집에서<br>서촌 골목으로','An artist’s garden<br>in Seochon'],
  '용산구':['계단 너머<br>해방촌 한 끼','Over the hill to<br>Haebangchon'],
  '마포구':['장 보러 가는 길,<br>망원동','Market day<br>in Mangwon'],
  '성북구':['국시 한 그릇과<br>성북동 언덕','Noodles in the hills<br>of Seongbuk']
 };
 return `<section class="edition" aria-label="${tr('추천 산책','Featured walks')}">
  <div class="featureStory">
   <div class="coverPhoto">${image(w)}</div>
   <div class="editionTop"><span><i></i> SEOUL &nbsp; / &nbsp; LOCAL WALKS</span><span>${fmt(slide+1)} <em></em> ${fmt(editions.length)}</span></div>
   <div class="editor"><div class="storyPlace">${markerIcon} ${walkGu(w)} <span></span> ${footLabel(w)}</div>
    <h1><a href="#${w.id}">${T(headings[w.gu])}</a></h1>
    <div class="storyBottom"><a class="tourGo" href="#${w.id}">${tr('코스 보기','See walk')} ${arrowIcon}</a>
    <div class="storyArrows">${[-1,1].map(n=>`<button data-slide="${n}" aria-label="${n<0?tr('이전 산책','Previous walk'):tr('다음 산책','Next walk')}">${arrowIcon}</button>`).join('')}</div></div>
   </div>
  </div>${districtPicker()}</section>`;
}
function seoulTabs(){
 return `<div class="modes">${[['walks',tr('동네 산책','Walks')],['places',tr('장소 찾기','Places')],['catalog',tr('시장과 공원','Markets & parks')]].map(([key,label])=>`<button aria-pressed="${mode===key}" data-mode="${key}">${label}</button>`).join('')}<button id="mapOpen" aria-expanded="${document.body.classList.contains('mapOpen')}">${markerIcon}${tr('지도','Map')}</button></div>`;
}
const hasPark=w=>w.route.some(id=>/공원|숲|산책|산사|정원|천변|산림|쉼터|수목원|호수|둘레길|한강/.test(find(id).name[0]));
let routeView='grid';
const walkMatches=w=>{
 if(!walkFilter)return true;
 if(walkFilter==='short')return w.minutes<=15;
 if(walkFilter==='long')return w.minutes>15;
 if(walkFilter==='green')return hasPark(w);
 if(walkFilter==='alley')return w.route.some(k=>/시장|상점|골목|시장길|먹자|상가/.test(find(k).name[0]));
 if(walkFilter==='culture')return w.route.some(k=>/미술|기념|문화|역사|박물|도서|창작|궁|전시|공예|한옥|기록원/.test(find(k).name[0]));
 return false;
};
const dist=m=>m<1000?Math.max(10,Math.round(m/10)*10)+' m':(m/1000).toFixed(1)+' km';
const minutes=n=>n+tr('분',' min');
const onFoot=w=>tr('도보 약 ','Walk ~')+minutes(w.minutes);
const footLabel=w=>dist(w.meters)+' · '+onFoot(w);
function seoulFilters(){
 const search=mode==='walks'?tr('동네, 경유지, 메뉴 검색','Area, stop or dish'):tr('시장, 공원, 주소 검색','Place or street in Korean');
 return `<div class="heading simple"><h2>${mode==='walks'?(group?walkGu(byGu(group)):tr('서울 산책','Seoul walks')):tr('동네 시설 목록','Local directory')} <span id="number" aria-live="polite"></span></h2>
  <div class="selects">${districtSelect()}
  <label class="search">${searchIcon}<input type="search" id="query" placeholder="${search}" aria-label="${search}" value="${esc(q)}"></label>
  <button id="clear">↺ ${tr('초기화','Reset')}</button></div></div>
  ${mode==='walks'?`<div class="walkingTools"><div class="courseChoices" aria-label="${tr('코스 선택','Walk filters')}">${[['',tr('전체','All')],['short',tr('15분 이내','Up to 15 min')],['long',tr('15분 초과','Over 15 min')],['alley',tr('시장과 골목','Markets')],['green',tr('공원과 숲','Parks')],['culture',tr('전시와 역사','Culture')]].map(([key,label])=>`<button data-course="${key}" aria-pressed="${walkFilter===key}">${label}</button>`).join('')}</div>
  <div class="viewSwitch">${[['grid',tr('카드','Cards')],['compact',tr('목록','List')]].map(([v,label])=>`<button data-layout="${v}" aria-pressed="${routeView===v}" aria-label="${label}"><svg width="18" height="18" aria-hidden="true" viewBox="0 0 20 20" fill="currentColor">${v==='grid'?'<path d="M1 1h8v8H1zm10 0h8v8h-8zm0 10h8v8h-8zM1 11h8v8H1z"/>':'<path d="M1 2h18v2H1zm0 7h18v2H1zm0 7h18v2H1z"/>'}</svg></button>`).join('')}</div></div>
  <details class="whyVerified"><summary>${tr('식당과 카페는 어떻게 골랐나요?','How did we choose these stops?')}</summary>
  <p>${tr('산책 코스의 식당과 카페마다 손님이 실제로 다시 간 경험을 두 곳 이상의 후기 서비스에서 확인했어요. 일부 서비스에는 개인 블로그 글도 실려요. 같은 글의 재게시와 다시 가고 싶다는 말은 제외했어요. 단골 비율과 당일 영업은 알 수 없어요. 표시한 시간은 걷는 시간만 포함해요.','We looked for actual return visits on two or more review services per food stop. Some services also index personal blogs. We excluded duplicate posts and intentions to return. We cannot infer a repeat rate or guarantee opening hours. Times cover walking only.')}</p></details>`:''}
  ${mode==='catalog'?`<div class="options">${[['',tr('전체','All')],['market',tr('시장·상점가','Markets')],['park',tr('공원·녹지','Parks')]].map(([key,label])=>`<button data-cat="${key}" aria-pressed="${category===key}">${label}</button>`).join('')}</div><p class="hint">${tr('서울시 등록 자료를 구별로 묶었습니다. 현지 가게의 개별 추천이나 현재 영업 여부와는 구분해 주세요.','City listings in Korean. These entries have no individual recommendation or live opening check.')} ${out('https://data.seoul.go.kr/dataList/OA-1176/S/1/datasetView.do',tr('시장 자료','Markets'))} · ${out('https://data.seoul.go.kr/dataList/OA-394/S/1/datasetView.do',tr('공원 자료','Parks'))}</p>`:''}`;
}
function miniMap(w){
 const pins=w.paths.map(p=>p[0]).concat([w.paths.at(-1).at(-1)]);
 return `<svg aria-hidden="true" viewBox="0 0 520 310" class="smallMap" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path stroke="currentColor" opacity=".08" stroke-width="2.4" d="${w.roads[0]}"/><path stroke="currentColor" opacity=".16" stroke-width="4" d="${w.roads[1]}"/>
 ${w.paths.map(line=>`<polyline points="${line.join(' ')}" stroke="white" stroke-width="11"/><polyline points="${line.join(' ')}" stroke="currentColor" stroke-width="6"/>`).join('')}
 ${pins.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="12" fill="${i===pins.length-1?'#b54b27':'currentColor'}" stroke="white" stroke-width="4"/>`).join('')}</svg>`;
}
function routeChoice(w){
 const spec=w.route.map(k=>find(k));
 const order=spec.filter(p=>p.menu);
 return `<article class="routeChoice"><a href="#${w.id}">
  <div class="routeWindow">${w.photo?image(w):miniMap(w)}</div>
  <div class="routeText"><div class="routeMeta"><b>${walkArea(w)}</b><span>${footLabel(w)}</span></div>
  <h4>${walkTitle(w)}</h4><p>${guideName(w)}</p>
  <div class="routeNote">${order.map(p=>esc(T(p.menu))).join(' &nbsp; / &nbsp; ')}${w.legs.some(l=>l.steps)?tr(' · 계단',' · Steps'):''}</div></div>
 </a></article>`;
}
function trips(){
 const term=clean(q);
 const chosen=walks.filter(w=>walkMatches(w)&&(!group||w.gu===group)&&clean([w.gu,w.guEn,w.area,w.areaEn,w.title,w.titleEn,...w.route.map(k=>{
   const p=find(k);return [p.area,p.areaEn,...p.name,...(p.menu||[])].join(' ');
 })].join(' ')).includes(term));
 $('#number').textContent=chosen.length;
 if(!chosen.length)return emptyResults();
 return `<div class="districtShelves ${routeView}">${districts.map(w=>{
   const list=chosen.filter(v=>v.gu===w.gu);
   if(!list.length)return '';
   return `<section class="districtShelf"><div class="districtLine"><h3>${walkGu(w)}</h3><small>${tr(list.length+'개 코스',list.length+(list.length===1?' walk':' walks'))}</small></div>
   <div class="compareGrid">${list.map(routeChoice).join('')}</div></section>`;
 }).join('')}</div>
 <div class="traceCredit">${tr('산책 약도','Walking maps')} © <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">OpenStreetMap contributors</a> · ODbL</div>`;
}
function switchWalk(w){
 return `<nav class="walkPeers" aria-label="${walkGu(w)} · ${tr('동네별 코스','Neighbourhood walks')}">
 ${walks.filter(v=>v.gu===w.gu).map(v=>`<a href="#${v.id}" ${v===w?'aria-current="page"':''}>${walkArea(v)}<small>${footLabel(v)}</small></a>`).join('')}</nav>`;
}
function emptyResults(){return `<div class="empty">${tr('맞는 항목이 없어요.','No matches.')} <button id="clearResults">${tr('조건 지우기','Clear filters')}</button></div>`}
function cityIndex(){
 const items=GUIDE.catalog.filter(p=>(!group||p.gu===group)&&(!category||p.id.startsWith(category))&&clean([p.gu,byGu(p.gu).guEn,p.area,p.name,p.address,p.type,p.style].join(' ')).includes(clean(q)));
 $('#number').textContent=items.length;
 const end=catalogPage*24;
 return `<div class="directory index">${items.slice(0,end).map(v=>`<section><small>${walkGu(byGu(v.gu))} · ${tr(esc(v.type),v.type==='공원'?'Park':'Market district')}</small><h3>${esc(v.name)}</h3><p>${esc(v.address)}</p>${out('https://map.naver.com/p/search/'+encodeURIComponent(v.address),tr('주소로 지도 보기','Map'))} ${v.url?out(v.url,tr('공식 안내','Details')):''}</section>`).join('')}</div>
 ${items.length>end?`<button id="more" class="outline">${tr('더 보기','More')} · ${end} / ${items.length}</button>`:items.length?'':emptyResults()}`;
}
function pathLink(w,i){
 const point=j=>[encodeURIComponent(find(w.route[j]).name[0].replaceAll('/',' ')),...w.points[j]].join(',');
 return 'https://map.kakao.com/link/by/walk/'+point(i)+'/'+point(i+1);
}
function walkDiagram(w){
 const steps=w.legs.some(l=>l.steps)||(w.primary&&w.gu==='용산구');
 const climb=w.primary&&['성북구','강북구','서대문구','용산구','서초구','동작구','도봉구'].includes(w.gu);
 const tags=[steps?tr('계단 구간','Steps'):'',climb?tr('경사 있음','Slopes'):''].filter(Boolean);
 const pins=w.paths.map(path=>path[0]).concat([w.paths.at(-1).at(-1)]);
 const used=[];
 const labels=pins.map(([x,y],i)=>{
   // Offset overlapping numbered markers but preserve the underlying street geometry.
   let px=x,py=y;
   for(let j=0;j<12&&used.some(([a,b])=>Math.hypot(px-a,py-b)<43);j++){
     px=Math.max(22,Math.min(498,x+47*Math.cos(j*Math.PI/3)));
     py=Math.max(22,Math.min(288,y+47*Math.sin(j*Math.PI/3)));
   }
   used.push([px,py]);
   return `<line x1="${x}" y1="${y}" x2="${px}" y2="${py}" stroke="#104f43" stroke-width="2"/>
   <circle cx="${px}" cy="${py}" r="18" stroke="white" stroke-width="3" fill="${i===pins.length-1?'#b54b27':'#154f42'}"/>
   <text x="${px}" y="${py+7}" text-anchor="middle" font-size="21" font-weight="700" fill="white">${i+1}</text>`;
 }).join('');
 const bar=[20,50,100,200,500].filter(v=>v*w.scale<=96).at(-1)||20;
 return `<section class="walkmap"><div class="walkdata"><strong>${footLabel(w)}</strong><span>${tags.join(' · ')}</span></div>
 <svg class="trace" viewBox="0 0 520 310" role="img" aria-label="${esc(guideName(w))}">
 <g fill="none" stroke-linecap="round" stroke-linejoin="round">
 <path d="${w.roads[0]}" stroke="#d4dfd8" stroke-width="2.2"/><path d="${w.roads[1]}" stroke="#fffefb" stroke-width="5.5"/>
 ${w.paths.map((pts,i)=>`<polyline points="${pts.join(' ')}" stroke="#fffefb" stroke-width="11"/>
 <polyline points="${pts.join(' ')}" stroke="${i%2?'#be572a':'#147566'}" stroke-width="6"/>`).join('')}</g>
 <g fill="#35594d"><path d="M490 13l-7 19 7-4 7 4z"/><text font-size="14" x="490" y="48" text-anchor="middle">N</text>
 <g transform="translate(16,295)"><rect width="${Math.round(bar*w.scale)}" height="3"/><text font-size="15" y="-5">${bar} m</text></g></g>${labels}</svg>
 <div class="traceCredit">${tr('도보 경로 약도','Walking sketch')} · ${out('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors')}</div>
 <div class="routeKeys">${w.route.map((k,i)=>`<button data-stop="${i}"><b>${i+1}</b>${T(find(k).name)}</button>`).join('')}</div>
 <details class="walkHelp"><summary>${tr('걷는 시간과 경로 확인 방법','About times and directions')}</summary><p>${tr('2026년 12월 19일 지도 자료와 대표 지점으로 계산한 예상 경로입니다. 분당 약 67m로 잡고 매 구간의 시간을 올림했어요. 관람·식사·신호 대기와 공원 안에서 더 걷는 시간은 별도예요.','Estimated from a 19 Dec 2026 street map and representative pins at 67 m/min, rounding each leg up. Add time for visits, food, lights and paths inside parks.')}</p>
 <p>${tr('건물과 보행로 사이의 짧은 거리는 추정치입니다. 출입구와 실제 횡단 위치가 다를 수 있어요. 출발 전에 구간마다 길찾기를 열고 현장 표지와 통제 안내를 따라주세요.','Entrance connections are estimates. Crossings may differ. Open each walking link before leaving and follow signs and closures.')}</p></details></section>`;
}
function between(w,i){
 const l=w.legs[i];
 if(!l)return '';
 return `<aside class="byFoot"><div><b>${dist(l.meters)} · ${onFoot(l)}</b>${out(pathLink(w,i),tr('도보 길찾기','Directions'))}</div>
 <p>${T(l.directions)}</p>${l.steps?`<small>${tr('계단이 있는 길','Includes steps')}</small>`:''}
 ${l.gapMeters?`<small>${tr('횡단보도 양쪽 접근로 약 '+l.gapMeters+'m는 추정치예요. 현장 표지를 확인하세요.','About '+l.gapMeters+' m on the approaches to the crossing are estimated. Follow the signs on the street.')}</small>`:''}
 ${l.approximate?`<small>${tr('보도 일부는 도로 중심선으로 거리를 추정했어요.','Parts estimated from street centre lines.')}</small>`:''}</aside>`;
}
function drawWalk(w){
 const first=find(w.route[0]),others=places.filter(p=>p.gu===w.gu&&!w.route.includes(p.id));
 main.innerHTML=`<div class="back"><button id="back">← ${tr('목록으로','Back to list')}</button><button data-pack="${w.id}">${tr('코스 장소 모두 저장','Save all stops')} ＋</button></div>
 ${switchWalk(w)}
 <div class="walkview"><section class="walkleft">${w.photo?`<div class="feature">${image(w)}</div><small>${esc(w.photo[1])} · ${esc(w.photo[2])} · <a href="CREDITS.md">${tr('사진 정보','Credits')}</a></small>`:''}
 <div class="location">${walkGu(w)} · ${walkArea(w)} · ${w.route.length}${tr('곳',' stops')}</div><h1>${walkTitle(w)}</h1>
 ${walkDiagram(w)}
 <p class="hint">${tr('출발 전에 영업일과 걷는 길을 확인해 주세요. 주택가에서는 목소리를 낮추고 집 안이 사진에 담기지 않도록 해주세요.','Check opening days and walking directions first. Keep voices down on residential streets and respect residents’ privacy.')}</p>
 ${musicBlock(first)}</section><section class="stops"><h2>${tr('이 순서로 걸어요','Along the way')}</h2>${w.route.map((k,i)=>{
 const p=find(k);
 return `<div class="stop"><span class="n">${fmt(i+1)}</span><div><small>${compact(p)} · ${categoryName(p)}</small><h3><a href="#${k}">${T(p.name)} →</a></h3>${lang?`<div class="kname" lang="ko">${p.name[0]}</div>`:''}<p>${T(p.why)}</p>
 ${p.menu?`<div class="miniMenu">${tr('추천 메뉴','Try')} &nbsp; ${T(p.menu)}</div>`:''}
 ${p.menu?`<details class="quickProof"><summary>${tr('재방문 후기 · 2개 플랫폼','Returns · 2 platforms')}</summary><p>${T(p.repeat)}</p></details>`:''}

 <div class="jumpLinks"><a href="#${k}">${p.menu?tr('주문 방법과 이용 팁','Ordering & tips'):tr('방문 전 확인','Visiting info')}</a>${pin(p)}</div></div>${btnSave(p)}</div>${between(w,i)}`}).join('')}</section></div>
 ${w.sideTrip?`<div class="sideRoute"><b>${tr('이 구에서 따로 걷기','A separate walk in this district')}</b><p>${w.sideTrip.map(k=>`<a href="#${k}">${T(find(k).name)}</a>`).join(' → ')}</p><small>${tr('위 동선과 거리 합계에는 포함되지 않아요.','Separate from the route and its walking total.')}</small></div>`:''}
 <div class="heading"><h2>${walkGu(w)} · ${tr('이 구의 다른 장소','Elsewhere in this district')}</h2></div>
 <div class="directory">${others.map(p=>card(p,false)).join('')}</div>`;
}
function ordering(p){
 if(!p.menu)return '';
 return `<section class="order"><span class="location">${tr('추천 메뉴','What to order')}</span><h2>${T(p.menu)}</h2>
 <p>${tr('직원에게 보여 주세요.','Show this to the staff.')}</p><div class="korean" lang="ko">${p.menu[0]} 주세요.</div>
 <button id="speak" class="outline"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/></svg>&nbsp; ${tr('한국어로 듣기','Listen in Korean')}</button>
 <p class="small">${tr('수량과 최소 주문 인원은 매장에서 확인해 주세요.','Confirm quantity and minimum order with the staff.')}</p></section>
 <section class="proof"><h2>${tr('재방문 후기','What returning customers say')}</h2>
 <div class="evidenceCount">${tr('후기 플랫폼 '+p.checkedSources+'곳 대조 · 재방문 언급 '+p.repeatSources+'곳',p.checkedSources+' platforms checked · Return visits reported on '+p.repeatSources)}</div>
 <p>${T(p.repeat)}</p><small>${tr('다시 가고 싶다는 말은 제외했어요. 공개 후기에서 확인한 내용으로, 매장 전체의 단골 비율은 알 수 없어요.','Only accounts of past visits count. These are customer reports. We have no store-wide repeat rate or in-person tasting data.')}</small></section>`;
}
function pronounce(p){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return message(tr('이 기기에서는 음성이 지원되지 않습니다.','Speech is unavailable here.'));
 speechSynthesis.cancel();
 const line=new SpeechSynthesisUtterance(p.menu[0]+' 주세요.');
 line.lang='ko-KR';line.rate=.83;line.onerror=()=>message(tr('한국어 음성 지원을 확인해 주세요.','Korean audio unavailable here.'));
 speechSynthesis.speak(line);
}
