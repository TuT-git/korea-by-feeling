'use strict';
// The public guide only links authorities, public institutions and venue operators.
const operators=new Set(['jfac.or.kr','www.seoulmuseum.org','www.gwangjinlib.seoul.kr','www.j-bug.co.kr','baugil.org','www.baugil.org','www.gnecotour.com','oldweb.terarosa.com','www.bncr.co.kr','www.ebohemian.co.kr','www.museumhaslla.com','www.gtdc.or.kr','searoad.gtdc.or.kr','www.knps.or.kr','reservation.knps.or.kr','encykorea.aks.ac.kr','www.gaok.or.kr','www.nowon.kr','nowon.kr','www.gangseo.seoul.kr','www.sfac.or.kr','sfac.or.kr','www.sisul.or.kr','www.ksponco.or.kr','www.komipo.co.kr']);
function official(url){
  try{
    const x=new URL(url);
    return x.protocol==='https:'&&!x.username&&!x.password&&!x.port&&(
      /\.(go\.kr|visitseoul\.net|visitkorea\.or\.kr)$/.test(x.hostname)||operators.has(x.hostname));
  }catch{return false}
}
module.exports=official;
