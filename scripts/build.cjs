const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const write=(p,x)=>{fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),x)};
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const ref=JSON.parse(read('baseline/reference.json'));
const vendorManifest=JSON.parse(read('assets/vendor/leaflet/vendor-manifest.json'));
for(const item of vendorManifest){
 if(!item.path.startsWith('assets/vendor/leaflet/')||item.path.includes('..'))throw Error('지도 라이브러리 경로 오류');
 if(sha(fs.readFileSync(path.join(root,item.path)))!==item.sha256)throw Error('지도 라이브러리 무결성 오류: '+item.path);
}
const raw=read('data/data.json'),data=JSON.parse(raw);
const keys=['sections','routes','companies','companyIds','tenderPlans'];
const approval=require('./approved-data.cjs').verifyApprovedData(root,data);
const modules=JSON.parse(read('src/modules.json'));
if(!modules.length||new Set(modules).size!==modules.length)throw Error('모듈 목록 오류');
const moduleText=modules.map(p=>{
 if(!/^src\/js\/[a-z0-9-]+\.js$/.test(p))throw Error('허용되지 않은 모듈 경로: '+p);
 const s=read(p);new vm.Script(s,{filename:p});return s;
});
const app=ref.appPrefix+moduleText.join('')+ref.appSuffix;
const dataJs=ref.dataPrefix+raw+ref.dataSuffix;
new vm.Script(app,{filename:'js/app.js'});new vm.Script(dataJs,{filename:'data/data.js'});
const css=read('css/app.css'),template=read('src/index.template.html');
const render=(styles,dataTag,appTag)=>{
 let result=template;
 for(const [token,value]of [['<!-- ROADINSIGHT_STYLES -->',styles],['<!-- ROADINSIGHT_DATA -->',dataTag],['<!-- ROADINSIGHT_APP -->',appTag]]){
  if(result.split(token).length!==2)throw Error('템플릿 위치가 고유하지 않습니다: '+token);
  result=result.replace(token,()=>value);
 }
 return result;
};
let index=render('<link rel="stylesheet" href="css/app.css">','<script src="data/data.js"></script>','<script src="js/app.js"></script>');
index=index.replace('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','assets/vendor/leaflet/leaflet.css')
 .replace('<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>','<script src="assets/vendor/leaflet/leaflet.js"></script>')
 .replace(ref.iconDataUrl,'assets/logo.svg');
const standalone=render('<style>'+css+'</style>','<script>'+dataJs+'</script>','<script>'+app+'</script>');
write('data/data.js',dataJs);write('js/app.js',app);write('index.html',index);write('standalone/road_history_viewer.html',standalone);
const manifest={formatVersion:1,programVersion:data.meta.programVersion,dataVersion:data.meta.version,sourceSha256:ref.sourceSha256,
 counts:Object.fromEntries(keys.map(k=>[k,Array.isArray(data[k])?data[k].length:Object.keys(data[k]).length])),
 dataJsonSha256:sha(raw),dataScriptSha256:sha(dataJs),appSha256:sha(app),cssSha256:sha(css),
 initialDataScriptUnchanged:sha(dataJs)===ref.dataScriptSha256,initialAppUnchanged:sha(app)===ref.appSha256,
 initialStylesUnchanged:sha(css)===ref.cssSha256,standaloneMatchesOriginal:sha(standalone)===ref.sourceSha256,
 approvedDataUpdates:approval.approvedUpdates,
 modules:modules.map((p,i)=>({path:p,sha256:sha(moduleText[i])})),
 assets:['assets/logo.svg',...vendorManifest.map(x=>x.path)]};
write('build-manifest.json',JSON.stringify(manifest,null,2));
console.log(JSON.stringify({built:true,modules:modules.length,indexBytes:Buffer.byteLength(index),counts:manifest.counts,
 dataUnchanged:manifest.initialDataScriptUnchanged,appUnchanged:manifest.initialAppUnchanged,cssUnchanged:manifest.initialStylesUnchanged,standaloneMatchesOriginal:manifest.standaloneMatchesOriginal}));
