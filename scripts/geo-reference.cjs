'use strict';
const fs=require('node:fs'),path=require('node:path');
const {loadState,enrichReview}=require('./collection/geo-review.cjs');
const {createOsmClient,validPoint}=require('./collection/osm-geo.cjs');
const {sha}=require('./collection/security.cjs');
const root=path.resolve(__dirname,'..');
async function main(){
 const stateFile=path.join(root,'.collection-state/state.json'),state=loadState(stateFile);if(!state)throw Error('GEO_STATE_REQUIRED');
 const bytes=fs.readFileSync(path.join(root,'data/data.json')),data=JSON.parse(bytes),before=sha(bytes);
 const sample=require('../tests/fixtures/api-samples.json').services.find(s=>s.id==='ex').rows[0];
 const at=new Date().toISOString(),review={generatedAt:at,autoApply:false,canonicalDataChanged:false,records:[{
  sourceId:'ex',name:sample.sectionName+' '+sample.bizMgmtName,status:'pending',candidateSectionIds:[],raw:sample,metrics:{}}]};
 const client=createOsmClient({state,maxRequests:4,nominatimUrl:process.env.NOMINATIM_BASE_URL||'https://nominatim.openstreetmap.org',osrmUrl:process.env.OSRM_BASE_URL||'https://router.project-osrm.org'});
 let fallbackRoute=null,error=null;
 try{
  await enrichReview(review,{baseline:{taskKeys:[]},state,client,maxTasks:1});
  if(!review.records[0].geoProposal.path){
   const known=data.sections.find(s=>s.pathKind==='road'&&validPoint(s.coords?.start)&&validPoint(s.coords?.end)&&s.km>2&&s.km<20);
   if(known)fallbackRoute={existingSectionId:known.id,...await client.route(known.coords.start,known.coords.end)};
  }
 }catch{error='PUBLIC_OSM_REFERENCE_CHECK_UNAVAILABLE';}
 finally{fs.writeFileSync(stateFile,JSON.stringify(state,null,2)+'\n');}
 const report={mode:'existing-public-source-reference-check',testedAt:at,canonicalDataChanged:sha(fs.readFileSync(path.join(root,'data/data.json')))!==before,
  note:'This is a known source reference test, not a newly discovered project or approved geometry.',review,fallbackRoute,requests:client.stats(),error};
 const out=path.join(root,'collection-output','geo-reference');fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'geo-reference.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({reference:true,status:review.records[0].geoProposal.status,requests:report.requests,routingStatus:review.records[0].geoProposal.path?'candidate':fallbackRoute?.status||null,canonicalDataChanged:report.canonicalDataChanged}));
 if(report.canonicalDataChanged||error||report.requests.failures)process.exitCode=1;
}
main().catch(()=>{console.error('PUBLIC_OSM_REFERENCE_CHECK_FAILED');process.exitCode=1;});
