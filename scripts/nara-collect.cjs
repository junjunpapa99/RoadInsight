'use strict';
const fs=require('node:fs'),path=require('node:path');
const {period}=require('./collection/nara.cjs'),{collectAll,createFullReview}=require('./collection/nara-full.cjs'),{secretValue,sha,assertNoSecrets}=require('./collection/security.cjs'),{enrichForCollection}=require('./collection/geo-review.cjs');
const root=path.resolve(__dirname,'..');
function previousKoreanDay(now=new Date()){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),get=k=>p.find(x=>x.type===k).value;return new Date(Date.parse(get('year')+'-'+get('month')+'-'+get('day')+'T00:00:00Z')-86400000).toISOString().slice(0,10);}
async function main(){
 const key=secretValue(process.env.DATA_GO_KR_API_KEY),range=period(process.argv[2]||previousKoreanDay()),file=path.join(root,'data/data.json'),bytes=fs.readFileSync(file),before=sha(bytes),data=JSON.parse(bytes),at=new Date().toISOString();
 require('./approved-data.cjs').verifyApprovedData(root,data);
 const collection=await collectAll(key,range,{onSource:r=>console.log(JSON.stringify(r))});
 const review=createFullReview(collection,data,before,at);await enrichForCollection(review,{root,initialize:false,secrets:[key]});
 if(sha(fs.readFileSync(file))!==before)throw Error('BASE_DATA_CHANGED');
 const report={formatVersion:1,mode:'complete-query-pages',collectedAt:at,period:range,keyword:'도로',planOrderMonth:range.orderMonth,baseDataSha256:before,canonicalDataChanged:false,autoApply:false,allPagesCollected:true,
  apiRequests:collection.apiRequests,sourceRows:collection.results.reduce((n,r)=>n+r.collectedCount,0),reviewRows:review.records.length,periodicOperations:collection.results.length,integratedLookups:collection.integrated.reduce((n,s)=>n+s.observedBidCount,0),geoEnrichment:review.geoEnrichment};
 const files={'nara-full.json':collection,'manifest.json':report,'pending-review.json':review},serialized=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,JSON.stringify(v,null,2)+'\n']));
 for(const text of Object.values(serialized))assertNoSecrets(text,[key]);const out=path.join(root,'collection-output','nara-full-'+at.replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});
 for(const [name,text]of Object.entries(serialized))fs.writeFileSync(path.join(out,name),text,{flag:'wx'});console.log(JSON.stringify(report));
}
if(require.main===module)main().catch(e=>{const allowed=new Set(['TOTAL_CHANGED_DURING_COLLECTION','INCOMPLETE_PAGE','REPEATED_PAGE','NARA_REPEATED_ROW','NARA_SNAPSHOT_CHANGED','PAGE_LIMIT_EXCEEDED','NARA_REQUEST_LIMIT','NARA_SERVICE_FAILED','PAGINATION_NOT_HONORED','BASE_DATA_CHANGED','SECRET_MISSING','SECRET_IN_OUTPUT','CREDENTIAL_FIELD_IN_OUTPUT','NARA_BODY_INVALID','API_HTTP_FAILED','API_NOT_JSON']);console.error(allowed.has(e.message)?e.message:'NARA_COLLECTION_FAILED');process.exitCode=1;});
module.exports={previousKoreanDay};
