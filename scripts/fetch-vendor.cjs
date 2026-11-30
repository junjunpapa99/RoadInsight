const fs=require('fs'),path=require('path'),https=require('https'),crypto=require('crypto'),vm=require('vm');
const root=path.resolve(__dirname,'..'),base='https://unpkg.com/leaflet@1.9.4/';
const names=['dist/leaflet.js','dist/leaflet.css','dist/leaflet.js.map','LICENSE',
 'dist/images/layers.png','dist/images/layers-2x.png','dist/images/marker-icon.png','dist/images/marker-icon-2x.png','dist/images/marker-shadow.png'];
const get=url=>new Promise((resolve,reject)=>{https.get(url,res=>{if(res.statusCode!==200){res.resume();reject(Error(url+' HTTP '+res.statusCode));return}const a=[];res.on('data',x=>a.push(x));res.on('end',()=>resolve(Buffer.concat(a)));res.on('error',reject)}).on('error',reject)});
(async()=>{const results=await Promise.allSettled(names.map(async name=>{
 const bytes=await get(base+name);if(!bytes.length)throw Error('빈 파일: '+name);
 if(name.endsWith('.png')&&bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('잘못된 이미지: '+name);
 if(name.endsWith('leaflet.js')){if(!bytes.toString().includes('1.9.4'))throw Error('지도 라이브러리 버전 오류');new vm.Script(bytes.toString())}
 const dest='assets/vendor/leaflet/'+name.replace(/^dist\//,'');fs.mkdirSync(path.dirname(path.join(root,dest)),{recursive:true});fs.writeFileSync(path.join(root,dest),bytes);
 return {path:dest,url:base+name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};
}));const errors=results.filter(r=>r.status==='rejected');if(errors.length){errors.forEach(x=>console.error(x.reason.message));process.exitCode=1;return}
const manifest=results.map(r=>r.value);fs.writeFileSync(path.join(root,'assets/vendor/leaflet/vendor-manifest.json'),JSON.stringify(manifest,null,2));console.log('Leaflet 1.9.4 보관 완료: '+manifest.length+'개 파일');})().catch(e=>{console.error(e);process.exitCode=1});
