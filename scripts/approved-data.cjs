const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function verifyApprovedData(root,data){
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
 const ledger=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{updates:[]};
 if(ledger.updates.length){assert.equal(ledger.formatVersion,1);assert.equal(ledger.baselineDataJsonSha256,sha(raw));}
 const updateIds=new Set();
 for(const update of ledger.updates){
  assert.ok(update.id&&!updateIds.has(update.id)&&update.approval&&update.approvedDateKST,'승인 기록 누락/중복');updateIds.add(update.id);
  for(const op of update.operations){
   assert.ok(Array.isArray(op.path)&&op.path.length>0,'변경 경로 오류');
   assert.ok(!op.path.some(x=>['__proto__','constructor','prototype'].includes(x)),'허용되지 않은 변경 경로');
   if(op.path[0]==='sections'){assert.ok(op.sectionId);assert.equal(expected.sections[op.path[1]].id,op.sectionId,'구간 ID 불일치');}
   let target=expected;for(const part of op.path.slice(0,-1)){assert.ok(Object.hasOwn(target,part));target=target[part];}
   const key=op.path.at(-1);assert.ok(Object.hasOwn(target,key),'원본 속성 누락');
   assert.deepEqual(target[key],op.before,'승인 기록 변경 전 값 불일치: '+op.path.join('.'));
   target[key]=structuredClone(op.after);
  }
 }
 for(const k of ['sections','routes','companies','companyIds','tenderPlans']){
  const len=x=>Array.isArray(x)?x.length:Object.keys(x).length;
  assert.equal(len(expected[k]),len(baseline[k]),'기존 엔터티 개수 변경 금지: '+k);
  if(Array.isArray(baseline[k])){const field=k==='companies'?'cid':'id';assert.deepEqual(expected[k].map(x=>x[field]),baseline[k].map(x=>x[field]),'기존 ID 변경 금지: '+k);}
  else assert.deepEqual(expected[k],baseline[k],'기존 업체 식별 매핑 변경 금지');
 }
 assert.deepEqual(data,expected,'승인 기록에 없는 데이터 변경 감지');
 return {baseline,expected,approvedUpdates:ledger.updates.map(x=>x.id)};
}
module.exports={verifyApprovedData};
