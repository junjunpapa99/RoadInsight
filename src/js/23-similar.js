  /* ================= 7. 유사 사업 분석 v2.2 (가중치) ================= */
  const SIMW_DEFAULT = {type:20, kind:20, km:15, lanes:15, br:15, sp:10, cost:5};
  const SIMW_LABEL = {type:"도로 유형", kind:"신설·확장·개량", km:"사업연장", lanes:"차로 수",
                      br:"교량·터널 비율", sp:"설계속도·폭원", cost:"동일 기준 사업비"};
  let SIMW = Object.assign({}, SIMW_DEFAULT);
  Object.assign(SIM, {matchType:false, matchKind:false, noCost:false});
  function simWeightTotal(){ return Object.keys(SIMW_DEFAULT).reduce(function(a,k){ return a + (+SIMW[k]||0); }, 0); }
  function simActiveKeys(){
    return Object.keys(SIMW_DEFAULT).filter(function(k){ return (+SIMW[k]||0) > 0 && !(k === "cost" && SIM.noCost); });
  }
  function simWeightsHTML(){
    let h = '<div class="wt-grid">';
    Object.keys(SIMW_DEFAULT).forEach(function(k){
      h += '<label class="sim-f"><span>'+esc(SIMW_LABEL[k])+' <b style="color:#9ca3af">%</b></span>'
        + '<input type="number" min="0" max="100" step="1" data-wkey="'+k+'" value="'+(SIMW[k])+'"></label>';
    });
    h += '</div>';
    const tot = simWeightTotal();
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">'
      + '<span data-wtotal style="font-size:10.5px;font-weight:800;color:'+(Math.round(tot)===100?'#15803d':'#b45309')+'">가중치 합 '+tot+'%'+(Math.round(tot)===100?'':' · 100%로 맞추면 그대로, 아니면 합계 기준으로 재정규화')+'</span>'
      + '<button type="button" class="qbtn" data-wreset="1">가중치 초기화</button></div>';
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:7px;font-size:11px;font-weight:700;color:#374151">'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="matchType"'+(SIM.matchType?' checked':'')+'> 도로 유형 일치</label>'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="matchKind"'+(SIM.matchKind?' checked':'')+'> 사업 구분 일치</label>'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="noCost"'+(SIM.noCost?' checked':'')+'> 사업비 제외 검색</label>'
      + '<span style="font-size:10px;color:#9ca3af;font-weight:700">일치 조건은 검색 결과에서 기준 사업을 먼저 선택하면 적용됩니다.</span></div>';
    return h;
  }
  function simFiltersHTML(){
    const types = [["전체","전체"],["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]];
    const kinds = [["전체","전체"],["신설","신설"],["확장","확장"],["개량","개량"],["미확인","미확인"]];
    const kindCnt = {};
    SEC.forEach(function(s){ const k = specOf(s).kind || "미확인"; kindCnt[k] = (kindCnt[k]||0)+1; });
    const kindPairs = kinds.map(function(p){ return [p[0], p[0]==="전체" ? "전체" : p[1]+" ("+(kindCnt[p[0]]||0)+")"]; });
    const lanesVals = uniqNums(SEC.map(function(s){ return specOf(s).lanes; })).sort(function(a,b){ return laneNum(a)-laneNum(b); });
    const speedVals = uniqNums(SEC.map(function(s){ return specOf(s).speed; })).sort(function(a,b){ return a-b; });
    const ags = Array.from(new Set(SEC.map(function(s){ return s.client || s.agency; }).filter(Boolean))).sort(koSort);
    const statuses = [["전체","전체"]].concat(STATUS_ORDER.slice().reverse().map(function(k){
      const n = SEC.filter(function(s){ return s.status === k; }).length;
      return [k, k+" ("+n+")"];
    }));
    const costKinds = Array.from(new Set(SEC.reduce(function(a,s){ return a.concat((s.costs||[]).map(function(c){ return c.kind; })); }, [])));
    const ckPairs = [["전체","전체(선택 안 함)"]].concat(costKinds.map(function(k){
      const n = SEC.filter(function(s){ return (s.costs||[]).some(function(c){ return c.kind===k; }); }).length;
      return [k, k+" ("+n+")"];
    }));
    let h = "";
    h += '<div class="sim-row">';
    h += simSelF("도로 유형", "type", types, SIM.type);
    h += simSelF("사업 구분", "kind", kindPairs, SIM.kind);
    h += simInpF("사업연장 최소(km)", "kmMin", SIM.kmMin, "예: 5");
    h += simInpF("사업연장 최대(km)", "kmMax", SIM.kmMax, "예: 50");
    h += '</div><div class="sim-row">';
    h += simSelF("차로 수", "lanes", [["전체","전체"]].concat(lanesVals.map(function(v){ return [v, v+"차로"]; })), SIM.lanes, !lanesVals.length);
    h += simSelF("설계속도", "speed", [["전체","전체"]].concat(speedVals.map(function(v){ return [v, v+" km/h"]; })), SIM.speed, !speedVals.length);
    h += simSelF("발주기관", "agency", [["전체","전체"]].concat(ags.map(function(a){ return [a,a]; })), SIM.agency);
    h += simSelF("사업 추진 상태", "status", statuses, SIM.status);
    h += '</div><div class="sim-row">';
    h += simInpF("시행연도 (부터)", "yearFrom", SIM.yearFrom, "예: 2015");
    h += simInpF("시행연도 (까지)", "yearTo", SIM.yearTo, "예: 2026");
    h += simSelF("교량·터널 조건", "bridge", [["전체","전체"],["교량 확인","교량 제원 확인"],["교량 미확인","교량 제원 미확인"],["터널 확인","터널 제원 확인"],["터널 미확인","터널 제원 미확인"],["비율20","교량+터널 비율 20% 이상"]], SIM.bridge);
    h += simSelF("사업비 종류", "ck", ckPairs, SIM.ck);
    h += '</div><div class="sim-row">';
    h += simInpF("사업비 최소(억원)", "costMin", SIM.costMin, "예: 500", SIM.ck==="전체"||SIM.noCost, SIM.noCost?"사업비 제외":(SIM.ck==="전체"?"종류 선택 시":""));
    h += simInpF("사업비 최대(억원)", "costMax", SIM.costMax, "예: 5000", SIM.ck==="전체"||SIM.noCost, SIM.noCost?"사업비 제외":(SIM.ck==="전체"?"종류 선택 시":""));
    h += '<div class="sim-f" style="justify-content:flex-end"><span>선택 사업</span><div style="font-size:11.5px;font-weight:800;color:#3730a3;padding:8px 0">'+SIM.sel.length+' / 5건</div></div>';
    h += '<div class="sim-f" style="justify-content:flex-end"><span>비교 보기</span><div class="sim-tabs" style="margin:0" id="simViewTabs">'
      + '<button type="button" data-sview="table" class="'+(SIM.view==="table"?"on":"")+'">가로 표</button>'
      + '<button type="button" data-sview="card" class="'+(SIM.view==="card"?"on":"")+'">카드</button></div></div>';
    h += '</div>';
    h += '<div class="sim-row" style="display:block"><div style="font-size:11px;font-weight:900;color:#374151;margin:2px 0 2px">유사도 가중치 <span style="font-weight:700;color:#9ca3af">(기본값 · 변경 가능 · 0%는 평가 제외)</span></div>'+simWeightsHTML()+'</div>';
    h += '<div class="mc-note" style="margin:6px 0 0">· 미확인 항목은 유사도 계산에서 빼고, <b>평가에 참여한 항목의 가중치 합</b>으로 자료 충족률을 계산합니다(재정규화). 사업비 제외 옵션을 켜거나 가중치를 0으로 두면 그 항목은 분모에서도 빠집니다.<br>· 자료 충족률이 40% 미만이거나 비교 항목이 3개 미만이면 유사도 산정을 보류하며, 모든 가중치가 0이면 <b>산정 불가</b>입니다. 유사도는 참고 지표이며 사업의 우열·타당성을 판단하는 값이 아닙니다.</div>';
    return h;
  }
  function simFiltered(){
    const baseSel = SIM.sel.length ? secById.get(SIM.sel[0]) : null;
    const baseSp = baseSel ? specOf(baseSel) : null;
    return SEC.filter(function(s){
      const sp = specOf(s);
      if(SIM.matchType && baseSel && s.type !== baseSel.type) return false;
      if(SIM.matchKind && baseSp && (sp.kind || "미확인") !== (baseSp.kind || "미확인")) return false;
      if(SIM.type !== "전체" && s.type !== SIM.type) return false;
      if(SIM.kind !== "전체" && (sp.kind || "미확인") !== SIM.kind) return false;
      const km = nz(s.km);
      if(SIM.kmMin !== "" && (km === null || km < +SIM.kmMin)) return false;
      if(SIM.kmMax !== "" && (km === null || km > +SIM.kmMax)) return false;
      if(SIM.lanes !== "전체" && String(sp.lanes || "") !== SIM.lanes) return false;
      if(SIM.speed !== "전체" && String(sp.speed || "") !== SIM.speed) return false;
      if(SIM.agency !== "전체" && (s.client || s.agency || "") !== SIM.agency) return false;
      const y = projYear(s);
      if(SIM.yearFrom !== "" && (y === null || y < +SIM.yearFrom)) return false;
      if(SIM.yearTo !== "" && (y === null || y > +SIM.yearTo)) return false;
      if(SIM.status !== "전체" && s.status !== SIM.status) return false;
      if(SIM.bridge === "교량 확인" && sp.bN === null) return false;
      if(SIM.bridge === "교량 미확인" && sp.bN !== null) return false;
      if(SIM.bridge === "터널 확인" && sp.tuN === null) return false;
      if(SIM.bridge === "터널 미확인" && sp.tuN !== null) return false;
      if(SIM.bridge === "비율20"){ const rt = specRatioInfo(s); if(rt.state !== "complete" || rt.over || rt.total < 20) return false; }
      if(!SIM.noCost && SIM.ck !== "전체"){
        const c = costOf(s, SIM.ck);
        if(SIM.costMin !== "" && (!c || c.eok < +SIM.costMin)) return false;
        if(SIM.costMax !== "" && (!c || c.eok > +SIM.costMax)) return false;
      }
      return true;
    }).sort(function(a,b){
      const ta = ["고속도로","국도","광역도로"].indexOf(a.type), tb = ["고속도로","국도","광역도로"].indexOf(b.type);
      if(ta !== tb) return ta - tb;
      return (nz(b.km)||0) - (nz(a.km)||0);
    });
  }
  function simSimVal(va, vb){
    if(va === null || vb === null || va === undefined || vb === undefined || !isFinite(va) || !isFinite(vb)) return null;
    const mx = Math.max(Math.abs(va), Math.abs(vb)) || 1;
    return 1 - Math.min(1, Math.abs(va - vb) / mx);
  }
  /* 복수 비용 중 첫 값 임의 선택 금지 — 조건(종류·범위·확정·기준연도)을 만족하는 항목만 */
  function simCostPair(s){
    const cm = costMeta(s);
    const ok = cm.items.filter(function(it){
      return it.eok !== null && it.eok > 0 && it.verdict !== "중복 확인" && it.verdict !== "중복 의심" && it.verdict !== "복수 기록"
        && (it.verdict === "원문 확인" || it.verdict === "자동 판정");
    });
    if(ok.length !== 1) return null;
    const it = ok[0];
    return {kind:it.kind, eok:it.eok, certainty:it.certainty, stage:it.stage, scope:it.scope,
            baseYear:it.baseYear, sourceDate:it.sourceDate, grade:it.verdict};
  }
  function simScore(base, s){
    const a = specOf(base), b = specOf(s);
    const used = [], excl = [];
    const active = simActiveKeys();
    let wsum = 0, wden = 0, n = 0;
    const wOf = function(k){ return +SIMW[k] || 0; };
    function addW(key, sim, why){
      if(!(+SIMW[key] > 0)) return;              /* 가중치 0 → 평가·분모 모두 제외 */
      if(key === "cost" && SIM.noCost) return;   /* 사업비 제외 → 분모에서도 제외 */
      const w = wOf(key);
      wden += w;
      if(sim === null){ if(why) excl.push(SIMW_LABEL[key]+" — "+why); return; }
      wsum += w; n++;
      used.push({k:key, w:w, sim:sim});
    }
    addW("type", base.type === s.type ? 1 : 0);
    addW("kind", (a.kind && b.kind) ? (a.kind === b.kind ? 1 : 0) : null, "사업 구분 미확인");
    addW("km", simSimVal(nz(base.km), nz(s.km)), "사업연장 미확인");
    addW("lanes", simSimVal(laneNum(a.lanes), laneNum(b.lanes)), "차로 수 미확인");
    const ra = specRatioInfo(base), rb = specRatioInfo(s);
    let brSim = null, brWhy = "교량·터널 연장 미확인";
    if(ra.state === "complete" && rb.state === "complete"){
      if(ra.over || rb.over){ brWhy = "구조물 연장이 사업연장을 초과(검토 필요)"; }
      else { brSim = simSimVal(ra.total, rb.total); brWhy = ""; }
    } else if(ra.state === "partial" || rb.state === "partial"){ brWhy = "교량·터널 일부만 확인"; }
    addW("br", brSim, brWhy);   /* v2.2: 0% 확정(교량·터널 모두 없음)은 complete·total 0, 일부만 확인이면 partial로 평가 제외 */
    const sa = (a.speed !== null || a.width !== null) ? [a.speed, a.width] : null;
    const sb = (b.speed !== null || b.width !== null) ? [b.speed, b.width] : null;
    let spSim = null;
    if(sa && sb){
      const parts = [simSimVal(a.speed, b.speed), simSimVal(a.width, b.width)].filter(function(x){ return x !== null; });
      spSim = parts.length ? parts.reduce(function(x,y){ return x+y; },0)/parts.length : null;
    }
    addW("sp", spSim, "설계속도·폭원 미확인");
    let cSim = null, cWhy = SIM.noCost ? "" : "사업비 미확인";
    const ca = SIM.noCost ? null : simCostPair(base), cb = SIM.noCost ? null : simCostPair(s);
    if(ca && cb){
      if(ca.kind !== cb.kind) cWhy = "금액 종류 불일치";
      else if(ca.certainty !== cb.certainty) cWhy = "확정 구분 불일치";
      else if(ca.scope !== cb.scope) cWhy = "적용 범위 불일치";
      else if(ca.baseYear === null || cb.baseYear === null) cWhy = "산정 기준연도 미확인 — 연도 간 직접 비교 안 함";
      else if(ca.baseYear !== cb.baseYear) cWhy = "산정 기준연도 불일치("+ca.baseYear+" vs "+cb.baseYear+")";
      else cSim = simSimVal(ca.eok, cb.eok);
    } else if(!ca || !cb) cWhy = "비교 가능한 단일 비용 항목 없음(복수·미확인)";
    addW("cost", cSim, cWhy);
    const total = simWeightTotal();
    const coverage = wden > 0 ? Math.round(wsum / wden * 1000) / 10 : 0;
    const zero = total <= 0;
    const score = (!zero && n >= 3 && coverage >= 40 && wsum > 0) ? Math.round(used.reduce(function(x,u){ return x + u.w*u.sim; }, 0) / wsum * 100) : null;
    return {score:score, coverage:coverage, used:used.length, usedKeys:used.map(function(u){ return u.k; }),
            weighted:wsum, denom:wden, excl:excl,
            zero:zero, active:active.length, reason:(zero ? "가중치 0" : (n < 3 ? "비교 항목 부족" : (coverage < 40 ? "자료 충족률 부족" : "")))};
  }
  function simScoreNote(sc){
    if(sc.zero) return '산정 불가 <span style="font-size:9.5px;color:#b45309">(모든 가중치 0%)</span>';
    if(sc.score === null) return '산정 보류 <span style="font-size:9.5px;color:#9ca3af">(충족률 '+sc.coverage+'% · 비교 '+sc.used+'개)</span>';
    return sc.score + '% <span style="font-size:9.5px;color:#9ca3af">(충족률 '+sc.coverage+'%)</span>';
  }
  function simCompareHTML(){
    const list = SIM.sel.map(function(id){ return secById.get(id); }).filter(Boolean);
    if(!list.length){
      return '<div class="cmp-wrap"><div class="hint"><b>선택 사업 비교</b><br>아래 검색 결과에서 사업을 <b>최대 5개</b>까지 선택하면 사업명·노선·발주기관·연장·차로 수·설계속도·폭원·교량·터널·사업비·설계기간·공사기간·참여업체를 나란히 비교합니다. '
        + '미확인 항목은 <b>공개자료 없음</b>으로 표시하며, 그 항목은 유사도 산정에서 제외하고 남은 가중치로 다시 계산합니다.</div></div>';
    }
    const base = list[0];
    if(SIM.view === "card"){
      let h = '<div class="sim-cards">';
      list.forEach(function(s, si){
        const sc = simScore(base, s);
        h += '<div class="sim-card"><h4>'+esc(s.name)+(si === 0 ? ' <span class="tag" style="vertical-align:2px">기준 사업</span>' : '')+'</h4>';
        CMP_ROWS.slice(1).forEach(function(r){
          const v = cmpValue(s, r[1]);
          h += '<div class="kv"><span>'+esc(r[0])+'</span><span style="text-align:right;max-width:64%;word-break:keep-all">'+(v===null?'<span style="color:#a1a1aa;font-weight:700">'+NA+'</span>':esc(v))+'</span></div>';
        });
        h += '<div class="kv"><span>참고 유사도</span><span>'+(si === 0 ? '기준 사업' : simScoreNote(sc))+'</span></div>';
        h += '<div class="kv"><span>산정 제외</span><span style="font-weight:700;color:#9ca3af;text-align:right;max-width:64%;word-break:keep-all">'+esc(si === 0 ? '—' : (sc.excl.length?sc.excl.join(", "):"없음"))+'</span></div>';
        h += '<div style="margin-top:8px;display:flex;gap:6px"><button type="button" class="fav-btn" data-sec="'+esc(s.id)+'">상세정보</button>'
          + '<button type="button" class="fav-btn" data-simsel="'+esc(s.id)+'">비교에서 빼기</button></div>';
        h += '</div>';
      });
      return h + '</div>';
    }
    let h = '<div class="cmp-wrap"><div class="cmp-scroll"><table class="cmp-tbl"><thead><tr><th class="rowh">비교 항목</th>';
    list.forEach(function(s, i){
      h += '<th><button type="button" data-sec="'+esc(s.id)+'">사업 '+"ABCDE"[i]+'<br><span style="font-weight:700;color:#111827">'+esc(s.name.slice(0,26))+(s.name.length>26?"…":"")+'</span></button></th>';
    });
    h += '</tr></thead><tbody>';
    CMP_ROWS.forEach(function(r){
      h += '<tr><th class="rowh">'+esc(r[0])+'</th>';
      list.forEach(function(s){
        const v = cmpValue(s, r[1]);
        h += '<td class="'+(v===null?"na":"")+(r[1]==="km"?" num":"")+'">'+(v===null?NA:esc(v))+'</td>';
      });
      h += '</tr>';
    });
    h += '<tr><th class="rowh">참고 유사도</th>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td class="na">기준 사업</td>'; return; }
      h += '<td>'+simScoreNote(simScore(base, s))+'</td>';
    });
    h += '</tr><tr><th class="rowh">산정 제외 항목</th>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td class="na">—</td>'; return; }
      const sc = simScore(base, s);
      h += '<td style="white-space:normal;max-width:180px;color:#6b7280;font-size:10.5px">'+esc(sc.excl.length?sc.excl.join(", "):"없음")+'</td>';
    });
    h += '</tr></tbody></table></div>';
    h += '<div class="mc-note">· <b>비교 기준</b> — 가중치 '+Object.keys(SIMW_DEFAULT).map(function(k){ return SIMW_LABEL[k]+" "+SIMW[k]+"%"; }).join(" · ")+'.<br>'
      + '· 미확인 항목은 빼고, <b>평가에 참여한 항목의 가중치 합</b>으로 나눠 계산했습니다(재정규화). 가중치 0% 항목과 사업비 제외 옵션 항목은 분모에서도 빠집니다.<br>'
      + '· 사업비는 같은 금액 종류·확정 구분·적용 범위에 더해 <b>산정 기준연도까지 같을 때만</b> 비교합니다. 기준연도가 확인되지 않으면 평가에서 제외합니다.<br>'
      + '· 유사도는 참고 지표이며 사업성·타당성 판단값이 아닙니다.</div>';
    h += '</div>';
    return h;
  }
  function simListHTML(list){
    const hits = list.slice(0, SIM.limit);
    let h = "";
    if(!hits.length){
      return '<div class="empty"><div class="big">🔎</div>조건에 맞는 사업이 없습니다.<br><span style="font-size:11.5px">연장·차로 수·설계속도 조건을 넓혀 보세요.</span></div>';
    }
    const base = SIM.sel.length ? secById.get(SIM.sel[0]) : null;
    h += '<div class="sim-list">';
    hits.forEach(function(s){
      const sp = specOf(s), c = simCost(s), on = simSelHas(s.id);
      h += '<button type="button" class="sim-item'+(on?" on":"")+'" data-simsel="'+esc(s.id)+'">'
        + '<span class="ck">'+(on?"✓":"")+'</span>'
        + '<span class="tx"><b>'+esc(s.name)+'</b>'
        + '<span>'+esc(typeLabel(s.type))+(s.routeNo && s.routeNo!=="예정"?" "+esc(s.routeNo)+"호선":"")+' · '+esc(s.status)
        + (nz(s.km)!==null?' · '+esc(s.km)+'km':'')
        + (sp.kind?' · '+esc(sp.kind):'')
        + (sp.lanes?' · '+esc(sp.lanes)+'차로':'')
        + ' · '+(c?esc(fmtNum(c.eok)+'억원('+c.kind+')'):NA)
        + (base && base.id !== s.id ? ' · 유사도 '+simScoreNote(simScore(base, s)) : '')
        + '</span></span>'
        + '<span class="st" style="background:'+(STATUS_COLOR[s.status]||"#94a3b8")+'22;color:'+(STATUS_COLOR[s.status]||"#64748b")+'">'+esc(s.status)+'</span>'
        + '</button>';
    });
    h += '</div>';
    if(list.length > hits.length){
      h += '<button type="button" class="more-btn" data-simmore="1">더 보기 · '+hits.length+' / '+list.length+'건</button>';
    }
    return h;
  }
  function renderSimBody(){
    const list = simFiltered();
    const cnt = document.getElementById("simCnt");
    if(cnt) cnt.textContent = "검색 결과 " + list.length + "건 · 선택 " + SIM.sel.length + "/5 · 검색 조건에는 확인된 값만 사용합니다";
    const selbar = document.getElementById("simSelBar");
    if(selbar) selbar.innerHTML = simSelBarHTML();
    const cmp = document.getElementById("simCompare");
    if(cmp) cmp.innerHTML = simCompareHTML();
    const lb = document.getElementById("simList");
    if(lb) lb.innerHTML = simListHTML(list);
    const uc = document.getElementById("simUnitCost");
    if(uc) uc.innerHTML = unitCostHTML(list, "sim");
    const live = document.getElementById("simLive");
    if(live) live.textContent = "대상 " + list.length + "건";
    return list;
  }

