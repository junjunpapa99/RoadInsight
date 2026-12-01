'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {source,constructionSource,readResponse,collectCals,requestPage,createCalsReview,safeCalsError}=require('../scripts/collection/cals.cjs');
const {requestGate}=require('../scripts/collection/nara-full.cjs'),{taskKey,endpointEvidence}=require('../scripts/collection/geo-task.cjs');
const key='YOUR_TEST_CALS_KEY+/=',gate=()=>requestGate({interval:0});
function fake(total,mutate=x=>x){return async (url,o)=>{assert.equal(url,source.endpoint);assert.ok(!url.includes(key));assert.equal(o.method,'POST');assert.equal(o.redirect,'error');const p=new URLSearchParams(o.body);assert.equal(p.get('serviceKey'),key);const n=Number(p.get('pageNo')),size=Number(p.get('numOfRows'));const items=Array.from({length:Math.max(0,Math.min(size,total-(n-1)*size))},(_,i)=>({ornm:'TEST-ONLY 발주청',cwkNm:'TEST-ONLY 국도13호선 '+((n-1)*size+i),rutNm:'국도13호선',lastAmt:'0',ccwDt:'2030-12-31',privatePhone:'PRIVATE-ONLY'}));return Response.json(mutate({header:{resultCode:'0'},body:{pageNo:n,numOfRows:size,totalCount:total,items}},n,size));};}
test('CALS uses fixed credential-free URL and POST body, collects every page, rechecks first page and drops undocumented fields',async()=>{
 const r=await collectCals(key,{fetcher:fake(205),gate:gate()});assert.equal(r.rows.length,205);assert.equal(r.pages.length,3);assert.equal(r.apiRequests,5);assert.equal(r.firstPageRechecked,true);assert.equal(r.allPagesCollected,true);assert.ok(!JSON.stringify(r).includes('PRIVATE-ONLY'));assert.ok(!JSON.stringify(r).includes(key));assert.equal(r.rows[0].lastAmt,'0');
});
test('CALS empty and bounded sample remain distinct from complete collection',async()=>{
 const empty=await collectCals(key,{fetcher:fake(0),gate:gate()});assert.equal(empty.rows.length,0);assert.equal(empty.allPagesCollected,true);
 const sample=await collectCals(key,{mode:'sample',fetcher:fake(105),gate:gate()});assert.equal(sample.rows.length,5);assert.equal(sample.totalCount,105);assert.equal(sample.allPagesCollected,false);
 const noData={header:{resultCode:'3'},body:{pageNo:1,numOfRows:5,totalCount:0,items:[]}};assert.equal(readResponse(noData,{page:1,perPage:5}).totalCount,0);
 const wrapped={response:{header:{resultCode:'00'},body:{pageNo:1,numOfRows:5,totalCount:1,items:{item:{cwkNm:'TEST-ONLY'}}}}};assert.equal(readResponse(wrapped,{page:1,perPage:5}).rows.length,1);
 assert.throws(()=>readResponse({...wrapped,header:{resultCode:'30'}},{page:1,perPage:5}),/BODY_INVALID/);
});
test('CALS authentication codes and HTTP success cannot masquerade as a successful response',async()=>{
 for(const code of ['13','30','31','34','99']){try{await requestPage(key,1,5,{gate:gate(),fetcher:async()=>Response.json({header:{resultCode:code,resultMsg:key}})});assert.fail();}catch(e){assert.deepEqual(safeCalsError(e),{error:'SECRET_IN_OUTPUT'});}
  assert.throws(()=>readResponse({header:{resultCode:code},body:{totalCount:0,items:[]}},{page:1,perPage:5}),e=>e.message==='CALS_SERVICE_FAILED'&&e.providerCode===code);}
 assert.equal(safeCalsError(Error(key)).error,'CALS_COLLECTION_FAILED');
});
test('CALS pagination, repeated pages, moving snapshots, caps and private or credential echoes fail closed',async()=>{
 for(const mutate of [(x,n,size)=>{if(size===100&&n===2)x.body.items.pop();return x;},(x,n)=>{if(n===2)x.body.pageNo=1;return x;},(x,n)=>{if(n===2)x.body.totalCount++;return x;},(x,n)=>{if(n===2)x.body.items=x.body.items.map((r,i)=>({...r,cwkNm:'TEST-ONLY 국도13호선 '+i}));return x;}])await assert.rejects(()=>collectCals(key,{fetcher:fake(200,mutate),gate:gate()}));
 let first=0;await assert.rejects(()=>collectCals(key,{gate:gate(),fetcher:fake(105,(x,n,size)=>{if(n===1&&size===100&&++first===2)x.body.items[0].cwkNm='CHANGED';return x;})}),/SNAPSHOT/);
 await assert.rejects(()=>collectCals(key,{gate:gate(),fetcher:fake(105),maxPages:1}),/PAGE_LIMIT/);
 await assert.rejects(()=>requestPage(key,1,5,{gate:gate(),fetcher:fake(1,x=>{x.body.items[0].cwkNm=encodeURIComponent(key);return x;})}),/SECRET/);
});
test('CALS review keeps original planned end date and unknown money unit without entity IDs, state inference or canonical changes',async()=>{
 const r=await collectCals(key,{gate:gate(),fetcher:fake(1)}),data={sections:[{id:'TEST-EXISTING',name:r.rows[0].cwkNm,client:'TEST-ONLY'}]},before=JSON.stringify(data),review=createCalsReview(r,data,'a'.repeat(64),'2026-11-30T00:00:00Z');
 assert.equal(review.records[0].id,undefined);assert.equal(review.records[0].status,'pending');assert.deepEqual(review.records[0].candidateSectionIds,['TEST-EXISTING']);assert.equal(review.records[0].matchBasis,'name-only-unconfirmed');assert.equal(review.records[0].raw.ccwDt,'2030-12-31');assert.equal(review.records[0].metrics.lastAmt.unit,'단위 미확인');assert.equal(review.records[0].metrics.lastAmt.state,'zero-meaning-unconfirmed');assert.equal(JSON.stringify(data),before);assert.equal(review.autoApply,false);
});
test('CALS location evidence and source identity use project, route and owner without treating site address as both endpoints',()=>{
 const r={sourceId:'cals-road',name:'TEST-ONLY',raw:{cwkNm:'TEST-ONLY',rutNm:'국도13호선',ornm:'TEST-ONLY 기관',cwkSctnNm:'경기 양평군 양서면~경기 양평군 옥천면'}};
 assert.equal(endpointEvidence(r).basis,'source-location-pair');assert.equal(taskKey(r),taskKey({...r,raw:{...r.raw,lastAmt:'99999',ccwDt:'2030-12-31'}}));assert.notEqual(taskKey(r),taskKey({...r,raw:{...r.raw,ornm:'다른 기관'}}));assert.equal(endpointEvidence({...r,raw:{sptAdr:'TEST-ONLY 현장주소'}}),null);
});
test('CALS construction list verifies completion filter, preserves separate source IDs and dates, and excludes river records from road review',async()=>{
 const fetcher=async(url,o)=>{assert.equal(url,constructionSource.endpoint);const p=new URLSearchParams(o.body);return Response.json({header:{resultCode:'0'},body:{pageNo:Number(p.get('pageNo')),numOfRows:Number(p.get('numOfRows')),totalCount:1,items:[{cno:'00000042',sptNo:'TEST-SITE',cwkNm:'TEST-ONLY 국도13호선 공사',ornm:'TEST-ONLY',rutNm:'국도13호선',bzarNm:'도로',ccwYn:p.get('searchCcwYn'),ccwDt:null,ccwXpcDt:'2030-12-31',odofBrn:'PRIVATE-ONLY'}]}});};
 for(const phase of ['0','1']){
  const r=await collectCals(key,{service:constructionSource,phase,fetcher,gate:gate()}),review=createCalsReview(r,{sections:[{id:'TEST-EXISTING',name:'다른 표기',cals:{siteNo:'TEST-SITE'}}]},'a'.repeat(64),'2026-11-30');
  assert.equal(r.phase,phase);assert.equal(r.rows[0].cno,'00000042');assert.equal(r.rows[0].sptNo,'TEST-SITE');assert.ok(!JSON.stringify(r).includes('PRIVATE-ONLY'));assert.deepEqual(review.records[0].candidateSectionIds,['TEST-EXISTING']);assert.equal(review.records[0].matchBasis,'source-number-candidate-unconfirmed');assert.equal(review.records[0].raw.ccwDt,null);assert.equal(review.records[0].raw.ccwXpcDt,'2030-12-31');assert.equal(review.records[0].status,'pending');
  const river={...r,rows:[{...r.rows[0],bzarNm:'하천',rutNm:'TEST 하천',cwkNm:'TEST-ONLY 하천공사'}]};assert.equal(createCalsReview(river,{sections:[]},'a'.repeat(64),'2026-11-30').records.length,0);
  const linked=createCalsReview(r,{sections:[{id:'TEST-LINK',name:'다른 원문 표기',externalReferences:[{system:'CALS',cno:'00000042',sptNo:'TEST-SITE'}]}]},'a'.repeat(64),'2026-11-30');assert.deepEqual(linked.records[0].candidateSectionIds,['TEST-LINK']);
 }
 await assert.rejects(()=>collectCals(key,{service:constructionSource,phase:'0',gate:gate(),fetcher:async(url,o)=>{const r=await fetcher(url,o),j=await r.json();j.body.items[0].ccwYn='1';return Response.json(j);}}),/FILTER_NOT_HONORED/);
 await assert.rejects(()=>requestPage(key,1,5,{service:{...source,endpoint:'https://example.org'},gate:gate(),fetcher}),/ENDPOINT_NOT_ALLOWED/);
 const all=await collectCals(key,{service:constructionSource,gate:gate(),fetcher:async(url,o)=>{assert.equal(new URLSearchParams(o.body).has('searchCcwYn'),false);return fetcher(url,o);}});assert.equal(all.phase,undefined);assert.equal(all.rows.length,1);assert.equal(all.rows[0].ccwYn,null);
});
test('CALS site and construction number collisions remain typed and ambiguous name candidates stay visible',()=>{
 const raw={cwkNm:'TEST-ONLY 같은 이름',cno:'TEST-CNO',sptNo:'TEST-SITE',bzarNm:'도로'},collection={sourceId:'cals-construction',mode:'full',allPagesCollected:true,totalCount:1,rows:[raw]},data={sections:[
  {id:'WRONG-CNO-AS-SITE',name:'TEST-ONLY 무관한 사업',cals:{siteNo:'TEST-CNO'}},
  {id:'RIGHT-SITE',name:'TEST-ONLY 같은 이름',cals:{siteNo:'TEST-SITE'}},
  {id:'DESIGN-NAME',name:'TEST-ONLY 같은 이름',cals:{siteNo:'TEST-DESIGN'}},
  {id:'CONFLICTING-PAIR',name:'TEST-ONLY 다른 사업',externalReferences:[{system:'CALS',cno:'TEST-CNO',sptNo:'OTHER-SITE'}]}
 ]};
 const r=createCalsReview(collection,data,'a'.repeat(64),'2026-11-30').records[0];assert.deepEqual(r.candidateSectionIds,['RIGHT-SITE','DESIGN-NAME']);assert.equal(r.status,'pending');assert.equal(r.matchBasis,'source-number-candidate-unconfirmed');
});

test('CALS scheduled full collection remains gated and keeps secrets out of deployment and write permissions',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..'),t=fs.readFileSync(path.join(root,'.github/workflows/collect-cals.yml'),'utf8');assert.ok(t.includes('secrets.CALS_API_KEY'));assert.ok(!/contents: write|pull_request_target/.test(t));assert.ok(t.includes('ENABLE_SCHEDULED_COLLECTION'));assert.ok(t.includes("COLLECTION_MODE: ${{ inputs.mode || 'full' }}"));for(const m of t.matchAll(/uses:\s*(\S+)/g))assert.match(m[1],/@[a-f0-9]{40}$/);for(const f of ['validate.yml','deploy-pages.yml'])assert.ok(!fs.readFileSync(path.join(root,'.github/workflows',f),'utf8').includes('CALS_API_KEY'));
});
