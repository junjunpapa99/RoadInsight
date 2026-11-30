  /* ================= v1.9 · 전국 도로사업 지도 ================= */
  const MAP_STATUS = {"준공":"#16a34a","시공중":"#ea580c","설계중":"#2563eb","발주예정":"#7c3aed","검토중":"#64748b","미확인":"#94a3b8"};
  const MAP = {type:"고속도로", route:"전체", sub:"전체", scale:"전체", region:"전체", status:"전체", sel:null,
               limit:60, noCoord:false, map:null, group:null, tiles:null, tileErr:0, layers:new Map()};
  function secHasCoord(s){ const c = coordOf(s); return !!(c.start || c.end); }
  function secShapeKind(s){
    const c = coordOf(s);
    if(!c.start && !c.end) return "none";
    if(c.mode === "cals+위치도") return "confirmed";
    if(s.pathKind === "road" && s.path && s.path.length > 1) return "road";
    if(c.start && c.end) return "straight";
    return "pin";
  }
  function secExpand(s){ return /확장/.test(s.name||"") || (s.budget && s.budget.kind === "확장중"); }
  function mapBase(){ return SEC.filter(function(s){ return s.type === MAP.type; }); }
  function mapFiltered(){
    let list = mapBase();
    if(MAP.status !== "전체") list = list.filter(function(s){ return s.status === MAP.status; });
    if(MAP.route && MAP.route !== "전체") list = list.filter(function(s){ return s.routeId === MAP.route; });
    if(MAP.sub !== "전체"){
      if(MAP.type === "국도") list = list.filter(function(s){ return s.cheong === MAP.sub; });
      else if(MAP.type === "광역도로") list = list.filter(function(s){ return s.agencyShort === MAP.sub; });
      else list = list.filter(function(s){ return s.funding === MAP.sub; });
    }
    if(MAP.type === "고속도로" && MAP.scale === "확장") list = list.filter(secExpand);
    if(MAP.type === "광역도로" && MAP.region !== "전체"){
      list = list.filter(function(s){
        if(s.region === MAP.region) return true;
        return !!((s.regions && s.regions.search || []).indexOf(MAP.region) >= 0);
      });
    }
    return list;
  }
  function mapLegendHTML(){
    const st = STATUS_ORDER.slice().reverse().map(function(k){
      return '<span><i class="dot" style="background:'+MAP_STATUS[k]+'"></i>'+k+'</span>';
    }).join("");
    return '<div class="lg-row">'+st+'</div>'
      + '<div class="lg-row"><span><i class="ln"></i>위치도로 확인된 선형</span>'
      + '<span><i class="ln dash"></i>도로망 기반 개략 선형</span>'
      + '<span><i class="ln dot"></i>직선 연결</span>'
      + '<span><i class="pin"></i>위치 마커(한 점만 확인)</span></div>';
  }
  function renderMapControls(){
    $$("#mapTabs button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-mtype") === MAP.type); });
    const routes = RTS.filter(function(r){ return r.type === MAP.type; });
    const base = mapBase();
    const cnt = new Map();
    base.forEach(function(s){ cnt.set(s.routeId, (cnt.get(s.routeId)||0)+1); });
    const rlabel = function(r){
      const no = (r.no && r.no !== "예정") ? r.no + "호선 " : "";
      return no + r.name + " (" + (cnt.get(r.id)||0) + ")";
    };
    $("#mapRoute").innerHTML = '<option value="전체">노선 전체 ('+routes.length+')</option>'
      + routes.map(function(r){
          return '<option value="'+esc(r.id)+'">'+esc(rlabel(r))+'</option>';
        }).join("");
    if(!routes.some(function(r){ return r.id === MAP.route; })) MAP.route = "전체";
    $("#mapRoute").value = MAP.route;

    let subItems = [];
    if(MAP.type === "국도"){
      $("#mapSubLbl").textContent = "지방국토관리청";
      subItems = [["전체","전체"]].concat(CHEONGS.map(function(c){
        return [c, c.replace("청","")+"청 " + base.filter(function(s){ return s.cheong === c; }).length];
      }));
    } else if(MAP.type === "광역도로"){
      $("#mapSubLbl").textContent = "발주기관";
      const ags = AGENCYS.filter(function(a){ return base.some(function(s){ return s.agencyShort === a; }); });
      subItems = [["전체","전체"]].concat(ags.map(function(a){ return [a, a]; }));
    } else {
      $("#mapSubLbl").textContent = "구분";
      subItems = [["전체","전체"],["재정","재정"],["민자","민자"],["@@확장","확장"]];
    }
    $("#mapSub").innerHTML = subItems.map(function(x){
      const v = x[0] === "@@확장" ? "확장" : x[0];
      const on = (x[0] === "@@확장") ? (MAP.scale === "확장") : (MAP.sub === v && MAP.scale !== "확장");
      const label = x[0] === "@@확장" ? "확장" : x[1];
      return '<button data-msub="'+esc(v)+'" class="'+(on?"on":"")+'">'+esc(label)+'</button>';
    }).join("");

    const regionRow = $("#mapRegionRow");
    if(MAP.type === "광역도로"){
      regionRow.hidden = false;
      const regs = new Map();
      base.forEach(function(s){ (s.regions && s.regions.sido || []).forEach(function(d){ regs.set(d, (regs.get(d)||0)+1); }); });
      $("#mapRegion").innerHTML = '<option value="전체">지역 전체</option>'
        + Array.from(regs.entries()).sort(function(a,b){ return a[0].localeCompare(b[0],"ko"); }).map(function(x){
            return '<option value="'+esc(x[0])+'">'+esc(x[0])+' ('+x[1]+')</option>';
          }).join("");
      if(!Array.from(regs.keys()).some(function(k){ return k === MAP.region; })) MAP.region = "전체";
      $("#mapRegion").value = MAP.region;
    } else {
      regionRow.hidden = true;
      MAP.region = "전체";
    }

    const stCnt = {};
    base.forEach(function(s){ stCnt[s.status] = (stCnt[s.status]||0)+1; });
    $("#mapStatus").innerHTML = ["전체"].concat(STATUS_ORDER.slice().reverse()).map(function(k){
      const n = k === "전체" ? base.length : (stCnt[k]||0);
      return '<button data-mst="'+esc(k)+'" class="'+(MAP.status===k?"on":"")+'">'+esc(k)+' <span style="opacity:.6">'+n+'</span></button>';
    }).join("");
    $("#mapLegend").innerHTML = mapLegendHTML();
  }
  function mapItemHTML(s, noCoord){
    const color = MAP_STATUS[s.status] || "#64748b";
    const sub = (s.type === "국도" ? (s.cheong||"") : s.type === "광역도로" ? (s.agencyShort||"") : (s.funding||""))
      + (s.routeName ? " · " + s.routeName.replace(/\(.*\)/,"") : "");
    return '<div class="mitem'+(MAP.sel===s.id?" on":"")+'" data-msec="'+esc(s.id)+'">'
      + '<span class="sw" style="background:'+color+'"></span>'
      + '<span class="tx"><b>'+esc(s.name)+'</b><span>'+esc(sub)+(noCoord?' · 좌표 없음':'')+'</span></span>'
      + '<span class="st" style="background:'+color+'1a;color:'+color+'">'+esc(s.status)+'</span>'
      + '<button class="go" type="button" data-mgo="'+esc(s.id)+'">상세</button></div>';
  }
  function renderMapList(){
    const all = mapFiltered();
    const rank = {시공중:0, 설계중:1, 발주예정:2, 검토중:3, 준공:4};
    all.sort(function(a,b){ return (rank[a.status]||9) - (rank[b.status]||9) || String(a.name).localeCompare(String(b.name),"ko"); });
    const onMap = all.filter(secHasCoord);
    const noMap = all.filter(function(s){ return !secHasCoord(s); });
    $("#mapCount").textContent = typeLabel(MAP.type) + " 사업 목록 " + all.length + "건";
    $("#mapSelInfo").textContent = "지도 표시 " + onMap.length + "건 · 좌표 없음 " + noMap.length + "건";
    const hits = onMap.slice(0, MAP.limit);
    $("#mapList").innerHTML = hits.length ? hits.map(function(s){ return mapItemHTML(s,false); }).join("")
      : '<div class="empty" style="padding:18px 10px;font-size:12px">조건에 맞는 좌표 보유 사업이 없습니다.</div>';
    $("#mapMore").hidden = onMap.length <= hits.length;
    if(!$("#mapMore").hidden) $("#mapMore").textContent = "더 보기 · " + hits.length + " / " + onMap.length + "건";
    $("#mapNoCoordCnt").textContent = noMap.length;
    $("#mapNoCoordList").innerHTML = noMap.length ? noMap.map(function(s){ return mapItemHTML(s,true); }).join("")
      : '<div class="empty" style="padding:14px 10px;font-size:12px">좌표가 없는 사업이 없습니다.</div>';
    $("#mapNoCoordBtn").classList.toggle("on", MAP.noCoord);
    $("#mapNoCoordList").hidden = !MAP.noCoord;
  }
  function mapMsg(text){
    const el = $("#mapMsg");
    if(!el) return;
    if(!text){ el.hidden = true; el.textContent = ""; return; }
    el.hidden = false; el.textContent = text;
  }
  function ensureMap(){
    if(MAP.map){ MAP.map.invalidateSize(); return true; }
    const el = document.getElementById("nationMap");
    if(!el) return false;
    if(typeof L === "undefined" || !L.map){
      mapMsg("지도 라이브러리를 불러오지 못했습니다(네트워크 확인). 아래 목록과 사업 상세의 위치도로 이용할 수 있습니다.");
      return false;
    }
    try{
      MAP.map = L.map(el, {zoomControl:false, attributionControl:true, scrollWheelZoom:false});
      MAP.map.setView([36.4,127.8], 7);
      MAP.tiles = roadTileLayer();
      MAP.tiles.on("tileerror", function(){
        MAP.tileErr++;
        if(MAP.tileErr >= 4) mapMsg("외부 지도 타일을 불러오지 못했습니다(오프라인·차단). 내장 좌표와 선형만 표시 중이며, 정확한 위치는 사업 상세의 위치도에서 확인하세요.");
      });
      MAP.tiles.addTo(MAP.map);
      MAP.map.on("click", function(){ /* 지도 빈 곳 클릭 시 선택만 해제 */ });
      return true;
    }catch(e){
      mapMsg("지도를 초기화하지 못했습니다. 아래 목록을 이용하세요.");
      return false;
    }
  }
  function drawMap(){
    if(!MAP.map) return;
    if(MAP.group){ MAP.map.removeLayer(MAP.group); }
    MAP.group = L.layerGroup().addTo(MAP.map);
    MAP.layers.clear();
    const bounds = [];
    mapFiltered().forEach(function(s){
      const kind = secShapeKind(s);
      if(kind === "none") return;
      const color = MAP_STATUS[s.status] || "#64748b";
      let layer = null;
      if(kind === "road" || kind === "straight" || kind === "confirmed"){
        const _c = coordOf(s);
        const pts = (s.path && s.path.length > 1 && kind !== "straight") ? s.path : [_c.start, _c.end];
        layer = L.polyline(pts, {color:color, weight:(kind==="confirmed"?4.5:3.2), opacity:.92,
          dashArray:(kind==="road"?"7,6":(kind==="straight"?"2,7":null)),
          lineCap:"round", lineJoin:"round"});
        pts.forEach(function(p){ bounds.push(p); });
      } else {
        const _c2 = coordOf(s);
        const p = _c2.start || _c2.end;
        layer = L.circleMarker(p, {radius:5, color:"#fff", weight:2, fillColor:color, fillOpacity:1});
        bounds.push(p);
      }
      layer.bindTooltip(esc(s.name), {sticky:true, direction:"top"});
      layer.on("click", function(e){
        if(e && e.originalEvent){ L.DomEvent.stopPropagation(e); }
        selectMapSec(s.id, {pan:false, open:true});
      });
      layer.addTo(MAP.group);
      MAP.layers.set(s.id, layer);
    });
    if(bounds.length){
      try{ MAP.map.fitBounds(L.latLngBounds(bounds), {padding:[22,22], maxZoom:9}); }catch(e){}
    } else {
      MAP.map.setView([36.4,127.8], 7);
    }
    setTimeout(function(){ if(MAP.map) MAP.map.invalidateSize(); }, 60);
  }
  function flyToSection(s){
    if(!MAP.map) return;
    const kind = secShapeKind(s);
    if(kind === "none") return;
    try{
      if(kind === "pin"){
        const _cp = coordOf(s);
        MAP.map.setView(_cp.start || _cp.end, 12);
      } else {
        const _c = coordOf(s);
        const pts = (s.path && s.path.length > 1 && kind !== "straight") ? s.path : [_c.start, _c.end];
        MAP.map.fitBounds(L.latLngBounds(pts), {padding:[40,40], maxZoom:12});
      }
    }catch(e){}
  }
  function selectMapSec(id, opts){
    opts = opts || {};
    const s = secById.get(id);
    if(!s) return;
    if(MAP.sel && MAP.layers.has(MAP.sel)){
      const prev = MAP.layers.get(MAP.sel);
      const ps = secById.get(MAP.sel);
      try{ if(prev.setStyle) prev.setStyle({weight: (ps && secShapeKind(ps)==="pin")?2:3.2, opacity:.92}); }catch(e){}
    }
    MAP.sel = id;
    const lyr = MAP.layers.get(id);
    if(lyr){
      try{ if(lyr.setStyle) lyr.setStyle({weight:6, opacity:1}); lyr.bringToFront(); }catch(e){}
    }
    $$("#mapList .mitem, #mapNoCoordList .mitem").forEach(function(x){
      x.classList.toggle("on", x.getAttribute("data-msec") === id);
    });
    const cur = document.querySelector('#mapList .mitem.on, #mapNoCoordList .mitem.on');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block:"nearest"});
    const info = $("#mapSelInfo");
    if(info) info.textContent = s.name + " · " + s.status + " · 상세는 목록의 [상세] 버튼";
    if(opts.pan !== false) flyToSection(s);
    if(opts.open) openDetail(id);
  }
  function activateMap(){
    const live = document.getElementById("mapLive");
    if(live) live.textContent = typeLabel(MAP.type) + " 전체 " + mapBase().length + "건";
    renderMapControls();
    renderMapList();
    const ok = ensureMap();
    if(ok){ drawMap(); setTimeout(function(){ if(MAP.map) MAP.map.invalidateSize(); }, 120); }
  }
  (function bindMap(){
    $("#mapTabs").addEventListener("click", function(e){
      const b = e.target.closest("[data-mtype]"); if(!b) return;
      MAP.type = b.getAttribute("data-mtype");
      MAP.route = "전체"; MAP.sub = "전체"; MAP.scale = "전체"; MAP.status = "전체"; MAP.region = "전체"; MAP.sel = null; MAP.limit = 60;
      activateMap();
    });
    $("#mapRoute").addEventListener("change", function(e){ MAP.route = e.target.value; MAP.sel = null; renderMapControls(); renderMapList(); drawMap(); });
    $("#mapSub").addEventListener("click", function(e){
      const b = e.target.closest("[data-msub]"); if(!b) return;
      const v = b.getAttribute("data-msub");
      if(v === "확장"){ MAP.scale = (MAP.scale === "확장") ? "전체" : "확장"; MAP.sub = "전체"; }
      else { MAP.sub = v; MAP.scale = "전체"; }
      MAP.sel = null; renderMapControls(); renderMapList(); drawMap();
    });
    $("#mapStatus").addEventListener("click", function(e){
      const b = e.target.closest("[data-mst]"); if(!b) return;
      MAP.status = b.getAttribute("data-mst"); MAP.sel = null; renderMapControls(); renderMapList(); drawMap();
    });
    $("#mapRegion").addEventListener("change", function(e){ MAP.region = e.target.value; MAP.sel = null; renderMapList(); drawMap(); });
    $("#mapHomeBtn").addEventListener("click", function(){
      MAP.route = "전체"; MAP.sub = "전체"; MAP.scale = "전체"; MAP.status = "전체"; MAP.region = "전체"; MAP.sel = null;
      renderMapControls(); renderMapList(); drawMap();
      if(MAP.map) MAP.map.setView([36.4,127.8], 7);
    });
    $("#mapZoomIn").addEventListener("click", function(){ if(MAP.map) MAP.map.zoomIn(); });
    $("#mapZoomOut").addEventListener("click", function(){ if(MAP.map) MAP.map.zoomOut(); });
    $("#mapNoCoordBtn").addEventListener("click", function(){ MAP.noCoord = !MAP.noCoord; renderMapList(); });
    $("#mapMore").addEventListener("click", function(){ MAP.limit += 60; renderMapList(); });
    $("#mapList").addEventListener("click", function(e){
      const go = e.target.closest("[data-mgo]");
      if(go){ openDetail(go.getAttribute("data-mgo")); return; }
      const it = e.target.closest("[data-msec]");
      if(it) selectMapSec(it.getAttribute("data-msec"), {pan:true});
    });
    $("#mapNoCoordList").addEventListener("click", function(e){
      const go = e.target.closest("[data-mgo]");
      if(go){ openDetail(go.getAttribute("data-mgo")); return; }
      const it = e.target.closest("[data-msec]");
      if(it){ const id = it.getAttribute("data-msec"); $$("#mapList .mitem, #mapNoCoordList .mitem").forEach(function(x){ x.classList.toggle("on", x.getAttribute("data-msec")===id); }); MAP.sel = id; }
    });
    window.addEventListener("resize", function(){
      if(!MAP.map) return;
      clearTimeout(MAP._rz);
      MAP._rz = setTimeout(function(){ try{ MAP.map.invalidateSize(); }catch(e){} }, 150);
    });
  })();

