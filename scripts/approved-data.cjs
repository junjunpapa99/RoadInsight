const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const {ENTITY_KEYS,validateRelations,coreStats}=require('./data-model.cjs');
function expectedForLedger(root,override){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8');
 const ref=JSON.parse(read('baseline/reference.json'));
 const html=read('baseline/road_history_viewer.before_split.html');
 assert.equal(sha(html),ref.sourceSha256,'기준 원본 무결성 오류');
 const start=html.indexOf(ref.dataPrefix)+ref.dataPrefix.length;
 assert.ok(start>=ref.dataPrefix.length);
 const end=html.indexOf(ref.dataSuffix,start);assert.ok(end>start);
 const raw=html.slice(start,end);assert.equal(sha(raw),ref.dataJsonSha256,'기준 데이터 무결성 오류');
 const baseline=JSON.parse(raw),expected=structuredClone(baseline);
 const file=path.join(root,'data/approved-updates.json');
 const ledger=override||(fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{updates:[]});
 if(ledger.updates.length){assert.ok([1,2].includes(ledger.formatVersion));assert.equal(ledger.baselineDataJsonSha256,sha(raw));}
 const reserved=Object.fromEntries(Object.entries(ENTITY_KEYS).map(([k,id])=>[k,new Set(baseline[k].map(x=>x[id]))]));
 const updateIds=new Set();
 for(const update of ledger.updates){
  assert.ok(update.id&&!updateIds.has(update.id)&&update.approval&&update.approvedDateKST,'승인 기록 누락/중복');updateIds.add(update.id);
  for(const op of update.operations){
   assert.ok(Array.isArray(op.path)&&op.path.length>0,'변경 경로 오류');
   assert.ok(!op.path.some(x=>['__proto__','constructor','prototype'].includes(x)),'허용되지 않은 변경 경로');
   const idKey=ENTITY_KEYS[op.path[0]];
   if(op.operation==='appendLog'){
    assert.equal(ledger.formatVersion,2);assert.ok(['review-apply','review-rollback'].includes(update.kind));assert.ok(['changeLogs','syncLogs'].includes(op.path[0])&&op.path.length===1&&Array.isArray(op.after));
    assert.equal(expected[op.path[0]].length,op.beforeLength,'변경 이력 추가 위치 충돌');expected[op.path[0]].push(...structuredClone(op.after));continue;
   }
   if(idKey&&op.path.length===3)assert.notEqual(op.path[2],idKey,'기존·신규 식별값 변경 금지');
   if(op.operation==='append'){
    assert.equal(ledger.formatVersion,2);assert.ok(update.review&&update.review.sourceChecked&&update.review.scopeConfirmed,'검토 승인 근거 누락');
    const collection=op.path[0],id=ENTITY_KEYS[collection];assert.ok(id&&op.path.length===1,'추가 엔터티 경로 오류');
    assert.equal(expected[collection].length,op.beforeLength,'추가 위치 충돌');
    assert.ok(op.after&&typeof op.after[id]==='string'&&!reserved[collection].has(op.after[id]),'기존/예약 ID 재사용 금지');
    reserved[collection].add(op.after[id]);expected[collection].push(structuredClone(op.after));continue;
   }
   if(op.operation==='removeAppended'){
    assert.equal(ledger.formatVersion,2);assert.equal(update.kind,'review-rollback');assert.ok(update.reverts&&update.review?.sourceChecked);
    const collection=op.path[0],id=ENTITY_KEYS[collection];assert.ok(id&&op.path.length===1);
    assert.ok(expected[collection].length>baseline[collection].length,'기존 엔터티 삭제 금지');
    assert.deepEqual(expected[collection].at(-1),op.before,'되돌리기 대상 충돌');
    assert.ok(!baseline[collection].some(x=>x[id]===op.before[id]));expected[collection].pop();continue;
   }
   if(op.operation==='addMapping'){
    assert.equal(ledger.formatVersion,2);assert.equal(op.path[0],'companyIds');assert.equal(op.path.length,2);
    assert.ok(!Object.hasOwn(expected.companyIds,op.path[1]),'기존 업체 표기 매핑 덮어쓰기 금지');expected.companyIds[op.path[1]]=op.after;continue;
   }
   if(op.operation==='removeMapping'){
    assert.equal(update.kind,'review-rollback');assert.equal(op.path[0],'companyIds');assert.ok(!Object.hasOwn(baseline.companyIds,op.path[1]));
    assert.equal(expected.companyIds[op.path[1]],op.before);delete expected.companyIds[op.path[1]];continue;
   }
   assert.ok(!idKey||op.path.length>1,'엔터티 배열 전체 대체 금지');
   assert.notEqual(op.path[0],'companyIds','업체 매핑은 명시적 추가·되돌리기만 허용');
   if(op.path[0]==='sections'){assert.ok(op.sectionId);assert.equal(expected.sections[op.path[1]].id,op.sectionId,'구간 ID 불일치');}
   if(op.path[0]==='routes'&&op.path.length>1){assert.equal(expected.routes[op.path[1]].id,op.entityId,'노선 ID 불일치');}
   if(op.path[0]==='companies'&&op.path.length>1){assert.equal(expected.companies[op.path[1]].cid,op.entityId,'업체 ID 불일치');}
   let target=expected;for(const part of op.path.slice(0,-1)){assert.ok(Object.hasOwn(target,part));target=target[part];}
   const key=op.path.at(-1);
   if(idKey&&op.path.length===2&&op.after)assert.equal(target[key][idKey],op.after[idKey],'엔터티 식별값 변경 금지');
   if(op.operation==='add'){
    assert.equal(ledger.formatVersion,2);assert.ok(!Object.hasOwn(target,key),'추가 속성 충돌');target[key]=structuredClone(op.after);
   }else if(op.operation==='removeAdded'){
    assert.equal(update.kind,'review-rollback');assert.deepEqual(target[key],op.before);delete target[key];
   }else{
    assert.ok(Object.hasOwn(target,key),'원본 속성 누락');assert.deepEqual(target[key],op.before,'승인 기록 변경 전 값 불일치: '+op.path.join('.'));target[key]=structuredClone(op.after);
   }
  }
 }
 for(const k of ['sections','routes','companies','companyIds','tenderPlans']){
  const len=x=>Array.isArray(x)?x.length:Object.keys(x).length;
  assert.ok(len(expected[k])>=len(baseline[k]),'기존 엔터티 삭제 금지: '+k);
  if(Array.isArray(baseline[k])){const field=k==='companies'?'cid':'id';assert.deepEqual(expected[k].slice(0,baseline[k].length).map(x=>x[field]),baseline[k].map(x=>x[field]),'기존 ID 변경 금지: '+k);}
  else for(const [key,value]of Object.entries(baseline[k]))assert.equal(expected[k][key],value,'기존 업체 식별 매핑 변경 금지');
 }
 validateRelations(expected);
 for(const section of expected.sections.slice(baseline.sections.length)){
  for(const field of ['name','client','routeId','status','type'])assert.ok(typeof section[field]==='string'&&section[field].trim(),'신규 사업 필수 항목 누락: '+field);
  assert.ok(section.sources?.length,'신규 사업 출처 누락');
 }
 for(const route of expected.routes.slice(baseline.routes.length))assert.ok(typeof route.name==='string'&&route.name.trim(),'신규 노선명 누락');
 for(const company of expected.companies.slice(baseline.companies.length))assert.ok(typeof company.name==='string'&&company.name.trim(),'신규 업체명 누락');
 if(ledger.formatVersion===2&&ledger.updates.some(x=>x.kind==='review-apply'||x.kind==='review-rollback'))for(const [key,value]of Object.entries(coreStats(expected)))assert.deepEqual(expected.stats[key],value,'파생 통계 불일치: '+key);
 return {baseline,expected,approvedUpdates:ledger.updates.map(x=>x.id),ledger};
}
function verifyApprovedData(root,data){
 const result=expectedForLedger(root),{expected}=result;
 assert.deepEqual(data,expected,'승인 기록에 없는 데이터 변경 감지');
 return result;
}
module.exports={verifyApprovedData,expectedForLedger};
