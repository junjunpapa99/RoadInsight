  /* ================= 13. 관심 사업 가져오기 검증 강화 ================= */
  const FAV_MAX_BYTES = 1024*1024;
  const FAV_MAX_IDS = 2000;
  function favImportFile(file){
    if(!file){ return; }
    const nm = String(file.name || "");
    const tp = String(file.type || "");
    if(!/\.json$/i.test(nm) && tp !== "application/json"){
      alert("JSON 파일만 가져올 수 있습니다. RoadInsight에서 내보낸 .json 파일을 선택하세요.");
      return;
    }
    if(file.size > FAV_MAX_BYTES){
      alert("파일이 너무 큽니다(최대 1MB). 관심 사업 목록은 보통 수 KB입니다.");
      return;
    }
    const rd = new FileReader();
    rd.onerror = function(){ alert("파일을 읽지 못했습니다."); };
    rd.onload = function(){
      let data = null;
      try{ data = JSON.parse(String(rd.result || "")); }
      catch(e){ alert("JSON 파일을 읽을 수 없습니다. RoadInsight에서 내보낸 JSON인지 확인하세요."); return; }
      let ids = [];
      if(Array.isArray(data)) ids = data.map(function(x){ return typeof x === "string" ? x : (x && x.id); });
      else if(data && Array.isArray(data.ids)) ids = data.ids.slice();
      else if(data && Array.isArray(data.items)) ids = data.items.map(function(x){ return x && x.id; });
      if(!Array.isArray(ids) || !ids.length){ alert("가져올 수 있는 사업 ID가 없습니다."); return; }
      if(ids.length > FAV_MAX_IDS){
        alert("한 번에 가져올 수 있는 사업 수를 넘었습니다(최대 "+FAV_MAX_IDS+"건).");
        return;
      }
      ids = ids.filter(function(x){ return typeof x === "string" && x.length <= 80 && secById.has(x); });
      if(!ids.length){ alert("가져올 수 있는 사업 ID가 없습니다. (알 수 없는 ID는 제외했습니다)"); return; }
      let added = 0;
      ids.forEach(function(id){ if(FAV.indexOf(id) < 0){ FAV.push(id); added++; } });
      favSave(); renderInterest();
      alert("관심 사업 "+ids.length+"건 중 "+added+"건을 추가했습니다. (이미 저장된 사업은 제외)");
    };
    rd.readAsText(file, "utf-8");
  }

