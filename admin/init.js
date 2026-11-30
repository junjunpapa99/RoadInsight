  EXTRA_VIEWS.quality=renderQuality;
  EXTRA_VIEWS.settings=paintSettings;
  SERVICES.push({k:"quality",n:"데이터 품질관리",d:"관리자 검증",i:"check"},{k:"settings",n:"환경 설정",d:"관리자 설정",i:"gear"});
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
