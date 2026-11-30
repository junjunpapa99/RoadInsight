'use strict';
const fs=require('node:fs');
async function main(){
 const repository=process.env.GITHUB_REPOSITORY,token=process.env.GITHUB_TOKEN,output=process.env.GITHUB_OUTPUT;
 if(!repository||!token||!output||!/^[\w.-]+\/[\w.-]+$/.test(repository))throw Error();
 const prefix='https://api.github.com/repos/'+repository+'/actions/artifacts?per_page=100&page=';
 const candidates=[];
 for(let page=1;page<=3;page++){
  const r=await fetch(prefix+page,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2026-03-10'}});
  if(!r.ok)throw Error();const json=await r.json();
  for(const a of json.artifacts||[])if(!a.expired&&/^geo-state-\d+-\d+$/.test(a.name)&&a.workflow_run?.head_branch==='main')candidates.push(a);
  if(candidates.length||(json.artifacts||[]).length<100)break;
 }
 const selected=candidates.sort((a,b)=>b.created_at.localeCompare(a.created_at))[0];
 fs.appendFileSync(output,'found='+Boolean(selected)+'\n');
 if(selected)fs.appendFileSync(output,'run_id='+Number(selected.workflow_run.id)+'\nartifact_name='+selected.name+'\n');
 console.log(selected?'Previous geocoding state artifact found.':'No recoverable geocoding state artifact; initialization or manual recovery required.');
}
main().catch(()=>{console.log('Geocoding state lookup unavailable; no credentials or URLs logged.');process.exitCode=1;});
