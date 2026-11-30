'use strict';
const fs=require('node:fs'),path=require('node:path'),{source,collectCals,createCalsReview,safeCalsError}=require('./collection/cals.cjs');
const {sha,secretValue,assertNoSecrets}=require('./collection/security.cjs'),{enrichForCollection}=require('./collection/geo-review.cjs');
async function main(){
 const root=path.resolve(__dirname,'..'),key=secretValue(process.env.CALS_API_KEY),file=path.join(root,'data/data.json'),bytes=fs.readFileSync(file),before=sha(bytes),data=JSON.parse(bytes),at=new Date().toISOString();
 require('./approved-data.cjs').verifyApprovedData(root,data);
 const collection=await collectCals(key,{mode:process.argv[2]||'full'}),review=createCalsReview(collection,data,before,at);
 if(collection.mode==='full')await enrichForCollection(review,{root,secrets:[key]});
 if(sha(fs.readFileSync(file))!==before)throw Error('BASE_DATA_CHANGED');
 const snapshot={...collection,generatedAt:at,endpoint:source.endpoint};
 const files={'snapshot.json':snapshot,'pending-review.json':review};
 const serialized=Object.fromEntries(Object.entries(files).map(([name,value])=>[name,JSON.stringify(value,null,2)+'\n']));for(const t of Object.values(serialized)){assertNoSecrets(t,[key]);if(Buffer.byteLength(t)>25*1024*1024)throw Error('RESPONSE_TOO_LARGE');}
 const out=path.join(root,'collection-output','cals-'+at.replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});
 for(const [name,t]of Object.entries(serialized))fs.writeFileSync(path.join(out,name),t,{flag:'wx'});
 const manifest={formatVersion:1,generatedAt:at,mode:collection.mode,sourceId:source.id,totalCount:collection.totalCount,collectedCount:collection.rows.length,allPagesCollected:collection.allPagesCollected,probeVerified:collection.probeVerified,apiRequests:collection.apiRequests,pages:collection.pages,firstPageRechecked:collection.firstPageRechecked,baseDataSha256:before,canonicalDataChanged:false,autoApply:false,geoEnrichment:review.geoEnrichment||null,files:Object.fromEntries(Object.entries(serialized).map(([name,t])=>[name,sha(t)]))};
 fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({calsResponseVerified:true,mode:manifest.mode,totalCount:manifest.totalCount,collectedCount:manifest.collectedCount,allPagesCollected:manifest.allPagesCollected,apiRequests:manifest.apiRequests,canonicalDataChanged:false,geoEnrichment:manifest.geoEnrichment}));
}
if(require.main===module)main().catch(e=>{console.error(JSON.stringify(safeCalsError(e)));process.exitCode=1;});module.exports={main};
