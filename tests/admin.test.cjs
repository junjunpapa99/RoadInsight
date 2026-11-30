'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{createServer}=require('../scripts/review/server.cjs'),{source}=require('../scripts/viewer.cjs');
const root=path.resolve(__dirname,'..');
test('local administrator requires launch capability; foreign Origin, CSRF and private file paths are blocked',async t=>{
 const app=createServer(root,{build:()=>{}}),{origin,loginUrl}=await app.listen(0);t.after(()=>new Promise(resolve=>app.server.close(resolve)));
 assert.equal((await fetch(origin+'/')).status,401);assert.equal((await fetch(origin+'/quality/')).status,401);assert.equal((await fetch(origin+'/settings/')).status,401);
 const login=await fetch(loginUrl,{redirect:'manual'});assert.equal(login.status,303);assert.equal(login.headers.get('referrer-policy'),'no-referrer');const cookie=login.headers.get('set-cookie').split(';')[0];assert.match(login.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
 const headers={Cookie:cookie};const html=await(await fetch(origin+'/',{headers})).text();assert.match(html,/자료 검토·승인/);const csrf=html.match(/name="review-csrf" content="([a-f0-9]{64})"/)[1];
 for(const route of ['/quality/','/settings/']){const r=await fetch(origin+route,{headers});assert.equal(r.status,200);const text=await r.text();assert.ok(text.includes('id="view-quality"')&&text.includes('id="view-settings"'));}
 for(const file of ['admin/views.html','data/data.json','.review-state/접속.url','../data/data.json'])assert.equal((await fetch(origin+'/viewer/'+file,{headers})).status,404);
 const script=await(await fetch(origin+'/private-app.js',{headers})).text();assert.ok(script.includes('function qStats(')&&script.includes('function paintSettings('));
 for(const route of ['/api/apply','/api/decision','/api/sync']){const r=await fetch(origin+route,{method:'POST',headers:{...headers,'Content-Type':'application/json',Origin:'https://example.org','X-Review-Csrf':csrf},body:'{}'});assert.equal(r.status,403);}
 assert.equal((await fetch(origin+'/api/apply',{method:'POST',headers:{...headers,Origin:origin,'Content-Type':'application/json'},body:'{}'})).status,403);
 const wrongHost=await new Promise((resolve,reject)=>{require('node:http').get(origin+'/',{headers:{Host:'evil.example',Cookie:cookie}},response=>{response.resume();resolve(response.statusCode);}).on('error',reject);});assert.equal(wrongHost,403);
 const pub=await(await fetch(origin+'/viewer/',{headers})).text();assert.ok(!/id="view-(?:quality|settings)"/.test(pub));
 assert.ok(!source(root).includes('function qualityXlsx('));
});
test('safe loader escapes HTML closing tags without changing canonical values',t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'roadinsight-loader-test-'));t.after(()=>{assert.equal(path.dirname(dir),os.tmpdir());assert.ok(path.basename(dir).startsWith('roadinsight-loader-test-'));fs.rmSync(dir,{recursive:true});});
 fs.mkdirSync(path.join(dir,'baseline'));fs.mkdirSync(path.join(dir,'data'));fs.copyFileSync(path.join(root,'baseline/reference.json'),path.join(dir,'baseline/reference.json'));
 const data={name:'</script><img src=x onerror=alert(1)>',zero:0,unknown:null};fs.writeFileSync(path.join(dir,'data/data.json'),JSON.stringify(data));const loader=require('../scripts/viewer.cjs').loader(dir);assert.ok(!loader.includes('</script>'));const context=require('node:vm').createContext({});require('node:vm').runInContext(loader+';globalThis.result=DATA;',context);assert.equal(JSON.stringify(context.result),JSON.stringify(data));
});
function zip(name,value){
 const data=Buffer.from(JSON.stringify(value)),filename=Buffer.from(name);let c=0xffffffff;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}c=(c^0xffffffff)>>>0;
 const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt32LE(c,14);local.writeUInt32LE(data.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(filename.length,26);
 const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50);central.writeUInt32LE(c,16);central.writeUInt32LE(data.length,20);central.writeUInt32LE(data.length,24);central.writeUInt16LE(filename.length,28);
 const end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(central.length+filename.length,12);end.writeUInt32LE(local.length+filename.length+data.length,16);return Buffer.concat([local,filename,data,central,filename,end]);
}

