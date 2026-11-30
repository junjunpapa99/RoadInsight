  /* ================= 8. 통계분석 v2.2 (준공 구분 · 날짜 기준 · 금액 종류별) ================= */
  function endVsBase(v){
    const e = dParse(v);
    const b = BASE_D;
    if(e.kind === "none" || e.kind === "invalid") return "unknown";
    if(e.kind === "day") return e.iso <= BASE_ISO ? "past" : "future";
    if(e.kind === "month"){
      const em = e.y*100 + e.mo, bm = b.y*100 + b.mo;
      return em < bm ? "past" : (em === bm ? "same" : "future");
    }
    if(e.kind === "year") return e.y < b.y ? "past" : (e.y === b.y ? "same" : "future");
    return "unknown";
  }
  function isDateLike(v){
    const s = String(v==null?"":v).trim();
    return /^(19|20)\d{2}([-.]\d{1,2}){0,2}$/.test(s);
  }
  function datePrecision(v){
    const p = dParse(v);
    if(p.kind === "day") return "일 단위";
    if(p.kind === "month") return "월 단위(일자 미확인)";
    if(p.kind === "year") return "연 단위(월·일 미확인)";
    if(p.kind === "invalid") return "형식 확인 필요";
    return "미확인";
  }
  function datePrecisionHTML(s){
    const c = s.construction || {};
    const rows = [];
    if(c.start) rows.push("착공일 "+esc(String(c.start))+" — "+esc(datePrecision(c.start)));
    if(c.end) rows.push("준공일 "+esc(String(c.end))+" — "+esc(datePrecision(c.end)));
    let h = '<div class="mc-note">· 날짜 기준 — ' + (rows.length ? rows.join("<br>· ") : "착공일·준공일 공개자료 없음") + '<br>· 월·연 단위로만 확인된 날짜는 그 정밀도까지만 표시하고, 일자를 임의로 채우지 않습니다. 상태 판정에서 월 단위 준공일은 기준월과 같은 달이면 ‘예정’으로 둡니다.</div>';
    return h;
  }
  function statBucket(s){
    const st = s.status, c = s.construction || {};
    const cmp = endVsBase(c.end);
    if(st === "준공"){
      if(cmp === "past") return "doneActual";
      if(cmp === "unknown") return "doneNoDate";
      return "doneCheck";
    }
    if(st === "시공중" || st === "설계중"){
      if(cmp === "past") return "doneCheck";
      if(cmp === "unknown") return "doneNoDate";
      return "donePlan";
    }
    if(st === "발주예정" || st === "검토중"){
      if(cmp === "past") return "doneCheck";
      if(cmp === "unknown") return "doneNoDate";
      return "donePlan";
    }
    return "doneNoDate";
  }
  function statsModel(){
    const M = {doneActual:[], donePlan:[], doneCheck:[], doneNoDate:[], agMap:new Map(), yMap:new Map(),
               dupRoutes:[], totalSectionKm:0, totalRouteKm:0, dupNames:[], kindMap:new Map(),
               costDup:[], statusCnt:{}, bucketByStatus:{}, total:0};
    const planSecIds = new Set(PLAN_ROWS.map(function(x){ return x.s.id; }));
    SEC.forEach(function(s){
      const b = statBucket(s);
      (M[b] || (M[b]=[])).push(s);
      M.statusCnt[s.status] = (M.statusCnt[s.status]||0)+1;
      if(!M.bucketByStatus[s.status]) M.bucketByStatus[s.status] = {doneActual:0, donePlan:0, doneCheck:0, doneNoDate:0};
      M.bucketByStatus[s.status][b]++;
    });
    M.total = SEC.length;
    SEC.forEach(function(s){
      const k = s.client || s.agency || "발주기관 미확인";
      if(!M.agMap.has(k)) M.agMap.set(k, {n:0, doneActual:0, donePlan:0, doneCheck:0, doneNoDate:0, busy:0, design:0, plan:0, review:0, unknown:0});
      const e = M.agMap.get(k); e.n++;
      const b = statBucket(s); e[b]++;
      if(s.status === "시공중") e.busy++;
      else if(s.status === "설계중") e.design++;
      else if(s.status === "발주예정") e.plan++;
      else if(s.status === "검토중") e.review++;
      else if(s.status === "미확인") e.unknown++;
    });
    function ye(y){ if(!M.yMap.has(y)) M.yMap.set(y, {byKind:{}}); return M.yMap.get(y); }
    PLAN_ROWS.forEach(function(x){
      const p = x.p;
      if(!p.year) return;
      const e = ye(p.year), kind = p.amountKind || "금액 종류 미확인";
      if(!e.byKind[kind]) e.byKind[kind] = {plan:0, planAmt:0, actual:0, actualAmt:0};
      const st = planStageLabel(p);
      const g = e.byKind[kind];
      if(st === "입찰공고" || st === "계약"){ g.actual++; if(p.amountEok) g.actualAmt += p.amountEok; }
      else { g.plan++; if(p.amountEok) g.planAmt += p.amountEok; }
    });
    SEC.forEach(function(s){
      if(s.status !== "발주예정" || planSecIds.has(s.id)) return;
      const y = yearOfText(s.orderWhen);
      if(!y) return;
      const e = ye(y);
      if(!e.byKind["금액 종류 미확인"]) e.byKind["금액 종류 미확인"] = {plan:0, planAmt:0, actual:0, actualAmt:0, biz:0};
      e.byKind["금액 종류 미확인"].biz = (e.byKind["금액 종류 미확인"].biz||0) + 1;
    });
    const routeSum = new Map();
    SEC.forEach(function(s){ routeSum.set(s.routeId, (routeSum.get(s.routeId)||0) + (nz(s.km)||0)); });
    RTS.forEach(function(r){
      const sum = routeSum.get(r.id) || 0;
      const len = nz(r.length);
      if(!sum) return;
      if(len && sum > len * 1.02) M.dupRoutes.push({r:r, sum:sum, len:len, diff:sum-len});
    });
    M.totalSectionKm = SEC.reduce(function(a,s){ return a + (nz(s.km)||0); }, 0);
    M.totalRouteKm = RTS.reduce(function(a,r){ return a + (nz(r.length)||0); }, 0);
    const nm = new Map();
    SEC.forEach(function(s){ nm.set(s.name, (nm.get(s.name)||0)+1); });
    M.dupNames = Array.from(nm.entries()).filter(function(x){ return x[1] > 1; });
    SEC.forEach(function(s){
      const cm = costMeta(s);
      const kindCount = {};
      cm.items.forEach(function(it){ kindCount[it.kind] = (kindCount[it.kind]||0) + 1; });
      cm.items.forEach(function(it){
        const k = it.kind;
        if(!M.kindMap.has(k)) M.kindMap.set(k, {secs:new Set(), conf:0, est:0, unk:0, dup:0, dupSec:new Set(), n:0, off:0, aut:0});
        const e = M.kindMap.get(k);
        e.n++;
        if(kindCount[k] > 1){ e.dup++; e.dupSec.add(s.id); return; }
        if(it.dupClass === "중복 확인" || it.dupClass === "중복 의심"){ e.dup++; e.dupSec.add(s.id); return; }
        e.secs.add(s.id);
        if(it.verdict === "원문 확인") e.off++;
        else if(it.verdict === "자동 판정") e.aut++;
        if(it.eok === null) return;
        if(it.certainty === "추정") e.est += it.eok;
        else if(it.certainty === "확정") e.conf += it.eok;
        else e.unk += it.eok;
      });
      cm.items.forEach(function(it){ if(it.dup) M.costDup.push({s:s, it:it}); });
    });
    return M;
  }
  function kmOf(list){ return list.reduce(function(a,s){ return a + (nz(s.km)||0); }, 0); }
  function statTable(headers, rows){
    return '<div class="tblwrap"><table class="tbl"><thead><tr>'
      + headers.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")
      + '</tr></thead><tbody>'
      + rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+c+'</td>'; }).join("")+'</tr>'; }).join("")
      + '</tbody></table></div>';
  }
  function statsV2HTML(){
    const M = statsModel();
    const kindOrder = ["총사업비","사업비","공사비","건설비","도급액","설계비","보상비","건설사업관리비","추정사업비"];
    let h = '<div class="stat-h">실제 준공 · 준공예정 · 준공 확인 필요</div>';
    h += '<div class="stat-grid">'
      + '<div class="stbox"><div class="v">'+M.doneActual.length+'</div><div class="k">실제 준공</div><div class="s">상태 준공 · 준공일 ≤ '+esc(ST.baseDate)+'</div></div>'
      + '<div class="stbox"><div class="v">'+M.donePlan.length+'</div><div class="k">준공예정</div><div class="s">상태 진행중 · 준공예정일 &gt; 기준일</div></div>'
      + '<div class="stbox"><div class="v">'+M.doneCheck.length+'</div><div class="k">준공 확인 필요</div><div class="s">예정일 경과 또는 상태·일자 불일치</div></div>'
      + '<div class="stbox"><div class="v">'+M.doneNoDate.length+'</div><div class="k">준공일 없음·미확인</div><div class="s">설계중 등 준공일 미정 포함</div></div>'
      + '</div>';
    const typeRow = [["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]].map(function(t){
      const f = function(list){ return list.filter(function(s){ return s.type === t[0]; }); };
      return [t[1], f(M.doneActual).length, f(M.donePlan).length, f(M.doneCheck).length, f(M.doneNoDate).length];
    });
    h += statTable(["도로 유형","실제 준공","준공예정","준공 확인 필요","일자 미확인"], typeRow.concat([["합계", M.doneActual.length, M.donePlan.length, M.doneCheck.length, M.doneNoDate.length]]));
    h += '<div class="stat-sub">‘실제 준공’은 추진 상태가 준공이고 시공 기록의 준공일이 기준일 이전인 사업입니다. ‘준공예정’은 진행 중 사업의 준공예정일이 기준일 이후인 경우, <b>‘준공 확인 필요’는 예정 준공일이 지났는데 상태가 진행 중이거나, 상태가 준공인데 준공일이 기준일 이후인 경우</b>입니다. 예정일이 지났다는 사실만으로 실제 준공으로 처리하지 않습니다.</div>';

    const agRows = Array.from(M.agMap.entries()).sort(function(a,b){ return b[1].n - a[1].n; }).slice(0,15);
    h += '<div class="stat-h">발주기관별 사업 현황 (준공 구분 포함)</div>';
    h += statTable(["발주기관","사업 수","실제 준공","준공예정","준공 확인 필요","일자 미확인","시공중","설계중","발주예정","검토중","추진 상태 미확인"],
      agRows.map(function(x){
        const e = x[1];
        return [x[0], e.n, e.doneActual, e.donePlan, e.doneCheck, e.doneNoDate, e.busy, e.design, e.plan, e.review, e.unknown];
      }));
    h += '<div class="stat-sub">발주기관은 원문 표기를 그대로 집계했습니다. 준공 관련 열은 상태 표기가 아니라 <b>준공일과 기준일 비교</b>로 나눴으며, 근거가 부족한 사업은 ‘준공 확인 필요’로 표시했습니다.</div>';

    const years = Array.from(M.yMap.keys()).sort(function(a,b){ return b-a; }).filter(function(y){ return y >= 2015; });
    h += '<div class="stat-h">연도별 발주금액 (금액 종류별)</div>';
    const yrows = [];
    years.forEach(function(y){
      const e = M.yMap.get(y);
      const kinds = Object.keys(e.byKind).sort(koSort);
      kinds.forEach(function(k){
        const g = e.byKind[k];
        yrows.push([y+"년", esc(k), g.plan, Math.round(g.planAmt).toLocaleString(), g.actual, Math.round(g.actualAmt).toLocaleString(), g.biz||0]);
      });
    });
    h += statTable(["연도","금액 종류","계획 건","계획 금액(억원)","실적 건","실적 금액(억원)","발주예정 사업(계획 미등록)"], yrows);
    h += '<div class="stat-sub">금액 종류가 다른 발주금액은 같은 합계로 더하지 않고 <b>종류별로 나눠</b> 표시했습니다. ‘실제 발주 실적’은 입찰공고·계약 단계까지 진행된 발주계획이고, 금액은 원문 표기 금액입니다(확정 계약금액 아님).</div>';

    h += '<div class="stat-h">중복 사업 구간 · 연장 합계 점검</div>';
    h += '<div class="stat-sub" style="margin-top:-2px">수록 구간 단순 합계 <b>'+Math.round(M.totalSectionKm).toLocaleString()+'km</b> · 노선 총연장 합계(연장이 확인된 노선) <b>'+Math.round(M.totalRouteKm).toLocaleString()+'km</b> — 서로 다른 기준입니다.</div>';
    if(M.dupRoutes.length){
      h += statTable(["노선","수록 구간 단순 합계(km)","노선 총연장(km)","초과(km)","비고"],
        M.dupRoutes.slice(0,12).map(function(x){
          return [x.r.name + (x.r.no && x.r.no !== "예정" ? " ("+x.r.no+")" : ""), Math.round(x.sum*10)/10, Math.round(x.len*10)/10, Math.round(x.diff*10)/10, "중복·겹침 가능"];
        }));
    }
    h += '<div class="stat-sub">· 두 값 모두 <b>앱에 수록된 구간·노선</b>의 합계이며, 전국 도로망의 실제 총연장이 아닙니다. 전국 도로현황은 <a href="https://stat.molit.go.kr/portal/cate/statMetaView.do?hRsId=59" target="_blank" rel="noopener" style="color:#2563eb;font-weight:800">국토교통통계누리 ‘도로현황’</a>(2025년말 기준, 2026-05-31 공표)에서 확인하세요.<br>'
      + '· 같은 노선에서 수록 구간 연장 합계가 노선 총연장을 넘으면 구간이 겹치거나 같은 사업이 여러 행으로 수록된 것으로 보고 <b>단순 합계</b>로만 표시합니다.<br>'
      + '· 같은 사업명이 여러 건 수록된 경우 '+M.dupNames.length+'건입니다'+(M.dupNames.length?' ('+M.dupNames.slice(0,3).map(function(x){ return esc(x[0])+" "+x[1]+"건"; }).join(", ")+(M.dupNames.length>3?" 외":"")+')':'')+'.</div>';

    const kindKeys = Array.from(M.kindMap.keys()).sort(function(a,b){
      const ia = kindOrder.indexOf(a), ib = kindOrder.indexOf(b);
      return (ia<0?99:ia) - (ib<0?99:ib);
    });
    h += '<div class="stat-h">비용 종류별 집계 (확정 · 추정 · 미확인)</div>';
    h += statTable(["금액 종류","사업 수","확정 금액 합계","추정 금액 합계","구분 미확인 금액","원문 확인/자동 판정","중복 검토(복수 기록)"],
      kindKeys.map(function(k){
        const e = M.kindMap.get(k);
        return [k, e.secs.size, Math.round(e.conf).toLocaleString(), Math.round(e.est).toLocaleString(), Math.round(e.unk).toLocaleString(),
                e.off+" / "+e.aut,
                (e.dupSec && e.dupSec.size ? e.dupSec.size+"건"+(e.dup?" (복수 기록 "+e.dup+")":"") : "0")];
      }));
    h += '<div class="stat-sub">같은 사업·같은 금액 종류가 여러 건이면 <b>첫 번째 값만 임의로 고르지 않고</b> ‘중복 검토’로 표시해 집계에서 뺐습니다(0건이면 해당 없음). 종류가 다른 금액(총사업비·공사비·건설비·도급액)은 서로 더하지 않았고, 확정·추정·미확인도 합치지 않았습니다. ‘원문 확인/자동 판정’은 범위 판정 등급별 건수입니다.</div>';

    h += '<div class="stat-h">상태별 통계 · 세부 분석 집계 기준 검증</div>';
    const sumStatus = Object.keys(M.statusCnt).reduce(function(a,k){ return a + M.statusCnt[k]; }, 0);
    const sumBucket = M.doneActual.length + M.donePlan.length + M.doneCheck.length + M.doneNoDate.length;
    h += statTable(["구분","건수","설명"], [
      ["사업 상태별 현황 합계", sumStatus, "상태 표기 기준"],
      ["준공 구분(4분류) 합계", sumBucket, "준공일·기준일 비교 기준"],
      ["검증 결과", (sumStatus===M.total && sumBucket===M.total) ? "일치" : "불일치", "두 집계 모두 수록 "+M.total+"건과 비교"]
    ]);
    const mis = [];
    Object.keys(M.bucketByStatus).forEach(function(st){
      const b = M.bucketByStatus[st];
      const sum = b.doneActual+b.donePlan+b.doneCheck+b.doneNoDate;
      if(sum !== M.statusCnt[st]) mis.push(st);
    });
    h += '<div class="stat-sub">상태별 표와 준공 구분표는 같은 사업 집합을 서로 다른 기준으로 나눈 것입니다. 사업 수 합계가 '+M.total+'건으로 같고, 상태별 내부 합계도 일치'+(mis.length?'하지 않은 상태: '+mis.map(esc).join(", "):'')+'합니다.</div>';

    h += '<div id="statUnitCost">'+unitCostHTML(SEC, "stats")+'</div>';
    return h;
  }
  function statsRows(){
    const M = statsModel();
    const out = [];
    const push = function(g, k, v, u, note){ out.push([g, k, v, u || "", note || ""]); };
    push("요약","수록 사업 구간", ST.total, "건","");
    push("요약","수록 노선", ST.routes, "개","");
    push("요약","실제 준공", M.doneActual.length, "건","상태 준공·준공일 ≤ "+ST.baseDate);
    push("요약","준공예정", M.donePlan.length, "건","진행중·준공예정일 > 기준일");
    push("요약","준공 확인 필요", M.doneCheck.length, "건","예정일 경과 또는 상태·일자 불일치");
    push("요약","준공일·기간 미확인", M.doneNoDate.length, "건","일자 없음");
    push("요약","수록 구간 단순 합계", Math.round(M.totalSectionKm*10)/10, "km","중복 미확인");
    push("요약","노선 총연장 합계", Math.round(M.totalRouteKm*10)/10, "km","연장 확인 노선");
    Array.from(M.agMap.entries()).sort(function(a,b){ return b[1].n-a[1].n; }).forEach(function(x){
      const e = x[1];
      push("발주기관", x[0], e.n, "건", "실제 준공 "+e.doneActual+" · 준공예정 "+e.donePlan+" · 준공 확인 필요 "+e.doneCheck+" · 일자 미확인 "+e.doneNoDate+" · 시공중 "+e.busy+" · 설계중 "+e.design+" · 발주예정 "+e.plan+" · 검토중 "+e.review+" · 추진 상태 미확인 "+e.unknown);
    });
    Array.from(M.yMap.keys()).sort(function(a,b){ return a-b; }).forEach(function(y){
      const e = M.yMap.get(y);
      Object.keys(e.byKind).sort(koSort).forEach(function(k){
        const g = e.byKind[k];
        push("연도별 발주", y+"년", g.plan, "건", k+" · 계획 금액 "+Math.round(g.planAmt)+"억원 · 실적 "+g.actual+"건 · 실적 금액 "+Math.round(g.actualAmt)+"억원");
      });
    });
    M.dupRoutes.forEach(function(x){ push("중복 점검", x.r.name, Math.round(x.diff*10)/10, "km", "수록 합계 "+Math.round(x.sum*10)/10+" / 노선 연장 "+Math.round(x.len*10)/10); });
    Array.from(M.kindMap.keys()).forEach(function(k){
      const e = M.kindMap.get(k);
      push("비용 종류", k, e.secs.size, "건", "확정 "+Math.round(e.conf)+"억원 · 추정 "+Math.round(e.est)+"억원 · 구분 미확인 "+Math.round(e.unk)+"억원 · 원문 확인 "+e.off+" · 자동 판정 "+e.aut+" · 중복 검토 "+e.dup+"건");
    });
    UC_KINDS.forEach(function(k){
      const r = ucAnalyze(SEC, k[0]), st = ucStats(r.official), sa = ucStats(r.auto);
      const base = "분석 대상(비용 보유) "+r.secsWith+"건 · 비용 항목 "+r.items+"건 · 원문 확인 "+r.official.length+"건 · 자동 판정 "+r.auto.length+"건 · 제외 "+r.excluded+"건(연장 미확인 "+r.counts.noKm+" · 복수 금액 "+r.counts.multi+" · 범위 불일치 "+r.counts.mismatch+" · 범위 미확인 "+r.counts.unknown+" · 중복 확인 "+r.counts.dupChecked+" · 중복 의심 "+r.counts.dupSuspect+") · 해당 비용 없음 "+r.noCost+"건";
      if(!st){ push("단위 사업비", "km당 "+k[1]+" 원문 확인", "", "억원/km", "원문 확인 통과 없음 · "+base); }
      else {
        push("단위 사업비", "km당 "+k[1]+" 평균(원문 확인)", Math.round(st.avg*10)/10, "억원/km", base);
        push("단위 사업비", "km당 "+k[1]+" 중앙값", Math.round(st.med*10)/10, "억원/km", "");
        push("단위 사업비", "km당 "+k[1]+" 최소", Math.round(st.min*10)/10, "억원/km", "");
        push("단위 사업비", "km당 "+k[1]+" 최대", Math.round(st.max*10)/10, "억원/km", "");
      }
      if(sa) push("단위 사업비", "km당 "+k[1]+" 자동 판정 참고 평균", Math.round(sa.avg*10)/10, "억원/km", "공식 통계 아님 · 대상 "+sa.n+"건");
    });
    const js = judgeSummary(SEC);
    push("범위 판정 요약","비용 항목 수", js.items, "건","고유 사업 "+js.secs+"건");
    VERDICTS.forEach(function(v){ push("범위 판정 요약", v, js.byVerdict[v]||0, "건", v==="원문 확인"?"공식 통계 사용" : (v==="자동 판정"?"참고 통계로 분리" : "원본 유지 · 집계 제외")); });
    const ds = dupCostSummary();
    push("중복 사업비 분류","중복 확인", ds.checked, "건","반복 합산 방지");
    push("중복 사업비 분류","중복 의심", ds.suspect, "건","검증 통계와 별도 분류");
    push("중복 사업비 분류","별개 사업", ds.separate, "건","사업명·노선·발주기관이 달라 중복 아님");
    return out;
  }
  function renderStats(){
    const el = document.getElementById("statBase");
    if(el) el.textContent = "기준일 " + ST.baseDate;
    const types = [["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]];
    const typeRows = types.map(function(t){
      const list = SEC.filter(function(s){ return s.type === t[0]; });
      const st = {}; STATUS_ORDER.forEach(function(k){ st[k] = 0; });
      list.forEach(function(s){ if(st[s.status] != null) st[s.status]++; });
      const km = list.reduce(function(a,s){ return a + (Number(s.km)||0); }, 0);
      return {label:t[1], list:list, st:st, km:km,
        withKm:list.filter(function(s){ return nz(s.km)!==null; }).length,
        withCost:list.filter(function(s){ return costMeta(s).items.length; }).length};
    });
    const totalKm = typeRows.reduce(function(a,t){ return a + t.km; }, 0);
    let h = '<div class="stat-grid">'
      + '<div class="stbox"><div class="v">'+ST.total+'</div><div class="k">수록 사업 구간</div><div class="s">'+ST.routes+'개 노선</div></div>'
      + '<div class="stbox"><div class="v">'+ST.byType["고속도로"]+'·'+ST.byType["국도"]+'·'+ST.byType["광역도로"]+'</div><div class="k">고속·국도·광역</div><div class="s">유형별 구간</div></div>'
      + '<div class="stbox"><div class="v">'+Math.round(totalKm).toLocaleString()+'</div><div class="k">연장 확인 구간 합(km)</div><div class="s">연장 없는 구간 제외</div></div>'
      + '<div class="stbox"><div class="v">'+ST.withCosts+'</div><div class="k">사업비 항목 보유</div><div class="s">금액 종류 구분</div></div>'
      + '</div>';
    h += '<div class="stat-h">도로 유형별 사업 현황</div>';
    h += statTable(["도로 유형","사업 수","연장 확인","연장 합(km)","사업비 보유"],
      typeRows.map(function(t){ return [t.label, t.list.length, t.withKm, Math.round(t.km).toLocaleString(), t.withCost]; })
        .concat([["합계", ST.total, SEC.filter(function(s){ return nz(s.km)!==null; }).length, Math.round(totalKm).toLocaleString(), ST.withCosts]]));
    h += '<div class="stat-sub">연장 합은 원문에 연장이 기재된 구간만 더한 값입니다. 연장이 없는 구간은 0으로 더하지 않고 제외했으며, 전국 도로망 총연장이 아닙니다.</div>';
    h += '<div class="stat-h">사업 추진 상태별 현황</div>';
    h += statTable(["상태","사업 수","비중","연장(km)","사업비 보유"],
      STATUS_ORDER.slice().reverse().map(function(k){
        const list = SEC.filter(function(s){ return s.status === k; });
        const km = list.reduce(function(a,s){ return a + (Number(s.km)||0); }, 0);
        return [k, list.length, Math.round(list.length/(ST.total||1)*1000)/10 + "%", Math.round(km).toLocaleString(),
                list.filter(function(s){ return costMeta(s).items.length; }).length];
      }));
    h += '<div class="stat-sub">이 표는 상태 표기 기준이고, 아래 ‘실제 준공·준공예정·준공 확인 필요’는 준공일과 기준일을 비교한 별도 기준입니다. 두 표의 합계는 모두 '+ST.total+'건으로 같습니다.</div>';
    h += statsV2HTML();
    const body = document.getElementById("statBody");
    if(body) body.innerHTML = h;
  }

