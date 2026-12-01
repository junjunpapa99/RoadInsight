'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {collectService,requestJson,validateRow}=require('../scripts/collection/client.cjs');
const {secretValue,assertNoSecrets,safeError,sha}=require('../scripts/collection/security.cjs');
const {quantity,createReview}=require('../scripts/collection/review.cjs');
const services=require('../config/api-sources.json');
const fakeKey='TEST-ONLY-KEY+/=';
test('five recorded API samples match pinned schemas and preserve source units',()=>{const fixture=require('./fixtures/api-samples.json');assert.equal(fixture.services.length,5);for(const source of fixture.services){const service=services.find(x=>x.id===source.id);assert.ok(source.rows.length);source.rows.forEach(r=>validateRow(r,service.fields,[]));}const construction=fixture.services.find(x=>x.id==='construction').rows[0];assert.equal(quantity(construction['건설비(백만원)'],'백만원').value,42973);assert.equal(quantity(construction['토공(천)'],'천㎥').value,61494);});
const response=x=>new Response(JSON.stringify(x),{headers:{'content-type':'application/json'}});
const row=(s,n)=>Object.fromEntries(s.fields.map(k=>[k,k==='공사명'?'시험사업'+n:String(n)]));
function odFetch(s,total,mutate=x=>x){
 return async url=>{const p=Number(url.searchParams.get('page')),size=Number(url.searchParams.get('perPage'));const count=Math.min(size,total-(p-1)*size);return response(mutate({page:p,perPage:size,totalCount:total,matchCount:total,currentCount:count,data:Array.from({length:count},(_,i)=>row(s,(p-1)*size+i))},p));};
}
test('encoded key is normalized once without accidental plus decoding',()=>{assert.equal(secretValue(encodeURIComponent(fakeKey)),fakeKey);assert.equal(secretValue(fakeKey),fakeKey);assert.throws(()=>secretValue(''));});
test('only fixed HTTPS hosts and no redirects are allowed',async()=>{await assert.rejects(()=>requestJson(new URL('http://api.odcloud.kr/test')),/ENDPOINT/);await assert.rejects(()=>requestJson(new URL('https://example.org/')),/ENDPOINT/);await requestJson(new URL('https://api.odcloud.kr/test'),async(u,opts)=>{assert.equal(opts.redirect,'error');return response({});});});
test('collects complete ODCloud pages without mutating source config',async()=>{const s=services[0],before=JSON.stringify(s),result=await collectService(s,fakeKey,{fetcher:odFetch(s,107)});assert.equal(result.rows.length,107);assert.equal(result.pages.length,2);assert.equal(JSON.stringify(s),before);assertNoSecrets(JSON.stringify(result),[fakeKey]);});
test('EX pageNo pagination completes or fails if page number is ignored',async()=>{const s=services.find(s=>s.kind==='ex');const fetcher=async url=>{const p=Number(url.searchParams.get('pageNo'));return response({code:'SUCCESS',count:11,pageNo:p,numOfRows:10,list:Array.from({length:p===1?10:1},(_,i)=>row(s,(p-1)*10+i))});};assert.equal((await collectService(s,fakeKey,{fetcher})).rows.length,11);await assert.rejects(()=>collectService(s,fakeKey,{fetcher:async()=>response({code:'SUCCESS',count:11,pageNo:1,numOfRows:10,list:Array.from({length:10},(_,i)=>row(s,i))})}),/PAGINATION/);});
test('rejects incomplete pages, shifting totals, wrong schema and auth failures',async()=>{const s=services[0];for(const mutate of [x=>({...x,currentCount:0,data:[]}), (x,p)=>({...x,totalCount:p===2?102:101}), x=>({...x,data:x.data.map(r=>({...r,unexpected:1}))}),x=>({code:30,message:'auth error'})])await assert.rejects(()=>collectService(s,fakeKey,{fetcher:odFetch(s,101,mutate)}));});
test('rejects repeated pages even if page metadata advances',async()=>{const s=services[0];await assert.rejects(()=>collectService(s,fakeKey,{fetcher:odFetch(s,200,x=>({...x,data:Array.from({length:100},(_,i)=>row(s,i))}))}),/REPEATED_PAGE/);});
test('does not print API body, URLs or unexpected errors containing a key',async()=>{assert.equal(safeError(new Error(fakeKey)),'COLLECTION_FAILED');assert.equal(safeError(new Error('VERYSECRETKEY')),'COLLECTION_FAILED');await assert.rejects(()=>collectService(services[0],fakeKey,{fetcher:async()=>response({message:fakeKey})}),/API_ROWS_MISSING/);});
test('blocks raw, encoded, double encoded and base64 key echoes',()=>{for(const key of [fakeKey,encodeURIComponent(fakeKey),encodeURIComponent(encodeURIComponent(fakeKey)),Buffer.from(fakeKey).toString('base64')])assert.throws(()=>assertNoSecrets(JSON.stringify({note:key}),[fakeKey]));assert.throws(()=>assertNoSecrets('{"authorization":"abc"}',[]));});
test('raw zero, null and source units remain distinct',()=>{assert.equal(quantity(null,'원').state,'missing');assert.equal(quantity('0','원',true).state,'zero-meaning-unconfirmed');assert.equal(quantity('0','천㎥').value,0);assert.equal(quantity('42,973','백만원').value,42973);assert.equal(quantity('미확인','억원').value,null);});
test('review never issues entity IDs or applies name-only matches',()=>{const data={sections:[{id:'existing-1',name:'시험사업0'}]},before=JSON.stringify(data);const review=createReview([{serviceId:'road',rows:[row(services[0],0)]}],data,sha(before),'2026-11-30T00:00:00Z');assert.equal(JSON.stringify(data),before);assert.equal(review.autoApply,false);assert.equal(review.canonicalDataChanged,false);assert.deepEqual(review.records[0].candidateSectionIds,['existing-1']);assert.equal(review.records[0].status,'pending');assert.equal(review.records[0].id,undefined);});
test('private settings contains no removed API or JSON download handlers',()=>{const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'admin/settings.js'),'utf8');assert.ok(!/getItem|setItem|fetch\(|#sStatus|#sClear|#sDl|#dlStatus|createObjectURL/.test(source));assert.ok(source.includes('#sStats'));});
test('workflows isolate collection secrets from PR and deployment',()=>{const root=path.resolve(__dirname,'..'),read=x=>fs.readFileSync(path.join(root,'.github/workflows',x),'utf8');assert.ok(!read('validate.yml').includes('secrets.'));assert.ok(!read('deploy-pages.yml').includes('secrets.'));const c=read('collect.yml');assert.ok(!c.includes('contents: write')&&!c.includes('pull_request_target'));assert.ok(c.includes('ENABLE_SCHEDULED_COLLECTION')&&c.includes('timezone: Asia/Seoul'));for(const file of ['collect.yml','validate.yml','deploy-pages.yml'])for(const m of read(file).matchAll(/uses:\s*(\S+)/g))assert.match(m[1],/@[a-f0-9]{40}$/);});

test('weekly collection schedules use Korean Monday offsets, shared serial queue and manual-independent variable gating',()=>{
 const vm=require('node:vm'),root=path.resolve(__dirname,'..'),minutes=[];
 for(const [file,hour,minute]of [['collect.yml',6,10],['collect-nara.yml',6,40],['collect-cals.yml',7,10]]){
  const text=fs.readFileSync(path.join(root,'.github/workflows',file),'utf8');
  assert.match(text,new RegExp("cron: '"+minute+' '+hour+" \\* \\* 1'\\r?\\n      timezone: Asia/Seoul"));
  assert.match(text,/concurrency:\r?\n  group: roadinsight-public-osm\r?\n  queue: max\r?\n  cancel-in-progress: false/);
  const condition=text.match(/^    if: (.+)$/m)[1];
  for(const event of ['workflow_dispatch','schedule'])for(const flag of [undefined,'false','true']){
   const github={ref:'refs/heads/main',event_name:event,event:{repository:{default_branch:'main'}}};
   const context={github,vars:{ENABLE_SCHEDULED_COLLECTION:flag},format:(s,v)=>s.replace('{0}',v)};
   assert.equal(vm.runInNewContext(condition,context),event==='workflow_dispatch'||flag==='true',file+' '+event+' '+flag);
   github.ref='refs/heads/test-only';assert.equal(vm.runInNewContext(condition,context),false);
  }
  const utc=new Date(Date.UTC(2026,11,7,hour-9,minute));assert.equal(utc.getUTCDay(),0);
  const korean=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',weekday:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(utc);
  assert.ok(korean.includes('Monday')&&korean.includes(String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')));minutes.push(hour*60+minute);
  assert.ok(!/contents:\s*write|pages:\s*write|git push|git commit|workflow_dispatch.*deploy|pull_request_target/.test(text));assert.match(text,/actions\/upload-artifact@/);
 }
 assert.deepEqual(minutes.slice(1).map((m,i)=>m-minutes[i]),[30,30]);
 const cals=fs.readFileSync(path.join(root,'.github/workflows/collect-cals.yml'),'utf8'),mode=cals.match(/COLLECTION_MODE: \$\{\{ (.+?) \}\}/)[1],cache=cals.match(/name: Restore geocoding cache[\s\S]*?if: (.+)/)[1];
 assert.equal(vm.runInNewContext(mode,{inputs:{}}),'full');assert.equal(vm.runInNewContext(cache,{inputs:{}}),true);assert.equal(vm.runInNewContext(cache,{inputs:{mode:'sample'}}),false);
});
