'use strict';
const GuideLogic=(()=>{
  function access(p,now=Date.now()){
    const kst=new Date(now+9*3600000).toISOString().slice(0,10);
    return {observed:!!p.observed&&now>=Date.parse(p.observed.at)&&now<Date.parse(p.observed.until),
      season:!!p.season&&kst>=p.season.start&&kst<=p.season.end};
  }
  function condition(code){
    if(!Number.isInteger(code)||code<0||code>99)throw Error('Invalid weather');
    if([71,73,75,77,85,86].includes(code))return 3;
    return code<=1?0:code<50?1:2;
  }
  function forecast(current,now=Date.now()){
    if(!Number.isFinite(current?.time)||Math.abs(current.time*1000-now)>3600000)throw Error('Outdated forecast');
    return {at:current.time*1000,index:condition(current.weather_code)};
  }
  function pairing(p,weather,mood){
    // Each location has an ordered selection for clear, cloudy, wet and snowy weather.
    // Mood chooses the first alternate from that place's own list.
    if(!mood)return p.songs[weather];
    const calm=['night','woods','green','snow','seasons','island','rain','mysea','spring','wave','heart','walk','square','dance','wind','summer','americano','surf'];
    const preference=mood===1?calm:calm.reverse();
    const choices=preference.filter(s=>p.songs.includes(s)&&s!==p.songs[weather]);
    return choices[0] || p.songs[weather];
  }
  return {access,condition,forecast,pairing};
})();
if(typeof module!=='undefined')module.exports=GuideLogic;
