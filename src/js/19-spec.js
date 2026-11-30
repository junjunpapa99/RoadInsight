  /* ================= 3. 사업 제원 (구조물·토공·판정 기준 통일) ================= */
  function buildSpec(s){
    const t = secFullText(s);
    let lanes = null, lanesBasis = null, m = null;
    if((m = t.match(/(\d+)\s*차로\s*(?:→|->|∼|~)\s*(\d+)\s*차로/))){
      lanes = m[1] + "→" + m[2]; lanesBasis = "사업 개요 표기";
    } else if((m = t.match(/왕복\s*(\d+)\s*(?:[~∼\-]\s*(\d+))?\s*차로/))){
      lanes = m[2] ? (m[1] + "~" + m[2]) : m[1]; lanesBasis = "사업 개요 표기";
    } else if((m = t.match(/\(\s*(\d+)\s*차로/))){
      lanes = m[1]; lanesBasis = "사업 개요 표기";
    } else if((m = t.match(/(\d+)\s*차로\s*(?:신설|확장|개량|건설)/))){
      lanes = m[1]; lanesBasis = "사업 개요 표기";
    }
    let width = null;
    if((m = t.match(/(?:폭원|폭)\s*([\d.]+)\s*(?:m|미터)/i)) || (m = t.match(/\bB\s*=\s*([\d.]+)\s*m/i))) width = +m[1];
    let speed = null;
    if((m = t.match(/설계속도[^0-9]{0,10}(\d{1,3})\s*(?:km\/h|km\/hr|㎞\/h|km)/i))) speed = +m[1];

    let kind = null, kindBasis = null;
    const nm = String(s.name || "");
    if(/확장/.test(nm)){ kind = "확장"; kindBasis = "사업명 표기"; }
    else if(/개량/.test(nm)){ kind = "개량"; kindBasis = "사업명 표기"; }
    else if(/신설/.test(nm)){ kind = "신설"; kindBasis = "사업명 표기"; }
    else if((m = t.match(/(?:\d+\s*차로\s*)?(신설|확장|개량)\s*(?:\)|,|\s|$)/))){ kind = m[1]; kindBasis = "사업 개요 표기"; }
    else if(s.budget && s.budget.kind === "확장중"){ kind = "확장"; kindBasis = "도로공사 원본"; }

    const sp = s.spec || {};
    let bN = null, bM = null, tuN = null, tuM = null, earth = null, ic = null;
    let bMFrom = null, tuMFrom = null;
    if(sp.교량){ bN = nz(sp.교량.n); bM = nz(sp.교량.m); if(bM !== null) bMFrom = "교량(계)"; }
    if(sp.터널){ tuN = nz(sp.터널.n); tuM = nz(sp.터널.m); if(tuM !== null) tuMFrom = "터널"; }
    if(sp.토공) earth = nz(sp.토공.n);
    if(sp.나들목) ic = nz(sp.나들목.n);
    if(bN === null && (m = t.match(/교량\s*(\d+)\s*개소(?:\s*\/\s*([\d.]+)\s*m)?/))){ bN = +m[1]; bM = m[2] ? +m[2] : null; if(bM !== null) bMFrom = "사업 개요"; }
    if(tuN === null && (m = t.match(/터널\s*(\d+)\s*개소(?:\s*\/\s*([\d.]+)\s*m)?/))){ tuN = +m[1]; tuM = m[2] ? +m[2] : null; if(tuM !== null) tuMFrom = "사업 개요"; }
    if(ic === null && (m = t.match(/나들목\s*(\d+)\s*개소/))) ic = +m[1];
    /* 교량(계)가 없고 소교량·장대교만 있는 원문 행: 같은 행 구성값의 합으로 연장 산출(추정 아님) */
    if(bM === null){
      const sm = sp.소교량 ? nz(sp.소교량.m) : null;
      const lm = sp.장대교 ? nz(sp.장대교.m) : null;
      if(sm !== null || lm !== null){
        bM = (sm||0) + (lm||0);
        bN = (sp.소교량 && nz(sp.소교량.n) || 0) + (sp.장대교 && nz(sp.장대교.n) || 0);
        bMFrom = "원문 행 소교량+장대교 합";
      }
    }
    const design = [s.basicDesign && s.basicDesign.period, s.detailDesign && s.detailDesign.period].filter(Boolean).join(" / ") || null;
    const build = (s.construction && s.construction.start)
      ? (s.construction.start + " ~ " + (s.construction.end || "미확인")) : null;

    /* v2.2: 산정 기준연도는 원문에 명시된 경우만. 준공연도 대체 없음. 복수 연도 첫 값 채택 없음. */
    const cm = costMeta(s);
    const withYear = cm.items.filter(function(x){ return x.baseYear; });
    const uniqYears = uniqNums(withYear.map(function(x){ return x.baseYear; }));
    const costYear = uniqYears.length === 1 ? uniqYears[0] : null;
    const costYearBasis = uniqYears.length === 1 ? "원문 표기" : (uniqYears.length > 1 ? "복수 기준연도 — 미표시" : null);
    const refY = projYearRef(s);

    return {kind:kind, kindBasis:kindBasis, lanes:lanes, lanesBasis:lanesBasis, width:width, speed:speed,
            bN:bN, bM:bM, bMFrom:bMFrom, tuN:tuN, tuM:tuM, tuMFrom:tuMFrom, earth:earth, ic:ic,
            design:design, build:build, costYear:costYear, costYearBasis:costYearBasis,
            refYear:refY.y, refYearSrc:refY.src, costItems:cm.items.length,
            costVerified:cm.verified.length, costAuto:cm.auto.length};
  }
  /* 모듈 A의 SPEC을 v2.2 buildSpec으로 다시 채움 (중복 선언된 v2.0 buildSpec은 제거) */
  SPEC.clear();
  SEC.forEach(function(s){ SPEC.set(s.id, buildSpec(s)); });

  function specBox(s){
    const sp = specOf(s);
    const cm = costMeta(s);
    const rt = specRatioInfo(s);
    const earthOdd = !!(s.spec && s.spec.토공 && nz(s.spec.토공.n) !== null &&
      ((s.budget && s.budget.kind === "확장중") || /확장/.test(s.name || "")));
    let h = '<div class="blk"><div class="bh"><b>📐 사업 제원</b><span class="sub">원문 확인값 · 미확인은 비움</span></div>';
    h += '<div class="spec-grid">';
    h += specItem("사업 구분", sp.kind || null);
    h += specItem("도로 등급", typeLabel(s.type) + (s.routeNo && s.routeNo !== "예정" ? " " + s.routeNo + "호선" : ""));
    h += specItem("사업연장", nz(s.km) === null ? null : fmtNum(s.km, (String(s.km).split(".")[1]||"").length), "km");
    h += specItem("차로 수", sp.lanes ? sp.lanes + "차로" : null);
    h += specItem("설계속도", sp.speed === null ? null : sp.speed, " km/h");
    h += specItem("도로 폭원", sp.width === null ? null : sp.width, " m");
    h += specItem("교량", sp.bN === null ? null : (sp.bN + "개소" + (sp.bM !== null ? " / " + fmtNum(sp.bM) + "m" : " / 연장 미확인")));
    h += specItem("터널", sp.tuN === null ? null : (sp.tuN + "개소" + (sp.tuM !== null ? " / " + fmtNum(sp.tuM) + "m" : " / 연장 미확인")));
    h += specItem("구조물 비율", rt.text);
    h += specItem("토공량", sp.earth === null ? null : fmtNum(sp.earth), " 천㎥");
    h += specItem("나들목·분기점", sp.ic === null ? null : sp.ic + "개소");
    h += specItem("설계기간", sp.design);
    h += specItem("공사기간", sp.build);
    h += specItem("비용 기준연도", sp.costYear === null ? null : (sp.costYear + "년"));
    h += specItem("사업연도(참고)", sp.refYear === null ? null : (sp.refYear + "년"));
    h += '</div>';
    const srcNote = [];
    if(sp.lanes) srcNote.push("차로 수는 " + sp.lanesBasis);
    if(s.spec) srcNote.push("교량·터널·토공량·나들목은 이 구간에 대응하는 도로공사 원본 행 기준(노선 전체 제원을 적용하지 않음)");
    if(sp.bMFrom === "원문 행 소교량+장대교 합") srcNote.push("교량(계) 값이 없는 원문 행이라 같은 행의 소교량+장대교 연장을 합해 표시했습니다(추정값 아님)");
    srcNote.push("토공량 단위는 <b>천㎥</b>이며, 원본 열 ‘토공(천)’의 수치를 변환 없이 그대로 표시합니다");
    if(earthOdd) srcNote.push("확장 사업의 토공량은 원본 수치를 유지하며, 값의 크기는 품질관리 ‘토공량 값 검토’에서 별도로 점검합니다");
    if(rt.over) srcNote.push("교량·터널 연장 합이 사업연장을 넘습니다 — <b>검토 필요</b>(원본 값 유지)");
    if(sp.costYear === null && cm.items.length) srcNote.push("비용 기준연도는 원문에 산정 기준연도가 표기된 경우에만 표시하며, 준공연도·자료 발행연도로 대체하지 않습니다. 물가 보정도 하지 않습니다");
    if(srcNote.length) h += '<div class="mc-note">· ' + srcNote.map(function(x){ return esc(x).replace(/&lt;b&gt;/g,"<b>").replace(/&lt;\/b&gt;/g,"</b>"); }).join("<br>· ") + '</div>';
    return h + '</div>';
  }

