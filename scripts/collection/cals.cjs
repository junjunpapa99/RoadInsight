'use strict';
const source=require('../../config/cals-source.json');
const constructionSource=require('../../config/cals-construction-source.json');
const sources=[source,constructionSource];
const {sha,assertNoSecrets}=require('./security.cjs'),{quantity}=require('./review.cjs');
const {requestGate}=require('./nara-full.cjs');
const integer=x=>{if(!/^\d+$/.test(String(x))||!Number.isSafeInteger(Number(x)))throw Error('CALS_BODY_INVALID');return Number(x);};
function readResponse(json,{page,perPage}){
 if(json?.header&&json?.response?.header)throw Error('CALS_BODY_INVALID');
 const envelope=json?.response||json,header=envelope?.header,body=envelope?.body,rawCode=String(header?.resultCode??''),code=/^\d{1,3}$/.test(rawCode)?String(Number(rawCode)):'';
 if(!['0','3'].includes(code)){const e=Error('CALS_SERVICE_FAILED');e.providerCode=/^\d{1,2}$/.test(code)?code:null;
  const keys=o=>o&&typeof o==='object'?Object.keys(o).filter(k=>/^[A-Za-z_][A-Za-z0-9_]{0,39}$/.test(k)&&!/key|token|authorization/i.test(k)).slice(0,25):[];
  e.responseShape={topLevel:keys(json),response:keys(json?.response),header:keys(header)};throw e;}
 if(!body)throw Error('CALS_BODY_INVALID');
 let items=Array.isArray(body.items)?body.items:body.items?.item;
 if(items&&typeof items==='object'&&!Array.isArray(items)&&Object.hasOwn(items,'cwkNm'))items=[items];
 if(!Array.isArray(items))throw Error('CALS_BODY_INVALID');
 const total=integer(body.totalCount);if(total>100000)throw Error('CALS_ROW_LIMIT');
 if(integer(body.pageNo)!==page||integer(body.numOfRows)!==perPage)throw Error('PAGINATION_NOT_HONORED');
 if(code==='3'&&(total!==0||items.length))throw Error('CALS_BODY_INVALID');
 if(items.length>perPage||items.length>total)throw Error('CALS_BODY_INVALID');
 return {providerCode:code,totalCount:total,rows:items};
}
async function requestPage(key,page,perPage,{fetcher=fetch,gate=requestGate({interval:750,limit:1003}),service=source,phase}={}){
 if(!Number.isInteger(page)||page<1||page>1000||!Number.isInteger(perPage)||perPage<1||perPage>100)throw Error('INVALID_PAGINATION');
 if(!sources.some(s=>s===service))throw Error('ENDPOINT_NOT_ALLOWED');
 if(service===constructionSource&&phase!==undefined&&!['0','1'].includes(phase)||service===source&&phase!==undefined)throw Error('INVALID_SOURCE_GROUP');
 await gate.next();
 // The official service supports POST. The key is never put in a URL, report or log.
 const body=new URLSearchParams({serviceKey:key,type:'json',pageNo:String(page),numOfRows:String(perPage),sortField:service===source?'cwkNm':'cno',sortOrder:'ASC',...(phase!==undefined?{searchCcwYn:phase}:{})}).toString();
 const r=await fetcher(service.endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body});
 if(!r.ok)throw Error('API_HTTP_FAILED');if(Number(r.headers.get('content-length'))>5*1024*1024)throw Error('RESPONSE_TOO_LARGE');
 let bytes=0;const chunks=[];for await(const chunk of r.body){bytes+=chunk.length;if(bytes>5*1024*1024)throw Error('RESPONSE_TOO_LARGE');chunks.push(chunk);}
 const text=Buffer.concat(chunks).toString('utf8');assertNoSecrets(text,[key]);let json;try{json=JSON.parse(text);}catch{throw Error('API_NOT_JSON');}
 const result=readResponse(json,{page,perPage});const rows=result.rows.map(row=>{
  if(!row||Array.isArray(row)||typeof row!=='object'||!Object.hasOwn(row,'cwkNm')||!Object.hasOwn(row,'ornm'))throw Error('ROW_SCHEMA_CHANGED');
  const out={};for(const k of service.publicFields)if(Object.hasOwn(row,k)){if(row[k]!==null&&!['string','number','boolean'].includes(typeof row[k]))throw Error('ROW_SCHEMA_CHANGED');out[k]=row[k];}
  if(phase!==undefined&&String(out.ccwYn)!==phase)throw Error('CALS_FILTER_NOT_HONORED');return out;
 });return {...result,rows,sha256:sha(JSON.stringify(rows))};
}
async function collectCals(key,{mode='full',fetcher=fetch,gate=requestGate({interval:750,limit:1003}),maxPages=1000,service=source,phase,onPage=()=>{}}={}){
 if(!['sample','full'].includes(mode))throw Error('INVALID_SOURCE_GROUP');
 const initialCount=gate.count,options={fetcher,gate,service,phase},meta={sourceId:service.id,documentation:service.documentation,...(phase!==undefined?{phase}:{}),mode};
 const probe=await requestPage(key,1,5,options);if(probe.rows.length!==Math.min(5,probe.totalCount))throw Error('INCOMPLETE_PAGE');
 if(mode==='sample')return {...meta,totalCount:probe.totalCount,rows:probe.rows,pages:[{page:1,rows:probe.rows.length,sha256:probe.sha256}],allPagesCollected:probe.rows.length===probe.totalCount,apiRequests:gate.count-initialCount,firstPageRechecked:false,probeVerified:true};
 const rows=[],pages=[],seen=new Set();let total,first;
 for(let page=1;page<=maxPages;page++){
  const batch=await requestPage(key,page,100,options);if(total===undefined){total=batch.totalCount;first=batch.sha256;}
  if(batch.totalCount!==total||probe.totalCount!==total)throw Error('TOTAL_CHANGED_DURING_COLLECTION');
  if(batch.rows.length!==Math.min(100,Math.max(0,total-rows.length)))throw Error('INCOMPLETE_PAGE');
  if(batch.rows.length&&seen.has(batch.sha256))throw Error('REPEATED_PAGE');seen.add(batch.sha256);rows.push(...batch.rows);pages.push({page,rows:batch.rows.length,sha256:batch.sha256});
  onPage({sourceId:service.id,phase:phase??null,page,collected:rows.length,total});
  if(rows.length===total){
   if(page>1){const check=await requestPage(key,1,100,options);if(check.totalCount!==total||check.sha256!==first)throw Error('CALS_SNAPSHOT_CHANGED');}
   return {...meta,totalCount:total,rows,pages,allPagesCollected:true,apiRequests:gate.count-initialCount,firstPageRechecked:page>1,probeVerified:true};
  }
 }throw Error('PAGE_LIMIT_EXCEEDED');
}
const norm=x=>String(x??'').normalize('NFKC').replace(/\s+/g,'').toLowerCase();
function createCalsReview(collection,data,dataHash,at){
 const service=sources.find(s=>s.id===collection.sourceId)||source;
 const records=collection.rows.map((raw,index)=>{
  if(service===constructionSource&&(/하천/.test(raw.bzarNm||'')||!(/도로/.test(raw.bzarNm||'')||/국도|고속/.test(raw.rutNm||'')||/국도|고속도로/.test(raw.cwkNm||''))))return null;
  // Legacy CALS siteNo is a site identifier, never an untyped construction number.
  const name=raw.cwkNm??null,numberCandidates=service===constructionSource?data.sections.filter(s=>
   raw.sptNo&&s.cals?.siteNo&&String(s.cals.siteNo)===String(raw.sptNo)||
   (s.externalReferences||[]).some(r=>r.system==='CALS'&&(raw.cno&&r.cno===raw.cno&&(r.sptNo==null||r.sptNo===raw.sptNo)||raw.sptNo&&r.sptNo===raw.sptNo&&(r.cno==null||r.cno===raw.cno)))
  ).map(s=>s.id):[];
  const nameCandidates=data.sections.filter(s=>norm(name)&&[s.name,s.fullName,s.pd?.workName].some(n=>norm(n)===norm(name))).map(s=>s.id);
  const candidates=[...new Set([...numberCandidates,...nameCandidates])];
  return {rowRef:service.id+':'+(collection.phase??'all')+':'+index+':'+sha(JSON.stringify(raw)).slice(0,16),sourceId:service.id,rowIndex:index,name,raw,status:'pending',action:'manual-review-required',candidateSectionIds:candidates,matchBasis:numberCandidates.length?'source-number-candidate-unconfirmed':candidates.length?'name-only-unconfirmed':'unmatched',sourceDocumentation:service.documentation,
   metrics:service===source?{lastAmt:quantity(raw.lastAmt,'단위 미확인',true)}:{},sampleOnly:collection.mode==='sample',collectionMode:'cals-'+collection.mode,
   notes:[...service.notes,'신규 과업·기존 사업 갱신·중복 여부는 발주청·노선·공구와 함께 대조해 승인합니다.']};
 }).filter(Boolean);
 return {formatVersion:1,generatedAt:at,mode:'cals-'+collection.mode,baseDataSha256:dataHash,canonicalDataChanged:false,autoApply:false,recordCount:records.length,coverage:{source:service.documentation,allPagesCollected:collection.allPagesCollected,totalCount:collection.totalCount,reviewRows:records.length,...(collection.phase!==undefined?{phase:collection.phase}:{}),sampleOnly:collection.mode==='sample'},records};
}
function safeCalsError(error){
 const allowed=new Set(['CALS_SERVICE_FAILED','CALS_BODY_INVALID','CALS_ROW_LIMIT','CALS_SNAPSHOT_CHANGED','CALS_FILTER_NOT_HONORED','SECRET_MISSING','SECRET_ENCODING','SECRET_IN_OUTPUT','CREDENTIAL_FIELD_IN_OUTPUT','API_HTTP_FAILED','API_NOT_JSON','RESPONSE_TOO_LARGE','ROW_SCHEMA_CHANGED','PAGINATION_NOT_HONORED','INCOMPLETE_PAGE','TOTAL_CHANGED_DURING_COLLECTION','REPEATED_PAGE','PAGE_LIMIT_EXCEEDED','NARA_REQUEST_LIMIT','BASE_DATA_CHANGED']);
 return {error:allowed.has(error.message)?error.message:'CALS_COLLECTION_FAILED',...(error.message==='CALS_SERVICE_FAILED'?{providerCode:/^\d{1,2}$/.test(String(error.providerCode))?String(error.providerCode):null,...(error.responseShape?{responseShape:error.responseShape}:{})}:{})};
}
module.exports={source,constructionSource,sources,readResponse,requestPage,collectCals,createCalsReview,safeCalsError};
