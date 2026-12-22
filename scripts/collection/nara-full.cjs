'use strict';
const {setTimeout:wait}=require('node:timers/promises');
const {requestJson}=require('./client.cjs'),{buildUrl,parseNaraJson,readResponse,sampleRow}=require('./nara.cjs'),{sha,assertNoSecrets}=require('./security.cjs');
const sources=require('../../config/nara-sources.json');
const retryDelays=[5_000,20_000,60_000,120_000];
const transientHttpStatuses=new Set([408,429,500,502,503,504]);
// data.go.kr gateway: internal error, service timeout, per-second rate limit.
const transientProviderCodes=new Set([1,5,23]);
const knownErrors=new Set([
 'API_HTTP_FAILED','API_NETWORK_FAILED','API_NOT_JSON','API_TIMEOUT','API_TRANSPORT_FAILED',
 'BASE_DATA_CHANGED','CREDENTIAL_FIELD_IN_OUTPUT','ENDPOINT_NOT_ALLOWED','INCOMPLETE_PAGE','INVALID_DATE',
 'INVALID_PAGINATION','NARA_BODY_INVALID','NARA_REPEATED_ROW','NARA_REQUEST_LIMIT','NARA_SERVICE_FAILED',
 'NARA_SNAPSHOT_CHANGED','PAGE_LIMIT_EXCEEDED','PAGINATION_NOT_HONORED','REPEATED_PAGE','RESPONSE_TOO_LARGE',
 'SECRET_ENCODING','SECRET_IN_OUTPUT','SECRET_MISSING','TOTAL_CHANGED_DURING_COLLECTION',
 'UNDOCUMENTED_PARAMETER','VERIFIED_BID_REQUIRED',
]);
function describeNaraError(error){
 const details={code:knownErrors.has(error.message)?error.message:'NARA_COLLECTION_FAILED'};
 if(Number.isInteger(error.httpStatus)&&error.httpStatus>=100&&error.httpStatus<=599)details.httpStatus=error.httpStatus;
 if(typeof error.providerCode==='string'&&/^\d{1,3}$/.test(error.providerCode))details.providerCode=error.providerCode;
 return details;
}
function shouldRetry(error){
 return ['API_TIMEOUT','API_NETWORK_FAILED'].includes(error.message)
  || (error.message==='API_HTTP_FAILED'&&transientHttpStatuses.has(error.httpStatus))
  || (error.message==='NARA_SERVICE_FAILED'&&transientProviderCodes.has(Number(error.providerCode)));
}
function recordName(row){return row.bidNtceNm||row.cnstwkNm||row.cntrctNm||row.bizNm||row.prdctClsfcNoNm||row.orderBizNm||'';}
function requestGate({limit=800,interval=350,now=()=>Date.now(),sleep=wait}={}){
 let count=0,last=null;return {async next(){if(count>=limit)throw Error('NARA_REQUEST_LIMIT');if(last!==null){const wait=interval-(now()-last);if(wait>0)await sleep(wait);}last=now();count++;},get count(){return count;}};
}
async function collectSource(source,key,range,{fetcher=fetch,gate=requestGate(),bid,perPage=100,maxPages=250,sleep=wait,onRetry=()=>{}}={}){
 const rows=[],pages=[],seenPages=new Set(),seenRows=new Set();let total,firstHash;
 async function page(number){
  for(let attempt=1;;attempt++){
   const request={source:source.id,page:number,attempt};
   try{
    const url=buildUrl(source,key,range,{keyword:'도로',bid,page:number,perPage});
    await gate.next();
    const json=await requestJson(url,fetcher,parseNaraJson);
    assertNoSecrets(JSON.stringify(json),[key]);
    const result=readResponse(json,{page:number,perPage}),safe=result.rows.map(r=>sampleRow(r,source));
    return {...result,safe,hash:sha(JSON.stringify(safe))};
   }catch(error){
    const delay=Math.max(retryDelays[attempt-1]??Infinity,error.retryAfterMs??0);
    if(!shouldRetry(error)||delay>retryDelays.at(-1)){
     error.naraRequest=request;
     throw error;
    }
    onRetry({...request,...describeNaraError(error),delayMs:delay});
    await sleep(delay);
   }
  }
 }
 for(let number=1;number<=maxPages;number++){
  const batch=await page(number);if(total===undefined){total=batch.totalCount;firstHash=batch.hash;}
  if(batch.totalCount!==total)throw Error('TOTAL_CHANGED_DURING_COLLECTION');
  const expected=Math.min(perPage,Math.max(0,total-rows.length));if(batch.rows.length!==expected)throw Error('INCOMPLETE_PAGE');
  if(batch.safe.length&&seenPages.has(batch.hash))throw Error('REPEATED_PAGE');seenPages.add(batch.hash);
  for(const row of batch.safe){const hash=sha(JSON.stringify(row));if(seenRows.has(hash))throw Error('NARA_REPEATED_ROW');seenRows.add(hash);rows.push(row);}
  pages.push({page:number,rows:batch.rows.length,sha256:batch.hash});
  if(rows.length===total){
   // Check that the first page did not shift while later pages were read.
   if(number>1){const check=await page(1);if(check.totalCount!==total||check.hash!==firstHash)throw Error('NARA_SNAPSHOT_CHANGED');}
   const matches=source.stage==='integrated'?rows:rows.filter(r=>/도로/.test(recordName(r)));
   return {id:source.id,stage:source.stage,business:source.business,datasetId:source.datasetId,documentation:source.documentation,endpoint:source.endpoint,ok:true,
    totalCount:total,collectedCount:rows.length,allPagesCollected:true,pages,rows,reviewRows:matches,roadMatchCount:matches.length,
    query:{keyword:source.stage==='integrated'?null:'도로',perPage,...(source.stage==='integrated'?{bidNtceNo:bid.bidNtceNo,bidNtceOrd:bid.bidNtceOrd??null}:{period:range})},
    firstPageRechecked:number>1,notes:['검색 조건의 전체 페이지이며 전국 모든 과거 사업의 전체 목록이 아닙니다.','도로 검색 결과가 0건이어도 무관한 조건 없는 자료로 대체하지 않습니다.','원문 값과 외부 식별번호를 보존하며 사업 ID로 자동 병합하지 않습니다.']};
  }
 }
 throw Error('PAGE_LIMIT_EXCEEDED');
}
async function collectAll(key,range,{fetcher=fetch,gate=requestGate(),onSource=()=>{},onRetry,sleep}={}){
 const options={fetcher,gate,onRetry,sleep};
 const results=[];
 for(const source of sources.filter(s=>s.stage!=='integrated')){const result=await collectSource(source,key,range,options);results.push(result);onSource({id:source.id,rows:result.collectedCount,reviewRows:result.roadMatchCount});}
 const integrated=[];
 for(const source of sources.filter(s=>s.stage==='integrated')){
  const bidSource=results.find(s=>s.stage==='bid'&&s.business===source.business),bids=new Map();
  for(const row of bidSource.reviewRows)if(row.bidNtceNo){const k=String(row.bidNtceNo)+'\0'+String(row.bidNtceOrd??'');bids.set(k,{bidNtceNo:row.bidNtceNo,bidNtceOrd:row.bidNtceOrd??null});}
  const lookups=[];for(const bid of bids.values())lookups.push(await collectSource(source,key,range,{...options,bid}));
  integrated.push({id:source.id,business:source.business,observedBidCount:bids.size,allObservedBidsQueried:true,lookups});onSource({id:source.id,lookups:bids.size});
 }
 return {results,integrated,apiRequests:gate.count};
}
function createFullReview(collection,data,dataHash,at){
 const {createNaraReview}=require('./review.cjs');const normalized=collection.results.map(s=>({...s,samples:s.reviewRows}));const review=createNaraReview(normalized,data,dataHash,at);
 review.mode='nara-complete-query';review.coverage={keyword:'도로',period:collection.results[0]?.query.period,periodicOperations:collection.results.length,integratedLookups:collection.integrated.reduce((n,s)=>n+s.observedBidCount,0),allPagesCollected:true};
 for(const record of review.records){record.sampleOnly=false;record.collectionMode=review.mode;record.notes=['최근 7일·도로 검색 조건의 전체 페이지 수집 자료입니다. 전국 전체 이력이나 신규 사업 확정 목록이 아닙니다.','원문, 사업·공구 범위, 금액 종류·단위와 변경·재입찰 차수를 대조해 승인합니다.'];}
 return review;
}
module.exports={recordName,requestGate,collectSource,collectAll,createFullReview,describeNaraError};
