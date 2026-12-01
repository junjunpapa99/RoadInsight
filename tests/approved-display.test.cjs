'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
test('public detail omits administrative change history while the administrator and canonical records retain it',()=>{
 const {source}=require('../scripts/viewer.cjs'),file=path.join(root,'data/data.json'),before=fs.readFileSync(file);
 const publicScript=source(root),adminScript=source(root,true);
 assert.ok(!publicScript.includes('🕓 사업 변경 이력'));assert.ok(adminScript.includes('🕓 사업 변경 이력'));
 assert.ok(publicScript.includes('function changeHistoryBox('));
 const data=JSON.parse(before);assert.ok(data.changeLogs.some(r=>r.field==='name'));assert.ok(data.changeLogs.some(r=>r.field==='재원 구분'));
 assert.ok(fs.readFileSync(file).equals(before));
});
function setup(){
 const data={tenderPlans:[{id:'TEST-PLAN',secId:'TEST-SECTION',field:'실시설계',stage:'입찰공고',dateText:null}]};
 const node={addEventListener(){}};
 const ctx=vm.createContext({DATA:data,ST:{baseDate:'2026-11-27'},NA:'공개자료 없음',
  $:()=>node,document:{getElementById:()=>node,addEventListener(){}},
  esc:x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  statusBadge:s=>'<span>'+s+'</span>',planLabel:p=>p.field,planStageLabel:p=>p.stage,planDateInfo:()=>({text:'자료 없음'})});
 for(const file of ['src/js/17-format-evidence.js','src/js/02-detail-map.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
 vm.runInContext('this.api={sectionPlans,sourceReviewDates,stageContractsBox,evidenceBox,orderCard,constructionBody};',ctx);
 const s={id:'TEST-SECTION',name:'TEST-ONLY',status:'미확인',sources:[],evidence:{lastReviewedAt:'2026-11-30'},contracts:[],procurementRecords:[{sourceId:'nara-bid-service',collectedAt:'2026-11-29T16:05:00Z',checkedAt:'2026-11-30',raw:{bidNtceNo:'TEST-NOTICE',bidNtceOrd:'000',bidNtceNm:'TEST-ONLY',bidNtceDt:'2026-11-28 10:00:00'}}]};
 return {ctx,s,data,api:ctx.api};
}
test('canonical approved plan is shown in project detail without requiring an embedded duplicate',()=>{
 const {s,api}=setup(),before=JSON.stringify(s);assert.equal(s.tenderPlans,undefined);
 assert.match(api.orderCard(s),/실시설계/);assert.match(api.orderCard(s),/입찰공고/);
 const stage=api.stageContractsBox(s);assert.match(stage,/TEST-NOTICE · 차수 000/);assert.ok(!stage.includes('발주·입찰 단계가 공개자료에서 확인되지'));
 assert.ok(!api.constructionBody(s).includes('설계 단계 사업'));assert.equal(JSON.stringify(s),before);
 assert.equal(api.sectionPlans({...s,id:'TEST-NO-CANONICAL',tenderPlans:[{id:'TEST-LEGACY'}]})[0].id,'TEST-LEGACY');
});
test('source collection timestamp uses Korea date and supplementary review never overwrites prior verification',()=>{
 const {s,api}=setup(),dates=api.sourceReviewDates(s);assert.equal(dates.collectedAt,'2026-11-30 (KST)');assert.equal(dates.checkedAt,'2026-11-30');
 assert.match(api.evidenceBox(s),/2026-11-30 \(KST\)/);assert.match(api.evidenceBox(s),/발주단계 원문 기재/);
 s.evidence.checkedAt='2026-11-27';const html=api.evidenceBox(s);assert.match(html,/실제 확인일<\/span><b>2026-11-27/);assert.match(html,/추가 원문 확인일 · 2026-11-30/);assert.equal(s.evidence.checkedAt,'2026-11-27');
 const empty=api.evidenceBox({...s,evidence:{baseDate:'2026-11-27'},procurementRecords:[]});assert.match(empty,/실제 확인일<\/span><b>기록 없음/);
 const cals={...s,procurementRecords:[],calsRecords:[{collectedAt:'2026-11-29T16:05:00Z',checkedAt:'2026-11-30'}]};assert.equal(api.sourceReviewDates(cals).collectedAt,'2026-11-30 (KST)');
});
test('procurement identifiers remain text; contract dates do not change the business status or create financial totals',()=>{
 const {s,api}=setup();s.procurementRecords=[{sourceId:'nara-contract-construction',raw:{cnstwkNm:'<img src=x onerror=alert(1)>',dcsnCntrctNo:'TEST-CONTRACT',cntrctCnclsDate:'2026-11-30',totCntrctAmt:'0'}}];
 const before=JSON.stringify(s),html=api.stageContractsBox(s);assert.match(html,/계약번호 TEST-CONTRACT/);assert.match(html,/원문 일자 · 2026-11-30/);assert.ok(!html.includes('<img'));assert.match(html,/&lt;img/);assert.equal(s.status,'미확인');assert.equal(JSON.stringify(s),before);
});
