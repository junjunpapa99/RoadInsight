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
