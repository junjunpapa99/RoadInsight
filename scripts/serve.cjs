const fs=require('fs'),path=require('path'),http=require('http');
const root=path.resolve(__dirname,'..');const port=Number(process.env.ROADINSIGHT_PORT||0);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.txt':'text/plain; charset=utf-8','.map':'application/json'};
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
 let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400);res.end();return}
 // A project-prefix route also checks GitHub Pages-compatible relative URLs.
 if(name==='/roadinsight')name='/roadinsight/';
 if(name.startsWith('/roadinsight/'))name=name.slice('/roadinsight'.length);
 if(name.endsWith('/'))name+='index.html';
 const file=path.resolve(root,'.'+name);
 const rel=path.relative(root,file);
 if(rel.startsWith('..')||path.isAbsolute(rel)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 if(req.method==='HEAD'){res.end();return}fs.createReadStream(file).pipe(res);
});
server.listen(port,'127.0.0.1',()=>console.log('RoadInsight URL http://127.0.0.1:'+server.address().port+'/roadinsight/'));
