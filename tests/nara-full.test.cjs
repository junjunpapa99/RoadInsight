'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),sources=require('../config/nara-sources.json');
const {period}=require('../scripts/collection/nara.cjs'),{collectSource,collectAll,createFullReview,requestGate}=require('../scripts/collection/nara-full.cjs'),{previousKoreanDay}=require('../scripts/nara-collect.cjs');
const key='YOUR_TEST_NARA_KEY',range=period('2026-11-29'),source=sources.find(s=>s.stage==='bid');
const gate=()=>requestGate({interval:0});
function fake(total,mutate=x=>x){return async url=>{const n=Number(url.searchParams.get('pageNo')),size=Number(url.searchParams.get('numOfRows')),count=Math.max(0,Math.min(size,total-(n-1)*size));let json={response:{header:{resultCode:'00'},body:{totalCount:total,pageNo:n,numOfRows:size,items:Array.from({length:count},(_,i)=>({bidNtceNo:'TEST-'+((n-1)*size+i),bidNtceOrd:'000',bidNtceNm:'TEST-ONLY 도로 '+((n-1)*size+i),presmptPrce:'0',privatePhone:'PRIVATE_ONLY'}))}}};return Response.json(mutate(json,n));};}
test('complete road query collects all pages and rechecks first page without retaining private fields',async()=>{
 const r=await collectSource(source,key,range,{fetcher:fake(205),gate:gate()});assert.equal(r.rows.length,205);assert.equal(r.pages.length,3);assert.equal(r.firstPageRechecked,true);assert.equal(r.allPagesCollected,true);assert.equal(r.rows[0].bidNtceOrd,'000');assert.equal(r.rows[0].presmptPrce,'0');assert.ok(!JSON.stringify(r).includes('PRIVATE_ONLY'));assert.equal(r.roadMatchCount,205);
});
test('zero road result completes without an unfiltered substitute',async()=>{
 let calls=0;const f=fake(0),r=await collectSource(source,key,range,{gate:gate(),fetcher:async url=>{calls++;assert.equal(url.searchParams.get('bidNtceNm'),'도로');return f(url);}});assert.equal(calls,1);assert.equal(r.rows.length,0);assert.equal(r.allPagesCollected,true);
});
test('incomplete, repeated, shifted and incorrectly paged responses fail closed',async()=>{
 for(const mutate of [(x,n)=>{if(n===2)x.response.body.items.pop();return x;},(x,n)=>{if(n===2)x.response.body.pageNo=1;return x;},(x,n)=>{if(n===2)x.response.body.totalCount++;return x;},(x,n)=>{if(n===2)x.response.body.items=x.response.body.items.map((r,i)=>({...r,bidNtceNo:'TEST-'+i,bidNtceNm:'TEST-ONLY 도로 '+i}));return x;}])await assert.rejects(()=>collectSource(source,key,range,{gate:gate(),fetcher:fake(200,mutate)}));
 let first=0;await assert.rejects(()=>collectSource(source,key,range,{gate:gate(),fetcher:fake(105,(x,n)=>{if(n===1&&++first===2)x.response.body.items[0].bidNtceNm='CHANGED 도로';return x;})}),/SNAPSHOT/);
});
test('page, call budget and secret echoes cannot become partial success',async()=>{
 await assert.rejects(()=>collectSource(source,key,range,{fetcher:fake(105),gate:gate(),maxPages:1}),/PAGE_LIMIT/);
 await assert.rejects(()=>collectSource(source,key,range,{fetcher:fake(105),gate:requestGate({interval:0,limit:1})}),/REQUEST_LIMIT/);
 await assert.rejects(()=>collectSource(source,key,range,{gate:gate(),fetcher:fake(1,x=>{x.response.body.items[0].bidNtceNm=key;return x;})}),/SECRET/);
});
test('every observed bid and zero-padded order is used for integrated lookup; review remains pending',async()=>{
 const calls=[],fetcher=async url=>{const s=sources.find(s=>s.endpoint===url.origin+url.pathname);calls.push({stage:s.stage,no:url.searchParams.get('bidNtceNo'),order:url.searchParams.get('bidNtceOrd')});const items=s.stage==='bid'?[{bidNtceNo:s.business+'TEST',bidNtceOrd:'000',bidNtceNm:'TEST-ONLY 도로'}]:[];return Response.json({response:{header:{resultCode:'00'},body:{totalCount:items.length,pageNo:1,numOfRows:100,items}}});};
 const result=await collectAll(key,range,{fetcher,gate:gate()});assert.equal(result.results.length,10);assert.equal(calls.filter(x=>x.stage==='integrated').length,2);assert.ok(calls.filter(x=>x.stage==='integrated').every(x=>x.no&&x.order==='000'));
 const data={sections:[]},before=JSON.stringify(data),review=createFullReview(result,data,'a'.repeat(64),'2026-11-30');assert.equal(review.records.length,2);assert.ok(review.records.every(r=>r.sampleOnly===false&&r.status==='pending'&&!r.id));assert.equal(review.coverage.allPagesCollected,true);assert.equal(review.autoApply,false);assert.equal(JSON.stringify(data),before);
});
test('yesterday is computed in Korea across month and year boundaries',()=>{assert.equal(previousKoreanDay(new Date('2026-12-31T16:00:00Z')),'2026-12-31');assert.equal(previousKoreanDay(new Date('2026-11-29T16:00:00Z')),'2026-11-29');});
