'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const engine=require('../scripts/review/engine.cjs'),store=require('../scripts/review/store.cjs');
const root=path.resolve(__dirname,'..');
function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'roadinsight-review-test-'));
  for(const file of ['baseline/reference.json','baseline/road_history_viewer.before_split.html','data/data.json','data/approved-updates.json']){
    fs.mkdirSync(path.dirname(path.join(dir,file)),{recursive:true});fs.copyFileSync(path.join(root,file),path.join(dir,file));
  }
  fs.mkdirSync(path.join(dir,'config'),{recursive:true});fs.copyFileSync(path.join(root,'config/cals-source.json'),path.join(dir,'config/cals-source.json'));
  t.after(()=>{assert.ok(path.dirname(dir)===os.tmpdir()&&path.basename(dir).startsWith('roadinsight-review-test-'));fs.rmSync(dir,{recursive:true});});
  const testName='TEST-ONLY 신규 구간 '+path.basename(dir),snap=engine.snapshot(dir),record={rowRef:'TEST-ONLY:0',sourceId:'TEST-ONLY',raw:{name:testName,amount:'0'},name:testName,metrics:{amount:{raw:'0',value:0,unit:'원',state:'zero-meaning-unconfirmed'}}};
  const queue={formatVersion:1,baseDataSha256:snap.dataSha256,generatedAt:'2026-11-30T00:00:00Z',records:[record]};
  const key=store.importQueue(dir,queue),input={action:'register',routeId:snap.data.routes[0].id,fields:{name:record.name,client:'TEST-ONLY 발주기관',status:'검토중',km:null},reviewer:'TEST-ONLY',reason:'격리된 테스트',sourceUrl:'https://example.org/test-only',sourceChecked:true,scopeConfirmed:true};
  return {dir,snap,record,queue,key,input};
}
test('registration, company and year-only plan append with stable IDs; explicit rollback retains original values and audit',t=>{
 const f=fixture(t),input={...f.input,participants:[{isNew:true,name:'TEST-ONLY 업체',role:'시공'}],plan:{field:'실시설계',stage:'발주계획',dateText:'2027'}};
 const p=store.prepareDraft(f.dir,f.key,f.record.rowRef,input);assert.equal(engine.snapshot(f.dir).dataSha256,f.snap.dataSha256);
 const r=store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true});const d=engine.snapshot(f.dir).data;
 assert.equal(d.sections.length,f.snap.data.sections.length+1);assert.equal(d.sections.at(-1).id,p.sectionId);assert.equal(d.companies.length,f.snap.data.companies.length+1);
 assert.equal(d.sections.at(-1).construction.orgs[0].cid,d.companies.at(-1).cid);assert.equal(d.sections.at(-1).contracts[0].contractNo,null);
 assert.equal(d.tenderPlans.at(-1).dateText,'2027');assert.equal(d.tenderPlans.at(-1).month,null);assert.equal(d.meta.checkedAt,f.snap.data.meta.checkedAt);
 assert.equal(store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true}).replayed,true);
 const undo=store.rollbackDraft(f.dir,r.id,{...f.input,reason:'TEST-ONLY 되돌리기'});store.applyDraft(f.dir,undo.id,undo.previewDigest,{confirmed:true});
 const reverted=engine.snapshot(f.dir).data;for(const k of ['sections','routes','companies','companyIds','tenderPlans'])assert.deepEqual(reverted[k],f.snap.data[k]);
 const [major,minor]=f.snap.data.meta.version.split('.');assert.equal(reverted.meta.version,major+'.'+(Number(minor)+2));assert.ok(reverted.changeLogs.length>d.changeLogs.length);assert.equal(reverted.syncLogs.at(-1).reverts,p.id);
 const again=store.prepareDraft(f.dir,f.key,f.record.rowRef,{...input,rebaseConfirmed:true});assert.notEqual(again.sectionId,p.sectionId);assert.notEqual(again.after.companies.at(-1).cid,d.companies.at(-1).cid);
});
test('known existing field changes require mapping and overwrite confirmation; zero and null survive history',t=>{
 const f=fixture(t),target=f.snap.data.sections.find(s=>s.km>0),input={...f.input,action:'update',sectionId:target.id,fields:{km:0}};
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,input),/연결/);input.mappingConfirmed=true;assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,input),/기존 확인값/);
 input.replaceConfirmed=true;const p=store.prepareDraft(f.dir,f.key,f.record.rowRef,input);store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true});
 const d=engine.snapshot(f.dir).data;assert.equal(d.sections.find(s=>s.id===target.id).km,0);assert.equal(d.changeLogs.find(x=>x.approvalId===p.id&&x.field==='km').after,0);
});
test('missing or ambiguous zero costs, source credentials and unconfirmed geometry never apply',t=>{
 const f=fixture(t);assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,cost:{field:'amount',kind:'공사비'}}),/0값/);
 const p=engine.prepare(f.dir,f.queue,f.record,{...f.input,cost:{field:'amount',kind:'공사비',zeroConfirmed:true}});assert.equal(p.after.sections.at(-1).costs[0].eok,0);
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,acceptGeo:true}),/범위 확인/);
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,sourceUrl:'https://example.org/?serviceKey=YOUR_TEST_ONLY'}),/인증키/);
});
test('stale previews, duplicate rows, ID mutation and forged preview are blocked',t=>{
 const f=fixture(t),a=store.prepareDraft(f.dir,f.key,f.record.rowRef,f.input),b=store.prepareDraft(f.dir,f.key,f.record.rowRef,f.input);
 assert.throws(()=>store.applyDraft(f.dir,a.id,'0'.repeat(64),{confirmed:true}),/해시/);
 store.applyDraft(f.dir,a.id,a.previewDigest,{confirmed:true});assert.throws(()=>store.applyDraft(f.dir,b.id,b.previewDigest,{confirmed:true}),/바뀌었/);
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,rebaseConfirmed:true}),/이미 반영/);
 const d=engine.snapshot(f.dir).data;d.sections[0].id='FORGED';assert.throws(()=>require('../scripts/approved-data.cjs').verifyApprovedData(f.dir,d));
});
test('partial write or generated build failure restores exact preimages with no receipt',t=>{
 const f=fixture(t),p=store.prepareDraft(f.dir,f.key,f.record.rowRef,f.input);
 assert.throws(()=>store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true,failAfterDataWrite:true}),/INTERRUPTED/);assert.equal(engine.snapshot(f.dir).dataSha256,f.snap.dataSha256);assert.equal(store.receipts(f.dir).length,0);
 let count=0;assert.throws(()=>store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true,build:()=>{if(++count===1)throw Error('TEST_BUILD_FAILURE');}}),/BUILD/);
 assert.equal(engine.snapshot(f.dir).ledgerSha256,f.snap.ledgerSha256);assert.equal(count,2);assert.equal(store.receipts(f.dir).length,0);
});
test('same normalized project name, reused company and prototype payloads are rejected',t=>{
 const f=fixture(t),old=f.snap.data.sections[0];assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,routeId:old.routeId,fields:{...f.input.fields,name:old.name}}),/기존 구간/);
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,participants:[{isNew:true,name:f.snap.data.companies[0].name,role:'시공'}]}),/기존 업체/);
 assert.throws(()=>store.importQueue(f.dir,JSON.parse('{"__proto__":{},"records":[]}')),/속성/);
});
test('new route is explicitly approved and original identifiers remain an unchanged prefix',t=>{
 const f=fixture(t),p=store.prepareDraft(f.dir,f.key,f.record.rowRef,{...f.input,newRoute:{type:'국도',name:'TEST-ONLY 신규 노선',no:'TEST-ONLY'}});
 store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true});const d=engine.snapshot(f.dir).data;assert.equal(d.routes.length,f.snap.data.routes.length+1);assert.equal(d.sections.at(-1).routeId,d.routes.at(-1).id);
 for(const [k,key]of [['sections','id'],['routes','id'],['companies','cid'],['tenderPlans','id']])assert.deepEqual(d[k].slice(0,f.snap.data[k].length).map(x=>x[key]),f.snap.data[k].map(x=>x[key]));
 assert.deepEqual(Object.fromEntries(Object.keys(f.snap.data.companyIds).map(k=>[k,d.companyIds[k]])),f.snap.data.companyIds);
});
test('approved procurement keeps original notice order and unknown plan date without inventing a schedule',t=>{
 const f=fixture(t),record={...f.record,sourceId:'nara-test-only',raw:{bidNtceNo:'TEST-ONLY-NOTICE',bidNtceOrd:'000',presmptPrce:'0',asignBdgtAmt:null}},queue={...f.queue,records:[record]};
 const input={...f.input,preserveSourceRecord:true,plan:{field:'실시설계',stage:'입찰공고',dateText:null,bidNo:record.raw.bidNtceNo,bidOrd:record.raw.bidNtceOrd}};
 const p=engine.prepare(f.dir,queue,record,input),s=p.after.sections.at(-1),plan=p.after.tenderPlans.at(-1);assert.deepEqual(s.procurementRecords[0].raw,record.raw);assert.equal(plan.year,null);assert.equal(plan.month,null);assert.equal(plan.dateKind,'unknown');assert.equal(plan.bidOrd,'000');assert.equal(plan.amountEok,null);assert.equal(s.costs.length,0);
 assert.throws(()=>engine.prepare(f.dir,queue,record,{...input,plan:{...input.plan,bidOrd:'0'}}),/차수/);
});
test('batch review decisions retain proof and resolve duplicate or unchanged rows without modifying canonical data',t=>{
 const f=fixture(t),result=store.decisionBatch(f.dir,[{queueKey:f.key,rowRef:f.record.rowRef,status:'accepted-existing',note:'TEST-ONLY 원문 대조·값 유지',proof:{sectionIds:[f.snap.data.sections[0].id]}}],{reviewer:'TEST-ONLY',authorization:'TEST-ONLY bulk review'});
 assert.equal(result.count,1);assert.equal(store.decisions(f.dir)[0].status,'accepted-existing');assert.equal(engine.snapshot(f.dir).dataSha256,f.snap.dataSha256);
 store.decision(f.dir,f.key,f.record.rowRef,'pending','TEST-ONLY 재검토');assert.equal(store.decisions(f.dir)[0].status,'pending');
 const row={queueKey:f.key,rowRef:f.record.rowRef,status:'deferred',note:'TEST-ONLY'};
 assert.throws(()=>store.decisionBatch(f.dir,[row,row],{reviewer:'TEST-ONLY',authorization:'TEST-ONLY'}),/중복/);
});

