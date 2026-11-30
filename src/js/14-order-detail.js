  /* ================= v2.0 모듈 B · 발주계획 상세 · 통계 · 엑셀 · 화면 기록 ================= */
/* =====================================================================
   RoadInsight v2.1 — 모듈 B
   발주계획 상세 · 통계분석 v2 · 엑셀(XLSX) 생성 · 화면 기록(popstate) · 초기화
   ===================================================================== */

  /* ================= 6. 발주계획 상세 ================= */
  function normDate(s){
    let v = String(s).replace(/년/g,"-").replace(/월/g,"").replace(/\./g,"-").replace(/\s+/g,"").replace(/-+/g,"-").replace(/-$/,"");
    const p = v.split("-");
    if(p.length >= 2 && /^\d{4}$/.test(p[0])){
      return p[0] + "-" + ("0"+p[1]).slice(-2) + (p[2] ? "-" + ("0"+p[2]).slice(-2) : "");
    }
    return v;
  }
  function planMilestones(p){
    const t = [p.note || "", p.dateText || "", p.stage || ""].join(" · ");
    const out = [];
    function grab(k, re){
      if(out.some(function(x){ return x.k === k; })) return;
      const m = t.match(re);
      if(m && m[1]) out.push({k:k, v:normDate(m[1])});
    }
    grab("입찰공고일", /(?:발주공고|입찰공고|공고)\s*[:：]?\s*((?:19|20)\d{2}[-.년]\s*\d{1,2}(?:[-.월]\s*\d{1,2})?)/);
    grab("PQ 제출일", /PQ[^0-9]{0,8}((?:19|20)\d{2}[-.]\d{1,2}(?:[-.]\d{1,2})?)/);
    grab("본입찰일", /본입찰[^0-9]{0,10}((?:19|20)\d{2}[-.년]?\s*\d{1,2}(?:[-.월]\s*\d{1,2})?)/);
    grab("개찰일", /개찰\s*[:：]?\s*((?:19|20)\d{2}[-.]\d{1,2}(?:[-.]\d{1,2})?)/);
    grab("계약예정일", /계약[^0-9(]{0,10}((?:19|20)\d{2}[-.년]?\s*\d{1,2}(?:[-.월]\s*\d{1,2})?)/);
    grab("낙찰·심의", /(?:낙찰|심의)[^0-9]{0,12}((?:19|20)\d{2}[-.]\d{1,2}(?:[-.]\d{1,2})?)/);
    return out;
  }
  const MIL_KEYS = ["입찰공고일","PQ 제출일","본입찰일","개찰일","계약예정일","낙찰·심의"];
  function openPlanDetail(planId, opts){
    const row = PLAN_ROWS.filter(function(x){ return x.p.id === planId; })[0];
    if(!row){ return; }
    const p = row.p, s = row.s;
    const di = planDateInfo(p);
    const ms = planMilestones(p);
    const mc = mainCost(s);
    $("#sheet").dataset.secId = "plan:" + p.id;
    const fw = $("#sheetFavWrap"); if(fw) fw.innerHTML = favHeadHTML(s.id);
    $("#sheetTitle").textContent = "발주계획 · " + s.name;
    let h = '<div class="hero"><div class="sec-top" style="align-items:flex-start"><h2 style="flex:1;min-width:0">'+esc(planLabel(p))+' · '+esc(planStageLabel(p))+'</h2>'
      + '<div class="badges">'+statusBadge(s.status)+'</div></div>'
      + '<div class="meta"><span class="pill">일정 <b>'+esc(di.text)+'</b></span>'
      + (p.tentative?'<span class="pill" style="background:#fffbeb;color:#b45309">잠정·예정</span>':'')
      + '<span class="pill">금액 <b>'+(p.amountEok?esc(fmtCost(p.amountEok)):NA)+'</b></span>'
      + '<span class="pill">금액 종류 <b>'+esc(p.amountKind||"자료 없음")+'</b></span>'
      + '<span class="pill">발주기관 <b>'+esc(p.agency||s.client||s.agency||NA)+'</b></span></div></div>';
    h += '<div class="blk"><div class="bh"><b>🗓 발주 일정</b><span class="sub">원문 표기</span></div>';
    h += '<div class="mil"><span class="k">일정 구분</span><span class="v">'+esc(p.dateKind === "month" ? "월 단위 확인" : p.dateKind === "year" ? "연도만 확인 (월 미정)" : "자료 없음")+'</span></div>';
    h += '<div class="mil"><span class="k">원문 표기</span><span class="v'+(p.dateText?"":" na")+'">'+esc(p.dateText || NA)+'</span></div>';
    MIL_KEYS.forEach(function(k){
      const f = ms.filter(function(m){ return m.k === k; })[0];
      h += '<div class="mil"><span class="k">'+esc(k)+'</span><span class="v'+(f?"":" na")+'">'+(f?esc(f.v)+' <span style="font-size:10px;color:#9ca3af">(원문 기재)</span>':NA)+'</span></div>';
    });
    if(p.note) h += '<div class="mc-note">· '+esc(p.note)+'</div>';
    h += '<div class="mc-note" style="color:#7c3aed">· 입찰 단계 구분은 원문에 적힌 날짜만 옮겼습니다. 원문에 없는 단계는 ‘공개자료 없음’으로 둡니다.</div></div>';
    h += '<div class="blk"><div class="bh"><b>🏗 관련 사업</b><span class="sub">'+esc(typeLabel(s.type))+'</span></div>'
      + '<div class="mil"><span class="k">사업명</span><span class="v">'+esc(s.name)+'</span></div>'
      + '<div class="mil"><span class="k">추진 상태</span><span class="v">'+esc(s.status)+'</span></div>'
      + '<div class="mil"><span class="k">사업연장</span><span class="v'+(nz(s.km)===null?" na":"")+'">'+(nz(s.km)===null?NA:esc(s.km)+"km")+'</span></div>'
      + '<div class="mil"><span class="k">사업비</span><span class="v'+(mc?"":" na")+'">'+(mc?esc(fmtCost(mc.eok))+" ("+esc(mc.kind)+")":NA)+'</span></div>'
      + '<div style="margin-top:9px"><button type="button" class="fav-btn" data-sec="'+esc(s.id)+'">사업 상세정보 열기 ›</button></div></div>';
    if(p.source || p.sourceUrl){
      h += '<div class="blk"><div class="bh"><b>📄 출처</b></div>'
        + (p.sourceUrl
            ? '<a class="src" href="'+esc(safeUrl(p.sourceUrl)||"#")+'" target="_blank" rel="noopener"><span class="ico">🔗</span><span class="txt">'+esc(p.source||"원문")+'<div class="u">'+esc(p.sourceUrl)+'</div></span></a>'
            : '<div class="mc-note">'+esc(p.source)+'</div>')
        + '</div>';
    }
    h += '<div class="foot">발주계획 ID · '+esc(p.id)+'<br>일정·금액은 발주기관 사정으로 바뀔 수 있습니다. 확정 내용은 원문에서 확인하세요.</div>';
    $("#sheetBody").innerHTML = h;
    $("#sheet").classList.add("open");
    $("#sheet").scrollTop = 0;
    document.body.style.overflow = "hidden";
    if(!(opts && opts.silent)) hPush({v:CUR_VIEW, sheet:"plan:"+p.id});
  }

  /* ================= 7. 통계분석 v2 ================= */

