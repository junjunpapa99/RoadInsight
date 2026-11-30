'use strict';
const { sha } = require('./security.cjs');
function quantity(raw, unit, zeroUnconfirmed = false) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return { raw: raw ?? null, value: null, unit, state: 'missing' };
  const text = String(raw).trim().replace(/,/g, '');
  if (!/^-?\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(Number(text))) return { raw, value: null, unit, state: 'unparsed' };
  const value = Number(text);
  return { raw, value, unit, state: value === 0 && zeroUnconfirmed ? 'zero-meaning-unconfirmed' : 'source-value' };
}
const NAME = { road:'공사명', design:'구간명', construction:'구간', ongoing:'노선명', ex:'sectionName' };
const METRICS = {
  road:[['도급액(원)','원',true]], design:[['사업비(억원)','억원'],['사업연장(km)','km']],
  construction:[['건설비(백만원)','백만원'],['연장(km)','km'],['토공(천)','천㎥']],
  ongoing:[['총사업비(억원)','억원'],['연장(km)','km'],['2025년까지(억원)','억원'],['2026년예산(억원)','억원'],['2027년이후(억원)','억원']],
  ex:[['cnstnExtns','km']]
};
const norm = x => String(x || '').normalize('NFKC').replace(/\s+/g, '').toLowerCase();
function createReview(snapshots, data, dataHash, at) {
  const records = [];
  for (const snapshot of snapshots) for (let index = 0; index < snapshot.rows.length; index++) {
    const row = snapshot.rows[index], id = snapshot.serviceId, name = row[NAME[id]] ?? null;
    const matches = data.sections.filter(s => norm(name) && [s.name,s.sectionName].some(x => norm(x) === norm(name))).map(s => s.id);
    records.push({
      // A source row reference is never a new RoadInsight entity ID.
      rowRef: id + ':' + index + ':' + sha(JSON.stringify(row)).slice(0,16), sourceId: id, rowIndex: index, name,
      status:'pending', action:'manual-review-required', candidateSectionIds: matches,
      matchBasis: matches.length ? 'name-only-unconfirmed' : 'unmatched',
      metrics: Object.fromEntries(METRICS[id].map(([field,unit,zero]) => [field, quantity(row[field],unit,zero)])),
      raw: row,
      notes:['사업·구간 경계, 출처, 기간, 금액 종류를 확인한 후 승인합니다.','신규 ID·준공 상태를 자동 확정하지 않습니다. 위치 보완값은 검토용 후보로 분리합니다.']
    });
  }
  return { formatVersion:1, generatedAt:at, baseDataSha256:dataHash, canonicalDataChanged:false, autoApply:false, recordCount:records.length, records };
}
function createNaraReview(results,data,dataHash,at){
 const records=[];
 for(const source of results.filter(x=>x.ok&&x.stage!=='integrated'))for(let i=0;i<source.samples.length;i++){
  const row=source.samples[i],name=row.bidNtceNm||row.cnstwkNm||row.cntrctNm||row.bizNm||row.prdctClsfcNoNm||null;
  const candidateSectionIds=data.sections.filter(s=>norm(name)&&norm(s.name)===norm(name)).map(s=>s.id);
  records.push({rowRef:source.id+':'+i+':'+sha(JSON.stringify(row)).slice(0,16),sourceId:'nara-'+source.id,rowIndex:i,name,status:'pending',action:'manual-review-required',
   candidateSectionIds,matchBasis:candidateSectionIds.length?'name-only-unconfirmed':'unmatched',raw:row,metrics:{},sampleOnly:true,
   notes:['조달청 표본 시험에서 반환된 자료입니다. 전체 신규 과업을 수집한 목록이 아닙니다.']});
 }
 return {formatVersion:1,generatedAt:at,baseDataSha256:dataHash,canonicalDataChanged:false,autoApply:false,recordCount:records.length,records};
}
module.exports = { quantity, createReview,createNaraReview };
