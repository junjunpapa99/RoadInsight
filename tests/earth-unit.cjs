const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const data=JSON.parse(read('data/data.json')),specMap=new Map();
const helpers=read('src/js/11-spec-ratio.js');
function helper(name){const m=helpers.match(new RegExp('  function '+name+'\\([^]*?\\n  }\\n'));assert.ok(m,'Missing helper '+name);return m[0];}
const ctx=vm.createContext({DATA:data,SEC:data.sections,SPEC:specMap,NA:'공개자료 없음',TextEncoder,TextDecoder,
 $:()=>({addEventListener(){}}),document:{getElementById:()=>({addEventListener(){}}),addEventListener(){}},
 secFullText:s=>[s.name,s.note].filter(Boolean).join(' '),costMeta:()=>({items:[],verified:[],auto:[]}),projYearRef:()=>({y:null,src:null}),
 specRatioInfo:()=>({text:'미확인',over:false}),specOf:s=>specMap.get(s.id),typeLabel:x=>x,
 esc:x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),
 routeById:new Map(data.routes.map(x=>[x.id,x])),ST:{baseDate:data.meta.baseDate},pad2:x=>String(x).padStart(2,'0'),
 coordOf:()=>({}),coordTierText:()=>'',mapLinks:()=>({}),safeUrl:()=>null,
 planLabel:p=>p.fieldLabel||p.field,planStageLabel:p=>p.stage,planDateInfo:()=>({text:'자료 없음'})});
vm.runInContext(helper('nz')+helper('fmtNum')+'\nfunction uniqNums(x){return Array.from(new Set(x));}\nfunction naSpan(x){return "<b class=\\"na\\">"+x+"</b>";}\n'+helper('specItem'),ctx);
for(const file of ['src/js/17-format-evidence.js','src/js/02-detail-map.js','src/js/15-xlsx-core.js','src/js/19-spec.js','admin/quality.js','src/js/28-report.js'])vm.runInContext(read(file),ctx,{filename:file});
vm.runInContext('globalThis.api={buildSpec,specBox,reportHTML,earthColumn:SEC_COLS.find(x=>x[0]==="토공량(천㎥)"),earthCheck:Q_CHECKS.find(x=>x.k==="earthUnit")};',ctx);
const sample=data.sections.find(s=>s.id==='ex-15-7');assert.equal(sample.spec.토공.n,3646);
const results=[];
for(const n of [3646,0,null]){
 const s=structuredClone(sample);s.id='unit-fixture-'+String(n);s.spec.토공.n=n;specMap.set(s.id,ctx.api.buildSpec(s));
 const detail=ctx.api.specBox(s),report=ctx.api.reportHTML(s);
 if(n===null){assert.match(detail,/<span>토공량<\/span><b class="na">공개자료 없음<\/b>/);assert.match(report,/<th>토공량<\/th><td><span class="pr-na">공개자료 없음<\/span>/);}
 else {const expected=n.toLocaleString('ko-KR')+' 천㎥';assert.ok(detail.includes(expected));assert.ok(report.includes(expected));}
 assert.equal(ctx.api.earthColumn[1](s),n);assert.ok(!detail.includes('단위 미확인')&&!report.includes('단위 미확인'));
 results.push({earth:n,detail:true,report:true,xlsxNumericValueUnchanged:true});
}
const q=ctx.api.earthCheck.run();assert.equal(ctx.api.earthCheck.name,'토공량 값 검토');assert.ok(q.rows.every(x=>x.detail.includes('천㎥')&&!x.detail.includes('단위 미확인')));
const approvedBid=data.sections.find(s=>(s.procurementRecords||[]).some(r=>r.sourceId==='nara-bid-service'));
if (approvedBid) {
 const html = ctx.api.reportHTML(approvedBid);
 const records = [...approvedBid.procurementRecords, ...(approvedBid.calsRecords || [])];
 const latestCheck = approvedBid.evidence?.lastReviewedAt || records.map(record => record.checkedAt).filter(Boolean).sort().at(-1);
 assert.match(latestCheck || '', /^\d{4}-\d{2}-\d{2}$/);
 assert.ok(html.includes(`<th>확인일</th><td>${latestCheck}</td>`), '보고서에 최신 원문 확인일이 표시되어야 합니다.');
 assert.match(html, /입찰공고/);
 for (const record of approvedBid.procurementRecords.filter(item => item.sourceId === 'nara-bid-service')) {
  const { bidNtceNo, bidNtceOrd } = record.raw;
  assert.ok(html.includes(`공고번호 ${bidNtceNo} · 차수 ${bidNtceOrd}`));
 }
 assert.ok(!html.includes('등록된 발주계획이 없습니다.'));
}
assert.ok(!read('admin/quality.js').includes('천㎥로 확정하지 않'));
const approved=require('../scripts/approved-data.cjs').verifyApprovedData(root,data).expected;
const originalHash=crypto.createHash('sha256').update(JSON.stringify(approved)).digest('hex');
assert.equal(crypto.createHash('sha256').update(read('data/data.json')).digest('hex'),originalHash);
const result={pass:true,cases:results,qualityRows:q.rows.length,sourceDataUnchanged:true};fs.writeFileSync(path.join(root,'tests/earth-unit-results.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