test('CALS approvals preserve public source fields and dates without turning a planned completion or unconfirmed amount into facts',t=>{
 const f=fixture(t),record={...f.record,sourceId:'cals-road',raw:{cwkNm:f.record.name,ornm:'TEST-ONLY',ccwDt:'2030-12-31',lastAmt:'0'},metrics:{lastAmt:{raw:'0',value:0,unit:'단위 미확인',state:'zero-meaning-unconfirmed'}}},queue={...f.queue,records:[record]};
 const p=engine.prepare(f.dir,queue,record,{...f.input,fields:{...f.input.fields,status:'미확인'}}),s=p.after.sections.at(-1);assert.deepEqual(s.calsRecords[0].raw,record.raw);assert.equal(s.calsRecords[0].collectedAt,queue.generatedAt);assert.equal(s.status,'미확인');assert.equal(s.construction,null);assert.equal(s.costs.length,0);
 assert.throws(()=>engine.prepare(f.dir,queue,record,{...f.input,cost:{field:'lastAmt',kind:'도급액',unit:'원',unitConfirmed:true,zeroConfirmed:true}}),/단위/);
});

test('reviewed CALS construction identifiers stay separate; selected start and agency never turn future dates into completion facts',t=>{
 const f=fixture(t),record={...f.record,sourceId:'cals-construction',raw:{cwkNm:f.record.name,ornm:'부산청',cno:'C2019011',sptNo:'C2019005',stwrDt:'2019-01-21',ccwDt:'2026-12-31',ccwXpcDt:'20241219',ccwYn:'0'}},queue={...f.queue,records:[record]};
 const p=engine.prepare(f.dir,queue,record,{...f.input,acceptCalsStart:true,acceptCalsAgency:true,fields:{...f.input.fields,status:'시공중'}}),s=p.after.sections.at(-1);
 assert.equal(s.externalReferences[0].cno,'C2019011');assert.equal(s.externalReferences[0].sptNo,'C2019005');assert.equal(s.cals,null);assert.equal(s.construction.start,'2019-01-21');assert.equal(s.construction.end,undefined);assert.equal(s.cheong,'부산청');assert.equal(s.status,'시공중');
 const changed={...record,raw:{...record.raw,stwrDt:'2019-02-30'}},badQueue={...queue,records:[changed]};assert.throws(()=>engine.prepare(f.dir,badQueue,changed,{...f.input,acceptCalsStart:true}),/착공일/);
});

