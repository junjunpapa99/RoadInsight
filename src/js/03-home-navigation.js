  /* ---------- 화면 전환 · 홈 대시보드 (v1.9) ---------- */
  function resetAllFilters(){
    q.type = "전체"; q.route = null; q.keyword = ""; q.status = "전체"; q.sub = "전체"; q.limit = 60; q.all = true;
    const qs = $("#qSearch"); if(qs) qs.value = "";
    const hs = $("#homeSearch"); if(hs) hs.value = "";
    $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type === "전체"); });
    rf.type = "전체"; rf.status = "전체"; rf.region = "전체"; rf.sub = "전체";
    $$("#rSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type === "전체"); });
    $$("#rFilters button").forEach(function(x){ x.classList.toggle("on", x.dataset.st === "전체"); });
    renderQuery(); renderRoutes();
  }
  function setView(v){
    if(!document.getElementById("view-"+v)) v="home";
    $$("main.view").forEach(function(m){ m.classList.toggle("active", m.id==="view-"+v); });
    if(v==="home") renderHome();
    if(v==="all") renderAllMenu();
    if(v==="map") activateMap();
    if(v==="order") renderOrder();
    if(v==="companies") renderCompanies();
    if(v==="stats") renderStats();
    if(v==="similar") renderSimilar();
    if(v==="interest") renderInterest();
    if(v==="quality") renderQuality();
    if(v==="library") renderLibrary();
    CUR_VIEW = v;
    const tabKey = (v==="query")?"query":(v==="map")?"map":(v==="interest")?"interest":(v==="home")?"home":(v==="similar")?"":"all";
    $$("#tabbar button").forEach(function(b){
      const k = b.getAttribute("data-go") || b.getAttribute("data-svc");
      b.classList.toggle("on", k===tabKey);
    });
    $$("#sidebar [data-go],#sidebar [data-svc]").forEach(function(b){
      const k = b.getAttribute("data-go") || b.getAttribute("data-svc");
      b.classList.toggle("on", k===v);
    });
    window.scrollTo(0,0);
  }
  function runService(k){
    if(k==="similar"){ navGo("similar"); return; }
    if(k==="interest"){ navGo("interest"); return; }
    navGo(k);
  }
  document.addEventListener("click", function(e){
    const s = e.target.closest("[data-svc]");
    if(s){ runService(s.getAttribute("data-svc")); return; }
    const g = e.target.closest("[data-go]");
    if(g){
      if(g.hasAttribute("data-reset")) resetAllFilters();
      navGo(g.getAttribute("data-go")); return;
    }
  });
  function svcCardHTML(x){
    return '<button class="svc" data-svc="'+x.k+'">'
      + (x.soon ? '<span class="soon">개발 예정</span>' : '')
      + '<span class="si">'+(ICON[x.i]||ICON.search)+'</span>'
      + '<span class="sn">'+esc(x.n)+'</span><span class="sd">'+esc(x.d)+'</span></button>';
  }
  let HOME_READY = false;
  function renderHome(){
    $("#homeDate").textContent = ST.baseDate.replace(/-/g,".")+" 기준";
    const _sbDate = $("#sbDate"); if(_sbDate) _sbDate.textContent = ST.baseDate.replace(/-/g,".");
    const _sbCounts = $("#sbCounts"); if(_sbCounts) _sbCounts.textContent = ST.total+"개 구간 · "+ST.routes+"개 노선";
    const _hf = $("#homeFootDate"); if(_hf) _hf.textContent = ST.baseDate.replace(/-/g,".");
    $("#hcTotal").textContent = ST.total.toLocaleString();
    $("#hcRoutes").textContent = ST.routes.toLocaleString();
    $("#hcEx").textContent = ST.byType["고속도로"].toLocaleString();
    $("#hcNd").textContent = ST.byType["국도"].toLocaleString();
    $("#hcWide").textContent = ST.byType["광역도로"].toLocaleString();
    $("#homeBars").innerHTML = STATUS_ORDER.map(function(k){
      const v = ST.byStatus[k]||0;
      const pct = Math.max(2, Math.round(v/(ST.total||1)*1000)/10);
      return '<button class="sbar" data-hst="'+k+'"><span class="lb">'+k+'</span>'
        + '<span class="tr"><span class="fl" style="width:'+pct+'%;background:'+STATUS_COLOR[k]+'"></span></span>'
        + '<span class="vv">'+v.toLocaleString()+'건</span></button>';
    }).join("");
    $("#svcGrid").innerHTML = SERVICES.map(svcCardHTML).join("");
    const orders = SEC.filter(function(s){ return s.status==="발주예정"; })
      .sort(function(a,b){ return (b.estCostEok||0)-(a.estCostEok||0); });
    $("#homeOrders").innerHTML = orders.length
      ? orders.slice(0,3).map(function(s){
          return '<button class="order-item" data-sec="'+s.id+'">'
            + '<div class="ow">'+esc(orderWhenText(s.orderWhen))+'</div>'
            + '<div class="on">'+esc(s.name)+'</div>'
            + '<div class="oc">'+esc(s.client||s.agency||"발주기관 미확인")+'</div></button>';
        }).join("")
      : '<div class="order-empty">공개자료에서 확인된 발주예정 사업이 없습니다.</div>';
    if(!HOME_READY){
      HOME_READY = true;
      $("#view-home").addEventListener("click", function(e){
        const t = e.target.closest("[data-ftype]");
        if(t){
          q.type = t.getAttribute("data-ftype"); q.status="전체"; q.sub="전체"; q.route=null; q.keyword=""; q.limit=60; q.all=false;
          $("#qSearch").value="";
          $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type===q.type); });
          renderQuery(); setView("query"); return;
        }
        const st = e.target.closest("[data-hst]");
        if(st){
          q.type="전체"; q.status = st.getAttribute("data-hst"); q.sub="전체"; q.route=null; q.keyword=""; q.limit=60; q.all=false;
          $("#qSearch").value="";
          $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type==="전체"); });
          renderQuery(); setView("query"); return;
        }
      });
    }
  }
  function renderAllMenu(){
    const groups = [
      {t:"조회", ks:["query","routes","map","order"]},
      {t:"분석·비교", ks:["companies","stats","similar"]},
      {t:"관리", ks:["interest","quality","library"]},
      {t:"데이터·설정", ks:["settings"]}
    ];
    $("#allMenu").innerHTML = groups.map(function(g){
      return '<div class="sec-title">'+g.t+'</div><div class="menu-grid">'
        + g.ks.map(function(k){
            const x = SERVICES.filter(function(y){ return y.k===k; })[0];
            if(!x) return "";
            return '<button class="menu-row" data-svc="'+x.k+'">'
              + '<span class="mi">'+(ICON[x.i]||ICON.search)+'</span>'
              + '<span class="mt"><b>'+esc(x.n)+'</b><span>'+esc(x.d)+'</span></span>'
              + (x.soon?'<span class="soon">개발 예정</span>':'')+'</button>';
          }).join("")
        + '</div>';
    }).join("") + '<div class="home-foot">RoadInsight v2.2 · 전체 '+ST.total+'개 구간 · '+ST.routes+'개 노선</div>';
  }
  $("#devClose").addEventListener("click", closeDev);
  $("#devModal").addEventListener("click", function(e){ if(e.target.id==="devModal") closeDev(); });

