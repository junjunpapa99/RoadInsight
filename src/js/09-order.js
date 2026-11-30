  /* ================= v1.9 · 발주 계획 ================= */
  const PLAN_ROWS = (DATA.tenderPlans || []).map(function(p){
    return {p:p, s:secById.get(p.secId) || null};
  }).filter(function(x){ return x.s; });
  const ORD = {year:"전체", month:"전체", agency:"전체", type:"전체", field:"전체", stage:"전체",
               amountKind:"전체", sort:"date", mode:"list", limit:60, calYear:null, mOpen:{}};
  function planDateInfo(p){
    if(p.dateKind === "month" && p.year) return {cls:"", text:p.year + "." + ("0"+p.month).slice(-2)};
    if(p.dateKind === "year") return {cls:"undecided", text:(p.year ? p.year + "년 (월 미정)" : "일정 미정")};
    return {cls:"none", text:"자료 없음"};
  }
  function planLabel(p){
    return (p.fieldLabel || p.field || "발주분야 미확인");
  }
  function planStageLabel(p){ return p.stage || "미확인"; }
  function ordOrdered(){
    let list = PLAN_ROWS.slice();
    if(ORD.year !== "전체"){
      list = list.filter(function(x){
        if(ORD.year === "미정") return x.p.year == null;
        return String(x.p.year) === ORD.year;
      });
    }
    if(ORD.month !== "전체"){
      list = list.filter(function(x){ return String(x.p.month) === ORD.month; });
    }
    if(ORD.agency !== "전체") list = list.filter(function(x){ return (x.p.agency || x.s.client || x.s.agency || "") === ORD.agency; });
    if(ORD.type !== "전체") list = list.filter(function(x){ return x.s.type === ORD.type; });
    if(ORD.field !== "전체") list = list.filter(function(x){ return x.p.field === ORD.field; });
    if(ORD.stage !== "전체") list = list.filter(function(x){ return planStageLabel(x.p) === ORD.stage; });
    if(ORD.amountKind !== "전체") list = list.filter(function(x){ return (x.p.amountKind || "자료 없음") === ORD.amountKind; });
    return list;
  }
  function ordSorted(list){
    const arr = list.slice();
    if(ORD.sort === "amount"){
      arr.sort(function(a,b){
        const ka = a.p.amountKind || "\uFFFF", kb = b.p.amountKind || "\uFFFF";
        if(ka !== kb) return ka < kb ? -1 : 1;
        return (b.p.amountEok||-1) - (a.p.amountEok||-1);
      });
    } else {
      arr.sort(function(a,b){
        const ka = a.p.year ? a.p.year*100 + (a.p.month||0) : 999999;
        const kb = b.p.year ? b.p.year*100 + (b.p.month||0) : 999999;
        return ka - kb;
      });
    }
    return arr;
  }
  function fillSelect(el, items, cur){
    el.innerHTML = items.map(function(x){
      return '<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>';
    }).join("");
    el.value = items.some(function(x){ return x[0] === cur; }) ? cur : items[0][0];
    return el.value;
  }
  function renderOrderFilters(){
    const yCnt = new Map();
    PLAN_ROWS.forEach(function(x){ const k = x.p.year ? String(x.p.year) : "미정"; yCnt.set(k, (yCnt.get(k)||0)+1); });
    const years = Array.from(yCnt.keys()).sort().map(function(y){ return [y, y === "미정" ? "연도 미정 ("+yCnt.get(y)+")" : y + "년 ("+yCnt.get(y)+")"]; });
    ORD.year = fillSelect($("#ordYear"), [["전체","전체 ("+PLAN_ROWS.length+")"]].concat(years), ORD.year);
    const mBase = PLAN_ROWS.filter(function(x){
      if(ORD.year === "전체") return true;
      if(ORD.year === "미정") return x.p.year == null;
      return String(x.p.year) === ORD.year;
    });
    const mCnt = new Map();
    mBase.forEach(function(x){ if(x.p.month) mCnt.set(x.p.month, (mCnt.get(x.p.month)||0)+1); });
    const months = Array.from(mCnt.keys()).sort(function(a,b){ return a-b; }).map(function(m){ return [String(m), m + "월 ("+mCnt.get(m)+")"]; });
    ORD.month = fillSelect($("#ordMonth"), [["전체","전체"]].concat(months), ORD.month);
    const ags = Array.from(new Set(PLAN_ROWS.map(function(x){ return x.p.agency || x.s.client || x.s.agency; }).filter(Boolean)))
      .sort(function(a,b){ return String(a).localeCompare(String(b),"ko"); });
    ORD.agency = fillSelect($("#ordAgency"), [["전체","전체"]].concat(ags.map(function(a){ return [a, a]; })), ORD.agency);
    const fieldLabel = {기본설계:"기본설계", 실시설계:"실시설계", 설계:"설계(기본·실시 통합)", 시공:"시공", 건설사업관리:"건설사업관리"};
    const fieldAll = ["기본설계","실시설계","설계","시공","건설사업관리"];
    ORD.field = fillSelect($("#ordField"), [["전체","전체"]].concat(fieldAll.map(function(f){
      const n = PLAN_ROWS.filter(function(x){ return x.p.field === f; }).length;
      return [f, fieldLabel[f] + " (" + n + ")"];
    })), ORD.field);
    const types = [["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]].filter(function(t){
      return PLAN_ROWS.some(function(x){ return x.s.type === t[0]; });
    });
    ORD.type = fillSelect($("#ordType"), [["전체","전체"]].concat(types), ORD.type);
    const stageLabel = {"발주계획":"발주계획","사전규격":"사전규격","입찰공고":"입찰공고","계약":"계약","미확인":"미확인","검토":"검토 단계"};
    const stageAll = ["발주계획","사전규격","입찰공고","계약","미확인","검토"];
    ORD.stage = fillSelect($("#ordStage"), [["전체","전체"]].concat(stageAll.map(function(s){
      const n = PLAN_ROWS.filter(function(x){ return planStageLabel(x.p) === s; }).length;
      return [s, stageLabel[s] + " (" + n + ")"];
    })), ORD.stage);
    const akCnt = new Map();
    PLAN_ROWS.forEach(function(x){ const k = x.p.amountKind || "자료 없음"; akCnt.set(k, (akCnt.get(k)||0)+1); });
    const aks = Array.from(akCnt.keys()).sort(function(a,b){ return akCnt.get(b)-akCnt.get(a); });
    ORD.amountKind = fillSelect($("#ordAmountKind"), [["전체","전체 ("+PLAN_ROWS.length+")"]].concat(aks.map(function(k){
      return [k, k + " (" + akCnt.get(k) + ")"];
    })), ORD.amountKind);
  }
  function ordCardHTML(x){
    const p = x.p, s = x.s;
    const di = planDateInfo(p);
    const amount = p.amountEok ? fmtCost(p.amountEok) : "공개자료 없음";
    return '<div class="ord-card" role="button" tabindex="0" data-plan="'+esc(p.id)+'">'
      + '<div class="ord-top"><span class="ord-date '+di.cls+'">'+esc(di.text)+'</span>'
      + (p.tentative?'<span class="ord-tag">잠정·예정</span>':'')
      + '<span class="ord-tag field">'+esc(planLabel(p))+'</span>'
      + '<span class="ord-tag stage'+(planStageLabel(p)==="미확인"?' na':'')+'">'+esc(planStageLabel(p))+'</span></div>'
      + '<div class="ord-name">'+esc(s.name)+'</div>'
      + '<div class="ord-ag">'+esc(p.agency || s.client || s.agency || "발주기관 미확인")+' · '+esc(typeLabel(s.type))+'</div>'
      + '<div class="ord-kv">'
      + '<div><span>금액</span><b>'+(p.amountEok?esc(amount):"공개자료 없음")+'</b></div>'
      + '<div><span>금액 종류</span><b>'+esc(p.amountKind || "자료 없음")+'</b></div>'
      + '<div class="full"><span>발주 예정일</span><b>'+esc(p.dateText || "자료 없음")+'</b></div>'
      + '<div class="full"><span>출처</span><b>'+esc(p.source || "공개자료 없음")+'</b></div>'
      + '</div>'
      + (function(){ const ms = (typeof planMilestones === "function") ? planMilestones(p) : []; return ms.length ? '<div class="ord-ms">'+ms.map(function(m){ return '<span>'+esc(m.k)+' '+esc(m.v)+'</span>'; }).join("")+'</div>' : ''; })()
      + (p.note?'<div class="cnote" style="margin:8px 0 0">· '+esc(p.note)+'</div>':'')
      + '<div style="margin-top:7px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<button type="button" class="more-link" data-plan="'+esc(p.id)+'" style="padding:0;color:#6d28d9">발주계획 상세 ›</button>'
      + (p.sourceUrl?'<a href="'+esc(safeUrl(p.sourceUrl)||"#")+'" target="_blank" rel="noopener" style="font-size:10.5px;font-weight:800;color:#2563eb;text-decoration:none">출처 원문 열기 ↗</a>':'')
      + '</div></div>';
  }
  function renderOrderBody(){
    const list = ordSorted(ordOrdered());
    $("#ordCount").textContent = "발주계획 " + list.length + "건";
    if(ORD.mode === "cal"){
      const years = Array.from(new Set(list.map(function(x){ return x.p.year ? String(x.p.year) : "미정"; }))).sort();
      let y = ORD.calYear && years.indexOf(String(ORD.calYear)) >= 0 ? String(ORD.calYear) : (years[0] || "미정");
      ORD.calYear = y;
      const sel = list.filter(function(x){ return (x.p.year ? String(x.p.year) : "미정") === y; });
      let h = '<div class="cal-year"><div class="filters" id="ordCalYears">'+years.map(function(v){
            return '<button data-cyear="'+esc(v)+'" class="'+(v===y?"on":"")+'">'+esc(v === "미정" ? "연도 미정" : v+"년")+'</button>';
          }).join("")+'</div></div>';
      if(y === "미정"){
        h += '<div class="ord-list">'+sel.map(ordCardHTML).join("")+'</div>';
      } else {
        h += '<div class="ord-cal">';
        const openKey = function(m){ return y + "-" + m; };
        for(let m=1; m<=12; m++){
          const items = sel.filter(function(x){ return x.p.month === m; });
          const open = !!ORD.mOpen[openKey(m)];
          const shown = open ? items : items.slice(0,3);
          h += '<div class="cal-m"><h4><span>'+m+'월</span><span>'+items.length+'</span></h4>'
            + (items.length ? shown.map(function(x){
                return '<button class="cal-item" type="button" data-plan-sec="'+esc(x.s.id)+'"><b>'+esc(x.s.name)+'</b>'
                  + '<span>'+esc(planLabel(x.p))+' · '+(x.p.amountEok?esc(fmtCost(x.p.amountEok)):"금액 미확인")+'</span></button>';
              }).join("") : '<div class="cal-empty">–</div>')
            + (items.length>3 && !open ? '<button class="cal-more" type="button" data-cmore="'+m+'">전체 '+items.length+'건 보기 ▾</button>' : '')
            + (items.length>3 && open ? '<button class="cal-more" type="button" data-cmore="'+m+'">접기 ▴</button>' : '')
            + '</div>';
        }
        h += '</div>';
        const undated = sel.filter(function(x){ return x.p.dateKind === "year"; });
        h += '<div class="cal-undated"><h4>연도만 확인 · 월 미정 ('+undated.length+'건)</h4>'
          + (undated.length ? undated.map(function(x){
              return '<button class="cal-item" type="button" data-plan-sec="'+esc(x.s.id)+'"><b>'+esc(x.s.name)+'</b>'
                + '<span>'+esc(x.p.dateText||"연도만 확인")+' · '+esc(planLabel(x.p))+' · '+(x.p.amountEok?esc(fmtCost(x.p.amountEok)):"금액 미확인")+'</span></button>';
            }).join("") : '<div class="cal-empty">월 미정 발주계획이 없습니다.</div>')
          + '</div>';
      }
      $("#ordBody").innerHTML = h;
      const ybar = document.getElementById("ordCalYears");
      if(ybar) ybar.addEventListener("click", function(e){
        const b = e.target.closest("[data-cyear]"); if(!b) return;
        ORD.calYear = b.getAttribute("data-cyear"); renderOrderBody();
      });
      const cbar = document.getElementById("ordBody");
      if(cbar && !cbar.__cmBound){
        cbar.__cmBound = true;
        cbar.addEventListener("click", function(e){
          const b = e.target.closest("[data-cmore]"); if(!b) return;
          const k = String(ORD.calYear) + "-" + b.getAttribute("data-cmore");
          ORD.mOpen[k] = !ORD.mOpen[k];
          renderOrderBody();
        });
      }
      return;
    }
    const hits = list.slice(0, ORD.limit);
    let obody = "";
    if(!hits.length){
      obody = '<div class="empty"><div class="big">📅</div>조건에 맞는 발주계획이 없습니다.<br><span style="font-size:11.5px">발주연도·발주기관 필터를 확인하세요.</span></div>';
    } else if(ORD.sort === "amount"){
      const gm = new Map();
      hits.forEach(function(x){ const k = x.p.amountKind || "금액 종류 자료 없음"; if(!gm.has(k)) gm.set(k, []); gm.get(k).push(x); });
      obody = '<div class="map-linenote" style="margin:0 0 8px">· 금액 종류가 다른 발주계획은 같은 기준으로 비교하지 않습니다. <b>금액 종류별로 묶어</b> 각각 금액 내림차순으로 표시합니다.</div>'
        + Array.from(gm.keys()).map(function(k){
            return '<div class="sec-title" style="margin-top:10px">'+esc(k)+' <span style="color:#9ca3af;font-weight:800">'+gm.get(k).length+'건</span></div>'
              + '<div class="ord-list">'+gm.get(k).map(ordCardHTML).join("")+'</div>';
          }).join("");
    } else {
      obody = '<div class="ord-list">'+hits.map(ordCardHTML).join("")+'</div>';
    }
    $("#ordBody").innerHTML = obody
      + (list.length>hits.length?'<button class="more-btn" data-omore="1">더 보기 · '+hits.length+' / '+list.length+'건</button>':'');
  }
  function renderOrder(){
    $("#ordBiz").textContent = new Set(PLAN_ROWS.map(function(x){ return x.s.id; })).size;
    renderOrderFilters();
    $$("#ordSort button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-sort") === ORD.sort); });
    $$("#ordMode button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-mode") === ORD.mode); });
    renderOrderBody();
  }
  (function bindOrder(){
    ["ordYear","ordMonth","ordAgency","ordField","ordType","ordStage","ordAmountKind"].forEach(function(id){
      document.getElementById(id).addEventListener("change", function(e){
        const tail = id.replace("ord","");
        const key = tail.charAt(0).toLowerCase() + tail.slice(1);
        ORD[key] = e.target.value;
        if(key === "year") ORD.month = "전체";
        renderOrder();
      });
    });
    $("#ordSort").addEventListener("click", function(e){
      const b = e.target.closest("[data-sort]"); if(!b) return;
      ORD.sort = b.getAttribute("data-sort"); renderOrder();
    });
    $("#ordMode").addEventListener("click", function(e){
      const b = e.target.closest("[data-mode]"); if(!b) return;
      ORD.mode = b.getAttribute("data-mode"); renderOrder();
    });
    $("#ordBody").addEventListener("click", function(e){
      if(e.target.closest("a")) return;
      if(e.target.closest("[data-omore]")){ ORD.limit += 60; renderOrderBody(); return; }
      const pl = e.target.closest("[data-plan]");
      if(pl){ openPlanDetail(pl.getAttribute("data-plan")); return; }
      const c = e.target.closest("[data-plan-sec]");
      if(c){ openDetail(c.getAttribute("data-plan-sec")); }
    });
    $("#ordBody").addEventListener("keydown", function(e){
      if(e.key !== "Enter") return;
      const pl = e.target.closest("[data-plan]");
      if(pl){ e.preventDefault(); openPlanDetail(pl.getAttribute("data-plan")); return; }
      const c = e.target.closest("[data-plan-sec]");
      if(c){ e.preventDefault(); openDetail(c.getAttribute("data-plan-sec")); }
    });
  })();

  /* ================= v1.9 · 통계 분석 ================= */