test('CALS actual completion requires a completed source, valid nonfuture date and ordered construction period',t=>{
 const f=fixture(t),raw={cwkNm:f.record.name,ornm:'부산청',cno:'TEST-ONLY-CNO',sptNo:'TEST-ONLY-SITE',stwrDt:'2015-01-05',ccwDt:'2020-12-31',ccwXpcDt:'20191231',ccwYn:'1',ccwYnNm:'완료공사'};
 const input={...f.input,acceptCalsStart:true,acceptCalsEnd:true,fields:{...f.input.fields,status:'준공'}},now=new Date('2026-11-30T00:00:00Z');
 const prepare=patch=>{const record={...f.record,sourceId:'cals-construction',raw:{...raw,...patch}},queue={...f.queue,records:[record]};return engine.prepare(f.dir,queue,record,input,{now});};
 const p=prepare({}),s=p.after.sections.at(-1);assert.equal(s.construction.start,'2015-01-05');assert.equal(s.construction.end,'2020-12-31');assert.equal(s.calsRecords[0].raw.ccwXpcDt,'20191231');
 assert.throws(()=>prepare({ccwYn:'0',ccwYnNm:'진행공사'}),/완료공사/);
 for(const end of ['2027-01-01','2020-02-30','2014-12-31','20201231'])assert.throws(()=>prepare({ccwDt:end}),/준공일/);
 const record={...f.record,sourceId:'cals-road',raw:{cwkNm:f.record.name,ccwDt:'2020-12-31'}},q={...f.queue,records:[record]};
 const planned=engine.prepare(f.dir,q,record,input,{now});assert.equal(planned.after.sections.at(-1).construction,null);
});

