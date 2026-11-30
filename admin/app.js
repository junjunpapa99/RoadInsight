'use strict';
const $=id=>document.getElementById(id),csrf=document.querySelector('meta[name="review-csrf"]').content;
let state,selected,record,current,packet,undoId,limit=60,participants=[];
const fieldNames={name:'사업명',client:'발주기관',status:'상태',km:'사업연장(km)',loc:'위치',region:'지역',funding:'재원 구분',operator:'운영사',note:'비고'};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function message(text,error=false){$('message').textContent=text;$('message').classList.toggle('error',error);}
async function api(route,body){const response=await fetch(route,{credentials:'same-origin',...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Review-Csrf':csrf},body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Error(data.error||'요청 실패');return data;}
function guard(fn){return async e=>{try{await fn(e);}catch(error){message(error.message,true);$('message').scrollIntoView({block:'center'});}};}
function option(select,value,text){const o=el('option',text);o.value=value;select.append(o);}
function invalidate(){packet=null;$('preview').hidden=true;$('finalConfirm').checked=false;$('apply').disabled=true;}
function valueText(v){return v===null||v===undefined?'미확인':typeof v==='object'?JSON.stringify(v,null,2):String(v);}
async function refresh(){
 state=await api('/api/state');$('counts').textContent='데이터 v'+state.dataVersion+' · 사업 '+state.counts.sections+' · 노선 '+state.counts.routes+' · 업체 '+state.counts.companies+' · 발주계획 '+state.counts.tenderPlans;
 const old=$('queue').value;$('queue').replaceChildren();state.queues.forEach(q=>option($('queue'),q.key,(q.generatedAt||'수집일 미확인')+' · '+q.records.length+'행'+(q.records.some(r=>r.sampleOnly)?' · 표본 시험':'')));if(state.queues.some(q=>q.key===old))$('queue').value=old;
 $('routeId').replaceChildren();state.routes.forEach(r=>option($('routeId'),r.id,r.type+' · '+r.name+' ('+r.id+')'));
 $('companyId').replaceChildren();state.companies.forEach(c=>option($('companyId'),c.cid,c.name+' ('+c.cid+')'));
 renderRows();renderReceipts();
}
function renderRows(){
 if(!state)return;
 const q=state.queues.find(q=>q.key===$('queue').value),term=$('search').value.trim().toLowerCase(),filter=$('status').value;
 const rows=(q?.records||[]).filter(r=>(filter==='all'||r.state===filter)&&(!term||[r.name,r.sourceId].join(' ').toLowerCase().includes(term)));
 $('rows').replaceChildren();for(const r of rows.slice(0,limit)){
  const labels={pending:'검토 대기',approved:'승인·반영 완료','accepted-existing':'승인(기존값 유지)',duplicate:'중복 원문',deferred:'보류',rejected:'제외'};
  const b=el('button',r.name||'사업명 미확인','row'+(selected?.rowRef===r.rowRef?' selected':''));b.type='button';b.append(el('small',(labels[r.state]||r.state)+' · '+r.sourceId+' · '+r.geoStatus+(r.sampleOnly?' · 전체 수집 아님':'')));if(r.reviewNote)b.append(el('small',r.reviewNote));b.addEventListener('click',guard(()=>selectRecord(q.key,r.rowRef)));$('rows').append(b);
 }
 if(!rows.length)$('rows').append(el('p',q?'해당 상태의 자료가 없습니다.':'GitHub 수집 자료 가져오기를 실행하세요.'));
 $('more').hidden=rows.length<=limit;
}
function sectionOptions(){
 const term=$('sectionSearch').value.trim().toLowerCase(),old=$('sectionId').value;$('sectionId').replaceChildren();option($('sectionId'),'','사업·공구를 직접 선택하세요');
 const ids=new Set(record?.candidateSectionIds||[]);state.sections.filter(s=>!term||[s.id,s.name,s.routeName].join(' ').toLowerCase().includes(term)).sort((a,b)=>Number(ids.has(b.id))-Number(ids.has(a.id))).forEach(s=>option($('sectionId'),s.id,(ids.has(s.id)?'이름 일치 후보 · ':'')+s.name+' · '+s.routeName+' ('+s.id+')'));
 if([...$('sectionId').options].some(o=>o.value===old))$('sectionId').value=old;
}
function renderFields(){
 $('fields').replaceChildren();const suggestion=selected?.suggestions||{};
 for(const [key,name]of Object.entries(fieldNames)){
  const box=el('div'),label=el('label'),use=el('input');use.type='checkbox';use.id='use-'+key;label.className='check';label.append(use,document.createTextNode(name));
  const input=el(key==='status'?'select':'input');input.id='field-'+key;
  if(key==='status'){option(input,'','상태 선택');['검토중','발주예정','설계중','시공중','준공','미확인'].forEach(s=>option(input,s,s));}
  else {input.type=key==='km'?'number':'text';if(key==='km'){input.step='any';input.min='0';}}
  const v=current?current[key]:suggestion[key];input.value=v??'';
  if(!current&&['name','client','status'].includes(key))use.checked=true;
  box.append(label,input);$('fields').append(box);
 }
}
async function loadCurrent(){invalidate();current=$('sectionId').value?await api('/api/section?id='+encodeURIComponent($('sectionId').value)):null;$('current').textContent=current?JSON.stringify(current,null,2):'사업을 선택하세요.';$('mappingConfirmed').checked=false;renderFields();}
function renderGeo(g){
 const host=$('geo');host.replaceChildren();host.append(el('p','상태: '+(g?.status||'후보 없음')));
 if(!g)return;
 host.append(el('p',g.qualityNote||'미확인·중의적 후보는 자동 확정하지 않습니다.'));
 for(const end of ['start','end']){const p=g.coords?.[end];if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)){const a=el('a',(end==='start'?'시점':'종점')+' 후보 '+p.join(', ')+' — OSM에서 보기');a.href='https://www.openstreetmap.org/?mlat='+p[0]+'&mlon='+p[1]+'#map=15/'+p[0]+'/'+p[1];a.target='_blank';a.rel='noopener noreferrer';host.append(a,el('br'));}}
 if(g.path?.length>1&&g.path.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))){
  const xs=g.path.map(p=>p[1]),ys=g.path.map(p=>p[0]),minX=Math.min(...xs),minY=Math.min(...ys),dx=Math.max(...xs)-minX||.001,dy=Math.max(...ys)-minY||.001;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 600 240');svg.setAttribute('role','img');svg.setAttribute('aria-label','현재 도로망 기반 개략 점선 경로');const line=document.createElementNS(svg.namespaceURI,'polyline');line.setAttribute('points',g.path.map(p=>[20+(p[1]-minX)/dx*560,220-(p[0]-minY)/dy*200].join(',')).join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#245fe9');line.setAttribute('stroke-width','3');line.setAttribute('stroke-dasharray','7 5');svg.append(line);host.append(svg,el('p','방향·형태 확인용 개략 점선입니다. 배경 지도와 실제 설계 선형이 아닙니다.'));
 }
 const d=el('details'),s=el('summary','위치 후보 근거'),pre=el('pre',JSON.stringify(g,null,2));d.append(s,pre);host.append(d);
}
async function selectRecord(queueKey,rowRef){
 invalidate();selected={queueKey,rowRef,...await api('/api/record?queue='+queueKey+'&row='+encodeURIComponent(rowRef))};record=selected.record;current=null;participants=[];renderParticipants();$('form').reset();$('editor').hidden=false;$('recordTitle').textContent=record.name||'사업명 미확인';$('recordMeta').textContent=record.sourceId+' · '+rowRef+(record.sampleOnly?' · 조달청 표본 자료(전체 목록 아님)':'');$('raw').textContent=JSON.stringify({metrics:record.metrics,raw:record.raw,notes:record.notes},null,2);
 $('action').value=record.candidateSectionIds?.length?'update':'register';$('sectionSearch').value='';sectionOptions();$('sectionId').value='';toggleAction();renderFields();renderGeo(record.geoProposal);
 const cost=$('costField');cost.replaceChildren();option(cost,'','반영하지 않음');Object.keys(record.raw||{}).forEach(field=>option(cost,field,field+(record.metrics?.[field]?' · '+record.metrics[field].unit:'')));
 $('acceptGeo').disabled=!['ready-for-review','coordinates-only'].includes(record.geoProposal?.status);renderRows();$('editor').scrollIntoView({block:'start'});
}
function toggleAction(){invalidate();const update=$('action').value==='update';$('updateFields').hidden=!update;$('registerFields').hidden=update;if(!update){current=null;renderFields();}}
function reviewInput(){
 return {reviewer:$('reviewer').value,reason:$('reason').value,sourceUrl:$('sourceUrl').value,sourceChecked:$('sourceChecked').checked,scopeConfirmed:$('scopeConfirmed').checked,rebaseConfirmed:$('rebaseConfirmed').checked};
}
function participant(){return {name:$('companyName').value,cid:$('companyId').value,isNew:$('companyNew').checked,role:$('companyRole').value,contractNo:$('contractNo').value||null};}
function renderParticipants(){const host=$('participants');host.replaceChildren();participants.forEach((p,i)=>{const item=el('p',p.role+' · '+p.name+' '),remove=el('button','제외');remove.type='button';remove.onclick=()=>{participants.splice(i,1);invalidate();renderParticipants();};item.append(remove);host.append(item);});}
function input(){
 const fields={};Object.keys(fieldNames).forEach(key=>{if($('use-'+key).checked){const raw=$('field-'+key).value;fields[key]=raw===''?null:key==='km'?Number(raw):raw;}});
 const result={...reviewInput(),action:$('action').value,sectionId:$('sectionId').value,routeId:$('routeId').value,fields,mappingConfirmed:$('mappingConfirmed').checked,replaceConfirmed:$('replaceConfirmed').checked,acceptGeo:$('acceptGeo').checked,geometryReviewed:$('geometryReviewed').checked,participants:[...participants]};
 if($('newRouteOn').checked&&result.action==='register')result.newRoute={type:$('routeType').value,name:$('routeName').value,no:$('routeNo').value||null};
 if($('costField').value)result.cost={field:$('costField').value,kind:$('costKind').value,unit:$('costUnit').value,unitConfirmed:$('unitConfirmed').checked,zeroConfirmed:$('zeroConfirmed').checked};
 if($('participantOn').checked)result.participants.push(participant());
 if($('planOn').checked)result.plan={field:$('planField').value,stage:$('planStage').value,dateText:$('planDate').value||null,planNo:$('planNo').value||null,tentative:$('planTentative').checked};return result;
}
function showPreview(p){
 packet=p;$('preview').hidden=false;$('diff').replaceChildren(el('p',(p.action==='rollback'?'되돌리기':p.action==='register'?'신규 등록':'기존 갱신')+' · 검토자 '+p.reviewer+' · '+p.reason),el('p','반영 후 건수: '+JSON.stringify(p.counts)));
 for(const change of p.changes){const box=el('details',undefined,'diff'),title=el('summary',change.path+' · '+change.operation),grid=el('div',undefined,'diff-grid');if(change.path.startsWith('sections.'))box.open=true;for(const k of ['before','after']){const b=el('div');b.append(el('strong',k==='before'?'변경 전':'변경 후'),el('pre',valueText(change[k])));grid.append(b);}box.append(title,grid);$('diff').append(box);}
 $('finalConfirm').checked=false;$('apply').disabled=true;$('preview').scrollIntoView({block:'start'});
}
function renderReceipts(){
 $('receipts').replaceChildren();for(const receipt of state.receipts){const box=el('div',receipt.appliedAt+' · '+receipt.reviewer+' · '+receipt.action+' · '+receipt.sectionId,'receipt');
  if(receipt.canRollback){const b=el('button','직전 반영 되돌리기 검토');b.addEventListener('click',()=>{invalidate();undoId=receipt.id;$('rollbackForm').reset();$('rollbackForm').hidden=false;$('rollbackTarget').textContent=receipt.sectionId+' · '+receipt.appliedAt;$('rollbackForm').scrollIntoView({block:'start'});});box.append(el('br'),b);}$('receipts').append(box);
 }if(!state.receipts.length)$('receipts').append(el('p','아직 관리 도구로 승인·반영한 자료가 없습니다.'));
}
$('queue').addEventListener('change',()=>{limit=60;invalidate();$('editor').hidden=true;renderRows();});for(const id of ['search','status'])$(id).addEventListener('input',()=>{limit=60;renderRows();});$('more').onclick=()=>{limit+=60;renderRows();};
$('sectionSearch').oninput=sectionOptions;$('sectionId').onchange=guard(loadCurrent);$('action').onchange=toggleAction;$('newRouteOn').onchange=()=>{$('newRouteFields').hidden=!$('newRouteOn').checked;};
$('companyId').onchange=()=>{$('companyName').value=state.companies.find(c=>c.cid===$('companyId').value)?.name||'';};
$('addParticipant').onclick=()=>{if(!$('companyName').value.trim()){message('원문 업체명을 확인하세요.',true);return;}participants.push(participant());$('participantOn').checked=false;$('companyName').value='';$('contractNo').value='';$('companyNew').checked=false;invalidate();renderParticipants();};
$('costField').onchange=()=>{const m=record?.metrics?.[$('costField').value];if(m&&['원','백만원','억원'].includes(m.unit))$('costUnit').value=m.unit;};
$('form').addEventListener('input',invalidate);$('form').addEventListener('change',invalidate);
$('rollbackForm').addEventListener('input',invalidate);$('rollbackForm').addEventListener('change',invalidate);
$('undoCancel').onclick=()=>{$('rollbackForm').hidden=true;invalidate();};
$('rollbackForm').addEventListener('submit',guard(async e=>{e.preventDefault();const checked=$('undoChecked').checked;showPreview(await api('/api/rollback/prepare',{id:undoId,input:{reviewer:$('undoReviewer').value,reason:$('undoReason').value,sourceUrl:$('undoSource').value,sourceChecked:checked,scopeConfirmed:checked}}));}));
$('form').addEventListener('submit',guard(async e=>{e.preventDefault();showPreview(await api('/api/prepare',{queueKey:selected.queueKey,rowRef:selected.rowRef,input:input()}));message('변경안이 준비되었습니다. 최종 확인 후 승인하세요.');}));
$('finalConfirm').onchange=()=>{$('apply').disabled=!$('finalConfirm').checked;};$('cancel').onclick=invalidate;
$('apply').addEventListener('click',guard(async()=>{if(!packet||!$('finalConfirm').checked)return;$('apply').disabled=true;const r=await api('/api/apply',{id:packet.id,previewDigest:packet.previewDigest,confirmed:true});invalidate();await refresh();$('editor').hidden=true;$('rollbackForm').hidden=true;message('반영 완료: '+r.sectionId+' · 승인 이력과 백업을 저장했습니다. 공개 게시 전 검증·배포가 필요합니다.');}));
for(const [id,status]of [['defer','deferred'],['reject','rejected']])$(id).addEventListener('click',guard(async()=>{const note=$('reason').value.trim();if(!note)throw Error('보류·제외 사유를 입력하세요.');await api('/api/decision',{queueKey:selected.queueKey,rowRef:selected.rowRef,status,note});invalidate();await refresh();$('editor').hidden=true;message('검토 상태를 저장했습니다. 원문과 원본 데이터는 유지됩니다.');}));
$('sync').addEventListener('click',guard(async()=>{$('sync').disabled=true;message('최근 성공한 GitHub 수집 결과를 확인하고 있습니다.');try{const r=await api('/api/sync',{});await refresh();message('수집 자료 가져오기 완료: '+r.records+'행. 아직 사업 데이터에는 반영하지 않았습니다.');}finally{$('sync').disabled=false;}}));
guard(refresh)();
