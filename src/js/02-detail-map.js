  /* ---------- 상세 ---------- */
  function stageBox(n, title, filled, body){
    return '<div class="tl-item '+(filled?'has':'')+'">'
      + '<div class="tl-dot">'+n+'</div>'
      + '<div class="tl-box '+(filled?'':'na')+'"><div class="tl-head"><b>'+title+'</b>'
      + (filled?'':'<span class="tag">'+NA+'</span>')+'</div>'+body+'</div></div>';
  }
  function designBody(d){
    if(!d) return "";
    let h = "";
    if(d.combined) h += '<div style="margin-bottom:4px"><span class="tag">기본·실시설계 통합용역</span></div>';
    if(d.orgs && d.orgs.length) h += '<div class="tl-sub">'+orgNames(d.orgs)+'</div>';
    else h += '<div class="tl-sub na">수행업체 '+NA+'</div>';
    if(d.period) h += '<div class="tl-sub">기간 · '+esc(d.period)+'</div>';
    else h += '<div class="tl-sub na">기간 · '+NA+'</div>';
    if(d.source) h += '<div class="tl-sub" style="font-size:11px;color:#9ca3af">출처 · '+esc(d.source.label)+'</div>';
    return h;
  }
  function constructionBody(s){
    const c = s.construction;
    if(!c) return '<div class="tl-sub na">시공 단계 공개자료 없음'+(s.status === "설계중" ? ' (설계 단계 사업)' : '')+'</div>';
    let h = "";
    if(c.units && c.units.length){
      h += '<div class="tl-sub">공구별 시공사</div>';
      c.units.forEach(u => {
        const orgs = (u.orgs||[]).map(o => '<span class="org">'+esc(o.name)+(o.share?' <span class="sh">'+esc(o.share)+'</span>':'')+'</span>').join("") || '<span class="tag">시공사 미정</span>';
        h += '<div class="unit"><div class="u">'+esc(u.unit)+'</div><div class="c">'+orgs+(u.note?'<div style="font-size:11px;color:#9ca3af;margin-top:3px">'+esc(u.note)+'</div>':'')+'</div></div>';
      });
    } else if(c.orgs && c.orgs.length){
      h += '<div class="tl-sub">'+orgNames(c.orgs)+'</div>';
      if(c.supervision && c.supervision.length) h += '<div class="tl-sub" style="margin-top:2px">감리 · '+c.supervision.map(o=>esc(o.name)).join(", ")+'</div>';
    } else {
      h += '<div class="tl-sub na">시공사 '+NA+'</div>';
    }
    h += '<div class="tl-sub">착수일 · <b>'+(c.start?esc(c.start):NA)+'</b></div>';
    h += '<div class="tl-sub">'+(c.end?(s.status==="시공중"?'준공예정일':'준공일')+' <b>'+esc(c.end)+'</b>':'준공일/준공예정일 '+NA)+'</div>';
    if(s.exUnits && s.exUnits.length){
      h += '<div class="tl-sub" style="margin-top:7px">공구별 연장·시공기간</div>';
      s.exUnits.forEach(function(u){
        const _sd = isDateLike(u.start), _ed = isDateLike(u.end);
        const _span = [u.start, u.end].filter(Boolean).join(" ~ ");
        h += '<div class="unit"><div class="u">'+esc(u.unit)+'</div><div class="c">'+esc(u.km?u.km+'km':'연장 미기재')+(u.term?' · '+esc(u.term):'')+(u.start?'<div style="font-size:11px;color:#9ca3af;margin-top:2px">'+(_sd||_ed?'시공기간 ':'시점·종점 주소 ')+esc(_span)+'</div>':'')+'</div></div>';
      });
    }
    if(s.pd && s.pd.siteAddr) h += '<div class="tl-sub" style="margin-top:6px">현장주소(공공데이터 기재) · '+esc(s.pd.siteAddr)+'</div>';
    return h;
  }
  /* ---------- 위치도 ---------- */
  function fmtLL(p){
    const q = toLL(p);
    return q ? (Math.round(q[0]*10000)/10000)+', '+(Math.round(q[1]*10000)/10000) : "-";
  }
  function coordTierText(s){
    const c = coordOf(s);
    if(!c) return "좌표 미확인";
    if(c.mode === "cals+위치도") return "위치도 선형 좌표";
    if(c.tier === "정밀") return c.mode === "cals" ? "공사위치 주소 좌표" : "나들목·분기점 좌표";
    if(c.tier === "근사") return c.mode === "cals" ? "주소 좌표(일부)" : "지명·행정구역 중심 근사";
    if(c.tier === "부분") return "일부 지점만 확인";
    return "좌표 미확인";
  }
  function mapLinks(s){
    const c = coordOf(s);
    const q = (s.routeName ? s.routeName + " " : "") + s.name;
    let kakao, naver;
    if(c && (c.start || c.end)){
      const p = c.start || c.end;
      kakao = "https://map.kakao.com/link/map/"+encodeURIComponent(q.slice(0,40))+","+p[0]+","+p[1];
      naver = "https://map.naver.com/p?c="+p[1]+","+p[0]+",14,0,0,0,dh";
    } else {
      kakao = "https://map.kakao.com/?q="+encodeURIComponent(q);
      naver = "https://map.naver.com/p/search/"+encodeURIComponent(q);
    }
    return {kakao, naver};
  }
  function orderCard(s){
    const plans = sectionPlans(s);
    if(!plans.length && s.status !== "발주예정") return "";
    let h = '<div class="order-card"><h4>📌 발주 정보</h4>';
    if(plans.length){
      plans.forEach(function(p, i){
        const di = planDateInfo(p);
        if(plans.length > 1) h += '<div class="kv" style="border-top:1px solid #ede9fe;padding-top:8px;margin-top:4px"><span style="font-weight:900;color:#5b21b6">발주계획 '+(i+1)+'</span><span></span></div>';
        h += '<div class="kv"><span>'+esc(planLabel(p))+'</span><span>'+esc(planStageLabel(p))+'</span></div>';
        h += '<div class="kv"><span>발주 일정</span><span>'+esc(di.text)+'</span></div>';
        h += '<div class="kv"><span>원문 표기</span><span>'+esc(p.dateText || "자료 없음")+'</span></div>';
        h += '<div class="kv"><span>'+(p.amountKind || "추정금액")+'</span><span>'+(p.amountEok ? esc(fmtCost(p.amountEok)) : NA)+'</span></div>';
        h += '<div class="kv"><span>발주기관</span><span>'+esc(p.agency || s.client || NA)+'</span></div>';
        if(p.note) h += '<div class="mc-note" style="margin-top:2px">· '+esc(p.note)+'</div>';
        h += '<div style="text-align:right;margin-top:3px"><button type="button" class="more-link" data-plan="'+esc(p.id)+'" style="color:#6d28d9">발주계획 상세 ›</button></div>';
      });
    } else {
      const rows = [
        ["구분", (s.type || "") + (s.routeNo && s.routeNo!=="예정" ? " · " + s.routeNo + "호선" : "")],
        ["발주청", s.client || NA],
        ["발주·입찰 단계", s.orderStage || NA],
        ["발주 시기", s.orderWhen || NA],
        [(s.estCostBasis || "추정금액"), s.estCostEok ? fmtCost(s.estCostEok) : NA],
        ["구간", s.loc || NA]
      ];
      rows.forEach(function(r){ if(r[1]) h += '<div class="kv"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>'; });
    }
    h += '<div class="mc-note" style="color:#7c3aed">· 발주계획·입찰공고는 발주기관 사정에 따라 시기와 금액이 바뀔 수 있습니다. 확정 내용은 아래 출처 원문에서 확인하세요.</div>';
    h += '</div>';
    return h;
  }
  function locCard(s){
    const c = coordOf(s);
    const links = mapLinks(s);
    const cals = s.cals || null;
    const hasImg = !!(cals && cals.imgUrl);
    const hasMap = !!(c && (c.start || c.end));
    const hasPath = !!(s.path && s.path.length > 1 && s.pathKind === "road");
    let h = '<div class="mapcard"><div class="mh"><b>📍 위치도</b><span class="mtag">'+esc(coordTierText(s))+'</span></div>';
    if(hasImg){
      h += '<div class="mtabs"><button type="button" class="on" data-ltab="map">지도·노선</button>'
        + '<button type="button" data-ltab="cals">칼스피아 위치도</button></div>';
    }
    h += '<div id="locTabMap">';
    if(hasMap){
      h += '<div id="locMap" class="locmap"></div>';
      h += '<div class="legend">'
        + (c.start?'<span><i style="background:#059669"></i>시점</span>':'<span style="color:#9ca3af">시점 좌표 없음</span>')
        + (c.end?'<span><i style="background:#e11d48"></i>종점</span>':'<span style="color:#9ca3af">종점 좌표 없음</span>')
        + (hasPath?'<span><i style="background:#2563eb"></i>도로 선형(점선)</span>'
                 :'<span><i style="background:#2563eb"></i>'+(c.start&&c.end?'연결선(직선)':'지점')+'</span>')+'</div>';
      const addr = c.addr || [];
      h += '<div class="mc-note">'
        + (c.start?'· 시점 '+fmtLL(c.start)+(addr[0]?' · '+esc(addr[0]):''):'')
        + (c.start&&c.end?'<br>':'')
        + (c.end?'· 종점 '+fmtLL(c.end)+(addr[1]?' · '+esc(addr[1]):''):'')
        + '</div>';
      if(hasPath){
        h += '<div class="mc-note" style="color:#2563eb">· 점선은 도로망 경로를 따라 단순화한 <b>참고용 개략 선형</b>'+(s.pathKm?' (약 '+s.pathKm+'km)':'')+'이며, 실제 노선·측량값이 아닙니다.</div>';
      } else if(c.start && c.end){
        h += '<div class="mc-note" style="color:#b45309">· 도로망 경로를 확인하지 못해 시점↔종점을 직선으로 표시했습니다(참고용).</div>';
      }
      if(c.tier === "근사") h += '<div class="mc-note" style="color:#b45309">· 시·군·읍면 중심 또는 지명 기준 근사 좌표입니다. 실제 노선 위치와 수 km 차이날 수 있습니다.</div>';
      if(c.note) h += '<div class="mc-note" style="color:#b45309">· '+esc(c.note)+'</div>';
    } else {
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:10px;padding:11px;color:#4b5563">'
        + '공개자료에서 이 구간의 시점·종점 좌표를 확인하지 못했습니다. 아래 버튼으로 구간명을 지도에서 바로 검색할 수 있습니다.'
        + (s.loc?'<br>· '+(s.cals?'CALS 공사위치':'구간')+' · '+esc(s.loc):'') + '</div>';
    }
    h += '</div>'; /* /locTabMap */
    if(hasImg){
      h += '<div id="locTabCals" style="display:none">'
        + '<div class="calsbox"><img class="calsimg" id="calsImg" decoding="async" alt="칼스피아 위치도" src="'+esc(safeImg(cals.imgData || cals.imgUrl) || "")+'">'
        + '<div class="calsfail" id="calsFail">건설CALS 위치도 이미지를 불러오지 못했습니다(외부 이미지 차단·일시 오류).<br><b>원문 보기</b> 버튼으로 칼스피아에서 바로 확인하세요.</div></div>'
        + '<div class="mc-note">· 건설CALS 등록 위치도 '+(cals.imgSource==="embed"?"(앱 표시용 축소본)":"원본")+' · 사업번호 '+esc(cals.siteNo)+' · 이미지를 누르면 크게 볼 수 있습니다.'
        + ' <a href="'+esc(safeUrl(cals.imgUrl)||"#")+'" target="_blank" rel="noopener" style="color:#2563eb;font-weight:700;text-decoration:none">원본 이미지 열기 ↗</a></div>'
        + '</div>';
    }
    if(cals && cals.detailUrl){
      h += '<div class="mc-btns"><a class="mbtn cals'+(hasImg?' img':'')+'" href="'+esc(safeUrl(cals.detailUrl)||"#")+'" target="_blank" rel="noopener">'
        + (hasImg?'🏛 칼스피아 위치도 · 상세 원문 보기':'🏛 칼스피아 사업상세 보기')+'</a></div>';
    }
    h += '<div class="mc-btns">'
      + '<a class="mbtn kakao" href="'+esc(links.kakao)+'" target="_blank" rel="noopener">카카오맵에서 보기</a>'
      + '<a class="mbtn naver" href="'+esc(links.naver)+'" target="_blank" rel="noopener">네이버지도에서 보기</a></div>';
    if(hasMap){
      h += '<div class="mc-note" style="color:#9ca3af">· 지도 타일이 보이지 않으면 아래 지도 앱 버튼을 이용하세요. 좌표는 공개 자료 기반이며 현장 측량값이 아닙니다.</div>';
    }
    h += '</div>';
    return h;
  }
  let LOCMAP = null;
  function mapFallback(msg){
    const el = document.getElementById("locMap");
    if(!el || el.querySelector(".lf")) return;
    const d = document.createElement("div");
    d.className = "lf";
    d.innerHTML = '<div><b>지도를 표시하지 못했습니다</b><br>'+esc(msg)+'<br>아래 지도 앱 버튼으로 위치를 확인하세요.</div>';
    el.appendChild(d);
  }
  function setLocTab(k){
    document.querySelectorAll("[data-ltab]").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-ltab")===k); });
    const m = document.getElementById("locTabMap"), cc = document.getElementById("locTabCals");
    if(m) m.style.display = (k==="map") ? "" : "none";
    if(cc) cc.style.display = (k==="cals") ? "" : "none";
    if(k==="map" && LOCMAP) setTimeout(function(){ try{ LOCMAP.invalidateSize(); }catch(e){} }, 60);
  }
  function openZoom(src){
    const box = document.getElementById("zoomBox"), img = document.getElementById("zoomImg");
    if(!box || !img || !src) return;
    img.src = src; box.classList.add("open");
  }
  function closeZoom(){
    const box = document.getElementById("zoomBox"), img = document.getElementById("zoomImg");
    if(!box) return;
    box.classList.remove("open");
    if(img) img.removeAttribute("src");
  }
  function initLocCard(s){
    document.querySelectorAll("[data-ltab]").forEach(function(b){
      b.addEventListener("click", function(){ setLocTab(b.getAttribute("data-ltab")); });
    });
    const img = document.getElementById("calsImg");
    if(img){
      img.addEventListener("click", function(){ openZoom(img.getAttribute("src")); });
      img.addEventListener("error", function(){
        img.style.display = "none";
        const f = document.getElementById("calsFail"); if(f) f.style.display = "block";
      });
      if(img.complete && img.naturalWidth === 0){ img.style.display = "none"; const f2 = document.getElementById("calsFail"); if(f2) f2.style.display = "block"; }
    }
    initLocMap(s);
  }
  /* OSM 정책에 맞게 앱을 식별한다. file:// 실행에서도 Referer를 위조하지 않는다. */
  function roadTileLayer(){
    const IdentifiedTiles = L.TileLayer.extend({
      createTile:function(coords, done){
        const img = document.createElement("img");
        img.alt = ""; img.setAttribute("role", "presentation");
        const controller = new AbortController();
        img._roadAbort = controller;
        const release = function(){
          if(img._roadUrl){ URL.revokeObjectURL(img._roadUrl); img._roadUrl = null; }
        };
        img.onload = function(){ release(); if(!img._roadDisposed) done(null, img); };
        img.onerror = function(){ release(); if(!img._roadDisposed) done(new Error("지도 이미지 표시 실패"), img); };
        fetch(this.getTileUrl(coords), {
          headers:{"X-Requested-With":"RoadInsight"},
          referrerPolicy:"strict-origin-when-cross-origin",
          signal:controller.signal
        }).then(function(response){
          if(!response.ok) throw new Error("지도 응답 HTTP " + response.status);
          return response.blob();
        }).then(function(blob){
          if(img._roadDisposed) return;
          img._roadUrl = URL.createObjectURL(blob); img.src = img._roadUrl;
        }).catch(function(error){
          release();
          if(!img._roadDisposed && error.name !== "AbortError") done(error, img);
        });
        return img;
      }
    });
    const layer = new IdentifiedTiles("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:18, minZoom:5,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    });
    layer.on("tileunload tileabort", function(event){
      const tile = event.tile;
      if(!tile) return;
      tile._roadDisposed = true;
      if(tile._roadAbort) tile._roadAbort.abort();
      if(tile._roadUrl){ URL.revokeObjectURL(tile._roadUrl); tile._roadUrl = null; }
      tile.onload = tile.onerror = null;
    });
    return layer;
  }
  function initLocMap(s){
    const el = document.getElementById("locMap");
    if(!el) return;
    const c = coordOf(s);
    if(!c || !(c.start || c.end)) return;
    if(typeof L === "undefined" || !L.map){ mapFallback("지도 라이브러리를 불러오지 못했습니다(네트워크 확인)."); return; }
    try{
      if(LOCMAP){ try{ LOCMAP.remove(); }catch(e){} LOCMAP = null; }
      LOCMAP = L.map(el, {zoomControl:true, attributionControl:true, scrollWheelZoom:false});
      let errs = 0;
      const tiles = roadTileLayer();
      tiles.on("tileerror", function(){ errs++; if(errs >= 4) mapFallback("지도 타일을 불러오지 못했습니다(오프라인일 수 있습니다)."); });
      tiles.addTo(LOCMAP);
      function pin(color){
        return L.divIcon({className:"pinwrap", html:'<span class="pin" style="background:'+color+'"></span>', iconSize:[14,14], iconAnchor:[7,7]});
      }
      const pts = [];
      const shape = [];
      if(c.start){ L.marker(c.start, {icon: pin("#059669")}).addTo(LOCMAP).bindPopup("시점"); pts.push(c.start); shape.push(c.start); }
      if(c.end){ L.marker(c.end, {icon: pin("#e11d48")}).addTo(LOCMAP).bindPopup("종점"); pts.push(c.end); shape.push(c.end); }
      if(s.path && s.path.length > 1 && s.pathKind === "road"){
        shape.length = 0;
        s.path.forEach(function(p){ shape.push(p); });
      }
      if(shape.length >= 2) L.polyline(shape, {color:"#2563eb", weight:3.5, opacity:.9, dashArray:"8,7", lineCap:"round", lineJoin:"round"}).addTo(LOCMAP);
      LOCMAP.fitBounds(L.latLngBounds(pts.length ? pts : shape), {padding:[26,26], maxZoom:13});
      setTimeout(function(){ if(LOCMAP) LOCMAP.invalidateSize(); }, 80);
    }catch(e){ mapFallback("지도를 초기화하지 못했습니다."); }
  }

  function costPills(s){
    const cs = s.costs||[];
    if(!cs.length) return '<span class="pill" style="color:#9ca3af">사업비 <b>'+NA+'</b></span>';
    return cs.map(function(c){
      return '<span class="pill">'+esc(c.kind)+' <b>'+esc(fmtCost(c.eok))+'</b>'+(c.quality==="추정" && c.kind.indexOf("추정")<0?' <span style="color:#b45309;font-weight:900">추정</span>':'')+'</span>';
    }).join("");
  }
  function costBox(s){
    const cs = s.costs||[];
    let h = '<div class="blk"><div class="bh"><b>사업비 구성</b><span class="sub">금액 종류별</span></div>';
    if(!cs.length){
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:9px;padding:10px;color:#6b7280">공개자료에서 확인된 사업비가 없습니다. 금액 종류를 임의로 지정하지 않았습니다.</div>';
    } else {
      cs.forEach(function(c){
        const ct = (typeof costCertainty === "function") ? costCertainty(c).v : (c.quality==="추정"?"추정":"미확인");
        const q = ct==="확정"
          ? '<span class="cq conf">확정</span>'
          : (ct==="추정" ? '<span class="cq est">추정</span>' : '<span class="cq unk">미확인</span>');
        h += '<div class="cost-row"><div class="ck">'+esc(c.kind)+'</div><div class="cv"><b>'+esc(fmtMoney(c.eok))+'</b><span>'+esc(c.basis||"출처 원문")+'</span></div>'+q+'</div>';
      });
    }
    h += '<div class="mc-note">· 금액 종류는 출처 원문의 표기를 그대로 따릅니다. <b>확정</b>은 계약 금액(도급액)처럼 계약으로 확정된 값, <b>추정</b>은 원문에 추정으로 표기된 계획값, <b>미확인</b>은 원문에 확정·추정 구분이 없는 값입니다. 아래 ‘사업비 구조(분석용)’에 기준연도·적용범위를 함께 표시합니다.</div></div>';
    return h;
  }
  function stageContractsBox(s){
    const cs = s.contracts||[];
    const procurement = procurementStages(s);
    let h = '<div class="blk"><div class="bh"><b>진행 단계 · 계약/발주</b><span class="sub">사업 단계와 계약 단계 구분</span></div>';
    h += '<div class="stage-line"><span class="sl-k">사업 진행 단계</span>'+statusBadge(s.status)+'</div>';
    h += '<div class="stage-line" style="margin-top:6px"><span class="sl-k">계약·발주 기록</span><span style="font-size:11px;color:#6b7280">'+esc(cs.length+procurement.length ? cs.length+procurement.length+"건" : "공개자료 없음")+'</span></div>';
    if(cs.length){
      cs.forEach(function(c){
        h += '<div class="ctr"><div class="cscope">'+esc(c.scope)+'</div><div class="cbody">'
          + '<b>'+esc(c.unit ? c.unit+" · "+(c.party||"참여업체 미확인") : (c.party||"참여업체 미확인"))+'</b>'
          + '<span class="cstage">'+esc(c.stage)+'</span>'
          + (c.when?'<span style="display:inline;font-size:10.5px;color:#6b7280"> · 발주 '+esc(c.when)+'</span>':'')
          + (c.note?'<span>'+esc(c.note)+'</span>':'')
          + '</div></div>';
      });
    } else if(!procurement.length) {
      h += '<div class="mc-note" style="color:#6b7280">설계·시공 계약의 발주·입찰 단계가 공개자료에서 확인되지 않았습니다.</div>';
    }
    procurement.forEach(function(p){
      h += '<div class="ctr"><div class="cscope">'+esc(p.stage)+'</div><div class="cbody"><b>'+esc(p.name)+'</b><span class="cstage">'+esc(p.reference)+'</span>'
        +(p.date?'<span>원문 일자 · '+esc(p.date)+'</span>':'')+'</div></div>';
    });
    h += '<div class="mc-note">· 사업 진행 단계와 개별 설계·시공 계약의 발주·입찰 단계는 서로 다를 수 있습니다. 단계 표기는 출처 원문을 따랐습니다.</div></div>';
    return h;
  }
  function evidenceBox(s){
    const ev = s.evidence||{};
    const reviewed = sourceReviewDates(s);
    const q = ev.quality||{};
    function qchip(label, v){
      const cls = (v==="원문 기재") ? "ok" : ((v&&v.indexOf("추정")>=0)||v==="발주계획(잠정 포함)" ? "est" : "no");
      return '<span class="qchip '+cls+'">'+esc(label)+' '+(v?esc(v):"미확인")+'</span>';
    }
    let h = '<div class="blk"><div class="bh"><b>자료 기준일 · 출처</b><span class="sub">확정/추정 구분</span></div>';
    h += '<div class="ev-grid">'
      + '<div class="ev-cell"><span>자료 원본 기준일</span><b>'+esc(ev.asOf || ((ev.sourceDates||[])[0]) || "개별 표기 없음")+'</b></div>'
      + '<div class="ev-cell"><span>데이터 수집일</span><b>'+esc(ev.collectedAt || reviewed.collectedAt || "기록 없음")+'</b></div>'
      + '<div class="ev-cell"><span>실제 확인일</span><b>'+esc(ev.checkedAt || reviewed.checkedAt || "기록 없음")+'</b></div>'
      + '<div class="ev-cell"><span>앱 데이터 기준일</span><b>'+esc(ev.baseDate || ST.baseDate)+'</b></div>'
      + '<div class="ev-cell"><span>출처</span><b>'+((s.sources||[]).length||0)+'건</b></div>'
      + '<div class="ev-cell"><span>지역 근거</span><b>'+esc(s.regionDerived ? (s.regionBasis||"사업명")+" 기준" : (s.region ? "원문 표기" : "미확인"))+'</b></div>'
      + '</div>';
    if(ev.checkedAt && reviewed.checkedAt && ev.checkedAt !== reviewed.checkedAt) h += '<div class="mc-note">추가 원문 확인일 · '+esc(reviewed.checkedAt)+' (기존 제원 전체의 재확인일 아님)</div>';
    h += '<div class="qchips">'+qchip("사업비", q.cost)+qchip("공사기간", q.period)+qchip("참여업체", q.contractor)+qchip("발주단계", procurementStages(s).length ? "원문 기재" : q.order)+'</div>';
    if(typeof datePrecisionHTML === "function") h += datePrecisionHTML(s);
    const regs = (s.regions && s.regions.search) || [];
    if(regs.length){
      h += '<div class="regchips">'+regs.map(function(r){ return '<span class="regchip">'+esc(r)+'</span>'; }).join("")+'</div>';
    }
    h += '<div class="mc-note">· 자료 원본 기준일은 출처의 발표·공시일, <b>수집일</b>은 앱에 내려받아 반영한 날, <b>확인일</b>은 원문 대조를 마친 날, 앱 데이터 기준일은 전체 내장 데이터의 기준일입니다. ‘미확인’은 추측하지 않고 비워 둔 항목입니다.</div></div>';
    return h;
  }
  function openDetail(id, opts){
    const s = secById.get(id); if(!s) return;
    const r = routeById.get(s.routeId);
    $("#sheet").dataset.secId = s.id;
    const fw = $("#sheetFavWrap"); if(fw) fw.innerHTML = favHeadHTML(s.id);
    $("#sheetTitle").textContent = (r?r.name:"") + " · " + s.name;
    let h = '<div class="hero"><div class="sec-top" style="align-items:flex-start"><h2 style="flex:1;min-width:0">'+esc(s.name)+'</h2>'
      + '<div class="badges">'+typeBadges(s)+statusBadge(s.status)+'</div></div>'
      + '<div class="meta">'+typeTag(s.type, s.routeNo, 16)
      + '<span class="pill">'+(r?esc(r.name):esc(s.routeName))+(s.type==='고속도로'&&r&&r.no&&r.no!=='예정'?' <b>'+esc(r.no)+'호선</b>':'')+'</span>'
      + '<span class="pill">연장 <b>'+(s.km?esc(s.km)+'km':NA)+'</b></span>'
      + (s.type==='고속도로'
          ? (s.funding==='민자'
              ? '<span class="pill" style="background:#fce7f3;color:#9d174d">민자'+(s.operator?' · 사업시행자 <b>'+esc(s.operator)+'</b>':'')+'</span>'
              : '<span class="pill" style="background:#eef2ff;color:#3730a3">재정 구간</span><span class="pill">발주청 <b>'+esc(s.client)+'</b></span>')
          : '<span class="pill">발주청 <b>'+esc(s.client)+'</b></span>')
      + (s.region?'<span class="pill">지역 <b>'+esc(regionText(s)||s.region)+'</b>'+(s.regionDerived?' <span style="color:#9ca3af;font-weight:700">('+esc(s.regionBasis||"사업명")+' 기준)</span>':'')+'</span>':'')
      + costPills(s)
      + (factPeriod(s)?'<span class="pill">공사기간 <b>'+esc(factPeriod(s))+'</b></span>'
          :(s.type==='국도'?'<span class="pill" style="color:#9ca3af">공사기간 <b>'+NA+'</b></span>':''))
      + '</div>'
      + (s.loc?'<div class="tl-sub" style="margin-top:9px">위치 · '+esc(s.loc)+'</div>':'')
      + (s.pd&&s.pd.outline?'<div class="tl-sub" style="margin-top:4px">사업개요 · '+esc(s.pd.outline)+'</div>':'')
      + (s.type==='고속도로'&&s.fundingNote?'<div class="tl-sub" style="margin-top:4px">민자 운영 · '+esc(s.fundingNote)+'</div>':'')
      + (s.note?'<div class="note">'+esc(s.note)+'</div>':'')
      + '</div>';

    h += '<div class="rep-bar"><button type="button" class="rep-btn" data-print="'+esc(s.id)+'">🖨 보고서 출력 (A4)</button><span>브라우저 인쇄 창에서 ‘PDF로 저장’을 선택하면 A4 세로형 보고서가 됩니다.</span></div>';
    h += orderCard(s);
    h += costBox(s);
    h += specBox(s);
    h += stageContractsBox(s);
    h += evidenceBox(s);
    h += costStructureBox(s);
    h += changeHistoryBox(s);
    h += locCard(s);

    h += '<div class="tl">';
    h += stageBox(1,"타당성조사", !!s.feasibility, s.feasibility
      ? ('<div class="tl-sub">'+esc(s.feasibility.org)+'</div><div class="tl-sub">시행 · '+esc(s.feasibility.period||NA)+'</div>'+(s.feasibility.source?'<div class="tl-sub" style="font-size:11px;color:#9ca3af">출처 · '+esc(s.feasibility.source.label)+'</div>':''))
      : '<div class="tl-sub na">수행기관·기간 '+NA+'</div>');
    h += stageBox(2,"기본설계", !!s.basicDesign, designBody(s.basicDesign));
    h += stageBox(3,"실시설계", !!s.detailDesign, designBody(s.detailDesign));
    h += stageBox(4,"시공", !!(s.construction && (s.construction.units || (s.construction.orgs&&s.construction.orgs.length) || s.construction.start || s.construction.end)), constructionBody(s));
    h += '</div>';
    if(s.budget || s.spec || (s.excon && s.excon.length)) h += exSourceBox(s);

    if(s.sources && s.sources.length){
      h += '<div class="srcs"><div class="sec-title">출처</div>';
      s.sources.forEach(x => {
        const _u = safeUrl(x.url);
        h += _u
          ? '<a class="src" href="'+esc(_u)+'" target="_blank" rel="noopener"><span class="ico">📄</span><span class="txt">'+esc(x.label)+(x.siteNos?'<div class="u">CALS 사업번호 '+esc(x.siteNos.join(", "))+'</div>':'')+'<div class="u">'+esc(x.url)+'</div></span></a>'
          : '<div class="src"><span class="ico">📄</span><span class="txt">'+esc(x.label)+'<div class="u">주소 확인 불가(https/http 아님) — 원문 주소: '+esc(x.url||"")+'</div></span></div>';
      });
      h += '</div>';
    }
    h += '<div class="foot">구간 ID · '+esc(s.id)+'<br>미확인 항목은 추측하지 않고 ‘'+NA+'’으로 표시했습니다.</div>';
    $("#sheetBody").innerHTML = h;
    $("#sheet").classList.add("open");
    $("#sheet").scrollTop = 0;
    document.body.style.overflow = "hidden";
    if(!(opts && opts.silent)) hPush({v:CUR_VIEW, sheet:s.id});
    setTimeout(function(){ initLocCard(s); }, 40);
  }
  $("#sheetBack").addEventListener("click", closeSheet);
  function closeSheet(opts){
    closeZoom();
    $("#sheet").classList.remove("open"); document.body.style.overflow = "";
    $("#sheet").dataset.secId = "";
    if(LOCMAP){ try{ LOCMAP.remove(); }catch(e){} LOCMAP = null; }
    if(!(opts && opts.silent) && history.state && history.state.sheet) history.back();
  }
  document.getElementById("zoomClose").addEventListener("click", closeZoom);
  document.getElementById("zoomBox").addEventListener("click", function(e){ if(e.target.id === "zoomBox") closeZoom(); });
  document.addEventListener("keydown", e => { if(e.key==="Escape") closeSheet(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-sec]");
    if(b) openDetail(b.getAttribute("data-sec"));
  });

