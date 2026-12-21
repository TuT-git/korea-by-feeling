'use strict';
// This check runs against the exact public artifact. No authoring inputs are needed.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const official=require('../tools/official.cjs');
const root=path.resolve(__dirname,'../field-guide');
const shell=['index.html','desk.html','guide.js','logic.js','seoul.js','data.js',
  'guide.css','seoul.css','journal.css','CREDITS.md','gangneung-50.csv','seoul.csv','seoul-walks.csv'];
const reviewSite=/instagram|인스타|다이닝코드|뽈레|daangn\.com|tabling\.co\.kr|diningcode|polle\.com|siksinhot|webforai|youtube\.com|trip\.com|100mountain|welfarehello|blog\.naver|tistory\.com|@hotgangneung/i;
const secret=/-----BEGIN [^-\r\n]*PRIVATE KEY-----|github_pat_|gh[pousr]_[\w]{20,}|AKIA[A-Z0-9]{16}|https?:\/\/[^/\s]+:[^/\s]+@|(?:api[_-]?key|access[_-]?token|password|client[_-]?secret)["']?\s*[:=]\s*["']?\S+/i;
const internal=/[a-z]:[\\/]Users[\\/]|(?:^|[\s"'])\/(?:Users|home)\/|reports[\\/]research|review-ledger|checked-pins|"(?:evidence|ig|firstMemo|hold|privateNotes)"\s*:/i;
const signatures={jpg:'ffd8ff',png:'89504e470d0a1a0a',woff2:'774f4632'};
const files=new Set(),texts=new Map();

function scan(dir=''){
  const base=path.join(root,dir);
  assert.ok(fs.lstatSync(base).isDirectory(),'Not a directory or symlink found: '+dir);
  for(const name of fs.readdirSync(base)){
    const key=dir+name,full=path.join(root,key),stat=fs.lstatSync(full);
    assert.ok(!name.startsWith('.')&&!stat.isSymbolicLink(),'Hidden entry or symlink: '+key);
    if(stat.isDirectory()){
      assert.match(key,/^assets(?:\/[\w-]+)*$/);
      scan(key+'/');
      continue;
    }
    assert.ok(stat.isFile()&&stat.size>0,'Empty or irregular file: '+key);
    const binary=key.match(/^assets\/(?:[\w-]+\/)*[\w-]+\.(jpg|png|woff2)$/);
    assert.ok(binary||key==='assets/Pretendard.LICENSE.txt'||shell.includes(key),'Unexpected file: '+key);
    files.add(key);
    const bytes=fs.readFileSync(full);
    if(binary){
      const magic=Buffer.from(signatures[binary[1]],'hex');
      assert.ok(bytes.length>magic.length&&bytes.subarray(0,magic.length).equals(magic),'Bad asset: '+key);
    }else{
      const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
      assert.ok(text.trim()&&!text.includes('\0'),'Invalid text: '+key);
      for(const pattern of [secret,internal,reviewSite,/javascript\s*:|<iframe\b|<script[^>]*\bsrc\s*=\s*["'](?:https?:)?\/\//i]){
        // Never echo a matching file or credential into public CI logs.
        assert.ok(!pattern.test(text),'Private or unsafe content: '+key);
      }
      texts.set(key,text);
    }
  }
}
const exists=key=>assert.ok(files.has(key),'Missing published file: '+key);
function readGuide(){
  const match=texts.get('data.js').match(/^(?:\/\/[^\r\n]*\r?\n)?const GUIDE = (\{[\s\S]*\});\s*$/);
  assert.ok(match,'Expected generated GUIDE JSON only');
  return JSON.parse(match[1]);
}
test.before(()=>scan());
test('only publishable files and valid project-relative links',()=>{
  [...shell,'assets/Pretendard.LICENSE.txt','assets/PretendardVariable.woff2'].forEach(exists);
  const credits=texts.get('CREDITS.md');
  for(const name of files)if(/\.(jpg|png)$/.test(name))
    assert.ok(credits.includes(name.slice('assets/'.length)),'Missing photo credit: '+name);
  for(const [name,body] of texts){
    if(!/\.(css|html)$/.test(name))continue;
    for(const [,url] of body.matchAll(/(?:\b(?:src|href)\s*=\s*["']|\burl\(\s*["']?)([^"')\s]+)/gi)){
      if(url.startsWith('https://')||url.startsWith('#'))continue;
      exists(url.split(/[?#]/)[0].replace(/^\.\//,''));
    }
  }
  const home=texts.get('index.html');
  for(const name of shell.filter(f=>/\.(css|js)$/.test(f)))assert.ok(home.includes(name),'Entry missing '+name);
});
test('guide assets, identifiers and official public sources',()=>{
  const {places,walks,catalog}=readGuide();
  const ids=new Set();
  for(const p of [...places,...walks]){
    assert.ok(p.id&&!ids.has(p.id),'Missing or duplicate ID: '+p.id);
    ids.add(p.id);
    if(p.photo)exists('assets/'+p.photo[0]);
  }
  for(const p of places){
    assert.ok(p.refs.every(([label,url])=>label&&official(url)),p.id+' reference');
    if(p.region==='서울'){
      assert.equal(p.url,p.refs[0]?.[1],p.id+' main URL');
      if(!['food','cafe'].includes(p.kind))assert.ok(p.refs.length,p.id+' missing official source');
    }
  }
  for(const p of catalog)assert.ok(!p.url||official(p.url),p.id+' directory link');
});
test('Seoul has complete neighborhood walks with checked food and café stops',()=>{
  const g=readGuide(),places=new Map(g.places.filter(p=>p.region==='서울').map(p=>[p.id,p]));
  const districts=new Set([...places.values()].map(p=>p.gu)),used=new Set();
  assert.equal(districts.size,25);
  assert.deepEqual(new Set(Object.keys(g.districtMap.areas)),districts);
  const walks=g.walks.filter(w=>districts.has(w.gu));
  assert.ok(walks.length>=75);
  for(const gu of districts){
    const group=walks.filter(w=>w.gu===gu);
    assert.ok(gu&&group.length>=3&&new Set(group.map(w=>w.area)).size===group.length,gu);
    assert.equal(group.filter(w=>w.primary).length,1,gu);
  }
  for(const w of walks){
    assert.ok(w.area&&w.areaEn&&w.title&&w.titleEn&&w.route.length>=3,w.id);
    assert.equal(w.legs.length,w.route.length-1,w.id);
    const stops=w.route.map(id=>places.get(id));
    for(const [i,p] of stops.entries()){
      assert.ok(p&&p.gu===w.gu&&p.walk===w.id&&!used.has(p.id),w.id+' invalid stop '+i);
      used.add(p.id);
      if(i){
        const leg=w.legs[i-1];
        assert.ok(leg.from===w.route[i-1]&&leg.to===p.id&&leg.meters>0,w.id+' disconnected leg');
      }
      if(['food','cafe'].includes(p.kind)){
        assert.ok(Number.isInteger(p.repeatSources)&&Number.isInteger(p.checkedSources)&&
          p.repeatSources>=2&&p.repeatSources<=p.checkedSources,p.id+' insufficient return reports');
        for(const pair of [p.menu,p.repeat])assert.ok(pair?.length===2&&pair.every(t=>t.trim()),p.id);
      }
    }
    for(const kind of ['food','cafe'])assert.ok(stops.some(p=>p.kind===kind),w.id+' missing '+kind);
    assert.ok(stops.some(p=>!['food','cafe'].includes(p.kind)),w.id+' missing local stop');
  }
});
