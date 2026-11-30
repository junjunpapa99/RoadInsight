'use strict';
const fs=require('node:fs'),path=require('node:path'),{source,constructionSource,collectCals,createCalsReview,safeCalsError}=require('./collection/cals.cjs');
const {sha,secretValue,assertNoSecrets}=require('./collection/security.cjs'),{enrichForCollection}=require('./collection/geo-review.cjs');
const {requestGate}=require('./collection/nara-full.cjs');
async function main(){
 const root=path.resolve(__dirname,'..'),key=secretValue(process.env.CALS_API_KEY),file=path.join(root,'data/data.json'),bytes=fs.readFileSync(file),before=sha(bytes),data=JSON.parse(bytes),at=new Date().toISOString();
 require('./approved-data.cjs').verifyApprovedData(root,data);
 const mode=process.argv[2]||'full',gate=requestGate({interval:750,limit:3010}),collections=[];
 for(const [service,phase]of [[source,undefined],[constructionSource,'0'],[constructionSource,'1']])collections.push(await collectCals(key,{mode,gate,service,phase,onPage:p=>console.log(JSON.stringify({calsPage:p}))}));
 const reviews=collections.map(c=>createCalsReview(c,data,before,at)),review={...reviews[0],records:reviews.flatMap(r=>r.records)};review.recordCount=review.records.length;review.coverage={allPagesCollected:collections.every(c=>c.allPagesCollected),sources:reviews.map(r=>r.coverage),sampleOnly:mode==='sample'};
 if(mode==='full')await enrichForCollection(review,{root,secrets:[key]});
 if(sha(fs.readFileSync(file))!==before)throw Error('BASE_DATA_CHANGED');
 const snapshots={formatVersion:1,generatedAt:at,collections};
 const files={'snapshots.json':snapshots,'pending-review.json':review};
 const serialized=Object.fromEntries(Object.entries(files).map(([name,value])=>[name,JSON.stringify(value,null,2)+'\n']));for(const t of Object.values(serialized)){assertNoSecrets(t,[key]);if(Buffer.byteLength(t)>25*1024*1024)throw Error('RESPONSE_TOO_LARGE');}
 const out=path.join(root,'collection-output','cals-'+at.replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});
 for(const [name,t]of Object.entries(serialized))fs.writeFileSync(path.join(out,name),t,{flag:'wx'});
 const manifest={formatVersion:1,generatedAt:at,mode,totalCount:collections.reduce((n,c)=>n+c.totalCount,0),collectedCount:collections.reduce((n,c)=>n+c.rows.length,0),reviewRows:review.records.length,allPagesCollected:collections.every(c=>c.allPagesCollected),probeVerified:collections.every(c=>c.probeVerified),apiRequests:gate.count,sources:collections.map(c=>({id:c.sourceId,phase:c.phase??null,total:c.totalCount,rows:c.rows.length,pages:c.pages,allPagesCollected:c.allPagesCollected,firstPageRechecked:c.firstPageRechecked})),baseDataSha256:before,canonicalDataChanged:false,autoApply:false,geoEnrichment:review.geoEnrichment||null,files:Object.fromEntries(Object.entries(serialized).map(([name,t])=>[name,sha(t)]))};
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({calsResponseVerified:true,mode:manifest.mode,totalCount:manifest.totalCount,collectedCount:manifest.collectedCount,reviewRows:manifest.reviewRows,allPagesCollected:manifest.allPagesCollected,apiRequests:manifest.apiRequests,canonicalDataChanged:false,geoEnrichment:manifest.geoEnrichment}));
}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify(safeCalsError(e)));process.exitCode=1;});module.exports={main};
