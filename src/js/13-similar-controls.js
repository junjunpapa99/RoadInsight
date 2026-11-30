  /* ================= 3. 유사 사업 비교 ================= */
  const SIM = {
    type:"전체", kind:"전체", kmMin:"", kmMax:"", lanes:"전체", speed:"전체", agency:"전체",
    yearFrom:"", yearTo:"", status:"전체", bridge:"전체", ck:"전체", costMin:"", costMax:"",
    sel:[], limit:30, view:"table", msg:""
  };
  function simSelReset(){ SIM.sel = []; }
  function simSelHas(id){ return SIM.sel.indexOf(id) >= 0; }
  function simSelToggle(id){
    SIM.msg = "";
    const i = SIM.sel.indexOf(id);
    if(i >= 0){ SIM.sel.splice(i,1); }
    else {
      if(SIM.sel.length >= 5){ SIM.msg = "비교는 최대 5개 사업까지 선택할 수 있습니다. 하나를 해제한 뒤 선택하세요."; return; }
      SIM.sel.push(id);
    }
  }
  function simOpts(pairs, cur){
    return pairs.map(function(p){
      return '<option value="'+esc(p[0])+'"'+(String(cur)===String(p[0])?" selected":"")+'>'+esc(p[1])+'</option>';
    }).join("");
  }
  function simSelF(label, key, pairs, cur, na){
    return '<label class="sim-f'+(na?" na":"")+'"><span>'+esc(label)+(na?' <b class="fna">자료 미확인</b>':'')+'</span>'
      + '<select data-simkey="'+key+'"'+(na?" disabled":"")+'>'+simOpts(pairs, cur)+'</select></label>';
  }
  function simInpF(label, key, val, ph, dis, note){
    return '<label class="sim-f'+(dis?" na":"")+'"><span>'+esc(label)+(note?' <b class="fna">'+esc(note)+'</b>':'')+'</span>'
      + '<input type="number" inputmode="decimal" min="0" data-simkey="'+key+'" value="'+esc(val)+'" placeholder="'+esc(ph||"")+'"'+(dis?" disabled":"")+'></label>';
  }
  function costOf(s, kind){
    const list = (s.costs || []).filter(function(c){ return c.kind === kind && nz(c.eok) !== null && +c.eok > 0; });
    if(!list.length) return null;
    if(list.length > 1) return {eok:null, kind:kind, quality:list[0].quality || "", basis:list[0].basis || "", multi:true, n:list.length};
    return {eok:+list[0].eok, kind:kind, quality:list[0].quality || "", basis:list[0].basis || "", multi:false, n:1};
  }
  function mainCost(s){
    const c = primaryCost(s);
    if(!c || nz(c.eok) === null) return null;
    return {eok:+c.eok, kind:c.kind || "금액", quality:c.quality || "", basis:c.basis || "", multi:false, n:1};
  }
  function simCost(s){ return SIM.ck === "전체" ? mainCost(s) : costOf(s, SIM.ck); }
  function costDisplay(s){
    const cm = costMeta(s);
    if(!cm.items.length) return null;
    if(cm.items.length === 1) return fmtNum(cm.items[0].eok) + "억원 (" + cm.items[0].kind + (cm.items[0].certainty === "추정" ? "·추정" : "") + ")";
    return cm.items.map(function(it){ return it.kind + " " + fmtNum(it.eok) + "억원"; }).join(" · ") + " (복수 기록 · 선택 안 함)";
  }
  function partyNames(s){
    const names = [];
    const add = function(list){ (list||[]).forEach(function(o){ if(o && o.name && names.indexOf(o.name) < 0) names.push(o.name); }); };
    const c = s.construction || {};
    add(c.orgs);
    (c.units||[]).forEach(function(u){ add(u.orgs); });
    add(s.detailDesign && s.detailDesign.orgs);
    add(s.basicDesign && s.basicDesign.orgs);
    return names;
  }
  function cmpValue(s, key){
    const sp = specOf(s);
    switch(key){
      case "name": return s.name;
      case "route": {
        const r = routeById.get(s.routeId);
        const nm = (r && r.name) || s.routeName || "";
        return nm + (s.routeNo && s.routeNo !== "예정" ? " (" + typeLabel(s.type) + " " + s.routeNo + "호선)" : "");
      }
      case "org": return s.client || s.agency || null;
      case "km": return nz(s.km) === null ? null : fmtNum(s.km, 2) + "km";
      case "lanes": return sp.lanes ? sp.lanes + "차로" : null;
      case "speed": return sp.speed === null ? null : sp.speed + " km/h";
      case "width": return sp.width === null ? null : sp.width + " m";
      case "bridge": return sp.bN === null ? null : (sp.bN + "개소" + (sp.bM !== null ? " / " + fmtNum(sp.bM) + "m" : " / 연장 미확인"));
      case "tunnel": return sp.tuN === null ? null : (sp.tuN + "개소" + (sp.tuM !== null ? " / " + fmtNum(sp.tuM) + "m" : " / 연장 미확인"));
      case "ratio": { const rt = specRatioInfo(s); return rt.text || null; }
      case "cost": {
        const cd = costDisplay(s);
        if(cd) return cd;
        const c = simCost(s);
        return c ? (fmtNum(c.eok) + "억원 (" + c.kind + (c.quality === "추정" ? "·추정" : "") + ")") : null;
      }
      case "design": return sp.design || null;
      case "build": return sp.build || null;
      case "parties": {
        const n = partyNames(s);
        if(!n.length) return null;
        return n.slice(0,4).join(", ") + (n.length > 4 ? " 외 " + (n.length-4) + "곳" : "");
      }
      default: return null;
    }
  }
  const CMP_ROWS = [
    ["사업명","name"],["노선명","route"],["발주기관","org"],["사업연장","km"],
    ["차로 수","lanes"],["설계속도","speed"],["도로 폭원","width"],["교량","bridge"],["터널","tunnel"],["교량·터널 비율","ratio"],
    ["사업비","cost"],["설계기간","design"],["공사기간","build"],["참여업체","parties"]
  ];
  function simSelBarHTML(){
    return '<div class="sim-selbar"><b>선택 사업 <span class="n">'+SIM.sel.length+'</span> / 5건</b>'
      + '<span style="font-size:10.5px;color:#4338ca">'+esc(SIM.msg || "검색 결과에서 최대 5개까지 선택")+'</span>'
      + '<span style="display:flex;gap:6px"><button type="button" class="ghost" data-simclear="1">선택 해제</button>'
      + '<button type="button" data-simgo="1">선택 사업 비교 보기</button></span></div>';
  }
  function renderSimilar(){
    const f = document.getElementById("simFilters");
    if(f) f.innerHTML = simFiltersHTML();
    renderSimBody();
    const xb = document.getElementById("xbarSim");
    if(xb && !xb.innerHTML) xb.innerHTML = xlsxBarHTML("sim");
  }
  /* ================= 4. 단위 사업비 분석 ================= */
  const UC_KINDS = [["총사업비","총사업비"],["공사비","공사비"],["건설비","건설비"],["도급액","도급액"],["설계비","설계비"]];
  let UC_CUR = "공사비";


  /* 단위 공사비 직접 계산 */
  document.addEventListener("input", function(e){
    const i = e.target.closest && e.target.closest(".uc-calc");
    if(!i) return;
    const box = i.closest(".uc-calcbox");
    if(!box) return;
    const kmEl = box.querySelector('.uc-calc[data-c="km"]');
    const costEl = box.querySelector('.uc-calc[data-c="cost"]');
    const km = kmEl ? parseFloat(kmEl.value) : NaN;
    const cost = costEl ? parseFloat(costEl.value) : NaN;
    const out = box.querySelector(".uc-out");
    if(!out) return;
    if(isFinite(km) && isFinite(cost) && km > 0){
      const v = cost / km;
      out.innerHTML = fmtNum(Math.round(v*10)/10, 1) + ' <small>억원/km</small>';
    } else {
      out.innerHTML = '— <small>억원/km</small>';
    }
  });

  /* ================= 5. 관심/유사 화면 공통 이벤트 ================= */
  document.addEventListener("click", function(e){
    const f = e.target.closest("[data-fav]");
    if(f){
      e.preventDefault(); e.stopPropagation();
      if(CUR_VIEW === "interest" && e.target.closest(".fav-item .side") && e.target.closest("[data-fav]")){
        const id = f.getAttribute("data-fav");
        const i = FAV.indexOf(id);
        if(i >= 0){ FAV.splice(i,1); favSave(); renderInterest(); }
        return;
      }
      favToggle(f.getAttribute("data-fav"));
      return;
    }
  }, true);
  document.addEventListener("keydown", function(e){
    if(e.key !== "Enter" && e.key !== " ") return;
    const f = e.target.closest && e.target.closest('.fav-mini[role="button"]');
    if(f){ e.preventDefault(); favToggle(f.getAttribute("data-fav")); }
  });

  /* 발주계획 연결(관심 사업에서) */
  document.addEventListener("click", function(e){
    const p = e.target.closest("[data-plans]");
    if(!p) return;
    e.preventDefault(); e.stopPropagation();
    const s = secById.get(p.getAttribute("data-plans"));
    if(s) openDetail(s.id);
  }, true);


