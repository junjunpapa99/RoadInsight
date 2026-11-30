  /* ================= 14. 초기화 ================= */
  function v22Init(){
    const qx = document.getElementById("qlXlsx");
    if(qx) qx.addEventListener("click", exportQualityXlsx);
    const qc = document.getElementById("qlCloseList");
    if(qc) qc.addEventListener("click", function(){ const l=document.getElementById("qlList"); if(l){ l.hidden=true; l.innerHTML=""; } });
    const qb = document.getElementById("qlBody");
    if(qb) qb.addEventListener("click", function(e){
      const b = e.target.closest("[data-qitem]");
      if(!b) return;
      e.preventDefault();
      qShowList(b.getAttribute("data-qitem"), b.getAttribute("data-qkey"));
    });
    const ql = document.getElementById("qlList");
    if(ql) ql.addEventListener("click", function(e){
      if(e.target.closest("[data-qclose]")){ ql.hidden = true; ql.innerHTML = ""; return; }
      const w = e.target.closest("[data-qwhich]");
      if(w){ qShowList(QL_STATE.kind, QL_STATE.key, w.getAttribute("data-qwhich")); }
    });
    const lb = document.getElementById("lbFilter");
    if(lb) lb.addEventListener("click", function(e){
      const b = e.target.closest("[data-lbcat]");
      if(!b) return;
      LIB_CAT = b.getAttribute("data-lbcat");
      renderLibrary();
    });
    /* 보고서 인쇄 */
    document.addEventListener("click", function(e){
      const p = e.target.closest("[data-print]");
      if(p){ e.preventDefault(); printReport(p.getAttribute("data-print")); return; }
    });
    window.addEventListener("afterprint", function(){
      /* 인쇄 후에도 내용은 남겨 두되 화면에는 보이지 않음(printRoot는 인쇄 전용) */
    });
    /* 유사 사업 비교표 인쇄 버튼 */
    const act = document.querySelector("#view-similar .sim-actions");
    if(act && !document.getElementById("simPrint")){
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn ghost"; b.id = "simPrint"; b.textContent = "비교표 인쇄";
      b.addEventListener("click", printCompare);
      act.appendChild(b);
    }
    /* 가중치·옵션 */
    const sf = document.getElementById("simFilters");
    if(sf){
      sf.addEventListener("input", function(e){
        const w = e.target.getAttribute && e.target.getAttribute("data-wkey");
        if(!w) return;
        const v = Math.max(0, Math.min(100, Math.round(+e.target.value || 0)));
        SIMW[w] = v;
        const tot = sf.querySelector("[data-wtotal]");
        if(tot){
          tot.textContent = "가중치 합 "+simWeightTotal()+"%";
          tot.style.color = Math.round(simWeightTotal())===100 ? "#15803d" : "#b45309";
        }
        renderSimBody();
      });
      sf.addEventListener("change", function(e){
        const o = e.target.getAttribute && e.target.getAttribute("data-simopt");
        if(o){
          SIM[o] = !!e.target.checked;
          SIM.limit = 30;
          sf.innerHTML = simFiltersHTML();
          renderSimBody();
          return;
        }
        const w = e.target.getAttribute && e.target.getAttribute("data-wkey");
        if(w){ sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
      sf.addEventListener("click", function(e){
        const r = e.target.closest("[data-wreset]");
        if(r){ SIMW = Object.assign({}, SIMW_DEFAULT); sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
    }
    /* 제외 사유 목록 토글 */
    document.addEventListener("click", function(e){
      const b = e.target.closest("[data-ucx]");
      if(!b) return;
      const k = b.getAttribute("data-ucx");
      UC_OPEN = (UC_OPEN === k) ? null : k;
      const host = b.closest("#simUnitCost") ? document.getElementById("simUnitCost") : document.getElementById("statUnitCost");
      if(host) host.innerHTML = unitCostHTML(host.id === "simUnitCost" ? simFiltered() : SEC, host.id === "simUnitCost" ? "sim" : "stats");
    });
    /* 테스트·외부 연동용 */
    window.RoadInsightV22 = {
      version:"2.2",
      data:function(){ return {sections:SEC.length, routes:RTS.length, companies:CO.size, plans:PLAN_ROWS.length}; },
      cost:function(id){ return costMeta(secById.get(id)); },
      costScope:function(id){ const s=secById.get(id); if(!s) return null; return costMeta(s).items.map(function(it){ return {kind:it.kind, scope:it.scope, scopeId:it.scopeId, scopeFrom:it.scopeFrom, kmScope:it.kmScope, grade:it.grade, verdict:it.verdict, flag:it.flag, kmUse:it.kmUse, kmUseSrc:it.kmUseSrc, match:it.match, certainty:it.certainty, stage:it.stage, baseYear:it.baseYear, sourceDate:it.sourceDate, publishDate:it.publishDate, checkedAt:it.checkedAt, dupClass:it.dupClass}; }); },
      unit:function(kind){ const r=ucAnalyze(SEC, kind||UC_CUR); return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, counts:r.counts, stats:ucStats(r.official), autoStats:ucStats(r.auto)}; },
      judge:function(pool){ return judgeSummary(pool); },
      poolIds:function(kind, n, verdict){
        return SEC.filter(function(s){
          return costMeta(s).items.some(function(it){ return it.kind === kind && (!verdict || it.verdict === verdict); });
        }).slice(0, n||10).map(function(s){ return s.id; });
      },
      analyze:function(kind, ids){        const pool = Array.isArray(ids) ? ids.map(function(id){ return secById.get(id); }).filter(Boolean) : SEC;
        const r = ucAnalyze(pool, kind || UC_CUR);
        return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, noCost:r.noCost, counts:r.counts, stats:ucStats(r.official)};
      },
      dup:function(){ return dupCostSummary(); },
      specRatio:function(id){ const s=secById.get(id); return s?specRatioInfo(s):null; },
      /* 구조물 비율 5개 케이스 단위 검증용 — {km, bM, bN, tuM, tuN} 또는 {km, spec:{교량:{n,m},터널:{n,m}}} */
      specRatioCalc:function(o){
        o = o || {};
        if(o.spec){
          const sp = buildSpec(Object.assign({id:"__ratio_tmp__"}, o));
          return specRatioCalc({bN:sp.bN, bM:sp.bM, tuN:sp.tuN, tuM:sp.tuM}, o.km);
        }
        return specRatioCalc({bN:o.bN, bM:o.bM, tuN:o.tuN, tuM:o.tuM}, o.km);
      },
      specRatioPrint:function(id){ const s=secById.get(id); return s?specRatioPrint(s):null; },
      dataSpec:function(){ return {schema:DATA.schema, ingestion:DATA.ingestion, entityMapping:DATA.entityMapping,
        missing:dataSpecMissing(), versions:Object.assign({}, DATA_EXT.versions)}; },
      /* 내장 규격이 비어 있거나 일부만 남은 경우 완성 규격으로 복구 — 누락 필수 속성 목록을 돌려준다 */
      ensureSpec:function(){ const m=ensureDataSpec(); return {missing:m, versions:Object.assign({}, DATA_EXT.versions)}; },
      dataJSON:function(){ return JSON.stringify(DATA); },
      review:function(){ return reviewItems(); },
      ext:function(){ return {status:DATA_EXT.status(), capacity:DATA_EXT.capacity, schema:DATA_SCHEMA.version,
        versions:Object.assign({}, DATA_EXT.versions), missing:DATA_EXT.missing(),
        pipeline:INGESTION.pipeline.slice()}; },
      classifyDup:function(a,b){
        if(!a || !b) return null;
        const ev = function(x){ return costEvidence(x.s, x.c); };
        const mk = function(x){ return {s:x.s, c:x.c, eok:nz(x.c.eok), kind:x.c.kind, ev:ev(x)}; };
        return dupClassOf(mk(a), mk(b));
      },
      quality:function(){ const Q=qStats(); return {cov:Q.cov.map(function(r){ return {k:r.it.k, ok:r.ok, no:r.no, rate:Math.round(r.rate*10)/10}; }),
        checks:Q.checks.map(function(x){ return {k:x.c.k, secs:x.secs, rows:x.rows.length}; }) }; },
      qualityXlsx:function(){ const b=qualityXlsx(); let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s); },
      xlsxBytes:function(type){ const p=xlsxBuild(type); const b=xlsxBytes(p.title, xlsxMeta(), p.headers, p.rows, p.sheetName);
        let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return {name:p.fileTag, b64:btoa(s), rows:p.rows.length, headers:p.headers.length}; },
      simScore:function(a,b){ const x=secById.get(a), y=secById.get(b); return x&&y?simScore(x,y):null; },
      view:function(v){ setView(v); return CUR_VIEW; },
      openDetail:function(id){ openDetail(id); },
      weights:function(){ return Object.assign({}, SIMW); },
      setWeights:function(w){ Object.keys(SIMW_DEFAULT).forEach(function(k){ if(w && w[k]!=null) SIMW[k] = Math.max(0, Math.min(100, Math.round(+w[k]||0))); }); return Object.assign({}, SIMW); },
      setNoCost:function(v){ SIM.noCost = !!v; return SIM.noCost; },
      changeFields:function(){ return CHANGE_FIELDS.slice(); },
      safeUrl:safeUrl, esc:esc, parseD:function(v){ return dParse(v); },
      favImport:function(f){ favImportFile(f); },
      favIds:function(){ return FAV.slice(); },
      favToggle:favToggle,
      dateLike:isDateLike,
      reportHTML:function(id){ const s=secById.get(id); return s?reportHTML(s):null; },
      compareHTML:function(){ return comparePrintHTML(); },
      statusBucket:function(){ const M=statsModel(); return {actual:M.doneActual.length, plan:M.donePlan.length, check:M.doneCheck.length, noDate:M.doneNoDate.length}; }
    };
  }


