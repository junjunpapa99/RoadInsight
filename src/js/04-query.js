  /* ---------- 조회 탭 ---------- */
  const q = { type:"전체", route:null, keyword:"", status:"전체", sub:"전체", limit:60, all:false };
  let SEC_CO = null;
  function secCompanyText(){
    if(!SEC_CO){
      SEC_CO = new Map();
      INDEX.forEach(function(x){ SEC_CO.set(x.sec, (SEC_CO.get(x.sec)||"")+" "+x.name); });
    }
    return SEC_CO;
  }
  function secHay(s){
    const parts = [s.name, s.fullName, s.routeName, s.routeNo, s.client, s.cheong, s.cheongFull,
                   s.agency, s.agencyShort, s.operator, s.loc, s.region, s.note, s.funding];
    if(s.regions && s.regions.search) parts.push(s.regions.search.join(" "));
    if(s.pd) parts.push(s.pd.siteAddr, s.pd.location, s.pd.workName, s.pd.outline);
    const co = secCompanyText().get(s.id);
    if(co) parts.push(co);
    return parts.filter(Boolean).join(" ").toLowerCase();
  }
  function qBase(){
    let list = SEC.filter(s => q.type==="전체" || s.type===q.type);
    if(q.keyword){
      const k = q.keyword.toLowerCase();
      list = list.filter(s => secHay(s).includes(k));
    }
    return list;
  }
  function qSubMatch(s){
    if(q.sub==="전체") return true;
    if(s.type==="국도") return s.cheong===q.sub;
    if(s.type==="광역도로") return s.agencyShort===q.sub;
    if(s.type==="고속도로") return s.funding===q.sub;
    return false;
  }
  function subChipsHTML(items, cur, attr){
    return items.map(function(it){
      const v = it[0], n = it[1];
      const on = cur===v ? "on sub-"+v : "";
      return '<button '+attr+'="'+esc(v)+'" class="'+on+'">'+esc(v)+
        ' <span style="opacity:.65;font-weight:700">'+n+'</span></button>';
    }).join("");
  }
  function subItemsFor(base, stOk, type){
    if(type==="국도"){
      return [["전체", base.filter(stOk).length]].concat(CHEONGS.map(function(c){
        return [c, base.filter(function(s){ return stOk(s) && s.cheong===c; }).length];
      }));
    }
    if(type==="광역도로"){
      return [["전체", base.filter(stOk).length]].concat(AGENCYS.map(function(a){
        return [a, base.filter(function(s){ return stOk(s) && s.agencyShort===a; }).length];
      }).filter(function(x){ return x[1] > 0; }));
    }
    return [["전체", base.filter(stOk).length],
            ["재정", base.filter(function(s){ return stOk(s) && s.funding==="재정"; }).length],
            ["민자", base.filter(function(s){ return stOk(s) && s.funding==="민자"; }).length]];
  }
  function renderQuery(){
    const base = qBase();
    const byStatus = {
      "전체": base.filter(qSubMatch).length
    };
    ["준공","시공중","설계중","발주예정","검토중"].forEach(function(k){
      byStatus[k] = base.filter(function(s){ return qSubMatch(s) && s.status===k; }).length;
    });
    $("#qStatus").innerHTML = STATUSES.map(function(k){
      return '<button data-st="'+k+'" class="'+(q.status===k?"on":"")+'">'+k+
        ' <span style="opacity:.6;font-weight:700">'+byStatus[k]+'</span></button>';
    }).join("");

    const wrap = $("#qSubWrap");
    if(q.type!=="전체"){
      wrap.style.display = "block";
      $("#qSubLbl").textContent = q.type==="국도" ? "지방국토관리청별" : q.type==="광역도로" ? "발주기관별" : "재정 / 민자";
      const st = function(s){ return q.status==="전체" || s.status===q.status; };
      const items = subItemsFor(base, st, q.type);
      if(!items.some(function(it){ return it[0]===q.sub; })) q.sub = "전체";
      $("#qSub").innerHTML = subChipsHTML(items, q.sub, "data-sub");
    } else {
      wrap.style.display = "none";
      q.sub = "전체";
    }

    const routes = RTS.filter(function(r){ return q.type==="전체" || r.type===q.type; })
      .map(function(r){
        return {r:r, n: base.filter(function(s){
          return s.routeId===r.id && (q.status==="전체" || s.status===q.status) && qSubMatch(s);
        }).length};
      }).filter(function(x){ return x.n > 0; });
    if(q.route && !routes.some(function(x){ return x.r.id===q.route; })) q.route = null;
    $("#qChips").innerHTML = routes.map(function(x){
      const r = x.r, cls = r.type==="고속도로" ? "ex" : r.type==="광역도로" ? "wide" : "nd";
      return '<button class="chip '+cls+(q.route===r.id?' on':'')+'" data-route="'+r.id+'" title="'+esc(r.name)+'">'
        + roadMark(r.type, r.no, r.type==="고속도로" ? 21 : 19)
        + esc(r.shortLabel||r.name)
        + '<span class="num">'+x.n+'</span></button>';
    }).join("") || '<div class="empty" style="padding:8px 10px;font-size:12px">조건에 맞는 노선이 없습니다.</div>';

    const filtered = base.filter(function(s){
      return (q.status==="전체" || s.status===q.status) && qSubMatch(s);
    });
    let h = "";
    if(q.route){
      const r = routeById.get(q.route);
      const ss = filtered.filter(function(s){ return s.routeId===q.route; });
      h = '<div class="sec-title">'+esc(r.name)+' · '+ss.length+'개 구간</div>'
        + (ss.length ? ss.map(secCard).join("") : '<div class="empty">조건에 맞는 구간이 없습니다.</div>');
    } else if(q.all){
      const hits = filtered.slice(0, q.limit);
      h = '<div class="sec-title">전체 사업 ' + filtered.length + '건</div>'
        + '<div class="cnt-note">검색어·사업 상태·청별·노선 필터를 모두 초기화한 전체 목록입니다.</div>'
        + (hits.length ? hits.map(secCard).join("") : '<div class="empty"><div class="big">📋</div>수록된 사업이 없습니다.</div>')
        + (filtered.length > hits.length ? '<button class="more-btn" data-qmore="1">더 보기 · '+hits.length+' / '+filtered.length+'건</button>' : '');
    } else if(q.keyword || q.status!=="전체" || q.sub!=="전체"){
      const tags = [];
      if(q.keyword) tags.push("'"+q.keyword+"'");
      if(q.status!=="전체") tags.push(q.status);
      if(q.sub!=="전체") tags.push(q.sub);
      const hits = filtered.slice(0, q.limit);
      h = '<div class="sec-title">'+(q.keyword?"검색":"필터")+' 결과 · '+(tags.length?esc(tags.join(" · "))+" · ":"")+filtered.length+'건'
        + '</div>'
        + (hits.length ? hits.map(secCard).join("") : '<div class="empty"><div class="big">📋</div>조건에 맞는 구간이 없습니다.</div>')
        + (filtered.length > hits.length
            ? '<button class="more-btn" data-qmore="1">더 보기 · '+hits.length+' / '+filtered.length+'건</button>'
            : (filtered.length > 60 ? '<div class="cnt-note" style="text-align:center;margin-top:8px">전체 '+filtered.length+'건을 모두 표시했습니다.</div>' : ''));
    } else {
      const scope = SEC.filter(function(s){ return q.type==="전체" || s.type===q.type; });
      const order = scope.filter(function(s){ return s.status==="발주예정"; })
        .sort(function(a,b){ return (b.estCostEok||0)-(a.estCostEok||0); });
      const plan = scope.filter(function(s){ return s.status==="설계중"; });
      plan.sort(function(a,b){ return (a.type==="고속도로"?0:1) - (b.type==="고속도로"?0:1); });
      const live = scope.filter(function(s){ return s.type==="고속도로" && s.status==="시공중"; }).slice(0,4);
      h = '<div class="empty" style="padding:14px 10px 2px"><div class="big">🔍</div>노선을 선택하거나 위 필터로 구간을 걸러 보세요.'
        + '<div style="margin-top:8px;font-size:11.5px;color:#9ca3af">수록 '+ST.total+'개 구간 · 고속도로 '+ST.byType["고속도로"]+' · 일반국도 '+ST.byType["국도"]+' · 광역·간선 '+ST.byType["광역도로"]+'</div></div>';
      h += '<div class="sec-title">🟪 발주·입찰 진행 사업 (발주예정 '+order.length+'건)'
        + (order.length>4?' · 금액순 4건':'')+'</div>'
        + order.slice(0,4).map(secCard).join("");
      h += '<div class="sec-title">🟦 설계·타당성 진행 사업 ('+plan.length+'건)'
        + (plan.length>5?' · 주요 5건':'')+'</div>' + plan.slice(0,5).map(secCard).join("");
      h += '<div class="sec-title">🟧 지금 공사 중인 고속도로</div>' + live.map(secCard).join("");
      h += '<div class="hint" style="margin-top:10px"><b>이렇게 찾으세요</b><br>'
        + '· <b>상태</b> 칩으로 준공·시공중·설계중·발주예정을 바로 걸러 볼 수 있습니다.<br>'
        + '· <b>국도</b>는 청별(서울·원주·대전·익산·부산), <b>고속도로</b>는 재정·민자로 나눠 볼 수 있습니다.<br>'
        + '· <b>광역도로</b>는 새만금청·행복청·LH·인천공항·한국공항·가덕도공단·새만금공사별로 걸러 볼 수 있습니다.<br>'
        + '· 구간을 누르면 <b>위치도</b>와 카카오·네이버지도 바로가기가 열립니다.</div>';
    }
    $("#qSections").innerHTML = h;
  }
  $$("#qSeg button").forEach(b => b.addEventListener("click", () => {
    $$("#qSeg button").forEach(x => x.classList.remove("on"));
    b.classList.add("on"); q.type = b.dataset.type; q.sub = "전체"; q.route = null; q.limit = 60; q.all = false; renderQuery();
  }));
  $("#qStatus").addEventListener("click", e => {
    const b = e.target.closest("[data-st]"); if(!b) return;
    q.status = b.getAttribute("data-st"); q.limit = 60; q.all = false; renderQuery();
  });
  $("#qSub").addEventListener("click", e => {
    const b = e.target.closest("[data-sub]"); if(!b) return;
    q.sub = b.getAttribute("data-sub"); q.route = null; q.limit = 60; q.all = false; renderQuery();
  });
  $("#qSearch").addEventListener("input", e => { q.keyword = e.target.value.trim(); q.limit = 60; q.all = false; renderQuery(); });
  $("#qSections").addEventListener("click", e => {
    const b = e.target.closest("[data-qmore]"); if(!b) return;
    q.limit += 60; renderQuery();
  });
  $("#qChips").addEventListener("click", e => {
    const b = e.target.closest("[data-route]"); if(!b) return;
    const id = b.getAttribute("data-route");
    q.route = (q.route===id) ? null : id;
    q.limit = 60; q.all = false; renderQuery();
    if(q.route) window.scrollTo({top: 0, behavior:"smooth"});
  });

