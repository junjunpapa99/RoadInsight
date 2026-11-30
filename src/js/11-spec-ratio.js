  /* ================= v2.0 모듈 A · 제원 · 유사 사업 · 관심 사업 ================= */
/* =====================================================================
   RoadInsight v2.0 — 모듈 A
   제원(SPEC) · 관심 사업(FAV) · 유사 사업 비교 · 단위 사업비 분석
   ===================================================================== */

  let CUR_VIEW = "home";
  window.__v20_norm = normCompanyName;
  const V2 = {ver:"2.0", baseDate:ST.baseDate};
  function hPush(st){
    try{ history.pushState(st, "", "#"+(st && st.v ? st.v : "home")+(st && st.sheet ? ("/sec="+st.sheet) : "")); }catch(e){}
  }
  function navGo(v){
    if(!document.getElementById("view-"+v)) v = "home";
    setView(v);
    hPush({v:v, sheet:null});
  }
  function nz(v){
    if(v===null || v===undefined || v==="") return null;
    const n = Number(v);
    return isFinite(n) ? n : null;
  }
  function uniqNums(list){ return Array.from(new Set(list.filter(function(x){ return x!==null && x!==undefined && x!==""; }))); }
  function koSort(a,b){ return String(a).localeCompare(String(b),"ko"); }
  function fmtNum(v, d){
    if(v===null || v===undefined || !isFinite(v)) return "";
    return Number(v).toLocaleString("ko-KR", {minimumFractionDigits:d||0, maximumFractionDigits:d||0});
  }

  /* ================= 1. 사업 제원(SPEC) ================= */
  function secFullText(s){
    const pd = s.pd || {};
    return [s.name, s.fullName, s.note, s.loc, pd.outline, pd.location, pd.siteAddr, pd.workName,
            (s.basicDesign && s.basicDesign.period), (s.detailDesign && s.detailDesign.period),
            (s.orderStage || ""), (s.orderWhen || "")].filter(Boolean).join(" ");
  }
  function laneNum(v){
    if(v===null || v===undefined) return null;
    const m = String(v).match(/\d+/);
    return m ? +m[0] : null;
  }
  const SPEC = new Map();
  /* SPEC은 모듈 C(v2.2 buildSpec)에서 채웁니다 — 먼저 호출하면 분석 상수 초기화 전이라 TDZ 오류 */
  function specOf(s){ return SPEC.get(s && s.id) || {}; }
  /* v2.2 구조물 비율 — 미확인(null)과 0 확정을 엄격히 구분하고 아래 5가지 케이스를 모두 처리한다.
     ① 교량·터널 연장 모두 확인 → 전체 비율 계산
     ② 교량 연장 확인 + 터널 없음(0 확정) → 전체 비율 = 교량 비율
     ③ 교량 없음(0 확정) + 터널 연장 확인 → 전체 비율 = 터널 비율
     ④ 교량·터널 모두 없음(0 확정) → 전체 비율 0%
     ⑤ 한쪽이라도 미확인(null·미기재) → 전체 비율 산정 불가(확인된 한쪽 개별 비율만 표시)
     raw = {bN, bM, tuN, tuM} (n: 개소, m: 연장 m단위) · kmRaw: 사업연장(km)
     state: complete(전체 비율 계산) / partial(한쪽만 확인) / unknown(둘 다 미확인) / invalid(음수 등 값 오류) / nokm(사업연장 미확인) */
  const SPEC_RATIO_TOL_M = 0.5;   /* 반올림 오차 허용(0.5m) — 이보다 크게 넘을 때만 초과로 본다 */
  function specRatioCalc(raw, kmRaw){
    raw = raw || {};
    const km = nz(kmRaw);
    const out = {state:"unknown", kmOk:(km !== null && km > 0), km:km, lengthM:null,
      bridgePct:null, tunnelPct:null, total:null, minPct:null, over:false, overBy:null,
      bridge:null, tunnel:null, issues:[], text:null, why:null};
    const mkSide = function(nRaw, mRaw){
      const n = nz(nRaw), m = nz(mRaw);
      const r = {n:n, m:m, known:false, none:false, status:"unknown", bad:false};
      if(m !== null && m < 0){ r.bad = true; r.status = "invalid"; return r; }   /* 음수 → 값 오류(0으로 보지 않음) */
      if(m !== null){ r.known = true; r.status = "known"; return r; }             /* 0도 '실제 0m 확인'으로 구분 */
      if(n === 0){ r.none = true; r.status = "none"; return r; }                 /* 개소 0 · 연장 미기재 = 없음 확정 */
      return r;                                                                  /* 개소만 확인·연장 미확인 = 미확인 */
    };
    out.bridge = mkSide(raw.bN, raw.bM);
    out.tunnel = mkSide(raw.tuN, raw.tuM);
    const b = out.bridge, t = out.tunnel;
    if(b.bad) out.issues.push("교량 연장이 음수(" + b.m + "m) — 값 오류로 보고 비율을 계산하지 않습니다");
    if(t.bad) out.issues.push("터널 연장이 음수(" + t.m + "m) — 값 오류로 보고 비율을 계산하지 않습니다");
    if(b.known && b.n === 0 && b.m > 0) out.issues.push("교량 개소는 0인데 연장이 " + fmtNum(b.m) + "m로 기재 — 원문 확인 필요");
    if(t.known && t.n === 0 && t.m > 0) out.issues.push("터널 개소는 0인데 연장이 " + fmtNum(t.m) + "m로 기재 — 원문 확인 필요");
    if(b.known && b.n > 0 && b.m === 0) out.issues.push("교량 개소는 " + b.n + "인데 연장이 0m로 기재 — 원문 확인 필요(0을 미확인으로 바꾸지 않음)");
    if(t.known && t.n > 0 && t.m === 0) out.issues.push("터널 개소는 " + t.n + "인데 연장이 0m로 기재 — 원문 확인 필요(0을 미확인으로 바꾸지 않음)");
    if(!out.kmOk){
      out.state = "nokm";
      out.why = "사업연장 미확인 — 구조물 비율을 계산할 수 없습니다";
      out.text = "산정 불가 · 사업연장 미확인";
      return out;
    }
    out.lengthM = km * 1000;
    const pct = function(m){ return Math.round(m / out.lengthM * 1000) / 10; };
    if(b.known) out.bridgePct = pct(b.m);
    else if(b.none) out.bridgePct = 0;      /* 없음(0 확정)은 0% — 미확인(null)과 구분 */
    if(t.known) out.tunnelPct = pct(t.m);
    else if(t.none) out.tunnelPct = 0;
    const known = [];
    if(b.known) known.push({k:"교량", pct:out.bridgePct});
    if(t.known) known.push({k:"터널", pct:out.tunnelPct});
    const knownText = known.map(function(x){ return x.k + " " + fmtNum(x.pct,1) + "%"; }).join(" · ");
    if(b.bad || t.bad){
      out.state = "invalid";
      out.text = (knownText ? knownText + " · " : "") + "전체 비율 산정 불가(음수 값 오류)";
      out.why = "구조물 연장이 음수로 기재되어 전체 비율을 계산하지 않습니다(원본 확인 필요)";
      return out;
    }
    const canTotal = (b.known || b.none) && (t.known || t.none);
    if(canTotal){
      const totalM = (b.known ? b.m : 0) + (t.known ? t.m : 0);
      out.state = "complete";
      out.total = Math.round(totalM / out.lengthM * 1000) / 10;
      out.over = totalM > out.lengthM + SPEC_RATIO_TOL_M;
      if(out.over) out.overBy = Math.round((totalM - out.lengthM) * 10) / 10;
      out.text = fmtNum(out.total,1) + "% · 교량 " + (b.known ? fmtNum(out.bridgePct,1) + "%" : "없음")
        + " · 터널 " + (t.known ? fmtNum(out.tunnelPct,1) + "%" : "없음")
        + (out.over ? " (검토 필요)" : "");
      if(b.none && t.none){ out.why = "교량·터널이 모두 없음(0 확정) — 전체 비율 0%"; }
      else if(b.none){ out.why = "교량 없음(0 확정) + 터널 연장 확인 — 전체 비율 계산"; }
      else if(t.none){ out.why = "터널 없음(0 확정) + 교량 연장 확인 — 전체 비율 계산"; }
      else { out.why = "교량·터널 연장 모두 확인 — 전체 비율 계산"; }
      if(out.over) out.issues.push("교량·터널 연장 합 " + fmtNum(totalM) + "m가 사업연장 " + fmtNum(out.lengthM) + "m를 넘습니다 — 검토 필요(원본 값 유지)");
      if(b.known && b.m > out.lengthM + SPEC_RATIO_TOL_M) out.issues.push("교량 연장이 사업연장을 넘습니다 — 검토 필요");
      if(t.known && t.m > out.lengthM + SPEC_RATIO_TOL_M) out.issues.push("터널 연장이 사업연장을 넘습니다 — 검토 필요");
      return out;
    }
    if(known.length){
      out.state = "partial";
      out.minPct = Math.max.apply(null, known.map(function(x){ return x.pct; }));   /* 확인된 한쪽 = 가능한 최소 비율 */
      out.text = knownText + " · 전체 비율 미확인(최소 " + fmtNum(out.minPct,1) + "%)";
      out.why = (b.known ? "터널" : "교량") + " 연장이 확인되지 않아 전체 구조물 비율을 계산하지 않습니다";
      if(t.none || b.none) out.why += "(" + (b.none ? "교량 없음" : "터널 없음") + " 확정, " + (b.known ? "터널" : "교량") + " 미확인)";
      return out;
    }
    out.state = "unknown";
    out.text = "산정 불가 · " + (b.none ? "교량 없음 · " : "") + (t.none ? "터널 없음 · " : "")
      + (b.known || t.known ? "" : "교량·터널 연장 미확인");
    out.why = "교량·터널 연장이 모두 확인되지 않아 전체 구조물 비율을 계산하지 않습니다(0으로 대체하지 않음)";
    return out;
  }
  /* 완성된 제원(SPEC)에서 바로 계산 */
  function specRatioInfo(s){
    const sp = specOf(s);
    return specRatioCalc({bN:sp.bN, bM:sp.bM, tuN:sp.tuN, tuM:sp.tuM}, s && s.km);
  }
  /* 표·엑셀용 값: 전체 비율이 계산된 경우만 숫자(0 포함), 일부 확인·초과·미확인은 null */
  function specRatioPrint(s){
    const r = specRatioInfo(s);
    return (r.state === "complete" && !r.over) ? r.total : null;
  }
  function specRatio(s){
    const r = specRatioInfo(s);
    return r.state === "complete" ? r.total : null;
  }
  function naSpan(text){ return '<b class="na">'+(text||NA)+'</b>'; }
  function specItem(label, val, unit){
    return '<div class="spec-item"><span>'+esc(label)+'</span>'
      + (val===null || val===undefined || val==="" ? naSpan(NA) : '<b>'+esc(val)+(unit?esc(unit):"")+'</b>')
      + '</div>';
  }
  function partYear(r){
    const s = secById.get(r.secId);
    if(!s) return "연도 미확인";
    if(r.role === "시공" && s.construction && s.construction.start) return +String(s.construction.start).slice(0,4);
    if(r.role === "기본설계" || r.role === "실시설계"){
      const d = r.role === "기본설계" ? s.basicDesign : s.detailDesign;
      const y = d && yearOfText(d.period);
      if(y) return y;
    }
    const nm = normCompanyName(r.name || "");
    const c = (s.contracts || []).filter(function(x){
      return x.party && (x.partyCid ? x.partyCid === r.cid : normCompanyName(x.party) === nm);
    })[0];
    const y2 = c && yearOfText(c.when);
    if(y2) return y2;
    const y3 = yearOfText(s.orderWhen);
    if(y3) return y3;
    return "연도 미확인";
  }

