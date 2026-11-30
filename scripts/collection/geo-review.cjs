'use strict';
const fs=require('node:fs'),path=require('node:path');
const {sha,assertNoSecrets}=require('./security.cjs');
const {taskKey,endpointEvidence,eligible,expectedKm}=require('./geo-task.cjs');
const {createOsmClient,validPoint,km,ATTRIBUTION}=require('./osm-geo.cjs');
function loadState(file){
 if(!fs.existsSync(file))return null;
 try{
  const bytes=fs.readFileSync(file);if(bytes.length>20*1024*1024)throw Error();
  const value=JSON.parse(bytes);
  if(value.version!==1||value.initialized!==true||!value.tasks||!value.cache||!value.lastRequestAt)throw Error();
  for(const collection of [value.tasks,value.cache])if(Object.keys(collection).some(k=>!/[a-f0-9]{64}/.test(k)||k.length!==64))throw Error();
  return value;
 }catch{return null;}
}
async function enrichReview(review,{baseline,state,client,at=review.generatedAt,maxTasks=5}={}){
 const known=new Set(baseline.taskKeys),stats={newSourceCandidates:0,ready:0,partial:0,existing:0,deferred:0};
 let processed=0;
 for(const record of review.records){
  const key=taskKey(record);record.sourceTaskFingerprint=key;
  if(known.has(key)||record.candidateSectionIds?.length){record.geoProposal={status:'existing-source-row',approved:false};stats.existing++;continue;}
  stats.newSourceCandidates++;
  const evidence=endpointEvidence(record),scope=eligible(record),inputHash=sha(JSON.stringify([evidence,scope,record.raw?.coords??null,expectedKm(record)]));
  const old=state?.tasks?.[key];
  const reusable=new Set(['ready-for-review','needs-geocoding-review','coordinates-only','outside-scope','needs-endpoints-review','source-geometry-preserved','source-coordinates-invalid']);
  if(old?.inputHash===inputHash&&reusable.has(old.proposal?.status)){
   record.geoProposal=structuredClone(old.proposal);record.geoProposal.reused=true;
   if(old.proposal.status==='ready-for-review')stats.ready++;else stats.partial++;
   continue;
  }
  const proposal={status:'needs-endpoints-review',approved:false,createdAt:at,inputHash,endpointEvidence:evidence,coords:{start:null,end:null},path:null,pathKind:null,pathStyle:'dashed',actualAlignment:false,attribution:ATTRIBUTION};
  record.geoProposal=proposal;
  const source=record.raw?.coords;
  if(source){
   for(const end of ['start','end'])if(source[end]!==null&&source[end]!==undefined){
    if(!validPoint(source[end])){proposal.status='source-coordinates-invalid';proposal.reason='SOURCE_COORDINATES_REQUIRE_REVIEW';break;}
    proposal.coords[end]=structuredClone(source[end]);
   }
  }
  if(!scope.ok){proposal.status='outside-scope';proposal.reason=scope.reason;}
  else if(proposal.reason){}
  else if(proposal.coords.start&&proposal.coords.end&&Array.isArray(record.raw?.path)&&record.raw.path.length>1&&record.raw.path.every(validPoint)){
   proposal.status='source-geometry-preserved';proposal.path=structuredClone(record.raw.path);proposal.pathKind=record.raw.pathKind||'source';proposal.reason='SOURCE_GEOMETRY_UNCHANGED';
  }
  else if(evidence?.scope==='section-scope-unconfirmed'){proposal.status='needs-endpoints-review';proposal.reason='SECTION_ENDPOINTS_UNCONFIRMED';}
  else if(!evidence&&(!proposal.coords.start||!proposal.coords.end)){proposal.reason='ENDPOINTS_NOT_IDENTIFIED';}
  else if(!state?.initialized){proposal.status='deferred';proposal.reason='GEO_STATE_INITIALIZATION_REQUIRED';stats.deferred++;}
  else if(processed>=maxTasks){proposal.status='deferred';proposal.reason='GEO_TASK_BUDGET';stats.deferred++;}
  else{
   processed++;proposal.geocoding={};
   try{
    for(const end of ['start','end'])if(!proposal.coords[end]){
     const result=await client.geocode(evidence[end]);proposal.geocoding[end]={query:evidence[end],...result};
     if(result.selected)proposal.coords[end]=structuredClone(result.selected.coords);
    }
    if(!proposal.coords.start||!proposal.coords.end){proposal.status='needs-geocoding-review';proposal.reason='ENDPOINT_MISSING_OR_AMBIGUOUS';}
    else if(km(proposal.coords.start,proposal.coords.end)<0.02){proposal.status='needs-geocoding-review';proposal.reason='ENDPOINTS_OVERLAP';}
    else{
     const route=await client.route(proposal.coords.start,proposal.coords.end);proposal.routing={...route};delete proposal.routing.path;
     const expected=expectedKm(record),ratio=expected&&route.pathKm?route.pathKm/expected:null;
     if(route.status!=='candidate'){proposal.status='coordinates-only';proposal.reason='ROAD_ROUTE_UNAVAILABLE';}
     else if(ratio!==null&&(ratio<0.25||ratio>3)){proposal.status='coordinates-only';proposal.reason='ROUTE_LENGTH_SCOPE_MISMATCH';proposal.routing.expectedKm=expected;proposal.routing.lengthRatio=ratio;}
     else{proposal.status='ready-for-review';proposal.path=route.path;proposal.pathKm=route.pathKm;proposal.pathKind='road';proposal.qualityNote='지오코딩 근사 좌표·현재 도로망의 개략 점선. 실제 설계 선형이 아니며 시점·종점과 적용 범위를 검토해야 합니다.';}
    }
   }catch(error){
    proposal.status='deferred';proposal.reason=['GEO_REQUEST_BUDGET','GEO_PROVIDER_CIRCUIT_OPEN'].includes(error.message)?error.message:'GEO_PROVIDER_UNAVAILABLE';stats.deferred++;
   }
  }
  if(state?.initialized)state.tasks[key]={inputHash,firstSeenAt:old?.firstSeenAt||at,lastSeenAt:at,proposal:structuredClone(proposal)};
  if(proposal.status==='ready-for-review')stats.ready++;else if(proposal.status!=='deferred')stats.partial++;
 }
 review.geoEnrichment={version:1,...stats,...(client?.stats?.()||{requests:0,failures:0}),canonicalDataChanged:false,autoApply:false};
 return review;
}
async function enrichForCollection(review,{root,initialize=false,secrets=[],fetcher=fetch}={}){
 const baseline=JSON.parse(fs.readFileSync(path.join(root,'config/geo-source-baseline.json'),'utf8'));
 const filename=path.join(root,'.collection-state/state.json');let state=loadState(filename);
 if(!state&&initialize)state={version:1,initialized:true,createdAt:review.generatedAt,tasks:{},cache:{},lastRequestAt:{}};
 const client=state?createOsmClient({state,fetcher,maxRequests:15,nominatimUrl:process.env.NOMINATIM_BASE_URL||'https://nominatim.openstreetmap.org',osrmUrl:process.env.OSRM_BASE_URL||'https://router.project-osrm.org'}):null;
 await enrichReview(review,{baseline,state,client,maxTasks:5});
 if(state){const text=JSON.stringify(state,null,2)+'\n';assertNoSecrets(text,secrets);fs.mkdirSync(path.dirname(filename),{recursive:true});fs.writeFileSync(filename,text);if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'geo_state_saved=true\n');}
 return {stateSaved:Boolean(state),stateFile:filename};
}
module.exports={loadState,enrichReview,enrichForCollection};