test('CALS review artifact is imported through the same hash-verified administrator path without changing canonical data',async t=>{
 const {sync}=require('../scripts/review/sync.cjs'),{sha}=require('../scripts/review/engine.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'roadinsight-cals-sync-'));t.after(()=>{assert.equal(path.dirname(dir),os.tmpdir());assert.ok(path.basename(dir).startsWith('roadinsight-cals-sync-'));fs.rmSync(dir,{recursive:true});});
 const bytes=zip('pending-review.json',{formatVersion:1,mode:'cals-full',baseDataSha256:'a'.repeat(64),records:[{rowRef:'cals-road:TEST-ONLY',sourceId:'cals-road',raw:{cwkNm:'TEST-ONLY'}}]});
 const fetcher=async(url,options)=>{url=new URL(url);if(url.hostname==='api.github.com'){assert.equal(options.headers.Authorization,'Bearer TEST-ONLY');if(url.pathname.includes('/workflows/'))return Response.json({workflow_runs:url.pathname.includes('collect-cals.yml')?[{id:2,run_attempt:1,head_branch:'main',conclusion:'success',head_sha:'TEST-ONLY'}]:[]});if(url.pathname.endsWith('/artifacts'))return Response.json({artifacts:[{id:4,name:'cals-review-2-1',digest:'sha256:'+sha(bytes),size_in_bytes:bytes.length}]});return new Response(null,{status:302,headers:{location:'https://test.blob.core.windows.net/cals.zip'}});}assert.equal(options.headers,undefined);return new Response(bytes);};
 const result=await sync(dir,{fetcher,tokenProvider:()=> 'TEST-ONLY'});assert.equal(result.records,1);assert.equal(result.queues[0].workflow,'collect-cals.yml');assert.equal(result.canonicalDataChanged,false);assert.equal(fs.existsSync(path.join(dir,'data/data.json')),false);
});
test('artifact reader verifies CRC, forbids traversal, and requires exactly one pending file',()=>{
 const {pendingFromZip}=require('../scripts/review/sync.cjs'),queue={formatVersion:1,records:[]};assert.deepEqual(pendingFromZip(zip('2026/pending-review.json',queue)),queue);
 assert.throws(()=>pendingFromZip(zip('../pending-review.json',queue)),/경로/);assert.throws(()=>pendingFromZip(zip('other.json',queue)),/하나/);
 const broken=zip('pending-review.json',queue);broken[50]^=1;assert.throws(()=>pendingFromZip(broken));
});
test('GitHub artifact sync keeps credentials on GitHub API and imports review only',async t=>{
 const {sync}=require('../scripts/review/sync.cjs'),{sha}=require('../scripts/review/engine.cjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'roadinsight-sync-test-'));t.after(()=>{assert.equal(path.dirname(dir),os.tmpdir());assert.ok(path.basename(dir).startsWith('roadinsight-sync-test-'));fs.rmSync(dir,{recursive:true});});
 const bytes=zip('run/pending-review.json',{formatVersion:1,baseDataSha256:'a'.repeat(64),records:[{rowRef:'TEST-ONLY',sourceId:'TEST-ONLY',raw:{name:'TEST-ONLY'}}]});let downloads=0;
 const fetcher=async(url,options)=>{url=new URL(url);if(url.hostname==='api.github.com'){assert.equal(options.headers.Authorization,'Bearer TEST-ONLY');if(url.pathname.endsWith('/runs'))return Response.json({workflow_runs:[{id:1,run_attempt:1,head_branch:'main',conclusion:'success',head_sha:'test-only'}]});if(url.pathname.endsWith('/artifacts'))return Response.json({artifacts:[{id:2,name:'pending-review-1-1',digest:'sha256:'+sha(bytes),size_in_bytes:bytes.length},{id:3,name:'nara-check-1-1',digest:'sha256:'+sha(bytes),size_in_bytes:bytes.length},{id:4,name:'nara-full-1-1',digest:'sha256:'+sha(bytes),size_in_bytes:bytes.length}]});return new Response(null,{status:302,headers:{location:'https://test.blob.core.windows.net/artifact.zip'}});}assert.equal(options.headers,undefined);assert.equal(options.redirect,'error');downloads++;return new Response(bytes);};
 const result=await sync(dir,{fetcher,tokenProvider:()=> 'TEST-ONLY'});assert.equal(downloads,3);assert.equal(result.records,3);assert.equal(result.canonicalDataChanged,false);assert.equal(fs.existsSync(path.join(dir,'data/data.json')),false);
});