test('unknown project status remains unknown in approval, route counts and aggregate statistics',t=>{
 const f=fixture(t),p=store.prepareDraft(f.dir,f.key,f.record.rowRef,{...f.input,fields:{...f.input.fields,status:'미확인'}});
 store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true});const d=engine.snapshot(f.dir).data,s=d.sections.at(-1);
 assert.equal(s.status,'미확인');assert.equal(s.km,null);assert.equal(s.construction,null);assert.equal(d.stats.status['미확인'],(f.snap.data.stats.status['미확인']||0)+1);
 assert.equal(d.routes.find(r=>r.id===s.routeId).counts['미확인'],(f.snap.data.routes.find(r=>r.id===s.routeId).counts['미확인']||0)+1);assert.deepEqual(d.sections.slice(0,f.snap.data.sections.length),f.snap.data.sections);
 assert.equal(Object.values(d.stats.status).reduce((a,b)=>a+b,0),d.sections.length);
 assert.throws(()=>engine.prepare(f.dir,f.queue,f.record,{...f.input,fields:{...f.input.fields,status:'임의 상태'},rebaseConfirmed:true}),/상태/);
});
test('committed review archives retain exact byte preimages, preview replay and rollback support',t=>{
 const f=fixture(t),p=store.prepareDraft(f.dir,f.key,f.record.rowRef,f.input),r=store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true});
 const result=store.archiveReceipt(f.dir,r.id);assert.equal(result.archived.length,3);assert.equal(result.archived.find(x=>x.file.endsWith('before-data.json')).sha256,f.snap.dataSha256);
 for(const a of result.archived){const file=path.join(f.dir,'.review-state',a.file);assert.equal(fs.existsSync(file),false);assert.equal(engine.sha(require('node:zlib').gunzipSync(fs.readFileSync(file+'.gz'))),a.sha256);}
 assert.equal(store.applyDraft(f.dir,p.id,p.previewDigest,{confirmed:true}).replayed,true);assert.equal(store.archiveReceipt(f.dir,r.id).archived.length,3);
 const undo=store.rollbackDraft(f.dir,r.id,{...f.input,reason:'TEST-ONLY 압축 후 되돌리기'});store.applyDraft(f.dir,undo.id,undo.previewDigest,{confirmed:true});
 const reverted=engine.snapshot(f.dir).data;for(const key of ['sections','routes','companies','companyIds','tenderPlans'])assert.deepEqual(reverted[key],f.snap.data[key]);
 assert.throws(()=>store.archiveReceipt(f.dir,'../outside'),/match/);
});

test('interrupted paired data write is recovered from byte backups',t=>{
 const f=fixture(t),p=store.prepareDraft(f.dir,f.key,f.record.rowRef,f.input),folder=path.join(store.directory(f.dir),'transactions',p.id);fs.mkdirSync(folder,{recursive:true});
 const beforeData=fs.readFileSync(path.join(f.dir,'data/data.json')),beforeLedger=fs.readFileSync(path.join(f.dir,'data/approved-updates.json')),afterData=engine.json(p.after),afterLedger=engine.json(p.ledger);
 fs.writeFileSync(path.join(folder,'before-data.json'),beforeData);fs.writeFileSync(path.join(folder,'before-ledger.json'),beforeLedger);
 fs.writeFileSync(path.join(folder,'journal.json'),engine.json({status:'prepared',beforeDataHash:engine.sha(beforeData),beforeLedgerHash:engine.sha(beforeLedger),afterDataHash:engine.sha(afterData),afterLedgerHash:engine.sha(afterLedger)}));
 fs.writeFileSync(path.join(f.dir,'data/data.json'),afterData);assert.deepEqual(store.recover(f.dir),[p.id]);assert.equal(engine.snapshot(f.dir).dataSha256,f.snap.dataSha256);assert.equal(engine.snapshot(f.dir).ledgerSha256,f.snap.ledgerSha256);
 const journal=JSON.parse(fs.readFileSync(path.join(folder,'journal.json')));journal.status='prepared';fs.writeFileSync(path.join(folder,'journal.json'),engine.json(journal));fs.writeFileSync(path.join(folder,'receipt.json'),engine.json({id:p.id,appliedAt:'2026-11-30'}));assert.equal(store.receipts(f.dir).length,0);store.recover(f.dir);assert.equal(fs.existsSync(path.join(folder,'receipt.json')),false);
});
module.exports={fixture};
