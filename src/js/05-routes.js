  /* ---------- 노선 탭 ---------- */
  const rf = { type:"전체", status:"전체", region:"전체", sub:"전체" };
  function rSubMatch(s){
    if(rf.sub==="전체") return true;
    if(s.type==="국도") return s.cheong===rf.sub;
    if(s.type==="고속도로") return s.funding===rf.sub;
    if(s.type==="광역도로") return s.agencyShort===rf.sub;
    return false;
  }
  function regionMatch(s, r){
    if(r==="전체") return true;
    if(s.region===r) return true;
    const R = s.regions;
    return !!(R && R.search && R.search.indexOf(r)>=0);
  }
  function regions(){
    const sido = new Map();
    SEC.forEach(function(s){
      const R = s.regions || {sido:[], sigungu:[]};
      (R.sido||[]).forEach(function(d){
        if(!sido.has(d)) sido.set(d, new Set());
      });
      (R.sigungu||[]).forEach(function(g){
        const d = g.sido || "기타";
        if(!sido.has(d)) sido.set(d, new Set());
        sido.get(d).add(g.name);
      });
    });
    return Array.from(sido.entries())
      .sort(function(a,b){ return a[0].localeCompare(b[0], "ko"); })
      .map(function(e){ return {sido:e[0], items:Array.from(e[1]).sort(function(a,b){ return a.localeCompare(b, "ko"); })}; });
  }
  function renderRoutes(){
    $$("#rSeg button").forEach(b => b.classList.toggle("on", b.dataset.type===rf.type));
    $$("#rFilters button").forEach(b => b.classList.toggle("on", b.dataset.st===rf.status));
    const base = SEC.filter(function(s){ return rf.type==="전체" || s.type===rf.type; });
    const wrap = $("#rSubWrap");
    if(rf.type!=="전체"){
      wrap.style.display = "block";
      $("#rSubLbl").textContent = rf.type==="국도" ? "지방국토관리청별" : rf.type==="광역도로" ? "발주기관별" : "재정 / 민자";
      const st = function(s){ return rf.status==="전체" || s.status===rf.status; };
      const items = subItemsFor(base, st, rf.type);
      if(!items.some(function(it){ return it[0]===rf.sub; })) rf.sub = "전체";
      $("#rSub").innerHTML = subChipsHTML(items, rf.sub, "data-sub");
    } else {
      wrap.style.display = "none"; rf.sub = "전체";
    }
    const opts = ['<option value="전체">지역 전체 (시도·시군구)</option>'].concat(regions().map(function(g){
      return '<optgroup label="'+esc(g.sido)+'">'
        + '<option value="'+esc(g.sido)+'"'+(rf.region===g.sido?" selected":"")+'>'+esc(g.sido)+' 전체</option>'
        + g.items.map(function(x){
            return '<option value="'+esc(x)+'"'+(rf.region===x?" selected":"")+'>'+esc(x)+'</option>';
          }).join("")
        + '</optgroup>';
    })).join("");
    $("#rRegion").innerHTML = opts;
    let h = "";
    RTS.filter(function(r){ return rf.type==="전체" || r.type===rf.type; }).forEach(function(r){
      const ss = SEC.filter(function(s){
        return s.routeId===r.id && (rf.status==="전체" || s.status===rf.status)
          && regionMatch(s, rf.region) && rSubMatch(s);
      });
      if(!ss.length) return;
      const che = [];
      if(r.type==="국도"){
        const set = new Set(ss.map(function(s){ return s.cheong; }));
        set.forEach(function(c){ che.push(cheongBadge(c)); });
      } else if(r.type==="광역도로"){
        const set = new Set(ss.map(function(s){ return s.agencyShort; }));
        set.forEach(function(a){ che.push(agencyBadge(a)); });
      } else {
        const set = new Set(ss.map(function(s){ return s.funding; }));
        ["민자","재정"].forEach(function(f){
          if(set.has(f)) che.push(f==="민자" ? '<span class="fb priv">민자</span>' : '<span class="fb pub">재정</span>');
        });
      }
      h += '<div class="acc" data-acc="'+r.id+'"><button class="acc-head">'
        + roadMark(r.type, r.no, r.type==="고속도로" ? 26 : 22)
        + '<span class="nm">'+esc(r.name)+'</span>'+che.join("")+'<span class="cnt">'+ss.length+'</span><span style="color:#9ca3af">▾</span></button>'
        + '<div class="acc-body">'+routeExtra(r)+ss.map(secCard).join("")+'</div></div>';
    });
    $("#rList").innerHTML = h || '<div class="empty"><div class="big">'+roadMark("고속도로","",54)+'</div>조건에 맞는 노선이 없습니다.</div>';
  }
  $$("#rSeg button").forEach(b => b.addEventListener("click", function(){
    rf.type = b.dataset.type; rf.sub = "전체"; renderRoutes();
  }));
  $$("#rFilters button").forEach(b => b.addEventListener("click", () => {
    rf.status = b.dataset.st; renderRoutes();
  }));
  $("#rSub").addEventListener("click", function(e){
    const b = e.target.closest("[data-sub]"); if(!b) return;
    rf.sub = b.getAttribute("data-sub"); renderRoutes();
  });
  $("#rRegion").addEventListener("change", e => { rf.region = e.target.value; renderRoutes(); });
  $("#rList").addEventListener("click", e => {
    const head = e.target.closest(".acc-head");
    if(head){ head.parentElement.classList.toggle("open"); }
  });

