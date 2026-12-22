'use strict';
const sources=require('../../config/nara-sources.json');
const {requestJson}=require('./client.cjs');
const {assertNoSecrets}=require('./security.cjs');
function period(endDate){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(endDate))throw Error('INVALID_DATE');
 const date=new Date(endDate+'T00:00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==endDate)throw Error('INVALID_DATE');
 const start=new Date(+date-6*86400000).toISOString().slice(0,10);
 return {timeZone:'Asia/Seoul',startDate:start,endDate,begin:start.replaceAll('-','')+'0000',end:endDate.replaceAll('-','')+'2359',orderMonth:endDate.slice(0,7).replace('-','')};
}
function buildUrl(source,key,range,{keyword='도로',bid,page=1,perPage=5}={}){
 if(!sources.some(x=>x.id===source.id&&x.endpoint===source.endpoint))throw Error('ENDPOINT_NOT_ALLOWED');
 if(!Number.isInteger(page)||page<1||page>1000||!Number.isInteger(perPage)||perPage<1||perPage>100)throw Error('INVALID_PAGINATION');
 const url=new URL(source.endpoint);
 for(const [k,v] of Object.entries({serviceKey:key,pageNo:String(page),numOfRows:String(perPage),type:'json'}))url.searchParams.set(k,v);
 if(source.stage==='integrated'){
  if(!bid||!bid.bidNtceNo||!/^[a-z0-9-]+$/i.test(bid.bidNtceNo))throw Error('VERIFIED_BID_REQUIRED');
  url.searchParams.set('inqryDiv','1');url.searchParams.set('bidNtceNo',bid.bidNtceNo);
  if(bid.bidNtceOrd!==null&&bid.bidNtceOrd!==undefined&&String(bid.bidNtceOrd)!=='')url.searchParams.set('bidNtceOrd',String(bid.bidNtceOrd));
 }else{
  if(source.stage!=='plan')url.searchParams.set('inqryDiv','1');
  if(source.stage==='contract'){
   url.searchParams.set('inqryBgnDate',range.begin.slice(0,8));url.searchParams.set('inqryEndDate',range.end.slice(0,8));
  }else{
   url.searchParams.set('inqryBgnDt',range.begin);url.searchParams.set('inqryEndDt',range.end);
  }
  if(source.stage==='plan'){url.searchParams.set('orderBgnYm',range.orderMonth);url.searchParams.set('orderEndYm',range.orderMonth);}
  if(keyword&&source.keywordParam)url.searchParams.set(source.keywordParam,keyword);
 }
 const allowed=new Set(source.parameters.map(x=>x.name));
 if([...url.searchParams.keys()].some(x=>!allowed.has(x)))throw Error('UNDOCUMENTED_PARAMETER');
 return url;
}
function serviceError(code){
 const error=Error('NARA_SERVICE_FAILED');
 // Only a short numeric provider code is retained; no body/message/URL is logged.
 error.providerCode=/^\d{1,3}$/.test(String(code))?String(code):null;
 return error;
}
function parseNaraJson(text){
 try{return JSON.parse(text);}catch{
  // The portal gateway may return its XML error envelope even when JSON was requested.
  const gateway=text.match(/^\s*(?:<\?xml[^>]*\?>\s*)?<OpenAPI_ServiceResponse>\s*<cmmMsgHeader>([\s\S]*?)<\/cmmMsgHeader>\s*<\/OpenAPI_ServiceResponse>\s*$/);
  const code=gateway?.[1].match(/<returnReasonCode>\s*(\d{1,3})\s*<\/returnReasonCode>/)?.[1];
  throw code?serviceError(code):Error('API_NOT_JSON');
 }
}
function readResponse(json,{page=1,perPage=5}={}){
 const response=json?.response;
 const code=String(response?.header?.resultCode??'');
 if(!['00','0'].includes(code))throw serviceError(json?.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnReasonCode??code);
 const body=response.body;
 if(!body||!/^\d+$/.test(String(body.totalCount)))throw Error('NARA_BODY_INVALID');
 const total=Number(body.totalCount);if(!Number.isSafeInteger(total)||total<0||total>100000)throw Error('NARA_BODY_INVALID');let items=body.items;
 if(items&&typeof items==='object'&&!Array.isArray(items)&&'item' in items)items=items.item;
 if(total===0&&(items===null||items===undefined||items===''))items=[];
 if(items&&!Array.isArray(items)&&typeof items==='object')items=[items];
 if(!Array.isArray(items)||items.length>perPage||items.some(x=>!x||typeof x!=='object'||Array.isArray(x))||items.length>total)throw Error('NARA_BODY_INVALID');
 if((body.pageNo!==undefined&&Number(body.pageNo)!==page)||(body.numOfRows!==undefined&&Number(body.numOfRows)!==perPage))throw Error('PAGINATION_NOT_HONORED');
 if(total>0&&!items.length)throw Error('NARA_BODY_INVALID');
 return {providerCode:code,totalCount:total,rows:items};
}
function sampleRow(row,source){
 return Object.fromEntries(source.publicFields.filter(k=>Object.hasOwn(row,k)&&(row[k]===null||['string','number','boolean'].includes(typeof row[k]))).map(k=>[k,row[k]]));
}
async function checkSource(source,key,range,{fetcher=fetch,bid,keyword='도로'}={}){
 const url=buildUrl(source,key,range,{bid,keyword});
 const json=await requestJson(url,fetcher,parseNaraJson);
 assertNoSecrets(JSON.stringify(json),[key]);
 const parsed=readResponse(json);
 const samples=parsed.rows.map(row=>sampleRow(row,source));
 return {id:source.id,stage:source.stage,business:source.business,datasetId:source.datasetId,documentation:source.documentation,
  endpoint:source.endpoint,ok:true,providerCode:parsed.providerCode,totalCount:parsed.totalCount,sampleCount:samples.length,allPagesCollected:false,
  query:{pageNo:1,numOfRows:5,keyword:source.stage==='integrated'?null:keyword,...(source.stage==='integrated'?{bidNtceNo:bid.bidNtceNo,bidNtceOrd:bid.bidNtceOrd??null}:{period:range})},
  recordFields:[...new Set(parsed.rows.flatMap(Object.keys))].sort(),samples,
  notes:['표본 응답 시험이며 전체 수집·신규 사업 등록이 아닙니다.','담당자·연락처·대표자·주소·비정형 업체목록은 저장하지 않습니다.','원문 금액의 종류·단위와 사업 범위는 반영 전에 별도 검토합니다.']};
}
module.exports={period,buildUrl,parseNaraJson,readResponse,sampleRow,checkSource};
