'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {sha,digest,json,snapshot,prepare,prepareRollback}=require('./engine.cjs');
const {safeJson}=require('../data-model.cjs');
function directory(root){return path.join(root,'.review-state');}
function atomic(filename,bytes){
  const temp=filename+'.'+process.pid+'.tmp';fs.mkdirSync(path.dirname(filename),{recursive:true});
  const fd=fs.openSync(temp,'wx',0o600);try{fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  try{fs.renameSync(temp,filename);}catch(error){if(fs.existsSync(temp))fs.unlinkSync(temp);throw error;}
}
function readBytes(file){return fs.existsSync(file)?fs.readFileSync(file):require('node:zlib').gunzipSync(fs.readFileSync(file+'.gz'),{maxOutputLength:128*1024*1024});}
function readJson(file){return JSON.parse(readBytes(file).toString('utf8'));}
function archiveReceipt(root,receiptId){
  assert.match(receiptId,/^ri-approval-[a-f0-9-]{36}$/);
  const folder=path.join(directory(root),'transactions',receiptId);assert.equal(readJson(path.join(folder,'journal.json')).status,'committed','완료된 승인 백업만 압축할 수 있습니다.');
  assert.equal(readJson(path.join(folder,'receipt.json')).id,receiptId);
  const files=[path.join(directory(root),'drafts',receiptId+'.json'),path.join(folder,'before-data.json'),path.join(folder,'before-ledger.json')];
  const archived=[];
  for(const file of files){
    const bytes=readBytes(file),hash=sha(bytes),compressed=file+'.gz';
    if(!fs.existsSync(compressed))atomic(compressed,require('node:zlib').gzipSync(bytes,{level:9}));
    assert.equal(sha(require('node:zlib').gunzipSync(fs.readFileSync(compressed),{maxOutputLength:128*1024*1024})),hash,'압축 백업 무결성이 일치하지 않습니다.');
    const relative=path.relative(path.resolve(directory(root)),path.resolve(file));assert.ok(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative),'검토 백업 경로가 아닙니다.');
    if(fs.existsSync(file))fs.unlinkSync(file);
    archived.push({file:relative,sha256:hash,originalBytes:bytes.length,compressedBytes:fs.statSync(compressed).size});
  }
  return {id:receiptId,archived};
}
function importQueue(root,queue,{provenance={}}={}){
  safeJson(queue);assert.ok(queue.formatVersion===1&&Array.isArray(queue.records)&&queue.records.length<=100000,'검토 대기 자료 형식 오류');
  assert.match(queue.baseDataSha256,/^[a-f0-9]{64}$/);assert.equal(new Set(queue.records.map(r=>r.rowRef)).size,queue.records.length,'원문 행 참조 중복');
  const serialized=json(queue);assert.ok(Buffer.byteLength(serialized)<30*1024*1024);
  assert.ok(!/"(?:serviceKey|apiKey|authorization|access_token)"\s*:/i.test(serialized),'인증정보가 포함된 자료는 가져올 수 없습니다.');
  const key=digest(queue),file=path.join(directory(root),'queues',key+'.json');
  if(!fs.existsSync(file))atomic(file,json({queue,provenance,importedAt:new Date().toISOString()}));
  else if(Object.keys(provenance).length){const old=readJson(file);assert.equal(digest(old.queue),key);if(digest(old.provenance)!==digest(provenance)){old.imports=[...(old.imports||[]),{provenance:old.provenance,importedAt:old.importedAt}];old.provenance=provenance;old.verifiedAt=new Date().toISOString();atomic(file,json(old));}}
  return key;
}
function queues(root){
  const dir=path.join(directory(root),'queues');if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir).filter(f=>/^[a-f0-9]{64}\.json$/.test(f)).map(f=>({key:f.slice(0,-5),...readJson(path.join(dir,f))}));
}
function row(root,queueKey,rowRef){
  assert.match(queueKey,/^[a-f0-9]{64}$/);const {queue}=readJson(path.join(directory(root),'queues',queueKey+'.json'));
  assert.equal(digest(queue),queueKey,'원문 보관 파일이 변경되었습니다.');const record=queue.records.find(r=>r.rowRef===rowRef);assert.ok(record,'원문 행이 없습니다.');return {queue,record};
}
function prepareDraft(root,queueKey,rowRef,input){
  const {queue,record}=row(root,queueKey,rowRef),packet=prepare(root,queue,record,input);
  atomic(path.join(directory(root),'drafts',packet.id+'.json'),json(packet));return packet;
}
function receipts(root){
  const dir=path.join(directory(root),'transactions');if(!fs.existsSync(dir))return [];
  return fs.readdirSync(dir).filter(x=>/^ri-approval-[a-f0-9-]+$/.test(x)).map(x=>path.join(dir,x,'receipt.json')).filter(f=>fs.existsSync(f)&&readJson(path.join(path.dirname(f),'journal.json')).status==='committed').map(readJson).sort((a,b)=>b.appliedAt.localeCompare(a.appliedAt));
}
function recover(root,{build=()=>{}}={}){
  const lock=path.join(directory(root),'write.lock');
  if(fs.existsSync(lock)){
    const owner=readJson(lock);assert.ok(Number.isInteger(owner.pid)&&owner.pid>0,'잠금 소유자 확인이 필요합니다.');
    let alive=true;try{process.kill(owner.pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}
    assert.ok(!alive,'관리 도구가 이미 실행 중입니다.');fs.unlinkSync(lock);
  }
  const dir=path.join(directory(root),'transactions');if(!fs.existsSync(dir))return [];
  const results=[];
  for(const name of fs.readdirSync(dir)){
    const folder=path.join(dir,name),journalFile=path.join(folder,'journal.json');if(!fs.existsSync(journalFile))continue;
    const journal=readJson(journalFile);if(journal.status!=='prepared')continue;
    const actual=snapshotBytes(root);const sameBefore=actual.dataHash===journal.beforeDataHash&&actual.ledgerHash===journal.beforeLedgerHash;
    const sameAfter=actual.dataHash===journal.afterDataHash&&actual.ledgerHash===journal.afterLedgerHash;
    if(sameBefore){build();const receipt=path.join(folder,'receipt.json');if(fs.existsSync(receipt))fs.unlinkSync(receipt);journal.status='rolled-back';atomic(journalFile,json(journal));results.push(name);continue;}
    if(sameAfter&&fs.existsSync(path.join(folder,'receipt.json'))){snapshot(root);build();journal.status='committed';atomic(journalFile,json(journal));continue;}
    assert.ok([journal.beforeDataHash,journal.afterDataHash].includes(actual.dataHash)&&[journal.beforeLedgerHash,journal.afterLedgerHash].includes(actual.ledgerHash),'중단 후 외부 변경이 있어 자동 복구를 멈췄습니다.');
    atomic(path.join(root,'data/data.json'),readBytes(path.join(folder,'before-data.json')));
    atomic(path.join(root,'data/approved-updates.json'),readBytes(path.join(folder,'before-ledger.json')));
    snapshot(root);build();journal.status='rolled-back';atomic(journalFile,json(journal));results.push(name);
  }
  return results;
}
function snapshotBytes(root){
  const data=fs.readFileSync(path.join(root,'data/data.json')),ledger=fs.readFileSync(path.join(root,'data/approved-updates.json'));
  return {data,ledger,dataHash:sha(data),ledgerHash:sha(ledger)};
}
function applyDraft(root,approvalId,previewDigest,{confirmed=false,failAfterDataWrite=false,build=()=>{}}={}){
  assert.equal(confirmed,true,'미리 본 변경안에 대한 최종 승인이 필요합니다.');assert.match(approvalId,/^ri-approval-[a-f0-9-]{36}$/);
  const file=path.join(directory(root),'drafts',approvalId+'.json'),packet=readJson(file),copy=structuredClone(packet);delete copy.previewDigest;
  assert.equal(packet.id,approvalId);assert.equal(digest(copy),previewDigest,'변경안 미리보기 해시가 다릅니다.');assert.equal(packet.previewDigest,previewDigest);
  const folder=path.join(directory(root),'transactions',approvalId),receiptFile=path.join(folder,'receipt.json');
  if(fs.existsSync(receiptFile)){const receipt=readJson(receiptFile);assert.equal(snapshotBytes(root).dataHash,receipt.afterDataSha256);return {...receipt,replayed:true};}
  const lock=path.join(directory(root),'write.lock');fs.mkdirSync(directory(root),{recursive:true});let fd;
  try{fd=fs.openSync(lock,'wx',0o600);}catch{throw Error('다른 반영 작업 또는 중단된 잠금이 있습니다. 동시에 반영하지 않습니다.');}
  try{
    fs.writeFileSync(fd,json({pid:process.pid,id:approvalId}));
    const before=snapshotBytes(root);assert.equal(before.dataHash,packet.baseDataSha256,'미리보기 이후 원본이 바뀌었습니다. 다시 검토하세요.');assert.equal(before.ledgerHash,packet.baseLedgerSha256,'승인 이력이 바뀌었습니다.');
    // Validate both prospective files together before touching the canonical pair.
    const {expectedForLedger}=require('../approved-data.cjs');assert.deepEqual(expectedForLedger(root,packet.ledger).expected,packet.after);
    fs.mkdirSync(folder,{recursive:true});atomic(path.join(folder,'before-data.json'),before.data);atomic(path.join(folder,'before-ledger.json'),before.ledger);
    const data=json(packet.after),ledger=json(packet.ledger),journal={status:'prepared',beforeDataHash:before.dataHash,beforeLedgerHash:before.ledgerHash,afterDataHash:sha(data),afterLedgerHash:sha(ledger)};
    atomic(path.join(folder,'journal.json'),json(journal));
    try{
      atomic(path.join(root,'data/data.json'),data);if(failAfterDataWrite)throw Error('TEST_INTERRUPTED_WRITE');
      atomic(path.join(root,'data/approved-updates.json'),ledger);snapshot(root);build();
      const receipt={id:packet.id,action:packet.action,sectionId:packet.sectionId,appliedAt:new Date().toISOString(),reviewer:packet.request.reviewer,
        beforeDataSha256:before.dataHash,beforeLedgerSha256:before.ledgerHash,afterDataSha256:sha(data),afterLedgerSha256:sha(ledger),previewDigest,
        queueDigest:packet.queueDigest||packet.request.queueDigest,sourceRowDigest:packet.sourceRowDigest||packet.request.sourceRowDigest};
      atomic(receiptFile,json(receipt));journal.status='committed';atomic(path.join(folder,'journal.json'),json(journal));return receipt;
    }catch(error){
      atomic(path.join(root,'data/data.json'),before.data);atomic(path.join(root,'data/approved-updates.json'),before.ledger);
      if(fs.existsSync(receiptFile))fs.unlinkSync(receiptFile);
      build();journal.status='rolled-back';atomic(path.join(folder,'journal.json'),json(journal));throw error;
    }
  }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
function rollbackDraft(root,receiptId,input){
  const receipt=receipts(root).find(r=>r.id===receiptId);assert.ok(receipt,'반영 기록이 없습니다.');
  const packet=prepareRollback(root,receipt,input);atomic(path.join(directory(root),'drafts',packet.id+'.json'),json(packet));return packet;
}
function decision(root,queueKey,rowRef,status,note){
  assert.ok(['deferred','rejected','pending'].includes(status));row(root,queueKey,rowRef);
  const dir=path.join(directory(root),'decisions');fs.mkdirSync(dir,{recursive:true});const key=digest([queueKey,rowRef]);
  atomic(path.join(dir,key+'.json'),json({queueKey,rowRef,status,note:String(note||'').slice(0,2000),updatedAt:new Date().toISOString()}));
}
function decisionBatch(root,items,{reviewer,authorization}={}){
  assert.ok(typeof reviewer==='string'&&reviewer.trim()&&typeof authorization==='string'&&authorization.trim());safeJson(items);
  assert.ok(Array.isArray(items)&&items.length<=100000);const available=new Map(queues(root).map(q=>{assert.equal(digest(q.queue),q.key,'원문 보관 파일이 변경되었습니다.');return [q.key,new Set(q.queue.records.map(r=>r.rowRef))];})),seen=new Set();
  for(const r of items){const key=digest([r.queueKey,r.rowRef]);assert.ok(!seen.has(key),'같은 행의 검토 결정 중복');seen.add(key);assert.ok(available.get(r.queueKey)?.has(r.rowRef));assert.ok(['accepted-existing','duplicate','deferred','rejected','pending'].includes(r.status));assert.ok(typeof r.note==='string'&&r.note.trim());}
  const current=snapshot(root),updatedAt=new Date().toISOString(),id='ri-batch-'+require('node:crypto').randomUUID();
  atomic(path.join(directory(root),'decision-batches',id+'.json'),json({id,reviewer,authorization,baseDataSha256:current.dataSha256,updatedAt,items:items.map(r=>({...r,updatedAt,reviewer,batchId:id}))}));return {id,count:items.length,canonicalDataChanged:false};
}
function decisions(root){
  const base=directory(root),batchDir=path.join(base,'decision-batches'),dir=path.join(base,'decisions');
  const batch=fs.existsSync(batchDir)?fs.readdirSync(batchDir).filter(x=>/^ri-batch-[a-f0-9-]+\.json$/.test(x)).flatMap(x=>readJson(path.join(batchDir,x)).items):[];
  const manual=fs.existsSync(dir)?fs.readdirSync(dir).filter(x=>/^[a-f0-9]{64}\.json$/.test(x)).map(x=>readJson(path.join(dir,x))):[];
  const merged=new Map();for(const r of [...batch,...manual].sort((a,b)=>a.updatedAt.localeCompare(b.updatedAt)))merged.set(digest([r.queueKey,r.rowRef]),r);return [...merged.values()];
}
module.exports={directory,atomic,importQueue,queues,row,prepareDraft,applyDraft,receipts,recover,rollbackDraft,decision,decisionBatch,decisions,archiveReceipt};
