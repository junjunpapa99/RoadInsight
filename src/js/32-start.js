  /* ---------- 시작 ---------- */
  $("#homeSearchForm").addEventListener("submit", function(e){
    e.preventDefault();
    const v = $("#homeSearch").value.trim();
    q.type = "전체"; q.status = "전체"; q.sub = "전체"; q.route = null; q.keyword = v; q.limit = 60; q.all = false;
    $("#qSearch").value = v;
    $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type==="전체"); });
    renderQuery();
    setView("query");
  });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape") closeDev(); });
  renderQuery();
  renderRoutes();
  renderCompanies();
  paintSettings();
  renderHome();
  renderAllMenu();
  setView("home");
  v20Init();
  v22Init();
