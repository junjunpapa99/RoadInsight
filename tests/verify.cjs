const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p));const text=p=>read(p).toString('utf8');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');const checks=[];
function check(name,test){assert(test,name);checks.push({name,pass:true})}
const manifest=JSON.parse(text('build-manifest.json')),ref=JSON.parse(text('baseline/reference.json'));
const data=JSON.parse(text('data/data.json'));
const approval=require('../scripts/approved-data.cjs').verifyApprovedData(root,data);
check('all data changes explicitly approved',true);
check('original baseline hash',sha(read('baseline/road_history_viewer.before_split.html'))===ref.sourceSha256);
check('standalone contains current data and app',text('standalone/road_history_viewer.html').includes('<script>'+text('data/data.js')+'</script>')&&text('standalone/road_history_viewer.html').includes('<script>'+text('js/app.js')+'</script>'));
check('data loader safely wraps current JSON',text('data/data.js')===require('../scripts/viewer.cjs').loader(root));
check('application hash matches build',sha(read('js/app.js'))===manifest.appSha256);
check('stylesheet byte-for-byte identical',sha(read('css/app.css'))===ref.cssSha256);
const context=vm.createContext({});vm.runInContext(text('data/data.js')+';globalThis.d=DATA',context);
check('JSON and runtime dataset equal',JSON.stringify(context.d)===JSON.stringify(data));
for(const k of ['sections','routes','companies','companyIds','tenderPlans']){
 check(k+' original count preserved',(Array.isArray(data[k])?data[k].length:Object.keys(data[k]).length)>=ref.counts[k]);
 check(k+' values match approved changes',sha(JSON.stringify(data[k]))===sha(JSON.stringify(approval.expected[k])));
 if(Array.isArray(data[k])){const field=k==='companies'?'cid':'id';check(k+' unique IDs',new Set(data[k].map(x=>x[field])).size===data[k].length)}
}
check('route references',data.sections.every(s=>data.routes.some(r=>r.id===s.routeId)));
check('company mapping references',Object.values(data.companyIds).every(id=>data.companies.some(c=>c.cid===id)));
const mods=JSON.parse(text('src/modules.json'));check('31 public source parts',mods.length===31);
check('application matches ordered source modules',text('js/app.js')===require('../scripts/viewer.cjs').source(root));
for(const m of mods)new vm.Script(text(m),{filename:m});new vm.Script(text('js/app.js'));new vm.Script(text('data/data.js'));
check('source and bundle syntax',true);
const vendor=JSON.parse(text('assets/vendor/leaflet/vendor-manifest.json'));
for(const item of vendor)check('vendor integrity '+item.path,sha(read(item.path))===item.sha256);
const index=text('index.html');
check('no unresolved template markers',!index.includes('<!-- ROADINSIGHT_'));
check('external CSS/data/app',!/<style\b/i.test(index)&&!/<script\b[^>]*>\s*const DATA\b/.test(index)&&index.includes('src="data/data.js"')&&index.includes('src="js/app.js"'));
check('local vendor loader',index.includes('src="assets/vendor/leaflet/leaflet.js"')&&!index.includes('https://unpkg.com/leaflet'));
for(const m of index.matchAll(/(?:src|href)="([^"]+)"/g)){
 const url=m[1];if(/^(?:https?:|data:|mailto:|#)/.test(url))continue;
 check('relative asset exists '+url,fs.existsSync(path.join(root,url)));
}
const original=text('baseline/road_history_viewer.before_split.html');
const origViews=[...original.matchAll(/<main\b[^>]*\bid="(view-[^"]+)"/g)].map(x=>x[1]);const views=[...index.matchAll(/<main\b[^>]*\bid="(view-[^"]+)"/g)].map(x=>x[1]);
check('11 public views preserved; admin views excluded',views.length===11&&JSON.stringify(views)===JSON.stringify(origViews.filter(x=>!['view-quality','view-settings'].includes(x))));
check('Yushin example preserved',index.includes('업체명 검색 (예: 현대건설, 유신)'));
check('admin views and API storage absent from public HTML',!['sKey','sUrl','sStatus','sClear','sDl','dlStatus','sStats','qlBody'].some(id=>index.includes('id="'+id+'"'))&&!/data-(?:go|svc)="(?:quality|settings)"/.test(index));
check('quality and settings implementation absent from public bundle',!['function qStats(','function qualityXlsx(','function paintSettings(','quality:function('].some(x=>text('js/app.js').includes(x)));
const report={pass:true,checks,counts:manifest.counts,modules:mods.length,indexBytes:read('index.html').length};
fs.writeFileSync(path.join(root,'tests','static-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({pass:true,checks:checks.length,counts:manifest.counts,modules:mods.length,indexBytes:report.indexBytes}));
