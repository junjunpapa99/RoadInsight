'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const store=require('./store.cjs'),engine=require('./engine.cjs'),{safeJson}=require('../data-model.cjs'),viewer=require('../viewer.cjs');
const eq=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b));
function createServer(root,{build=()=>cp.execFileSync(process.execPath,['scripts/build.cjs'],{cwd:root,stdio:'pipe',timeout:60000})}={}){
 store.recover(root,{build});engine.snapshot(root);
 const access=crypto.randomBytes(32).toString('hex'),session=crypto.randomBytes(32).toString('hex'),csrf=crypto.randomBytes(32).toString('hex');
 let origin,privateApp;
 const read=p=>fs.readFileSync(path.join(root,p));
 const send=(res,status,body,type='application/json; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://*.tile.openstreetmap.org https://*.basemaps.cartocdn.com; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"});res.end(type.startsWith('application/json')?JSON.stringify(body):body);};
 function summary(){
  const {data,dataSha256,ledger}=engine.snapshot(root),decisions=store.decisions(root),active=new Set();
  for(const u of ledger.updates){if(u.kind==='review-apply')active.add(u.id);if(u.kind==='review-rollback')active.delete(u.reverts);}
  const approved=new Set(ledger.updates.filter(u=>active.has(u.id)).map(u=>u.review.sourceRowDigest));
  const decisionByRow=new Map(decisions.map(d=>[engine.digest([d.queueKey,d.rowRef]),d]));
  const queues=store.queues(root).map(({key,queue,provenance})=>({key,generatedAt:queue.generatedAt,baseDataSha256:queue.baseDataSha256,provenance,
   records:queue.records.map(r=>({rowRef:r.rowRef,sourceId:r.sourceId,name:r.name,geoStatus:r.geoProposal?.status||'없음',sampleOnly:r.sampleOnly===true,
    reviewNote:decisionByRow.get(engine.digest([key,r.rowRef]))?.note||null,
    state:approved.has(engine.digest({sourceId:r.sourceId,raw:r.raw}))?'approved':decisionByRow.get(engine.digest([key,r.rowRef]))?.status||'pending'}))}));
  return {dataSha256,dataVersion:data.meta.version,counts:Object.fromEntries(['sections','routes','companies','companyIds','tenderPlans'].map(k=>[k,Array.isArray(data[k])?data[k].length:Object.keys(data[k]).length])),queues,
   routes:data.routes.map(r=>({id:r.id,name:r.name,type:r.type,no:r.no})),companies:data.companies.map(c=>({cid:c.cid,name:c.name})),sections:data.sections.map(s=>({id:s.id,name:s.name,routeId:s.routeId,routeName:s.routeName,type:s.type})),receipts:store.receipts(root).map(r=>({...r,canRollback:ledger.updates.at(-1).id===r.id&&ledger.updates.at(-1).kind==='review-apply'}))};
 }
 function preview(p){return {id:p.id,previewDigest:p.previewDigest,action:p.action,sectionId:p.sectionId,reviewer:p.request.reviewer,reason:p.request.reason,baseDataSha256:p.baseDataSha256,
   changes:p.entry.operations.map(o=>({path:o.path.join('.'),operation:o.operation||'replace',before:o.before??null,after:o.after??null})),counts:Object.fromEntries(['sections','routes','companies','companyIds','tenderPlans'].map(k=>[k,Array.isArray(p.after[k])?p.after[k].length:Object.keys(p.after[k]).length]))};}
 async function body(req){let bytes=0,chunks=[];for await(const chunk of req){bytes+=chunk.length;if(bytes>1024*1024)throw Error('입력 크기가 너무 큽니다.');chunks.push(chunk);}const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));safeJson(v);return v;}
 const publicFiles=new Set(['index.html','css/app.css','js/app.js','data/data.js','assets/logo.svg',...JSON.parse(read('assets/vendor/leaflet/vendor-manifest.json')).map(v=>v.path)]);
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.headers.host!==new URL(origin).host)return send(res,403,{error:'허용되지 않은 접속 주소입니다.'});
   const url=new URL(req.url,origin);
   if(req.method==='GET'&&url.pathname==='/'&&eq(url.searchParams.get('access'),access)){
    res.writeHead(303,{'Location':'/','Set-Cookie':'ri_admin='+session+'; HttpOnly; SameSite=Strict; Path=/','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();return;
   }
   const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('ri_admin='))?.slice(9);
   if(!eq(cookie,session))return send(res,401,{error:'관리자 실행 시 제공된 본인용 접속 링크로 열어 주세요.'});
   if(req.headers['sec-fetch-site']==='cross-site')return send(res,403,{error:'외부 사이트의 요청을 허용하지 않습니다.'});
   if(req.method==='POST'){
    if(req.headers.origin!==origin||!eq(req.headers['x-review-csrf'],csrf)||!/^application\/json(?:;|$)/.test(req.headers['content-type']||''))return send(res,403,{error:'본인 관리 화면에서 다시 시도하세요.'});
    const b=await body(req);
    if(url.pathname==='/api/prepare')return send(res,200,preview(store.prepareDraft(root,b.queueKey,b.rowRef,b.input)));
    if(url.pathname==='/api/apply'){const receipt=store.applyDraft(root,b.id,b.previewDigest,{confirmed:b.confirmed,build});privateApp=null;return send(res,200,receipt);}
    if(url.pathname==='/api/rollback/prepare')return send(res,200,preview(store.rollbackDraft(root,b.id,b.input)));
    if(url.pathname==='/api/decision'){store.decision(root,b.queueKey,b.rowRef,b.status,b.note);return send(res,200,{saved:true});}
    if(url.pathname==='/api/sync'){const result=await require('./sync.cjs').sync(root);return send(res,200,result);}
    return send(res,404,{error:'없는 작업입니다.'});
   }
   if(req.method!=='GET')return send(res,405,{error:'허용되지 않은 요청입니다.'});
   if(url.pathname==='/api/state')return send(res,200,summary());
   if(url.pathname==='/api/record'){const r=store.row(root,url.searchParams.get('queue'),url.searchParams.get('row'));return send(res,200,{...r,suggestions:engine.suggestions(r.record)});}
   if(url.pathname==='/api/section'){const s=engine.snapshot(root).data.sections.find(x=>x.id===url.searchParams.get('id'));return s?send(res,200,s):send(res,404,{error:'없는 사업입니다.'});}
   if(url.pathname==='/')return send(res,200,read('admin/index.html').toString().replace('<!-- CSRF -->','<meta name="review-csrf" content="'+csrf+'">'),'text/html; charset=utf-8');
   if(url.pathname==='/admin.js')return send(res,200,read('admin/app.js'),'text/javascript; charset=utf-8');
   if(url.pathname==='/admin.css')return send(res,200,read('admin/style.css'),'text/css; charset=utf-8');
   if(url.pathname==='/quality/'||url.pathname==='/settings/')return send(res,200,viewer.privateHtml(root),'text/html; charset=utf-8');
   if(url.pathname==='/private-app.js'){privateApp||=viewer.source(root,true);return send(res,200,privateApp,'text/javascript; charset=utf-8');}
   if(url.pathname.startsWith('/viewer/')){
    const file=url.pathname.slice(8)||'index.html';if(!publicFiles.has(file))return send(res,404,{error:'공개하지 않는 경로입니다.'});
    const ext=path.extname(file),type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png'}[ext]||'application/octet-stream';return send(res,200,read(file),type);
   }
   return send(res,404,{error:'없는 화면입니다.'});
  }catch(e){const known=e.code==='ENOENT'?'자료가 없습니다.':e.name==='AssertionError'?String(e.message).split('\n')[0]:/^[가-힣]/.test(e.message)?e.message:'작업을 완료하지 못했습니다. 원문·입력값과 관리 도구 상태를 확인하세요.';send(res,400,{error:known});}
 });
 return {server,listen(port=8787){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{origin='http://127.0.0.1:'+server.address().port;resolve({origin,loginUrl:origin+'/?access='+access});});});}};
}
async function main(){
 const root=path.resolve(__dirname,'../..'),args=process.argv.slice(2);
 if(args[0]==='--check'){if(Number(process.versions.node.split('.')[0])<22)throw Error('Node.js 22 이상이 필요합니다.');const s=engine.snapshot(root);new(require('node:vm').Script)(viewer.source(root,true));console.log(JSON.stringify({ready:true,node:process.versions.node,sections:s.data.sections.length,privateViews:['quality','settings']}));return;}
 if(args[0]==='import'){const file=path.resolve(args[1]||'');const key=store.importQueue(root,JSON.parse(fs.readFileSync(file,'utf8')));console.log('검토 대기 가져오기 완료: '+key);return;}
 if(args[0]==='sync'){console.log(JSON.stringify(await require('./sync.cjs').sync(root)));return;}
 const app=createServer(root),address=await app.listen(Number(process.env.ROADINSIGHT_ADMIN_PORT||8787));
 store.atomic(path.join(store.directory(root),'접속.url'),'[InternetShortcut]\r\nURL='+address.loginUrl+'\r\n');
 console.log('RoadInsight 관리자 실행 중. 이 창을 닫으면 접속이 종료됩니다.\n본인용 임시 접속 링크: '+address.loginUrl+'\n종료: Ctrl+C');
 if(args.includes('--open')){
  if(process.platform==='win32')cp.execFile('powershell.exe',['-NoProfile','-Command',"Start-Process -FilePath '"+address.loginUrl+"'"],{windowsHide:true},()=>{});
 }
}
if(require.main===module)main().catch(e=>{const text=String(e.message).split('\n')[0];console.error(/^(?:[가-힣]|GitHub)/.test(text)?text:'관리 도구를 실행하지 못했습니다. 다른 실행 창, 데이터 검증 또는 GitHub 로그인 상태를 확인하세요.');process.exitCode=1;});
module.exports={createServer};
