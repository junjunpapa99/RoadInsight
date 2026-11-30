'use strict';
const {sha}=require('./security.cjs');
const ATTRIBUTION={text:'© OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright'};
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=33&&p[0]<=39.5&&p[1]>=124&&p[1]<=132.5;
const normalized=x=>String(x||'').normalize('NFKC').replace(/[\s,()·.-]/g,'').toLowerCase();
function km(a,b){
 const rad=x=>x*Math.PI/180,dlat=rad(b[0]-a[0]),dlon=rad(b[1]-a[1]);
 const h=Math.sin(dlat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dlon/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(Math.max(0,1-h)));
}
function baseUrl(value){
 const u=new URL(value);
 if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||/^(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[|0\.)/i.test(u.hostname))throw Error('GEO_ENDPOINT_INVALID');
 return u.href.replace(/\/$/,'');
}
async function jsonRequest(url,{fetcher,headers}){
 const response=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('GEO_PROVIDER_UNAVAILABLE');
 const chunks=[];let bytes=0;
 for await(const chunk of response.body){bytes+=chunk.length;if(bytes>5*1024*1024)throw Error('GEO_RESPONSE_TOO_LARGE');chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw Error('GEO_RESPONSE_INVALID');}
}
function geocodeResult(json,query){
 if(!Array.isArray(json))throw Error('GEO_RESPONSE_INVALID');
 const terms=String(query).split(/[\s,]+/).map(normalized).filter(x=>x.length>1&&!['대한민국','한국'].includes(x));
 const candidates=json.slice(0,3).map(x=>{
  const point=[Number(x.lat),Number(x.lon)],label=String(x.display_name||'').slice(0,800),address=x.address||{};
  const matches=normalized(label+' '+Object.values(address).filter(y=>typeof y==='string').join(' '));
  const type=String(x.addresstype||x.type||'unknown');
  return {coords:point,label,resultType:type,osmType:x.osm_type??null,osmId:x.osm_id??null,
   matchAssessment:validPoint(point)&&String(address.country_code).toLowerCase()==='kr'&&terms.every(t=>matches.includes(t))&&!['country','state','postcode'].includes(type)?'query-terms-match':'unconfirmed',
   precision:['city','county','municipality','town','village','suburb','district','administrative'].includes(type)?'place-centroid-approximate':'mapped-place-approximate'};
 }).filter(x=>validPoint(x.coords));
 const matching=candidates.filter(x=>x.matchAssessment==='query-terms-match');
 const clusters=[];for(const c of matching)if(!clusters.some(x=>km(x.coords,c.coords)<0.25))clusters.push(c);
 return {status:clusters.length===1?'candidate':clusters.length>1?'ambiguous':'not-found',selected:clusters.length===1?clusters[0]:null,candidates,attribution:ATTRIBUTION};
}
function routeResult(json,start,end){
 if(['NoRoute','NoSegment'].includes(json?.code))return {status:'not-found',path:null};
 if(json?.code!=='Ok'||!Array.isArray(json.routes)||!json.routes.length)throw Error('GEO_RESPONSE_INVALID');
 const r=json.routes[0],coords=r.geometry?.coordinates;
 if(r.geometry?.type!=='LineString'||!Array.isArray(coords)||coords.length<2||coords.length>30000||!Number.isFinite(r.distance)||r.distance<=0)throw Error('GEO_RESPONSE_INVALID');
 const path=coords.map(p=>Array.isArray(p)&&p.length===2?[p[1],p[0]]:null);
 if(!path.every(validPoint))throw Error('GEO_RESPONSE_INVALID');
 if(km(start,path[0])>2||km(end,path.at(-1))>2)return {status:'snapping-too-far',path:null};
 let length=0;for(let i=1;i<path.length;i++)length+=km(path[i-1],path[i]);
 if(length<km(start,end)*0.75||Math.abs(length-r.distance/1000)>Math.max(0.5,r.distance/1000*0.25))return {status:'geometry-distance-mismatch',path:null};
 const stride=Math.max(1,Math.ceil((path.length-1)/499)),simple=path.filter((_,i)=>i%stride===0);
 if(simple.at(-1)!==path.at(-1))simple.push(path.at(-1));
 return {status:'candidate',path:simple,pathKm:r.distance/1000,pathKind:'road',pathStyle:'dashed',actualAlignment:false,
  geometryKind:'current-road-network',originalPointCount:path.length,geometrySha256:sha(JSON.stringify(coords)),attribution:ATTRIBUTION};
}
function createOsmClient({state,fetcher=fetch,now=()=>Date.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),maxRequests=30,
 nominatimUrl='https://nominatim.openstreetmap.org',osrmUrl='https://router.project-osrm.org'}={}){
 const nbase=baseUrl(nominatimUrl),rbase=baseUrl(osrmUrl);let requests=0,failures=0;
 state.cache ||= {};state.lastRequestAt ||= {};
 const headers={Accept:'application/json','User-Agent':'RoadInsight/2.2 (+https://github.com/junjunpapa99/RoadInsight)'};
 async function get(kind,query,url,parse,ttl){
  const key=sha(JSON.stringify([kind,url.origin+url.pathname,query]));const cached=state.cache[key];
  if(cached&&now()-Date.parse(cached.savedAt)<ttl&&cached.value)return {...structuredClone(cached.value),cached:true,queriedAt:cached.savedAt};
  if(requests>=maxRequests)throw Error('GEO_REQUEST_BUDGET');
  if(failures>=3)throw Error('GEO_PROVIDER_CIRCUIT_OPEN');
  const interval=kind==='nominatim'?16000:1100;
  const delay=Math.max(0,interval-(now()-Number(state.lastRequestAt[kind]||0)));
  if(delay)await sleep(delay);
  state.lastRequestAt[kind]=now();requests++;
  try{
   const value=parse(await jsonRequest(url,{fetcher,headers})),at=new Date(now()).toISOString();
   state.cache[key]={savedAt:at,value};return {...structuredClone(value),cached:false,queriedAt:at};
  }catch(e){failures++;throw e;}
 }
 return {
  geocode:async query=>{
   const url=new URL(nbase+'/search');for(const [k,v]of Object.entries({q:query,format:'jsonv2',countrycodes:'kr',addressdetails:'1',limit:'3','accept-language':'ko'}))url.searchParams.set(k,v);
   return get('nominatim',query,url,json=>geocodeResult(json,query),30*86400000);
  },
  route:async(start,end)=>{
   if(!validPoint(start)||!validPoint(end))throw Error('GEO_COORDINATES_INVALID');
   const url=new URL(rbase+'/route/v1/driving/'+start[1]+','+start[0]+';'+end[1]+','+end[0]);
   for(const [k,v]of Object.entries({geometries:'geojson',overview:'full',steps:'false',alternatives:'false',generate_hints:'false',radiuses:'2000;2000'}))url.searchParams.set(k,v);
   return get('osrm',[start,end],url,json=>routeResult(json,start,end),7*86400000);
  },
  stats:()=>({requests,failures}),providers:{geocoding:nbase,routing:rbase}
 };
}
module.exports={validPoint,km,geocodeResult,routeResult,createOsmClient,ATTRIBUTION};
