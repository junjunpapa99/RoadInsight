'use strict';
const fs=require('node:fs'),path=require('node:path');
const sources=require('../config/nara-sources.json');
const {period,checkSource}=require('./collection/nara.cjs');
const {secretValue,assertNoSecrets,sha}=require('./collection/security.cjs');
const {createNaraReview}=require('./collection/review.cjs');
const {enrichForCollection}=require('./collection/geo-review.cjs');
const root=path.resolve(__dirname,'..');
async function main(){
 const key=secretValue(process.env.DATA_GO_KR_API_KEY),range=period(process.argv[2]||'2026-11-29');
 const canonical=path.join(root,'data/data.json'),before=sha(fs.readFileSync(canonical));
 const results=[],bids={},at=new Date().toISOString();let requests=0;
 for(const source of sources){
  if(source.stage==='integrated'&&!bids[source.business]){
   results.push({id:source.id,stage:source.stage,business:source.business,ok:false,skipped:true,error:'VERIFIED_BID_REQUIRED'});continue;
  }
  try{
   requests++;let result=await checkSource(source,key,range,{bid:bids[source.business]});
   if(!result.totalCount&&source.stage!=='integrated'){
    requests++;result=await checkSource(source,key,range,{keyword:null});result.notes.push('도로 키워드 결과가 0건이어서 연결 확인용으로 조건을 뺀 표본입니다.');
   }
   if(source.stage==='bid'&&result.samples.length)bids[source.business]=result.samples.find(x=>/도로/.test(x.bidNtceNm||''))||result.samples[0];
   results.push(result);console.log(source.id+': response verified; total '+result.totalCount+', sampled '+result.sampleCount);
  }catch(error){
   const allowed=new Set(['SECRET_IN_OUTPUT','CREDENTIAL_FIELD_IN_OUTPUT','NARA_SERVICE_FAILED','NARA_BODY_INVALID','PAGINATION_NOT_HONORED','API_NOT_JSON','API_HTTP_FAILED']);
   const code=allowed.has(error.message)?error.message:'NARA_REQUEST_FAILED';
   results.push({id:source.id,stage:source.stage,business:source.business,endpoint:source.endpoint,ok:false,error:code,providerCode:error.providerCode??null});
   console.log(source.id+': '+code);
  }
 }
 if(sha(fs.readFileSync(canonical))!==before)throw Error('BASE_DATA_CHANGED');
 const report={formatVersion:1,testedAt:at,period:range,mode:'bounded-sample-check',apiRequests:requests,canonicalDataChanged:false,baseDataSha256:before,
  services:6,operations:results.length,succeeded:results.filter(x=>x.ok).length,results};
 const review=createNaraReview(results,JSON.parse(fs.readFileSync(canonical)),before,at);
 await enrichForCollection(review,{root,initialize:process.env.GEO_INITIALIZE_STATE==='true',secrets:[key]});
 console.log('Location review: '+JSON.stringify(review.geoEnrichment));
 report.geoEnrichment=review.geoEnrichment;
 const text=JSON.stringify(report,null,2)+'\n';assertNoSecrets(text,[key]);
 const out=path.join(root,'collection-output','nara-'+at.replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'nara-check.json'),text,{flag:'wx'});
 const pending=JSON.stringify(review,null,2)+'\n';assertNoSecrets(pending,[key]);fs.writeFileSync(path.join(out,'pending-review.json'),pending,{flag:'wx'});
 console.log('Nara check complete. Canonical data unchanged.');
 if(report.succeeded!==sources.length)process.exitCode=1;
}
if(require.main===module)main().catch(()=>{console.error('NARA_CHECK_FAILED');process.exitCode=1;});
