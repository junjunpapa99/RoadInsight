  /* ================= 9. 화면 기록 · 초기화 ================= */
  function v20Init(){
    /* 엑셀 버튼 */
    ["xbarQuery","xbarOrder","xbarCo","xbarStats","xbarSim"].forEach(function(id){
      const el = document.getElementById(id);
      if(!el) return;
      const screen = {xbarQuery:"query",xbarOrder:"order",xbarCo:"companies",xbarStats:"stats",xbarSim:"sim"}[id];
      el.innerHTML = xlsxBarHTML(screen);
    });
    document.addEventListener("click", function(e){
      const b = e.target.closest("[data-xlsx]");
      if(!b) return;
      e.preventDefault();
      const n = exportXlsx(b.getAttribute("data-xlsx"));
      if(n >= 0){
        b.setAttribute("data-done","1");
        const old = b.textContent;
        b.textContent = "⇩ 저장됨 ("+n+"행)";
        setTimeout(function(){ b.textContent = old; b.removeAttribute("data-done"); }, 2200);
      }
    });
    /* 뒤로 가기 기록 */
    try{ history.replaceState({v:CUR_VIEW || "home", sheet:null}, "", location.hash || "#home"); }catch(e){}
    window.addEventListener("popstate", function(e){
      const st = e.state || {v:"home", sheet:null};
      const open = $("#sheet").classList.contains("open");
      const cur = $("#sheet").dataset.secId || "";
      if(st.sheet && String(st.sheet).indexOf("plan:") === 0){
        const pid = String(st.sheet).slice(5);
        if(!open || cur !== st.sheet) openPlanDetail(pid, {silent:true});
      } else if(st.sheet){
        if(!open || cur !== st.sheet) openDetail(st.sheet, {silent:true});
      } else if(open){
        closeSheet({silent:true});
      }
      setView(st.v || "home");
    });
    /* 유사 사업 */
    const sf = document.getElementById("simFilters");
    if(sf){
      sf.addEventListener("change", function(e){
        const k = e.target.getAttribute("data-simkey");
        if(!k) return;
        SIM[k] = e.target.value;
        SIM.limit = 30;
        if(k === "ck" || k === "type") sf.innerHTML = simFiltersHTML();
        renderSimBody();
      });
      sf.addEventListener("input", function(e){
        const k = e.target.getAttribute("data-simkey");
        if(!k || e.target.tagName !== "INPUT") return;
        SIM[k] = e.target.value;
        SIM.limit = 30;
        renderSimBody();
      });
      sf.addEventListener("click", function(e){
        const v = e.target.closest("[data-sview]");
        if(v){ SIM.view = v.getAttribute("data-sview"); sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
    }
    const srun = document.getElementById("simRun");
    if(srun) srun.addEventListener("click", function(){ SIM.limit = 30; renderSimBody(); window.scrollTo({top:0,behavior:"smooth"}); });
    const sreset = document.getElementById("simReset");
    if(sreset) sreset.addEventListener("click", function(){
      Object.assign(SIM, {type:"전체",kind:"전체",kmMin:"",kmMax:"",lanes:"전체",speed:"전체",agency:"전체",
        yearFrom:"",yearTo:"",status:"전체",bridge:"전체",ck:"전체",costMin:"",costMax:"",limit:30,msg:""});
      SIM.sel = [];
      if(sf) sf.innerHTML = simFiltersHTML();
      renderSimBody();
    });
    const slist = document.getElementById("simList");
    if(slist) slist.addEventListener("click", function(e){
      if(e.target.closest("[data-simmore]")){ SIM.limit += 30; renderSimBody(); return; }
      const b = e.target.closest("[data-simsel]");
      if(b){ simSelToggle(b.getAttribute("data-simsel")); renderSimBody(); }
    });
    const scmp = document.getElementById("simCompare");
    if(scmp) scmp.addEventListener("click", function(e){
      const b = e.target.closest("[data-simsel]");
      if(b){ simSelToggle(b.getAttribute("data-simsel")); renderSimBody(); }
    });
    const sbar = document.getElementById("simSelBar");
    if(sbar) sbar.addEventListener("click", function(e){
      if(e.target.closest("[data-simclear]")){ SIM.sel = []; SIM.msg = ""; renderSimBody(); return; }
      if(e.target.closest("[data-simgo]")){
        const c = document.getElementById("simCompare");
        if(c) c.scrollIntoView({behavior:"smooth", block:"start"});
      }
    });
    /* 단위 사업비 기준 선택 */
    document.addEventListener("change", function(e){
      const sel = e.target.closest && e.target.closest(".uc-kind");
      if(!sel) return;
      UC_CUR = sel.value;
      const box = sel.closest("#simUnitCost");
      if(box){ box.innerHTML = unitCostHTML(simFiltered(), "sim"); return; }
      const sb = document.getElementById("statUnitCost");
      if(sb) sb.innerHTML = unitCostHTML(SEC, "stats");
    });
    /* 관심 사업 */
    const fx = document.getElementById("favExport");
    if(fx) fx.addEventListener("click", favExport);
    const fi = document.getElementById("favImport");
    const ff = document.getElementById("favFile");
    if(fi && ff){
      fi.addEventListener("click", function(){ ff.value = ""; ff.click(); });
      ff.addEventListener("change", function(){ if(ff.files && ff.files[0]) favImportFile(ff.files[0]); });
    }
    const ft = document.getElementById("favTabs");
    if(ft) ft.addEventListener("click", function(e){
      const b = e.target.closest("[data-fgrp]");
      if(!b) return;
      FAV_GRP = b.getAttribute("data-fgrp");
      renderInterest();
    });
    favSync();
    /* 테스트·외부 연동용 */
    window.RoadInsightV2 = {
      version:V2.ver, spec:function(id){ return SPEC.get(id); }, specCount:function(){ return SPEC.size; },
      favIds:function(){ return FAV.slice(); }, favToggle:favToggle,
      sim:function(){ return {count:simFiltered().length, sel:SIM.sel.slice()}; },
      filter:function(){ return qFiltered().length; },
      unitCost:function(kind){ const r = ucAnalyze(SEC, kind || UC_CUR); return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, counts:r.counts, stats:ucStats(r.official), autoStats:ucStats(r.auto)}; },
      xlsxBytes:function(type){ const p = xlsxBuild(type); return {name:p.fileTag, b64:(function(){
        const b = xlsxBytes(p.title, xlsxMeta(), p.headers, p.rows, p.sheetName);
        let s = ""; for(let i=0;i<b.length;i++) s += String.fromCharCode(b[i]);
        return btoa(s);
      })(), rows:p.rows.length, headers:p.headers.length}; },
      statsRows:function(){ return statsRows().length; },
      milestones:function(id){ const r = PLAN_ROWS.filter(function(x){ return x.p.id === id; })[0]; return r ? planMilestones(r.p) : null; },
      openPlan:openPlanDetail, openDetail:openDetail, view:function(){ return CUR_VIEW; }
    };
  }


