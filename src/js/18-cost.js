  /* ================= 2. 비용 항목 메타 구조 ================= */
  const COST_SCOPE_VALUES = ["전체 사업","개별 구간","공구","계약 단위","미확인"];
  const GRADE = {OFF:"원문 확인", AUTO:"자동 판정", MIS:"범위 불일치", UNK:"미확인"};
  const VERDICTS = ["원문 확인","자동 판정","범위 불일치","미확인","연장 미확인","복수 기록","중복 확인","중복 의심"];

  function costCertainty(c){
    const q = String((c && c.quality) || "");
    const k = String((c && c.kind) || "");
    if(q.indexOf("추정")>=0 || k.indexOf("추정")>=0) return {v:"추정", why:"원문에 추정 표기"};
    if(k === "도급액") return {v:"확정", why:"도급액(계약 시점 금액)으로 확인 — 최종 정산금액은 아님"};
    return {v:"미확인", why:"원문에 확정·추정 구분 없음"};
  }
  function contractInfo(s, c){
    const k = String((c && c.kind) || "");
    const q = String((c && c.quality) || "");
    const stage = k === "도급액" ? "도급(계약)금액" : ((k.indexOf("추정")>=0 || q.indexOf("추정")>=0) ? "추정 금액" : "금액 단계 미확인");
    return {first:null, changed:null, final:null,
            dogeup: k === "도급액" ? nz(c.eok) : null,
            stage:stage,
            note: k === "도급액"
              ? "도급액은 계약 시점 금액입니다. 최초·변경 계약금액 및 최종 정산금액 구분은 원문에서 확인되지 않습니다."
              : "최초 계약금액·변경 계약금액·최종 정산금액 구분은 원문에서 확인되지 않습니다."};
  }

  /* 2-1. 비용·연장이 확보된 원문 기록 식별 */
  function costEvidence(s, c){
    const b = String((c && c.basis) || "");
    const eok = nz(c && c.eok);
    if(/15052289/.test(b) && s.pd){
      const km = pdKm(s.pd);
      return {key:"pd", sameRow:true, id:"15052289 · " + String(s.pd.workName || s.pd.siteNo || ""),
              kindLabel:"공공데이터포털 국토교통부_도로 공사정보(15052289) 원문 행",
              rowName:String(s.pd.workName || ""), km:km, kmSrc:"같은 원문 행의 사업개요 연장",
              costSrc:"같은 원문 행의 도급액(amountWon)", sourceDate:null};
    }
    if(/건설중·확장중/.test(b) && s.budget){
      return {key:"budget", sameRow:true, id:"노선현황 · " + String(s.budget.name || ""),
              kindLabel:"한국도로공사 건설중·확장중 노선현황 원문 행",
              rowName:String(s.budget.name || ""), km:nz(s.budget.km), kmSrc:"같은 원문 행의 노선 연장",
              costSrc:"같은 원문 행의 총사업비", sourceDate:null};
    }
    if(c.kind === "건설비" && (s.excon || []).length){
      const rows = (s.excon || []).filter(function(r){ return r && nz(r.costEok) !== null; });
      let hit = rows.filter(function(r){ return eok !== null && Math.abs(nz(r.costEok) - eok) <= 0.6; })[0] || null;
      if(!hit && rows.length === 1) hit = rows[0];
      if(hit){
        return {key:"excon", sameRow:true, id:"건설공사 · " + String(hit.span || "원문 행"),
                kindLabel:"한국도로공사 고속도로 건설공사 원문 행",
                rowName:String(hit.span || ""), km:nz(hit.km), kmSrc:"같은 원문 행의 연장",
                costSrc:"같은 원문 행의 건설비", sourceDate:null, row:hit};
      }
      return {key:"excon-none", sameRow:false, id:"", kindLabel:"건설공사 원문", rowName:"",
              km:null, kmSrc:"", costSrc:"", sourceDate:null};
    }
    if(/건설CALS/.test(b) && s.pd){
      const km = pdKm(s.pd);
      return {key:"cals-label", sameRow:false, id:"건설CALS · " + String(s.cals && s.cals.siteNo || s.pd.workName || ""),
              kindLabel:"건설CALS 일반국도 공사정보 공사비(공사비는 CALS, 연장은 15052289 원문 행)",
              rowName:String(s.pd.workName || ""), km:km, kmSrc:"15052289 원문 행의 사업개요 연장(비용과 다른 기록)",
              costSrc:"건설CALS 공사비", sourceDate:null};
    }
    if(/설계중 노선 현황/.test(b)){
      const sd = (s.evidence && (s.evidence.sourceDates || [])[0]) || null;
      return {key:"label", sameRow:false, id:"설계중 노선현황 · " + String(s.name || ""),
              kindLabel:"한국도로공사 설계중 노선현황(15001306)", rowName:"",
              km:null, kmSrc:"", costSrc:"자료의 사업 1건", sourceDate:sd};
    }
    if(/사업현황/.test(b)){
      const sd = (s.evidence && (s.evidence.sourceDates || [])[0]) || null;
      return {key:"label", sameRow:false, id:"발주기관 사업현황 · " + String(s.name || ""),
              kindLabel:"발주기관(외청·산하기관) 사업현황", rowName:"",
              km:null, kmSrc:"", costSrc:"자료의 사업 1건", sourceDate:sd};
    }
    return {key:"none", sameRow:false, id:"", kindLabel:String(c.basis || "출처 미확인"), rowName:"",
            km:null, kmSrc:"", costSrc:"", sourceDate:null};
  }

  /* 2-2. 적용 범위 판정 (출처 명칭이 아니라 확보된 기록 기준) */
  function scopeInfo(s, c, ev){
    const km = nz(s.km);
    if(ev.key === "pd") return {v:"계약 단위", id:ev.rowName, why:"15052289 원문 1행(공사 1건)의 도급액", from:"동일 원문 행"};
    if(ev.key === "budget"){
      const bk = ev.km;
      if(bk !== null && km !== null && Math.abs(bk-km) <= tolKm(km))
        return {v:"전체 사업", id:ev.rowName, why:"노선현황 원문 행의 총사업비와 노선 연장이 이 구간과 일치", from:"동일 원문 행", whole:true};
      return {v:"전체 사업", id:ev.rowName,
              why:"노선현황 원문의 노선 전체 총사업비(행 연장 " + (bk===null?"미확인":bk+"km") + ")", from:"동일 원문 행", whole:true};
    }
    if(ev.key === "excon"){
      const n = (s.excon || []).length;
      if(n > 1 || /공구/.test(String(s.name||"")))
        return {v:"공구", id:ev.rowName, why:"건설공사 원문 공구 행(" + ev.rowName + ")의 건설비", from:"동일 원문 행"};
      return {v:"개별 구간", id:ev.rowName, why:"건설공사 원문 구간 행(" + ev.rowName + ")의 건설비", from:"동일 원문 행"};
    }
    if(ev.key === "label"){
      const b = String(c.basis || "");
      if(/설계중 노선 현황/.test(b))
        return {v:"개별 구간", id:String(s.name||""), why:"설계중 노선현황의 사업 1건 — 원문 행 대응은 저장되지 않아 명칭·사업명으로만 판정", from:"출처 명칭 기반 자동 판정"};
      return {v:"전체 사업", id:String(s.name||""), why:"발주기관 사업현황의 사업 1건 — 원문 행 대응은 저장되지 않아 명칭·사업명으로만 판정", from:"출처 명칭 기반 자동 판정"};
    }
    if(ev.key === "cals-label")
      return {v:"개별 구간", id:String(s.name||""), why:"건설CALS 사업 1건의 공사비 · 연장은 15052289 같은 사업 행에서 확인(다른 기록)", from:"출처·사업명 기반 자동 판정"};
    return {v:"미확인", id:"", why:"비용 적용 범위를 원문에서 확인하지 못함", from:"—"};
  }
  function kmScopeInfo(s, c, ev){
    const km = nz(s.km);
    if(km === null || km <= 0) return {v:"미확인", id:"", why:"사업연장 미확인", from:"—", km:null};
    if(ev.sameRow && ev.km !== null)
      return {v:(ev.key === "pd" ? "계약 단위" : ev.key === "budget" ? "전체 사업" : (/공구/.test(String(s.name||"")) || (s.excon||[]).length > 1 ? "공구" : "개별 구간")),
              id:ev.rowName, why:ev.kmSrc + "(" + ev.km + "km)", from:"동일 원문 행", km:ev.km,
              same:Math.abs(ev.km-km) <= tolKm(km)};
    return {v:"개별 구간", id:String(s.name||""), why:"사업연장 값만 확인 — 원문 행과의 대응 미확인", from:"자동 판정", km:km, same:false};
  }

  /* 2-3. 판정 등급 */
  function judgeCost(s, c, ev, sc, ks){
    const km = nz(s.km);
    if(ev.sameRow && sc.from === "동일 원문 행" && ks.from === "동일 원문 행"){
      if(sc.whole && ks.km !== null && (km === null || Math.abs(ks.km-km) > tolKm(km)))
        return {grade:GRADE.MIS, flag:"",
                why:"비용은 노선 전체(" + ks.km + "km) 총사업비인데 이 사업 구간은 " + (km===null?"연장 미확인":km + "km") + " — 적용 범위가 다름"};
      if(ks.same === false)
        return {grade:GRADE.OFF, flag:"검토 필요",
                why:"비용·연장이 같은 원문 행에서 확인되었으나, 그 행의 연장(" + ks.km + "km)이 사업연장(" + km + "km)과 다름"};
      return {grade:GRADE.OFF, flag:"", why:"비용과 연장이 같은 원문 행에서 함께 확인됨"};
    }
    if(sc.whole && ks.km !== null && (km === null || Math.abs(ks.km-km) > tolKm(km)))
      return {grade:GRADE.MIS, flag:"", why:"비용은 노선 전체 총사업비, 연장은 개별 구간 — 범위가 다름"};
    if(ev.key === "label")
      return {grade:GRADE.AUTO, flag:"", why:"원문 행 대응이 저장되어 있지 않아 출처 명칭·사업명 대응으로만 범위를 판정"};
    if(ev.key === "cals-label")
      return {grade:GRADE.AUTO, flag:"", why:"공사비와 연장을 서로 다른 기록(CALS / 15052289)에서 같은 사업명으로 연결 — 자동 판정"};
    if(ev.key === "none")
      return {grade:GRADE.UNK, flag:"", why:"비용의 원문 범위를 확인하지 못함"};
    return {grade:GRADE.UNK, flag:"", why:"판정 근거 부족"};
  }

  /* 2-4. 기준연도·확정 구조 */
  function costYearInfo(s, c, ev){
    const evi = s.evidence || {};
    const years = yearListFrom(s);
    const labels = (s.sources || []).map(function(x){ return String(x.label || ""); });
    let publish = null;
    for(let i=0;i<labels.length;i++){
      const m = labels[i].match(/((?:19|20)\d{2})[.\-](\d{1,2})(?:[.\-](\d{1,2}))?/);
      if(m){ publish = {y:+m[1], mo:+m[2], d:m[3]?+m[3]:null, label:labels[i]}; break; }
    }
    const srcDates = (evi.sourceDates || []).slice().sort();
    const sourceDate = ev.sourceDate || (srcDates.length ? srcDates[0] : null);
    const ci = contractInfo(s, c);
    return {basisYear:null,
            basisYearWhy:"금액의 산정 기준연도(물가 수준)는 원문에 표기되지 않음",
            candidates:years, publish:publish, sourceDate:sourceDate,
            checkedAt:evi.checkedAt || evi.baseDate || null,
            contract:ci,
            note:(years.length > 1 ? "자료 안에 여러 연도 표기가 있어 첫 연도를 기준연도로 임의 적용하지 않음" : "")};
  }

  /* 2-5. 사업 시기 참고연도 (금액 산정 기준연도와 분리) */
  function projYearRef(s){
    const c = s.construction || {};
    const e = dParse(c.end);
    if(e.y) return {y:e.y, src:(s.status==="준공" ? "준공연도" : "시공 종료예정연도")};
    const ex = s.excon || [];
    for(let i=0; i<ex.length; i++){
      const m = String(ex[i].period || "").match(/((?:19|20)\d{2})\s*$/);
      if(m) return {y:+m[1], src:"건설공사 원문 시행기간"};
    }
    const m2 = String((s.budget || {}).period || "").match(/((?:19|20)\d{2})\s*$/);
    if(m2) return {y:+m2[1], src:"노선현황 시행기간"};
    return {y:null, src:""};
  }

  /* 2-6. 중복 사업비 분류 (동일 금액만으로 확정하지 않음) */
  function dupClassOf(a, b){
    if(a.kind !== b.kind || Math.abs(a.eok - b.eok) > 0.01) return null;
    const aName = normProjName(a.s.name), bName = normProjName(b.s.name);
    const sameRoute = a.s.routeId && a.s.routeId === b.s.routeId;
    const sameClient = String(a.s.client||"") && String(a.s.client||"") === String(b.s.client||"");
    const aCals = a.s.cals && a.s.cals.siteNo, bCals = b.s.cals && b.s.cals.siteNo;
    const sameCals = aCals && bCals && aCals === bCals;
    const sameRowId = a.ev.id && b.ev.id && a.ev.id === b.ev.id;
    if(sameRowId || sameCals) return {cls:"중복 확인", why:"같은 원문 행(사업번호)이 두 구간에 중복 수록 — 반복 합산 방지"};
    if(aName && aName === bName && sameRoute) return {cls:"중복 확인", why:"사업명·노선이 같고 금액 종류·금액도 같음 — 같은 사업의 중복 수록"};
    if(aName && aName === bName) return {cls:"중복 의심", why:"사업명이 같고 금액 종류·금액이 같음 — 노선·공구·계약 단위 확인 필요"};
    if(sameRoute && sameClient) return {cls:"중복 의심", why:"같은 노선·발주기관에서 같은 금액 — 계약 단위·공구 확인 필요"};
    return {cls:"별개 사업", why:"사업명·노선·발주기관이 달라 같은 금액이 우연히 일치한 별개 사업"};
  }

  var COSTX = null;
  function buildCostX(){
    if(COSTX) return COSTX;
    COSTX = new Map();
    const flat = [];
    SEC.forEach(function(s){
      (s.costs || []).forEach(function(c, i){
        const eok = nz(c.eok);
        if(eok === null) return;
        const ev = costEvidence(s, c);
        const sc = scopeInfo(s, c, ev);
        const ks = kmScopeInfo(s, c, ev);
        const jd = judgeCost(s, c, ev, sc, ks);
        const y = costYearInfo(s, c, ev);
        const ct = costCertainty(c);
        const kmUse = (jd.grade === GRADE.OFF || jd.grade === GRADE.AUTO) ? (ks.km !== null ? ks.km : nz(s.km)) : nz(s.km);
        const rec = {s:s, c:c, i:i, kind:String(c.kind || "종류 미확인"), eok:eok,
          basis:c.basis || "", quality:c.quality || "",
          ev:ev, scope:sc.v, scopeId:sc.id, scopeWhy:sc.why, scopeFrom:sc.from,
          kmScope:ks.v, kmScopeId:ks.id, kmScopeWhy:ks.why, kmScopeFrom:ks.from,
          grade:jd.grade, flag:jd.flag, gradeWhy:jd.why,
          kmUse:kmUse, kmUseSrc:(jd.grade === GRADE.OFF && ks.from === "동일 원문 행" ? "원문 행 연장" : "사업연장"),
          kmDiff:(jd.grade === GRADE.OFF && ks.km !== null && nz(s.km) !== null && Math.abs(ks.km - nz(s.km)) > tolKm(nz(s.km))),
          certainty:ct.v, certaintyWhy:ct.why,
          stage:y.contract.stage, contract:y.contract,
          baseYear:y.basisYear, baseYearWhy:y.basisYearWhy, yearInfo:y,
          publishDate:(y.publish ? (y.publish.y + "-" + pad2(y.publish.mo) + (y.publish.d ? "-" + pad2(y.publish.d) : "")) : null),
          sourceDate:y.sourceDate, checkedAt:y.checkedAt,
          dupClass:"단일", dupWhy:"", dupWith:[],
          ref:projYearRef(s)};
        flat.push(rec);
      });
    });
    /* 1차: 같은 종류·금액 그룹 */
    const grp = new Map();
    flat.forEach(function(r){
      const k = r.kind + "|" + Math.round(r.eok*100)/100;
      if(!grp.has(k)) grp.set(k, []);
      grp.get(k).push(r);
    });
    grp.forEach(function(list){
      if(list.length < 2) return;
      list.forEach(function(a){
        const others = list.filter(function(b){ return b !== a && b.s.id !== a.s.id; });
        if(!others.length) return;
        const cls = others.map(function(b){ return {b:b, r:dupClassOf(a, b)}; }).filter(function(x){ return x.r; });
        if(!cls.length) return;
        const order = {"중복 확인":0, "중복 의심":1, "별개 사업":2};
        cls.sort(function(x, y){ return order[x.r.cls] - order[y.r.cls]; });
        const top = cls[0];
        a.dupClass = top.r.cls;
        a.dupWhy = top.r.why;
        a.dupWith = cls.map(function(x){ return x.b.s.id + " · " + x.b.s.name; });
      });
    });
    /* 2차: 사업 내 같은 종류 복수 기록 → 판정 */
    SEC.forEach(function(s){
      const items = flat.filter(function(r){ return r.s.id === s.id; });
      const kindCnt = {};
      items.forEach(function(r){ kindCnt[r.kind] = (kindCnt[r.kind]||0) + 1; });
      items.forEach(function(r){
        if(kindCnt[r.kind] > 1){ r.verdict = "복수 기록"; r.verdictWhy = "같은 사업·같은 종류 금액이 " + kindCnt[r.kind] + "건 — 첫 값 임의 선택 안 함"; return; }
        if(r.dupClass === "중복 확인"){ r.verdict = "중복 확인"; r.verdictWhy = r.dupWhy; return; }
        if(r.dupClass === "중복 의심"){ r.verdict = "중복 의심"; r.verdictWhy = r.dupWhy; return; }
        if(r.kmUse === null || r.kmUse <= 0){ r.verdict = "연장 미확인"; r.verdictWhy = "사업연장 미확인"; return; }
        if(r.grade === GRADE.OFF){ r.verdict = "원문 확인"; r.verdictWhy = r.gradeWhy; return; }
        if(r.grade === GRADE.AUTO){ r.verdict = "자동 판정"; r.verdictWhy = r.gradeWhy; return; }
        if(r.grade === GRADE.MIS){ r.verdict = "범위 불일치"; r.verdictWhy = r.gradeWhy; return; }
        r.verdict = "미확인"; r.verdictWhy = r.gradeWhy;
      });
    });
    const bySec = new Map();
    flat.forEach(function(r){
      if(!bySec.has(r.s.id)) bySec.set(r.s.id, []);
      bySec.get(r.s.id).push(r);
    });
    bySec.forEach(function(list, id){
      COSTX.set(id, {items:list.map(function(r){
        return {i:r.i, kind:r.kind, eok:r.eok, quality:r.quality, basis:r.basis,
                certainty:r.certainty, certaintyWhy:r.certaintyWhy, stage:r.stage, contract:r.contract,
                scope:r.scope, scopeId:r.scopeId, scopeWhy:r.scopeWhy, scopeFrom:r.scopeFrom,
                kmScope:r.kmScope, kmScopeId:r.kmScopeId, kmScopeWhy:r.kmScopeWhy, kmScopeFrom:r.kmScopeFrom,
                grade:r.grade, flag:r.flag, gradeWhy:r.gradeWhy, verdict:r.verdict, verdictWhy:r.verdictWhy,
                kmUse:r.kmUse, kmUseSrc:r.kmUseSrc, kmDiff:r.kmDiff,
                baseYear:r.baseYear, baseYearWhy:r.baseYearWhy, yearInfo:r.yearInfo,
                publishDate:r.publishDate, sourceDate:r.sourceDate, checkedAt:r.checkedAt,
                sourceLabel:r.ev.kindLabel, rowName:r.ev.rowName, evidenceId:r.ev.id,
                contractFirst:r.contract.first, contractChanged:r.contract.changed, contractFinal:r.contract.final,
                dupClass:r.dupClass, dupWhy:r.dupWhy, dupWith:r.dupWith,
                dup:r.dupClass === "중복 확인" || r.dupClass === "중복 의심",
                match:(r.verdict === "원문 확인" || r.verdict === "자동 판정"),
                matchWhy:r.verdictWhy,
                ref:r.ref};
      })});
    });
    return COSTX;
  }
  function ensureCostX(){ return COSTX || buildCostX(); }
  function costMeta(s){
    ensureCostX();
    const o = COSTX.get(s && s.id) || {items:[]};
    const items = o.items || [];
    return {items:items,
            any:items.length > 0,
            verified:items.filter(function(x){ return x.verdict === "원문 확인"; }),
            official:items.filter(function(x){ return x.verdict === "원문 확인"; }),
            auto:items.filter(function(x){ return x.verdict === "자동 판정"; }),
            certainCnt:{확정:items.filter(function(x){ return x.certainty==="확정"; }).length,
                        추정:items.filter(function(x){ return x.certainty==="추정"; }).length,
                        미확인:items.filter(function(x){ return x.certainty==="미확인"; }).length},
            scopeCnt:function(v){ return items.filter(function(x){ return x.scope===v; }).length; },
            years:items.filter(function(x){ return x.baseYear; })};
  }
  function dupCostSecCount(){
    let n = 0;
    SEC.forEach(function(s){
      if(costMeta(s).items.some(function(x){ return x.dupClass === "중복 확인" || x.dupClass === "중복 의심"; })) n++;
    });
    return n;
  }
  function dupCostSummary(){
    const out = {groups:0, checked:0, suspect:0, separate:0, secs:0, checkedSecs:[], suspectSecs:[], separateSecs:[]};
    SEC.forEach(function(s){
      costMeta(s).items.forEach(function(it){
        if(it.dupClass === "중복 확인"){ out.checked++; if(out.checkedSecs.indexOf(s.id)<0) out.checkedSecs.push(s.id); }
        else if(it.dupClass === "중복 의심"){ out.suspect++; if(out.suspectSecs.indexOf(s.id)<0) out.suspectSecs.push(s.id); }
        else if(it.dupClass === "별개 사업"){ out.separate++; if(out.separateSecs.indexOf(s.id)<0) out.separateSecs.push(s.id); }
      });
    });
    out.secs = dupCostSecCount();
    return out;
  }
  function judgeSummary(pool){
    const out = {items:0, secs:0, oficialSecs:0, autoSecs:0, byVerdict:{}};
    VERDICTS.forEach(function(v){ out.byVerdict[v] = 0; });
    (pool || SEC).forEach(function(s){
      const cm = costMeta(s);
      if(!cm.items.length) return;
      out.secs++;
      let off = false, aut = false;
      cm.items.forEach(function(it){
        out.items++;
        if(out.byVerdict[it.verdict] != null) out.byVerdict[it.verdict]++;
        if(it.verdict === "원문 확인") off = true;
        if(it.verdict === "자동 판정") aut = true;
      });
      if(off) out.oficialSecs++;
      if(aut) out.autoSecs++;
    });
    return out;
  }

