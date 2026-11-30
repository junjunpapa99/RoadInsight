  /* ================= 2. 관심 사업(FAV) ================= */
  const FAV_KEY = "roadHistory.interest.v1";
  let FAV = (function(){
    try{
      const a = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      if(!Array.isArray(a)) return [];
      return a.filter(function(x){ return typeof x === "string" && secById.has(x); });
    }catch(e){ return []; }
  })();
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.9L12 3.6Z"></path></svg>';
  const STAR_ON = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.9L12 3.6Z"></path></svg>';
  function favSync(){
    const n = FAV.length;
    ["tabFavN","sbFavN"].forEach(function(id){
      const el = document.getElementById(id);
      if(!el) return;
      el.textContent = String(n);
      el.hidden = n === 0;
    });
    const cnt = document.getElementById("favCnt");
    if(cnt) cnt.textContent = String(n);
  }
  function favSave(){
    let ok = true;
    try{ localStorage.setItem(FAV_KEY, JSON.stringify(FAV)); }
    catch(e){ ok = false; }
    favSync();
    if(!ok && !window.__favWarnShown){
      window.__favWarnShown = true;
      alert("관심 사업을 브라우저에 저장하지 못했습니다(저장 공간 부족 또는 저장 차단). 목록은 이 화면에서만 유지되며, JSON 내보내기로 보관할 수 있습니다.");
    }
    return ok;
  }
  function favHas(id){ return FAV.indexOf(id) >= 0; }
  function favToggle(id){
    if(!secById.has(id)) return false;
    const i = FAV.indexOf(id);
    if(i >= 0) FAV.splice(i,1); else FAV.unshift(id);
    favSave();
    /* 화면 내 모든 별 상태 갱신 */
    document.querySelectorAll('[data-fav="'+id+'"]').forEach(function(el){
      el.classList.toggle("on", favHas(id));
      el.innerHTML = favHas(id) ? STAR_ON : STAR;
      if(el.classList.contains("fav-btn")) el.innerHTML = (favHas(id)?STAR_ON:STAR) + " 관심 " + (favHas(id)?"등록됨":"등록");
    });
    if(CUR_VIEW === "interest") renderInterest();
    return favHas(id);
  }
  function favHeadHTML(id){
    const on = favHas(id);
    return '<button type="button" class="fav-mini'+(on?" on":"")+'" data-fav="'+esc(id)+'" aria-label="관심 사업 등록·해제" aria-pressed="'+(on?"true":"false")+'">'+(on?STAR_ON:STAR)+'</button>';
  }
  function favStarSpan(id){
    const on = favHas(id);
    return '<span class="fav-mini'+(on?" on":"")+'" data-fav="'+esc(id)+'" role="button" tabindex="0" aria-label="관심 사업 등록·해제">'+(on?STAR_ON:STAR)+'</span>';
  }
  function favBtnHTML(id){
    const on = favHas(id);
    return '<button type="button" class="fav-btn'+(on?" on":"")+'" data-fav="'+esc(id)+'">'+(on?STAR_ON:STAR)+' 관심 '+(on?"등록됨":"등록")+'</button>';
  }
  let FAV_GRP = "type";
  function favItemHTML(s){
    const r = routeById.get(s.routeId);
    const plans = (s.tenderPlans || []).length;
    return '<div class="fav-item">'
      + '<button type="button" class="tx" data-sec="'+esc(s.id)+'">'
      + '<b>'+esc(s.name)+'</b>'
      + '<span>'+esc(typeLabel(s.type))+(s.routeNo && s.routeNo!=="예정" ? " "+esc(s.routeNo)+"호선" : "")+' · '+esc(r?r.name:(s.routeName||"노선 미확인"))+' · '+esc(s.status)+'</span>'
      + '<span>'+(nz(s.km)!==null?esc(s.km)+'km · ':"")+esc(s.client||s.agency||"발주기관 미확인")+(plans?' · 발주계획 '+plans+'건':'')+'</span>'
      + '</button>'
      + '<div class="side">'
      + (plans?'<button type="button" data-plans="'+esc(s.id)+'">발주 정보</button>':'')
      + '<button type="button" data-fav="'+esc(s.id)+'">해제</button>'
      + '</div></div>';
  }
  function renderInterest(){
    favSync();
    const tabs = document.getElementById("favTabs");
    if(tabs) tabs.querySelectorAll("button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-fgrp") === FAV_GRP); });
    const body = document.getElementById("favBody");
    if(!body) return;
    const list = FAV.map(function(id){ return secById.get(id); }).filter(Boolean);
    if(!list.length){
      body.innerHTML = '<div class="fav-empty"><div style="font-size:30px;margin-bottom:8px">⭐</div>'
        + '아직 저장한 사업이 없습니다.<br><b>사업 상세</b> 또는 <b>사업 조회 목록</b>의 별 버튼으로 관심 사업을 등록하세요.<br>'
        + '<div style="margin-top:10px"><button type="button" class="xbtn" data-go="query">사업 조회로 이동</button></div></div>';
      return;
    }
    let h = "";
    if(FAV_GRP === "none"){
      h += list.map(favItemHTML).join("");
    } else {
      const groups = new Map();
      list.forEach(function(s){
        const k = FAV_GRP === "type" ? typeLabel(s.type) : (s.status || "미확인");
        if(!groups.has(k)) groups.set(k, []);
        groups.get(k).push(s);
      });
      const keys = Array.from(groups.keys()).sort(FAV_GRP === "type"
        ? function(a,b){ return ["고속도로","일반국도","광역·간선"].indexOf(a) - ["고속도로","일반국도","광역·간선"].indexOf(b); }
        : function(a,b){ return STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b); });
      keys.forEach(function(k){
        h += '<div class="fav-group">'+esc(k)+'<span>'+groups.get(k).length+'건</span></div>';
        h += groups.get(k).map(favItemHTML).join("");
      });
    }
    body.innerHTML = h;
  }
  function favExport(){
    const out = {
      app:"RoadInsight", version:V2.ver,
      dataVersion:(DATA.meta && DATA.meta.dataVersion) || "2.0",
      schemaVersion:(DATA.schema && DATA.schema.version) || "2.2",
      exportedAt:new Date().toISOString(),
      baseDate:ST.baseDate, count:FAV.length,
      ids:FAV.slice(),
      items:FAV.map(function(id){
        const s = secById.get(id);
        return {id:id, name:s.name, type:s.type, status:s.status, routeName:s.routeName, km:s.km};
      }),
      /* v2.2: 내보낸 파일에도 완성된 데이터 규격·확장 구조를 함께 보관(가져오기는 ids만 사용) */
      schema:DATA.schema, ingestion:DATA.ingestion, entityMapping:DATA.entityMapping,
      extension:{
        reviewQueue:DATA.reviewQueue || [],
        changeLogs:DATA.changeLogs || [],
        syncLogs:DATA.syncLogs || []
      },
      versionInfo:DATA.versionInfo || null
    };
    try{
      const blob = new Blob([JSON.stringify(out, null, 2)], {type:"application/json;charset=utf-8"});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "roadinsight_interest_"+ST.baseDate.replace(/-/g,"")+".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 3000);
    }catch(e){
      alert("관심 사업 내보내기에 실패했습니다: "+e.message);
    }
  }
