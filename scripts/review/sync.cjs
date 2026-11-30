'use strict';
const cp=require('node:child_process'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{sha}=require('./engine.cjs'),{importQueue}=require('./store.cjs');
const REPO='junjunpapa99/RoadInsight',MAX=30*1024*1024;
function credential(){
 if(process.env.GH_TOKEN)return process.env.GH_TOKEN;
 try{const result=cp.execFileSync('git',['credential','fill'],{input:'protocol=https\nhost=github.com\nusername=junjunpapa99\n\n',encoding:'utf8',env:{...process.env,GCM_INTERACTIVE:'never',GIT_TERMINAL_PROMPT:'0'},stdio:['pipe','pipe','pipe'],timeout:15000});const token=result.split(/\r?\n/).find(x=>x.startsWith('password='))?.slice(9);if(token)return token;}catch{}
 throw Error('GitHub 로그인이 필요합니다. 인증값은 화면이나 채팅에 입력하지 마세요.');
}
async function bounded(response,max=MAX){
 assert.ok(Number(response.headers.get('content-length')||0)<=max,'다운로드 크기 한도를 초과했습니다.');let size=0,chunks=[];
 for await(const chunk of response.body){size+=chunk.length;if(size>max){await response.body.cancel?.().catch(()=>{});throw Error('다운로드 크기 한도를 초과했습니다.');}chunks.push(chunk);}return Buffer.concat(chunks);
}
function crc(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
function pendingFromZip(bytes){
 assert.ok(bytes.length<=MAX);let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(bytes.readUInt32LE(i)===0x06054b50&&i+22+bytes.readUInt16LE(i+20)===bytes.length){end=i;break;}
 assert.ok(end>=0,'검토 자료 압축 형식 오류');assert.equal(bytes.readUInt16LE(end+4),0);assert.equal(bytes.readUInt16LE(end+6),0);
 const count=bytes.readUInt16LE(end+10);assert.equal(count,bytes.readUInt16LE(end+8));assert.ok(count>0&&count<1000);
 let pos=bytes.readUInt32LE(end+16);assert.equal(pos+bytes.readUInt32LE(end+12),end);const found=[];
 for(let i=0;i<count;i++){
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);const flags=bytes.readUInt16LE(pos+8),method=bytes.readUInt16LE(pos+10),sum=bytes.readUInt32LE(pos+16),compressed=bytes.readUInt32LE(pos+20),size=bytes.readUInt32LE(pos+24),n=bytes.readUInt16LE(pos+28),extra=bytes.readUInt16LE(pos+30),comment=bytes.readUInt16LE(pos+32),offset=bytes.readUInt32LE(pos+42),mode=bytes.readUInt32LE(pos+38)>>>16;
  const name=bytes.subarray(pos+46,pos+46+n).toString('utf8');assert.ok(!name.startsWith('/')&&!name.includes('\\')&&!name.split('/').includes('..')&&!/[\x00-\x1f:]/.test(name),'압축 경로 오류');assert.ok(!(flags&1)&&(mode&0xf000)!==0xa000,'암호화·링크 압축 자료 금지');assert.ok(pos+46+n+extra+comment<=end);
  if(name==='pending-review.json'||name.endsWith('/pending-review.json')){
   assert.ok([0,8].includes(method)&&size<MAX&&compressed<MAX);assert.equal(bytes.readUInt32LE(offset),0x04034b50);assert.equal(bytes.readUInt16LE(offset+8),method);
   const localN=bytes.readUInt16LE(offset+26),localExtra=bytes.readUInt16LE(offset+28),start=offset+30+localN+localExtra;assert.equal(bytes.subarray(offset+30,offset+30+localN).toString('utf8'),name);assert.ok(start+compressed<=bytes.readUInt32LE(end+16));
   const raw=bytes.subarray(start,start+compressed),data=method===0?raw:zlib.inflateRawSync(raw,{maxOutputLength:MAX});assert.equal(data.length,size);assert.equal(crc(data),sum);found.push(JSON.parse(data));
  }
  pos+=46+n+extra+comment;
 }
 assert.equal(found.length,1,'검토 대기 파일은 정확히 하나여야 합니다.');return found[0];
}
async function sync(root,{fetcher=fetch,tokenProvider=credential}={}){
 const token=tokenProvider();
 async function api(route,redirect='error'){
  assert.match(route,/^\/(?:workflows\/(?:collect\.yml|check-nara\.yml|collect-nara\.yml|collect-cals\.yml)\/runs\?[^#]*|runs\/\d+\/artifacts\?[^#]*|artifacts\/\d+\/zip)$/);
  const response=await fetcher('https://api.github.com/repos/'+REPO+'/actions'+route,{redirect,signal:AbortSignal.timeout(30000),headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2026-03-10'}});
  if(!response.ok&&response.status!==302)throw Error('GitHub 수집 결과 조회 실패 (HTTP '+response.status+').');return response;
 }
 const imported=[];
 for(const [workflow,artifactName]of [['collect.yml','pending-review'],['collect-nara.yml','nara-full'],['check-nara.yml','nara-check'],['collect-cals.yml','cals-review']]){
  let runs;try{runs=await(await api('/workflows/'+workflow+'/runs?branch=main&status=success&per_page=10')).json();}catch(e){if(['collect-nara.yml','collect-cals.yml'].includes(workflow)&&e.message.includes('HTTP 404'))continue;throw e;}let chosen;
  for(const run of runs.workflow_runs||[]){if(run.conclusion!=='success'||run.head_branch!=='main')continue;const list=await(await api('/runs/'+run.id+'/artifacts?per_page=100')).json();const name=artifactName+'-'+run.id+'-'+run.run_attempt;const artifact=list.artifacts?.find(a=>(a.name===artifactName||a.name===name)&&!a.expired);if(artifact){chosen={run,artifact};break;}}
  if(!chosen)continue;
  const {run,artifact}=chosen;assert.ok(artifact.size_in_bytes<=MAX);assert.match(artifact.digest||'',/^sha256:[a-f0-9]{64}$/,'GitHub 원본 해시 누락');
  const redirect=await api('/artifacts/'+artifact.id+'/zip','manual');assert.equal(redirect.status,302);const url=new URL(redirect.headers.get('location'));
  assert.ok(url.protocol==='https:'&&!url.username&&!url.password&&/\.blob\.core\.windows\.net$|\.githubusercontent\.com$/.test(url.hostname),'검증되지 않은 다운로드 주소');
  // Credentials go only to api.github.com, never the artifact storage redirect.
  const response=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(30000)});assert.ok(response.ok,'수집 자료 다운로드 실패');const bytes=await bounded(response);assert.equal('sha256:'+sha(bytes),artifact.digest,'수집 자료 해시 불일치');
  const queue=pendingFromZip(bytes),key=importQueue(root,queue,{provenance:{repository:REPO,workflow,runId:run.id,artifactId:artifact.id,artifactDigest:artifact.digest,headSha:run.head_sha}});imported.push({key,workflow,records:queue.records.length,runId:run.id});
 }
 assert.ok(imported.length,'보관 기간 내 성공한 수집 자료가 없습니다. 먼저 수집 작업을 실행하세요.');return {queues:imported,records:imported.reduce((n,q)=>n+q.records,0),canonicalDataChanged:false};
}
module.exports={sync,pendingFromZip,bounded};
