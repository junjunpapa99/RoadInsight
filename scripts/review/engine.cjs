'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), assert = require('node:assert/strict');
const {verifyApprovedData, expectedForLedger} = require('../approved-data.cjs');
const {TYPES, STATUSES, normCompany, safeJson, sourceUrl, validateRelations, updateDerived} = require('../data-model.cjs');
const {validPoint} = require('../collection/osm-geo.cjs');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const digest = value => sha(JSON.stringify(value) ?? 'undefined');
const json = value => JSON.stringify(value);
const id = kind => 'ri-' + kind + '-' + crypto.randomUUID();
const FIELDS = new Set(['name','client','status','km','loc','region','funding','operator','note']);
const read = (root, file) => fs.readFileSync(path.join(root, file));
function checkedText(value, label, optional = false) {
  if (optional && (value === null || value === '')) return null;
  assert.ok(typeof value === 'string' && value.trim() && value.length <= 3000, label + '을 확인하세요.');
  return value.trim();
}
function dateKST(now = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get = key => p.find(x => x.type === key).value;
  return get('year') + '-' + get('month') + '-' + get('day');
}
function versionAfter(value) {
  const match = String(value).match(/^(\d+)\.(\d+)$/); assert.ok(match, '데이터 버전 형식을 확인하세요.');
  return match[1] + '.' + (Number(match[2]) + 1);
}
function snapshot(root) {
  const dataBytes = read(root,'data/data.json'), ledgerBytes = read(root,'data/approved-updates.json');
  const data = JSON.parse(dataBytes), ledger = JSON.parse(ledgerBytes); verifyApprovedData(root,data);
  return {data,ledger,dataSha256:sha(dataBytes),ledgerSha256:sha(ledgerBytes)};
}
function assertAcknowledged(request) {
  safeJson(request);
  assert.equal(request.sourceChecked,true,'원문 대조 확인이 필요합니다.');
  assert.equal(request.scopeConfirmed,true,'사업·공구 적용 범위 확인이 필요합니다.');
  checkedText(request.reviewer,'검토자');checkedText(request.reason,'변경 사유');
  sourceUrl(request.sourceUrl);
}
function opReplace(data, operations, fieldPath, value, binding = {}) {
  let object = data;for (const part of fieldPath.slice(0,-1)) object = object[part];
  const key = fieldPath.at(-1), exists = Object.hasOwn(object,key);
  if (exists && digest(object[key]) === digest(value)) return;
  const operation = {path:fieldPath,...binding,after:structuredClone(value)};
  if (exists) operation.before = structuredClone(object[key]); else operation.operation = 'add';
  operations.push(operation);object[key] = structuredClone(value);
}
function append(data, operations, collection, value) {
  operations.push({operation:'append',path:[collection],beforeLength:data[collection].length,after:structuredClone(value)});
  data[collection].push(value);
}
function appendLog(data,operations,collection,rows){operations.push({operation:'appendLog',path:[collection],beforeLength:data[collection].length,after:structuredClone(rows)});data[collection].push(...rows);}
function suggestions(record) {
  const raw = record.raw || {};
  const fields = {name:record.name || '',client:raw['발주청'] || raw.ornm || raw.ntceInsttNm || raw.cntrctInsttNm || raw.orderInsttNm || '',
    loc:raw['공사위치'] || raw.cwkSctnNm || raw['위치'] || raw['주요사업지'] || null};
  if (record.sourceId === 'design') fields.status = '설계중';
  if (record.sourceId === 'ex' && raw.cmcnCstrClss === '시공') fields.status = '시공중';
  for (const metric of Object.values(record.metrics || {})) if (metric.unit === 'km' && metric.value !== null) fields.km = metric.value;
  if (fields.km === undefined && /^\d+(?:\.\d+)?\s*km$/i.test(raw.cnstnExtns || '')) fields.km = Number(raw.cnstnExtns.replace(/km/i,''));
  return fields;
}
function validateFields(fields) {
  assert.ok(fields && typeof fields === 'object' && !Array.isArray(fields));
  for (const [field,value] of Object.entries(fields)) {
    assert.ok(FIELDS.has(field),'허용되지 않은 사업 항목: ' + field);
    if (field === 'km') assert.ok(value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0),'연장은 미확인 또는 0 이상 숫자여야 합니다.');
    else if (field === 'status') assert.ok(STATUSES.includes(value),'상태를 선택하세요.');
    else if (['name','client'].includes(field)) checkedText(value,field);
    else assert.ok(value === null || typeof value === 'string','문자열 항목을 확인하세요.');
  }
}
function appendParticipant(data, operations, section, request, participant, binding) {
  const name = checkedText(participant.name,'업체명'), normalized = normCompany(name);
  assert.ok(['시공','기본설계','실시설계','감리'].includes(participant.role),'참여 역할을 선택하세요.');
  let company = data.companies.find(c => c.cid === participant.cid);
  if (participant.isNew === true) {
    assert.ok(!data.companies.some(c => normCompany(c.name) === normalized || c.norm === normalized),'동일 표기 업체가 있습니다. 기존 업체를 선택해 별도 확인하세요.');
    company = {cid:id('co'),name,norm:normalized,variants:[name],sectors:[participant.role === '시공' ? '시공사' : participant.role === '감리' ? '감리·CM' : '설계사'],consortium:false};
    append(data,operations,'companies',company);
  }
  assert.ok(company,'기존 업체 선택 또는 신규 업체 등록 확인이 필요합니다.');
  assert.equal(normCompany(company.name),normalized,'선택한 업체와 표기가 다릅니다. 동일 법인 여부를 확인하세요.');
  if (!Object.hasOwn(data.companyIds,name)) {
    operations.push({operation:'addMapping',path:['companyIds',name],after:company.cid});data.companyIds[name] = company.cid;
  } else assert.equal(data.companyIds[name],company.cid,'기존 업체 매핑과 충돌합니다.');
  const org = {name,cid:company.cid,share:null};
  const property = participant.role === '기본설계' ? 'basicDesign' : participant.role === '실시설계' ? 'detailDesign' : 'construction';
  const sub = participant.role === '감리' ? 'supervision' : 'orgs', block = structuredClone(section[property] || {});
  block[sub] ||= [];
  assert.ok(!block[sub].some(o => o.cid === company.cid),'이 사업의 같은 역할에 이미 등록된 업체입니다.');
  block[sub].push(org);
  opReplace(data,operations,['sections',binding.index,property],block,{sectionId:section.id});
  const contracts = structuredClone(section.contracts || []);
  contracts.push({scope:participant.role,party:name,cid:company.cid,stage:'검토 승인된 참여 기록',unit:null,
    contractNo:participant.contractNo || null,basis:request.sourceUrl,sourceRowDigest:request.sourceRowDigest,reviewApprovalId:request.approvalId});
  opReplace(data,operations,['sections',binding.index,'contracts'],contracts,{sectionId:section.id});
}
function finish(root, base, after, entityOps, request, kind = 'review-apply', reverts = null) {
  const operations = structuredClone(entityOps), beforeDerived = structuredClone(after);
  updateDerived(after);
  for (let index=0;index<after.routes.length;index++) for (const field of ['count','counts']) {
    const value = after.routes[index][field];
    if (digest(beforeDerived.routes[index][field]) !== digest(value)) operations.push({path:['routes',index,field],entityId:after.routes[index].id,
      ...(Object.hasOwn(beforeDerived.routes[index],field)?{before:beforeDerived.routes[index][field]}:{operation:'add'}),after:value});
  }
  if (digest(beforeDerived.stats) !== digest(after.stats)) operations.push({path:['stats'],before:beforeDerived.stats,after:structuredClone(after.stats)});
  const version = versionAfter(base.data.meta.version), day = request.approvedDateKST;
  for (const field of [['meta','version'],['meta','dataVersion'],['schema','dataVersion'],['versionInfo','dataVersion']]) opReplace(after,operations,field,version);
  for (const field of [['meta','updatedAt'],['versionInfo','updatedAt']]) opReplace(after,operations,field,day);
  opReplace(after,operations,['schema','versionNote'],'프로그램·규격 버전은 유지하며, 데이터 '+version+'은 원문 대조와 개별 승인 기록에 따라 반영했습니다. 전체 자료의 검토일을 일괄 갱신하지 않습니다.');
  const changes = entityOps.filter(op => op.path[0] === 'sections').map((op,i) => ({id:request.approvalId+'-'+i,secId:op.sectionId||op.after?.id||op.before?.id,
    field:op.operation === 'append' ? '신규 사업 등록' : op.operation === 'removeAppended' ? '신규 등록 되돌리기' : op.path.slice(2).join('.'),
    before:op.before ?? null,after:op.after ?? null,checkedAt:day,source:request.sourceUrl,sourceUrl:request.sourceUrl,reason:request.reason,
    reviewer:request.reviewer,status:kind === 'review-rollback' ? '사용자 승인 되돌리기' : '원문 대조·개별 승인 반영',approvalId:request.approvalId}));
  appendLog(after,operations,'changeLogs',changes);
  appendLog(after,operations,'syncLogs',[{id:request.approvalId,kind,sourceQueueDigest:request.queueDigest,sourceRowDigest:request.sourceRowDigest,
    sectionId:request.sectionId,approvedAt:request.approvedAt,reviewer:request.reviewer,reason:request.reason,reverts}]);
  const entry = {id:request.approvalId,kind,...(reverts?{reverts}:{}),approvedDateKST:day,approval:'관리자 검토·승인: '+request.reviewer,
    review:{sourceChecked:true,scopeConfirmed:true,reviewer:request.reviewer,reason:request.reason,sourceUrl:request.sourceUrl,
      queueDigest:request.queueDigest,sourceRowDigest:request.sourceRowDigest,sectionId:request.sectionId,approvedAt:request.approvedAt},entityOperations:entityOps,operations};
  const ledger = structuredClone(base.ledger);ledger.formatVersion=2;ledger.updates.push(entry);
  const expected = expectedForLedger(root,ledger).expected;assert.deepEqual(after,expected);validateRelations(after);
  return {entry,after,ledger};
}
function prepare(root, queue, record, input, {now = new Date()} = {}) {
  assertAcknowledged(input);validateFields(input.fields || {});
  const base = snapshot(root), queueDigest = digest(queue), sourceRowDigest = digest({sourceId:record.sourceId,raw:record.raw});
  if(queue.baseDataSha256!==base.dataSha256)assert.equal(input.rebaseConfirmed,true,'수집 이후 데이터가 바뀌었습니다. 최신 기존값으로 다시 대조한 뒤 재검토 확인이 필요합니다.');
  assert.ok(['register','update'].includes(input.action),'등록 또는 갱신을 선택하세요.');
  assert.ok(queue.records.some(r => r.rowRef === record.rowRef && digest(r) === digest(record)),'검토 원문이 일치하지 않습니다.');
  const active=new Set();for(const u of base.ledger.updates){if(u.kind==='review-apply')active.add(u.id);if(u.kind==='review-rollback')active.delete(u.reverts);}
  assert.ok(!base.ledger.updates.some(u => active.has(u.id) && u.review?.sourceRowDigest === sourceRowDigest),'이미 반영한 원문입니다. 새로 수집한 변경 자료를 확인하세요.');
  const after = structuredClone(base.data), entityOps = [], fields = structuredClone(input.fields || {});
  const request = {...input,approvalId:id('approval'),approvedAt:now.toISOString(),approvedDateKST:dateKST(now),queueDigest,sourceRowDigest};
  let section, index;
  if (input.action === 'register') {
    let route = after.routes.find(r => r.id === input.routeId);
    if (input.newRoute) {
      const r = input.newRoute;checkedText(r.name,'노선명');assert.ok(TYPES.includes(r.type));
      assert.ok(!after.routes.some(x => x.type === r.type && (x.name.replace(/\s/g,'') === r.name.replace(/\s/g,'') || (r.no && String(x.no).trim() === String(r.no).trim()))),'기존 노선이 있습니다. 노선 식별값을 선택하세요.');
      route = {id:id('route'),name:r.name.trim(),type:r.type,no:r.no || null,length:null,fromto:null,count:0,counts:{}};append(after,entityOps,'routes',route);
    }
    assert.ok(route,'노선 선택 또는 확인된 신규 노선 정보가 필요합니다.');
    assert.ok(fields.name && fields.client && fields.status,'신규 사업명·발주기관·추진 상태를 확인하세요.');
    assert.ok(!after.sections.some(s => s.routeId === route.id && s.name.replace(/\s/g,'') === fields.name.replace(/\s/g,'')),'같은 노선·사업명의 기존 구간이 있습니다. 공구·차수를 확인해 갱신하거나 별도 명칭 근거를 확인하세요.');
    section = {id:id('sec'),type:route.type,routeId:route.id,routeNo:route.no,routeName:route.name,name:fields.name,fullName:fields.name,
      client:fields.client,status:fields.status,km:null,region:null,loc:null,costEok:null,note:null,units:null,feasibility:null,basicDesign:null,detailDesign:null,
      construction:null,sources:[],cheong:null,funding:null,cals:null,costs:[],contracts:[],evidence:{}};
    append(after,entityOps,'sections',section);index=after.sections.length-1;
  } else {
    assert.equal(input.mappingConfirmed,true,'기존 사업·공구 연결을 확인하세요.');
    index=after.sections.findIndex(s => s.id === input.sectionId);assert.ok(index >= 0,'갱신할 사업이 없습니다.');section=after.sections[index];
    for (const [field,value] of Object.entries(fields)) if (section[field] !== null && section[field] !== undefined && section[field] !== '' && digest(section[field]) !== digest(value)) {
      assert.equal(input.replaceConfirmed,true,'기존 확인값을 변경하는 항목입니다. 변경 전후와 근거를 확인하세요.');
    }
  }
  request.sectionId=section.id;
  const bind={sectionId:section.id};
  if(input.action==='update'&&fields.name&&section.fullName===section.name)opReplace(after,entityOps,['sections',index,'fullName'],fields.name,bind);
  for (const [field,value] of Object.entries(fields)) opReplace(after,entityOps,['sections',index,field],value,bind);
  if (input.acceptGeo === true) {
    assert.equal(input.geometryReviewed,true,'시점·종점·근사 좌표·경로 적용 범위 확인이 필요합니다.');
    const g=record.geoProposal;assert.ok(g && ['ready-for-review','coordinates-only'].includes(g.status),'승인할 수 있는 위치 후보가 없습니다.');
    assert.ok(validPoint(g.coords.start)&&validPoint(g.coords.end),'시점·종점 좌표 후보가 불완전합니다.');
    if (section.coords || section.path) assert.equal(input.replaceConfirmed,true,'기존 좌표·경로를 바꾸려면 변경 전후 확인이 필요합니다.');
    const coords={start:g.coords.start,end:g.coords.end,tier:'근사',mode:'nominatim',addr:[g.endpointEvidence?.start||null,g.endpointEvidence?.end||null],reviewApprovalId:request.approvalId};
    opReplace(after,entityOps,['sections',index,'coords'],coords,bind);
    if (g.path) {
      assert.ok(g.pathKind==='road'&&g.actualAlignment===false&&g.path.length>1&&g.path.every(validPoint));
      for (const [field,value]of Object.entries({path:g.path,pathKind:'road',pathKm:g.pathKm,pathSource:'OSRM 현재 도로망 개략 선형 (검토 승인)',geoAttribution:g.attribution}))opReplace(after,entityOps,['sections',index,field],value,bind);
    }
  }
  if (input.cost) {
    const {field,kind}=input.cost;let metric=record.metrics?.[field];
    if(!metric){
      assert.ok(Object.hasOwn(record.raw||{},field),'선택한 원문 금액 필드가 없습니다.');assert.equal(input.cost.unitConfirmed,true,'원문 금액 단위 확인이 필요합니다.');
      const raw=record.raw[field],text=String(raw??'').trim().replace(/,/g,'');assert.ok(/^\d+(?:\.\d+)?$/.test(text),'원문의 숫자 금액만 사용할 수 있습니다.');
      metric={raw,value:Number(text),unit:input.cost.unit,state:Number(text)===0?'zero-meaning-unconfirmed':'source-value'};
    }
    assert.ok(metric&&metric.value!==null&&['원','백만원','억원'].includes(metric.unit),'출처에서 수치·단위를 확인한 비용만 선택할 수 있습니다.');
    checkedText(kind,'금액 종류');if(metric.state==='zero-meaning-unconfirmed')assert.equal(input.cost.zeroConfirmed,true,'원문 0값의 의미를 먼저 확인하세요.');
    const amount=metric.value*({'원':1e-8,'백만원':0.01,'억원':1}[metric.unit]);assert.ok(Number.isFinite(amount)&&amount>=0);
    const costs=structuredClone(section.costs||[]),evidenceId=sourceRowDigest+':'+field;
    assert.ok(!costs.some(c=>c.evidenceId===evidenceId||c.kind===kind&&c.eok===amount&&c.sourceRowDigest===sourceRowDigest),'이미 반영된 비용입니다.');
    costs.push({kind,eok:amount,basis:request.sourceUrl,quality:'원문 대조·개별 승인',sourceValue:metric.raw,sourceUnit:metric.unit,evidenceId,sourceRowDigest,scope:'검토한 구간',basisYear:null,reviewApprovalId:request.approvalId});
    opReplace(after,entityOps,['sections',index,'costs'],costs,bind);
  }
  for(const participant of input.participants||[])appendParticipant(after,entityOps,section,request,participant,{index});
  if(input.preserveSourceRecord===true){
    assert.ok(String(record.sourceId).startsWith('nara-'),'검증한 조달청 공개 필드만 원문 이력에 추가합니다.');
    require('../collection/security.cjs').assertNoSecrets(JSON.stringify(record.raw||{}),[]);
    const records=structuredClone(section.procurementRecords||[]);
    assert.ok(!records.some(r=>r.sourceRowDigest===sourceRowDigest),'이미 보존한 조달청 원문입니다.');
    records.push({sourceId:record.sourceId,rowRef:record.rowRef,sourceRowDigest,sourceQueueDigest:queueDigest,sourceUrl:request.sourceUrl,collectedAt:queue.generatedAt,
      checkedAt:request.approvedDateKST,reviewApprovalId:request.approvalId,raw:structuredClone(record.raw)});
    opReplace(after,entityOps,['sections',index,'procurementRecords'],records,bind);
  }
  if(['cals-road','cals-construction'].includes(record.sourceId)){
    const {publicFields}=require(record.sourceId==='cals-road'?'../../config/cals-source.json':'../../config/cals-construction-source.json');
    assert.ok(Object.keys(record.raw||{}).every(k=>publicFields.includes(k)),'공식 공개 필드가 아닌 CALS 항목은 저장하지 않습니다.');
    require('../collection/security.cjs').assertNoSecrets(JSON.stringify(record.raw||{}),[]);
    const records=structuredClone(section.calsRecords||[]);
    assert.ok(!records.some(r=>r.sourceRowDigest===sourceRowDigest),'이미 보존한 CALS 원문입니다.');
    records.push({sourceId:record.sourceId,rowRef:record.rowRef,sourceRowDigest,sourceQueueDigest:queueDigest,sourceUrl:request.sourceUrl,collectedAt:queue.generatedAt,checkedAt:request.approvedDateKST,reviewApprovalId:request.approvalId,raw:structuredClone(record.raw)});
    opReplace(after,entityOps,['sections',index,'calsRecords'],records,bind);
    if(record.sourceId==='cals-construction'){
      const raw=record.raw;
      if(raw.cno){
        const cno=checkedText(raw.cno,'CALS 공사번호'),sptNo=raw.sptNo?checkedText(raw.sptNo,'CALS 현장번호'):null;
        const references=structuredClone(section.externalReferences||[]);
        if(!references.some(r=>r.system==='CALS'&&r.cno===cno&&r.sptNo===sptNo))references.push({system:'CALS',cno,sptNo,sourceId:record.sourceId,reviewApprovalId:request.approvalId});
        opReplace(after,entityOps,['sections',index,'externalReferences'],references,bind);
      }
      if(input.acceptCalsStart===true){
        const start=checkedText(raw.stwrDt,'원문 착공일');assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(start)&&!Number.isNaN(Date.parse(start+'T00:00:00Z'))&&new Date(start+'T00:00:00Z').toISOString().slice(0,10)===start,'원문 착공일 형식을 확인하세요.');
        const block=structuredClone(section.construction||{orgs:[]});if(block.start&&block.start!==start)assert.equal(input.replaceConfirmed,true,'기존 착공일 변경 확인이 필요합니다.');block.start=start;
        opReplace(after,entityOps,['sections',index,'construction'],block,bind);
      }
      if(input.acceptCalsEnd===true){
        assert.ok(raw.ccwYn==='1'&&raw.ccwYnNm==='완료공사'&&section.status==='준공','완료공사 원문과 준공 상태를 확인해야 실제 준공일을 반영할 수 있습니다.');
        const end=checkedText(raw.ccwDt,'원문 준공일');assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(end)&&!Number.isNaN(Date.parse(end+'T00:00:00Z'))&&new Date(end+'T00:00:00Z').toISOString().slice(0,10)===end&&end<=request.approvedDateKST,'원문 준공일 형식과 미래 날짜 여부를 확인하세요.');
        const block=structuredClone(section.construction||{orgs:[]});assert.ok(!block.start||block.start<=end,'착공일보다 이른 준공일은 반영할 수 없습니다.');
        if(block.end&&block.end!==end)assert.equal(input.replaceConfirmed,true,'기존 준공일 변경 확인이 필요합니다.');block.end=end;
        opReplace(after,entityOps,['sections',index,'construction'],block,bind);
      }
      if(input.acceptCalsAgency===true){
        assert.ok(['서울청','원주청','대전청','익산청','부산청'].includes(raw.ornm),'원문 관리청 표기를 확인하세요.');
        if(section.cheong&&section.cheong!==raw.ornm)assert.equal(input.replaceConfirmed,true,'기존 관리청 변경 확인이 필요합니다.');
        opReplace(after,entityOps,['sections',index,'cheong'],raw.ornm,bind);
      }
    }
  }
  if(input.plan){
    const plan=input.plan;checkedText(plan.field,'발주 분야');checkedText(plan.stage,'발주 단계');
    assert.ok(plan.dateText===null||/^(?:19|20)\d{2}(?:-(?:0[1-9]|1[0-2]))?$/.test(plan.dateText),'발주 시기는 미확인 또는 원문에서 확인한 연도·연월까지만 입력하세요.');
    const planNo=plan.planNo||null;assert.ok(!planNo||!after.tenderPlans.some(p=>p.planNo===planNo),'이미 등록된 발주계획 번호입니다.');
    const [year,month]=plan.dateText===null?[null,null]:plan.dateText.split('-').map(Number);
    const bid={};if(plan.bidNo!==undefined){assert.equal(plan.bidNo,record.raw?.bidNtceNo,'공고번호는 대조한 원문과 같아야 합니다.');assert.equal(plan.bidOrd,record.raw?.bidNtceOrd,'공고 차수는 원문대로 보존해야 합니다.');bid.bidNo=plan.bidNo;bid.bidOrd=plan.bidOrd;}
    append(after,entityOps,'tenderPlans',{id:id('plan'),secId:section.id,field:plan.field,fieldLabel:plan.field,stage:plan.stage,year,month:month||null,dateText:plan.dateText,dateKind:year===null?'unknown':month?'month':'year',tentative:plan.tentative===true,agency:section.client,amountEok:null,amountKind:null,planNo,...bid,source:request.sourceUrl,sourceUrl:request.sourceUrl,reviewApprovalId:request.approvalId});
  }
  const sources=[...(section.sources||[])];if(!sources.some(s=>s.sourceRowDigest===sourceRowDigest))sources.push({label:'API 원문 대조·관리자 승인',url:request.sourceUrl,sourceRowDigest,sourceQueueDigest:queueDigest,reviewer:request.reviewer,checkedAt:request.approvedDateKST});
  opReplace(after,entityOps,['sections',index,'sources'],sources,bind);
  opReplace(after,entityOps,['sections',index,'evidence'],{...(section.evidence||{}),sourceCount:sources.length,lastReviewedAt:request.approvedDateKST,lastReviewApprovalId:request.approvalId},bind);
  const result=finish(root,base,after,entityOps,request);
  const packet={formatVersion:1,id:request.approvalId,action:input.action,sectionId:section.id,baseDataSha256:base.dataSha256,baseLedgerSha256:base.ledgerSha256,
    queueDigest,sourceRowDigest,request,entry:result.entry,after:result.after,ledger:result.ledger,entityOperations:entityOps};
  packet.previewDigest=digest(packet);return packet;
}
function prepareRollback(root, receipt, input, {now=new Date()}={}) {
  assertAcknowledged(input);const base=snapshot(root);assert.equal(base.dataSha256,receipt.afterDataSha256,'직전 반영 이후 다른 변경이 있습니다. 되돌리기 대상을 다시 확인하세요.');
  const last=base.ledger.updates.at(-1);assert.equal(last.id,receipt.id);assert.equal(last.kind,'review-apply','직전 일반 반영만 되돌릴 수 있습니다.');
  const after=structuredClone(base.data),operations=[];
  for(const old of [...last.entityOperations].reverse()){
    let object=after;for(const part of old.path.slice(0,-1))object=object[part];const key=old.path.at(-1);
    if(old.operation==='append'){
      const collection=old.path[0];const before=structuredClone(after[collection].at(-1));assert.equal(before[collection==='companies'?'cid':'id'],old.after[collection==='companies'?'cid':'id']);
      operations.push({operation:'removeAppended',path:old.path,before,after:null});after[collection].pop();
    }else if(old.operation==='addMapping'){
      assert.equal(object[key],old.after);operations.push({operation:'removeMapping',path:old.path,before:old.after,after:null});delete object[key];
    }else if(old.operation==='add'){
      assert.deepEqual(object[key],old.after);operations.push({...old,operation:'removeAdded',before:old.after,after:null});delete object[key];
    }else{
      assert.deepEqual(object[key],old.after,'되돌리기 항목 충돌');operations.push({...old,before:old.after,after:old.before});object[key]=structuredClone(old.before);
    }
  }
  const request={...input,approvalId:id('approval'),approvedAt:now.toISOString(),approvedDateKST:dateKST(now),queueDigest:last.review.queueDigest,sourceRowDigest:last.review.sourceRowDigest,sectionId:last.review.sectionId};
  const result=finish(root,base,after,operations,request,'review-rollback',last.id);
  const packet={formatVersion:1,id:request.approvalId,action:'rollback',sectionId:request.sectionId,baseDataSha256:base.dataSha256,baseLedgerSha256:base.ledgerSha256,request,...result,entityOperations:operations};packet.previewDigest=digest(packet);return packet;
}
module.exports={sha,digest,json,id,dateKST,snapshot,suggestions,prepare,prepareRollback};
