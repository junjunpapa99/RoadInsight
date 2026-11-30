'use strict';
const {sha}=require('./security.cjs');
const text=x=>typeof x==='string'?x.normalize('NFKC').replace(/\s+/g,' ').trim():'';
const compact=x=>text(x).replace(/\s+/g,'');
function taskKey(record){
 const r=record.raw||{},id=record.sourceId||'';
 let parts;
 if(id==='ex')parts=[r.routeName,r.sectionName,r.bizMgmtName];
 else if(id==='road')parts=[r['공사명'],r['노선명'],r['발주청']];
 else if(id==='cals-road')parts=[r.cwkNm,r.rutNm,r.ornm];
 else if(id==='cals-construction')parts=[r.cno||r.cwkNm,r.sptNo,r.rutNm,r.ornm];
 else if(id==='design')parts=[r['구간명'],r['구분']];
 else if(id==='construction')parts=[r['구분'],r['구간'],r['공사기간']];
 else if(id==='ongoing')parts=[r['노선명']];
 else if(id.startsWith('nara-'))parts=[r.untyCntrctNo||r.bidNtceNo||r.orderPlanUntyNo||r.bfSpecRgstNo||record.name,r.bidNtceOrd??'',r.orderPlanSerno??''];
 else parts=[record.name];
 // Source fingerprints are not entity IDs. Do not equate name matches with confirmed projects.
 return sha(JSON.stringify([id,...parts.map(x=>compact(String(x??'')))]));
}
function cleanPlace(s){
 return text(s).replace(/^(?:국도|국지도|지방도|고속국도)\s*\d+\s*호?선?\s*/,'')
  .replace(/\s*(?:고속도로|도로|국도|국지도|지방도)?\s*(?:건설|개설|확장|개량|신설|기본\s*및\s*실시설계|실시설계|기본설계|설계)(?:공사|사업|용역)?(?:\s.*)?$/,'')
  .replace(/\s*\(?제?\d+\s*(?:공구|구간)\)?.*$/,'').replace(/\s*(?:도로)?(?:공사|사업|용역)\s*$/,'').trim();
}
function splitPair(value){
 const input=text(value);if(!input||input.length>500||/https?:\/\//i.test(input))return null;
 const labelled=input.match(/시점\s*[:：]\s*(.+?)\s*(?:[,;]|\n)?\s*종점\s*[:：]\s*(.+)/);
 if(labelled)return validPair(labelled[1],labelled[2]);
 const parenthesized=[...input.matchAll(/\(([^()]+[~∼〜↔～-][^()]+)\)/g)];
 const candidate=parenthesized.length===1?parenthesized[0][1]:input;
 const parts=candidate.split(/\s*(?:[~∼〜↔～]|(?<=[가-힣A-Za-z])\s*-\s*(?=[가-힣A-Za-z]))\s*/);
 if(parts.length!==2)return null;
 return validPair(parts[0],parts[1]);
}
function validPair(a,b){
 const start=cleanPlace(a),end=cleanPlace(b);
 if(!start||!end||start.length>180||end.length>180||!/[가-힣]/.test(start)||!/[가-힣]/.test(end)||compact(start)===compact(end))return null;
 return {start,end};
}
function endpointEvidence(record){
 const raw=record.raw||{},name=text(record.name);
 const explicit=[['cnstnStpntAddr','cnstnEnpntAddr'],['startAddress','endAddress'],['시점주소','종점주소']];
 for(const [a,b]of explicit){if(text(raw[a])&&text(raw[b])){const pair=validPair(raw[a],raw[b]);if(pair)return {...pair,basis:'source-endpoint-addresses',fields:[a,b],scope:'section-endpoints',raw:[raw[a],raw[b]]};}}
 const locations=['공사위치','위치','location','loc','cwkSctnNm'];
 for(const field of locations){const pair=splitPair(raw[field]);if(pair)return {...pair,basis:'source-location-pair',fields:[field],scope:/\d+\s*(?:공구|구간)/.test(name)?'section-scope-unconfirmed':'source-location',raw:[raw[field]]};}
 const pair=splitPair(name);
 if(pair)return {...pair,basis:'project-name-pair',fields:['name'],scope:/\d+\s*(?:공구|구간)/.test(name+' '+text(raw.bizMgmtName))?'section-scope-unconfirmed':'name-derived',raw:[name]};
 return null;
}
function eligible(record){
 const name=text(record.name);
 if(!name)return {ok:false,reason:'PROJECT_NAME_MISSING'};
 if(/보험|폐기물|청소|제초|차선도색|표지판|도로표지|물품구매|보안등|통신장비|시스템\s*개발|농어촌도로|임도/.test(name))return {ok:false,reason:'OUTSIDE_TARGET_ROAD_TASK'};
 if(String(record.sourceId).startsWith('nara-')&&!/고속도로|국도|국지도|지방도|간선|광역|도로|교량|터널/.test(name))return {ok:false,reason:'ROAD_SCOPE_UNCONFIRMED'};
 return {ok:true};
}
function expectedKm(record){
 for(const metric of Object.values(record.metrics||{}))if(metric.unit==='km'&&typeof metric.value==='number'&&metric.value>0)return metric.value;
 const raw=record.raw||{};
 for(const key of ['사업연장(km)','연장(km)','cnstnExtns']){const value=text(String(raw[key]??'')).replace(/km$/i,'');if(/^\d+(?:\.\d+)?$/.test(value)&&Number(value)>0)return Number(value);}
 return null;
}
module.exports={taskKey,endpointEvidence,splitPair,eligible,expectedKm};
