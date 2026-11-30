  /* ================= 12. 엑셀 v2.2 (7종) ================= */
  function xlsxBytesMulti(sheets){
    const enc = new TextEncoder();
    const n = sheets.length;
    const ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + sheets.map(function(_, i){ return '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("")
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '</Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '</Relationships>';
    const wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
      + sheets.map(function(sh, i){ return '<sheet name="'+xmlEsc(String(sh.name).replace(/[\[\]:*?\/\\]/g," ").slice(0,31)) + '" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>'; }).join("")
      + '</sheets></workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + sheets.map(function(_, i){ return '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>'; }).join("")
      + '<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
      + '</Relationships>';
    const files = [
      {name:"[Content_Types].xml", data:enc.encode(ct)},
      {name:"_rels/.rels", data:enc.encode(rels)},
      {name:"xl/workbook.xml", data:enc.encode(wb)},
      {name:"xl/_rels/workbook.xml.rels", data:enc.encode(wbRels)},
      {name:"xl/styles.xml", data:enc.encode(XL_STYLES)}
    ];
    sheets.forEach(function(sh, i){
      const widths = calcWidths(sh.headers, sh.rows);
      files.push({name:"xl/worksheets/sheet"+(i+1)+".xml",
                  data:enc.encode(buildSheetXml(sh.title, sh.meta, sh.headers, sh.rows, widths, sh.name))});
    });
    return zipStore(files);
  }
  function qualityXlsx(){
    const Q = qStats();
    const h1 = ["구분","항목","전체","확인","미확인","보유율(%)","비고"];
    const rows1 = Q.cov.map(function(r){
      return ["자료 보유율", r.it.name, r.total, r.ok, r.no, Math.round(r.rate*10)/10, r.it.desc];
    });
    Q.checks.forEach(function(x){
      rows1.push(["검증(오류/주의)", x.c.name, x.secs, "", "", "", (x.c.sev==="err"?"오류":"주의")+" · "+x.note]);
    });
    const js = judgeSummary(SEC), ds = dupCostSummary();
    rows1.push(["판정 등급", "원문 확인", js.items, js.byVerdict["원문 확인"]||0, "", "", "공식 통계 사용"]);
    rows1.push(["판정 등급", "자동 판정", js.items, js.byVerdict["자동 판정"]||0, "", "", "참고 통계로 분리"]);
    rows1.push(["판정 등급", "범위 불일치", js.items, js.byVerdict["범위 불일치"]||0, "", "", "집계 제외"]);
    rows1.push(["판정 등급", "미확인", js.items, js.byVerdict["미확인"]||0, "", "", "집계 제외"]);
    rows1.push(["중복 분류", "중복 확인", "", ds.checked, "", "", "반복 합산 방지"]);
    rows1.push(["중복 분류", "중복 의심", "", ds.suspect, "", "", "별도 분류"]);
    rows1.push(["중복 분류", "별개 사업", "", ds.separate, "", "", "사업명·노선·발주기관 다름"]);
    const h2 = ["검증 항목","사업ID","사업명","도로유형","상태","상세"];
    const rows2 = [];
    Q.checks.forEach(function(x){
      x.rows.forEach(function(r){
        rows2.push([x.c.name, r.s.id, r.s.name, typeLabel(r.s.type), r.s.status, r.detail]);
      });
    });
    const h3 = ["구분","대상 사업ID","항목","현황","판정","조치"];
    const rows3 = reviewItems().map(function(x){
      return [x.name, (x.ids||[]).join(","), x.name, x.now, x.verdict, x.action];
    });
    return xlsxBytesMulti([
      {name:"품질관리 요약", title:"RoadInsight v2.2 · 데이터 품질관리 결과", meta:xlsxMeta(), headers:h1, rows:rows1},
      {name:"검증 대상 목록", title:"RoadInsight v2.2 · 검증 대상 사업 목록 ("+rows2.length+"행)", meta:xlsxMeta(), headers:h2, rows:rows2},
      {name:"이상 항목 재검토", title:"RoadInsight v2.2 · 기존 데이터 이상 항목 재검토 ("+rows3.length+"건)", meta:xlsxMeta(), headers:h3, rows:rows3}
    ]);
  }
  function exportQualityXlsx(){
    try{
      const bytes = qualityXlsx();
      const blob = new Blob([bytes], {type:XLSX_MIME});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "RoadInsight_v2.2_품질관리_"+ST.baseDate.replace(/-/g,"")+".xlsx";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
      return true;
    }catch(e){
      alert("품질관리 엑셀을 만들지 못했습니다.\n"+e.message);
      return false;
    }
  }
  function xlsxBuild(type){
    if(type === "quality"){
      const Q = qStats();
      const rows = [];
      Q.cov.forEach(function(r){ rows.push(["자료 보유율", r.it.name, r.total, r.ok, r.no, Math.round(r.rate*10)/10, r.it.desc]); });
      Q.checks.forEach(function(x){ rows.push(["검증", x.c.name, x.secs, "", "", "", (x.c.sev==="err"?"오류":"주의")+" · "+x.note]); });
      const js = judgeSummary(SEC), ds = dupCostSummary();
      VERDICTS.forEach(function(v){ if(v==="원문 확인"||v==="자동 판정"||v==="범위 불일치"||v==="미확인") rows.push(["판정 등급", v, js.items, js.byVerdict[v]||0, "", "", "공식 통계 사용"+(v==="원문 확인"?"":" 안 함")]); });
      rows.push(["중복 분류", "중복 확인", "", ds.checked, "", "", "반복 합산 방지"]);
      rows.push(["중복 분류", "중복 의심", "", ds.suspect, "", "", "별도 분류"]);
      rows.push(["중복 분류", "별개 사업", "", ds.separate, "", "", "사업명·노선·발주기관 다름"]);
      return {title:"RoadInsight v2.2 · 데이터 품질관리 결과", sheetName:"품질관리", fileTag:"품질관리",
              headers:["구분","항목","전체","확인","미확인","보유율(%)","비고"], rows:rows};
    }
    if(type === "all"){
      return {title:"RoadInsight v2.2 · 전체 사업 목록", sheetName:"전체 사업 목록", fileTag:"전체사업목록",
              headers:SEC_COLS.map(function(c){ return c[0]; }), rows:secRows(SEC)};
    }
    if(type === "filtered"){
      const list = qFiltered();
      const cond = [];
      if(q.type !== "전체") cond.push("유형:"+q.type);
      if(q.keyword) cond.push("검색어:"+q.keyword);
      if(q.status !== "전체") cond.push("상태:"+q.status);
      if(q.sub !== "전체") cond.push("구분:"+q.sub);
      if(q.route){ const r = routeById.get(q.route); if(r) cond.push("노선:"+r.name); }
      return {title:"RoadInsight v2.2 · 현재 검색·필터 결과 ("+list.length+"건) — "+(cond.length?cond.join(" / "):"조건 없음"),
              sheetName:"검색 결과", fileTag:"검색필터결과",
              headers:SEC_COLS.map(function(c){ return c[0]; }), rows:secRows(list)};
    }
    if(type === "plans"){
      return {title:"RoadInsight v2.2 · 발주계획 목록 ("+PLAN_ROWS.length+"건)", sheetName:"발주계획", fileTag:"발주계획",
              headers:PLAN_COLS.map(function(c){ return c[0]; }),
              rows:PLAN_ROWS.map(function(x){ return PLAN_COLS.map(function(c){ return c[1](x); }); })};
    }
    if(type === "companies"){
      const list = Array.from(CO.values()).filter(function(c){ return c.records.length; })
        .sort(function(a,b){ return b.records.length - a.records.length || koSort(a.name,b.name); });
      return {title:"RoadInsight v2.2 · 업체별 참여 실적 ("+list.length+"곳)", sheetName:"업체 실적", fileTag:"업체별실적",
              headers:CO_COLS.map(function(c){ return c[0]; }),
              rows:list.map(function(c){ return CO_COLS.map(function(col){ return col[1](c); }); })};
    }
    if(type === "similar"){
      const selMode = SIM.sel.length > 0;
      const list = selMode ? SIM.sel.map(function(id){ return secById.get(id); }).filter(Boolean)
                           : simFiltered().slice(0, 12);
      return {title:"RoadInsight v2.2 · 유사 사업 비교 결과 — "+(selMode ? "선택 사업 "+list.length+"건" : "검색 결과 상위 "+list.length+"건"),
              sheetName: selMode ? "선택 사업 비교" : "검색 결과 비교", fileTag:"유사사업비교",
              headers:SIM_COLS.map(function(c){ return c[0]; }),
              rows:list.map(function(s){ return SIM_COLS.map(function(c){ return c[1](s); }); })};
    }
    if(type === "stats"){
      return {title:"RoadInsight v2.2 · 통계분석 결과", sheetName:"통계분석", fileTag:"통계분석",
              headers:["구분","항목","값","단위","비고"], rows:statsRows()};
    }
    throw new Error("알 수 없는 엑셀 종류: " + type);
  }

  function exportXlsx(type){
    try{
      const p = xlsxBuild(type);
      const bytes = xlsxBytes(p.title, xlsxMeta(), p.headers, p.rows, p.sheetName);
      const blob = new Blob([bytes], {type:XLSX_MIME});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "RoadInsight_v2.2_"+p.fileTag+"_"+ST.baseDate.replace(/-/g,"")+".xlsx";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 4000);
      return p.rows.length;
    }catch(e){
      alert("엑셀 파일을 만들지 못했습니다.\n"+e.message+"\n\n브라우저가 Blob 다운로드를 막는 경우(사내 보안 설정 등)에는 JSON 다운로드를 이용하세요.");
      return -1;
    }
  }

