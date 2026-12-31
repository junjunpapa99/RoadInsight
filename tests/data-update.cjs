const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const live=JSON.parse(read('data/data.json'));
const {verifyApprovedData,expectedForLedger}=require('../scripts/approved-data.cjs');
verifyApprovedData(root,live);
const ledger=JSON.parse(read('data/approved-updates.json'));ledger.updates=ledger.updates.filter(x=>x.kind!=='review-apply'&&x.kind!=='review-rollback');
const {baseline,expected:data}=expectedForLedger(root,ledger);
const checks=[];function check(name,fn){fn();checks.push({name,pass:true});}
const targets=new Set(['ex-600-창원부산','ex-700-성서동대구']);
check('only two approved sections changed',()=>{
 const changed=data.sections.filter((s,i)=>JSON.stringify(s)!==JSON.stringify(baseline.sections[i]));assert.deepEqual(changed.map(s=>s.id).sort(),[...targets].sort());
 for(const s of changed){const old=baseline.sections.find(x=>x.id===s.id);assert.equal(s.funding,'재정');assert.equal(s.operator,null);for(const k of Object.keys(old)){if(!['funding','operator','sources','evidence'].includes(k))assert.deepEqual(s[k],old[k]);}const originalEvidence=structuredClone(s.evidence);originalEvidence.sourceCount=old.evidence.sourceCount;assert.deepEqual(originalEvidence,old.evidence);assert.deepEqual(s.sources.slice(0,-1),old.sources);assert.equal(s.sources.at(-1).url,'https://www.nabo.go.kr/board/file/down.do?fid=33313418');}
});
check('pending Suncheon entries preserved',()=>{for(const id of ['ex-27-전주서남원','ex-27-서남원동순천'])assert.deepEqual(data.sections.find(x=>x.id===id),baseline.sections.find(x=>x.id===id));});
check('all original identifiers and company mappings preserved',()=>{for(const k of ['sections','routes','companies','tenderPlans'])assert.deepEqual(data[k].map(x=>x[k==='companies'?'cid':'id']),baseline[k].map(x=>x[k==='companies'?'cid':'id']));assert.deepEqual(data.companyIds,baseline.companyIds);});
check('costs contracts periods geometry and zeros preserved',()=>{for(let i=0;i<data.sections.length;i++)for(const k of ['km','costEok','costs','contracts','construction','basicDesign','detailDesign','coords','path','pathKm','spec'])assert.deepEqual(data.sections[i][k],baseline.sections[i][k]);});
check('funding cache equals actual highway counts',()=>{for(const f of ['민자','재정'])assert.equal(data.stats.funding[f],data.sections.filter(s=>s.type==='고속도로'&&s.funding===f).length);assert.equal(data.stats.funding.민자,15);assert.equal(data.stats.funding.재정,153);});
check('data versions agree and review dates remain honest',()=>{for(const x of [data.meta.version,data.meta.dataVersion,data.schema.dataVersion,data.versionInfo.dataVersion])assert.equal(x,'2.1');assert.equal(data.meta.updatedAt,'2026-11-30');for(const k of ['baseDate','checkedAt','reviewedAt'])assert.equal(data.meta[k],baseline.meta[k]);});
check('four actual change records retain prior values',()=>{assert.equal(data.changeLogs.length,4);for(const s of data.sections.filter(s=>targets.has(s.id))){const records=data.changeLogs.filter(x=>x.secId===s.id);assert.equal(records.length,2);assert.equal(records.find(x=>x.field==='운영사').before,baseline.sections.find(x=>x.id===s.id).operator);assert.equal(records.find(x=>x.field==='운영사').after,null);}});
check('history renders canonical records and unknown operator',()=>{const ctx=vm.createContext({DATA:data,NA:'미확인',esc:x=>String(x)});vm.runInContext(read('src/js/21-history.js')+';globalThis.box=changeHistoryBox;',ctx);const html=ctx.box(data.sections.find(s=>s.id==='ex-600-창원부산'));assert.ok(html.includes('재원 구분')&&html.includes('부산외곽순환고속도로(주)')&&html.includes('미확인'));assert.ok(!html.includes('등록된 변경 이력 없음')&&!html.includes('실제 변경 기록이 없으므로'));});
// Approved UI changes include the permit guide in the road resource library.
check('all unrelated source modules match original',()=>{const ref=JSON.parse(read('baseline/reference.json'));const crypto=require('node:crypto');for(const m of ref.modules){if(['src/js/00-state.js','src/js/01-render.js','src/js/02-detail-map.js','src/js/17-format-evidence.js','src/js/04-query.js','src/js/08-map.js','src/js/24-stats.js','src/js/03-home-navigation.js','src/js/10-settings.js','src/js/21-history.js','src/js/15-xlsx-core.js','src/js/19-spec.js','src/js/26-quality.js','src/js/27-library.js','src/js/28-report.js','src/js/29-export.js','src/js/31-init-api.js','src/js/32-start.js'].includes(m.path))continue;assert.equal(crypto.createHash('sha256').update(read(m.path)).digest('hex'),m.sha256);}});
for(const [name,mutate]of [
 ['unapproved cost change',x=>{x.sections[0].km=99999;}],
 ['unapproved funding change',x=>{const s=x.sections.find(s=>s.id==='ex-27-전주서남원');s.funding=s.funding==='재정'?'민자':'재정';}],
 ['identifier change',x=>{x.sections[0].id='changed-id';}],
 ['company mapping change',x=>{x.companyIds[Object.keys(x.companyIds)[0]]='co-9999';}],
 ['stale funding cache',x=>{x.stats.funding.민자+=999;}],
 ['unapproved metadata change',x=>{x.meta.checkedAt='TEST-ONLY-INVALID';}]
])check('reject '+name,()=>{const copy=structuredClone(live);mutate(copy);assert.throws(()=>verifyApprovedData(root,copy));});
const result={pass:true,checks,dataVersion:data.meta.version,funding:data.stats.funding};fs.writeFileSync(path.join(root,'tests/data-update-results.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({pass:true,checks:checks.length,dataVersion:data.meta.version,funding:data.stats.funding}));
