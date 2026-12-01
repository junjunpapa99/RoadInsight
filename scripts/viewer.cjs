'use strict';
const fs=require('node:fs'),path=require('node:path');
function source(root,privateMode=false){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),ref=JSON.parse(read('baseline/reference.json')),modules=JSON.parse(read('src/modules.json'));
 const parts=modules.map(file=>{
  if(!/^src\/js\/[a-z0-9-]+\.js$/.test(file))throw Error('모듈 경로 오류');
  const text=read(file);
  if(!privateMode&&file==='src/js/21-history.js'){
    // Data corrections are retained in the canonical audit and administrator view.
    // The public project page does not present them as real-world project changes.
    return 'function changeHistoryBox(s){ return ""; }\n';
  }
  if(privateMode&&file==='src/js/32-start.js')return ['admin/settings.js','admin/quality.js','admin/quality-export.js','admin/init.js'].map(read).join('')+text+read('admin/after-start.js');
  return text;
 });
 return ref.appPrefix+parts.join('')+ref.appSuffix;
}
function loader(root){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),ref=JSON.parse(read('baseline/reference.json'));
 // Data remains byte-identical on disk. Escape inline HTML delimiters only in the loader.
 return ref.dataPrefix+read('data/data.json').replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+ref.dataSuffix;
}
function privateHtml(root){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'),ref=JSON.parse(read('baseline/reference.json'));
 let html=read('src/index.template.html').replace('<!-- ROADINSIGHT_STYLES -->','<link rel="stylesheet" href="/viewer/css/app.css">')
 .replace('<!-- ROADINSIGHT_DATA -->','<script src="/viewer/data/data.js"></script>').replace('<!-- ROADINSIGHT_APP -->','<script src="/private-app.js"></script>')
 .replace('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','/viewer/assets/vendor/leaflet/leaflet.css')
 .replace('<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>','<script src="/viewer/assets/vendor/leaflet/leaflet.js"></script>')
 .replaceAll(ref.iconDataUrl,'/viewer/assets/logo.svg');
 html=html.replace('<!-- ============ 도로 관련 정보자료실',read('admin/views.html')+'\n<!-- ============ 도로 관련 정보자료실');
 html=html.replace('</nav>','<button data-go="quality">데이터 품질관리</button><button data-go="settings">환경 설정</button><a href="/">자료 검토·승인으로</a></nav>');
 return html;
}
module.exports={source,loader,privateHtml};
