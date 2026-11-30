  /* ================= 6. 단위 사업비 분석 v2.2 ================= */
  function ucAnalyze(pool, kind){
    const res = {kind:kind, official:[], auto:[], ref:[], ex:{noKm:[], multi:[], mismatch:[], unknown:[], dupChecked:[], dupSuspect:[]},
                 items:0, secsWith:0, noCost:0};
    (pool || SEC).forEach(function(s){
      const cm = costMeta(s);
      const all = cm.items.filter(function(it){ return it.kind === kind && it.eok !== null && it.eok > 0; });
      if(!all.length){ res.noCost++; res.ex.noCost = (res.ex.noCost||0) + 1; return; }
      res.secsWith++;
      res.items += all.length;
      if(all.length > 1){ res.ex.multi.push({s:s, items:all, why:"같은 사업·같은 종류 금액 " + all.length + "건 — 첫 값 임의 선택 안 함"}); return; }
      const it = all[0];
      if(it.verdict === "중복 확인"){ res.ex.dupChecked.push({s:s, items:[it], why:it.verdictWhy}); return; }
      if(it.verdict === "중복 의심"){ res.ex.dupSuspect.push({s:s, items:[it], why:it.verdictWhy}); return; }
      if(it.kmUse === null || it.kmUse <= 0){ res.ex.noKm.push({s:s, items:[it], why:"사업연장 미확인"}); return; }
      const row = {s:s, km:it.kmUse, kmSrc:it.kmUseSrc, cost:it.eok, per:it.eok/it.kmUse,
                   certainty:it.certainty, stage:it.stage, year:it.baseYear,
                   refYear:it.ref.y, dup:it.dupClass, item:it,
                   flag:it.flag, grade:it.verdict};
      if(it.verdict === "원문 확인"){ res.official.push(row); return; }
      if(it.verdict === "자동 판정"){ res.auto.push(row); res.ref.push(row); return; }
      res.ref.push(row);
      if(it.verdict === "범위 불일치") res.ex.mismatch.push({s:s, items:[it], why:it.verdictWhy});
      else res.ex.unknown.push({s:s, items:[it], why:it.verdictWhy});
    });
    res.excluded = res.ex.noKm.length + res.ex.multi.length + res.ex.mismatch.length + res.ex.unknown.length
                 + res.ex.dupChecked.length + res.ex.dupSuspect.length;
    res.targets = res.secsWith;                     /* 비용 종류가 있는 고유 사업 구간 */
    res.passed = res.official.length + res.auto.length;
    res.counts = {noKm:res.ex.noKm.length, multi:res.ex.multi.length, mismatch:res.ex.mismatch.length,
                  unknown:res.ex.unknown.length, dupChecked:res.ex.dupChecked.length,
                  dupSuspect:res.ex.dupSuspect.length, noCost:res.noCost};
    res.verified = res.official;                    /* 하위 호환 */
    return res;
  }
  function ucRows(pool, kind){ return ucAnalyze(pool, kind); }
  function ucStats(rows){
    if(!rows || !rows.length) return null;
    const v = rows.map(function(r){ return r.per; }).sort(function(a,b){ return a-b; });
    const sum = v.reduce(function(a,b){ return a+b; }, 0);
    const med = v.length % 2 ? v[(v.length-1)/2] : (v[v.length/2-1] + v[v.length/2]) / 2;
    return {n:v.length, avg:sum/v.length, med:med, min:v[0], max:v[v.length-1]};
  }
  function ucGroupTable(title, rows, keyFn, note){
    const g = new Map();
    rows.forEach(function(r){
      const k = keyFn(r) || "미확인";
      if(!g.has(k)) g.set(k, []);
      g.get(k).push(r);
    });
    const keys = Array.from(g.keys()).sort(koSort);
    let h = '<div class="stat-h">'+esc(title)+'</div>';
    h += '<div class="tblwrap"><table class="tbl"><thead><tr><th>구분</th><th>대상</th><th>평균</th><th>중앙값</th><th>최솟값</th><th>최댓값</th></tr></thead><tbody>';
    keys.forEach(function(k){
      const st = ucStats(g.get(k));
      if(!st) return;
      h += '<tr><td>'+esc(k)+'</td><td>'+st.n+'</td><td>'+fmtNum(st.avg,1)+'</td><td>'+fmtNum(st.med,1)+'</td><td>'+fmtNum(st.min,1)+'</td><td>'+fmtNum(st.max,1)+'</td></tr>';
    });
    h += '</tbody></table></div>';
    if(note) h += '<div class="stat-sub">'+note+'</div>';
    return h;
  }
  let UC_OPEN = null;
  (function setUcKinds(){
    if(typeof UC_KINDS === "undefined") return;
    const want = [["총사업비","총사업비"],["사업비","사업비"],["공사비","공사비"],["건설비","건설비"],
                  ["도급액","도급액"],["설계비","설계비"],["보상비","보상비"],["추정사업비","추정사업비"]];
    UC_KINDS.splice.apply(UC_KINDS, [0, UC_KINDS.length].concat(want));
  })();
  function ucExListHTML(res){
    const groups = [["noKm","연장 미확인"],["multi","같은 종류 금액 여러 건"],["mismatch","범위 불일치"],
                    ["unknown","범위 미확인"],["dupChecked","중복 확인(반복 합산 방지)"],["dupSuspect","중복 의심(별도 분류)"]];
    let h = '<div class="uc-xlist">';
    groups.forEach(function(g){
      const list = res.ex[g[0]] || [];
      h += '<div style="margin-bottom:5px"><b class="ry">'+esc(g[1])+' '+list.length+'건</b>'
        + (list.length ? ' <button type="button" class="qbtn" data-ucx="'+g[0]+'">목록 '+(UC_OPEN===g[0]?"닫기":"보기")+'</button>' : '')
        + '</div>';
      if(UC_OPEN === g[0] && list.length){
        h += '<div style="margin:0 0 6px 8px">'+list.slice(0,40).map(function(x){
          return '<button type="button" class="more-link" data-sec="'+esc(x.s.id)+'" style="display:block;padding:1px 0;font-size:10px;text-align:left;color:#4338ca">'
            + esc(x.s.name)+(x.s.km?' · '+esc(x.s.km)+'km':'')+(x.items&&x.items[0]?' · '+esc(fmtNum(x.items[0].eok))+'억원':'')
            + ' <span style="color:#9ca3af">— '+esc((x.why||"").slice(0,60))+'</span></button>';
        }).join("")+(list.length>40?'<div style="font-size:9.5px;color:#9ca3af">외 '+(list.length-40)+'건은 사업 조회에서 확인하세요.</div>':'')+'</div>';
      }
    });
    h += '<div style="color:#9ca3af;margin-top:2px">· 이 비용 종류 자체가 없는 사업 '+res.noCost+'건은 분석 대상·제외 건수에 넣지 않았습니다(별도 표시).</div></div>';
    return h;
  }
  function unitCostHTML(pool, mode){
    const boxes = UC_KINDS.map(function(k){
      const r = ucAnalyze(pool, k[0]), st = ucStats(r.official), sa = ucStats(r.auto);
      const cert = r.official.concat(r.auto).reduce(function(a,x){ a[x.certainty] = (a[x.certainty]||0)+1; return a; }, {});
      const vAvg = st ? st.avg : (sa ? sa.avg : null);
      const vLab = st ? "억원/km" : (sa ? "억원/km · 자동 판정" : "");
      return '<div class="uc-box'+(vAvg!==null?"":" na")+'"><div class="k">km당 '+esc(k[1])+' <span style="color:#9ca3af">· '+(st?"원문 확인":(sa?"자동 판정 참고":"원문 확인"))+'</span></div>'
        + '<div class="v">'+(vAvg!==null?fmtNum(vAvg,1):NA)+'<small>'+(vAvg!==null?vLab:"")+'</small></div>'
        + '<div class="s">통과 '+(st?st.n:0)+'건 · 자동 판정 '+(sa?sa.n:0)+'건<br>제외 '+r.excluded+'건 / 비용 보유 '+r.secsWith+'건'
        + (st?'<br>중앙값 '+fmtNum(st.med,1):'')
        + '<br>확정 '+(cert["확정"]||0)+' · 추정 '+(cert["추정"]||0)+' · 미확인 '+(cert["미확인"]||0)+'</div></div>';
    }).join("");
    let h = '<div class="screen-head" style="margin-top:16px"><div class="sh-tx"><h3 style="font-size:15px;font-weight:900;margin:0">단위 사업비 분석 (km당) · v2.2 판정</h3>'
      + '<p style="margin:4px 0 0">'+(mode==="sim"?"검색 결과 사업":"전체 수록 사업")+' 기준 · <b>비용과 연장이 같은 원문 행에서 확인된 자료(원문 확인)</b>만 공식 통계에 넣고, 출처 명칭으로만 판정한 자료(자동 판정)는 참고로 분리합니다.</p></div></div>';
    h += '<div class="uc-grid">'+boxes+'</div>';
    h += '<div class="uc-calcbox"><div class="bh" style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px"><b style="font-size:12.5px;font-weight:900">단위 공사비 계산</b><span style="font-size:10px;color:#9ca3af">직접 입력 계산</span></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap">'
      + '<label class="sim-f" style="flex:1;min-width:110px"><span>사업연장(km)</span><input type="number" min="0" step="0.1" class="uc-calc" data-c="km" placeholder="예: 10"></label>'
      + '<label class="sim-f" style="flex:1;min-width:110px"><span>공사비(억원)</span><input type="number" min="0" step="1" class="uc-calc" data-c="cost" placeholder="예: 2500"></label>'
      + '</div>'
      + '<div class="uc-out">— <small>억원/km</small></div>'
      + '<div class="mc-note">· 입력한 두 값으로만 계산하는 참고용 예시입니다(앱 내장 데이터와 무관). 서로 다른 비용 종류·추정 금액과 섞어 비교하지 않습니다.</div></div>';
    h += '<div class="mf-row" style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 11px;margin-bottom:10px"><span class="mf-lb">분석 기준</span>'
      + '<select class="mf-sel uc-kind">'+UC_KINDS.map(function(k){
          return '<option value="'+k[0]+'"'+(UC_CUR===k[0]?" selected":"")+'>km당 '+k[1]+'</option>';
        }).join("")+'</select></div>';
    const r = ucAnalyze(pool, UC_CUR), st = ucStats(r.official), sa = ucStats(r.auto);
    const js = judgeSummary(pool);
    h += '<div class="stat-h" style="margin-top:4px">판정 근거 재검토 (v2.1 검증 통과 항목 재분류)</div>';
    h += '<div class="stat-sub" style="margin:-2px 2px 8px">전체 비용 항목 '+js.items+'건(고유 사업 '+js.secs+'건) 중 <b>원문 확인 '+(js.byVerdict["원문 확인"]||0)+'건</b> · <b>자동 판정 '+(js.byVerdict["자동 판정"]||0)+'건</b> · 범위 불일치 '+(js.byVerdict["범위 불일치"]||0)+'건 · 미확인 '+(js.byVerdict["미확인"]||0)+'건 · 연장 미확인 '+(js.byVerdict["연장 미확인"]||0)+'건 · 복수 기록 '+(js.byVerdict["복수 기록"]||0)+'건 · 중복 확인 '+(js.byVerdict["중복 확인"]||0)+'건 · 중복 의심 '+(js.byVerdict["중복 의심"]||0)+'건</div>';
    h += '<div class="mc-note">· v2.1에서 ‘검증 통과’로 표시한 '+(js.byVerdict["원문 확인"]+js.byVerdict["자동 판정"])+'건은 <b>원문 확인 '+(js.byVerdict["원문 확인"])+'건 + 자동 판정 '+(js.byVerdict["자동 판정"])+'건</b>으로 나뉩니다. 자동 판정은 원문 행 대응이 저장되지 않아 출처 명칭·사업명으로만 범위를 판정한 자료로, 공식 통계와 분리해 참고로만 씁니다. 원문 확인 중 원문 행 연장과 사업연장이 다른 '+(function(){let n=0;SEC.forEach(function(s){costMeta(s).items.forEach(function(it){if(it.kmDiff)n++;});});return n;})()+'건은 단위 계산에 원문 행 연장을 쓰고 ‘검토 필요’로 표시했습니다.</div>';
    h += '<div class="stat-sub" style="margin:0 2px 8px">‘'+esc(UC_CUR)+'’ — 분석 대상(비용 보유 구간) <b>'+r.secsWith+'</b>건 · 비용 항목 <b>'+r.items+'</b>건 · <b>원문 확인 통과 '+r.official.length+'</b>건 · 자동 판정 참고 '+r.auto.length+'건 · <b>제외 '+r.excluded+'</b>건 (연장 미확인 '+r.counts.noKm+' · 같은 종류 금액 여러 건 '+r.counts.multi+' · 범위 불일치 '+r.counts.mismatch+' · 범위 미확인 '+r.counts.unknown+' · 중복 확인 '+r.counts.dupChecked+' · 중복 의심 '+r.counts.dupSuspect+') · 해당 비용 없음 '+r.noCost+'건</div>';
    h += ucExListHTML(r);
    if(st){
      h += ucGroupTable("확정 · 추정 · 미확인별 (원문 확인)", r.official, function(x){ return x.certainty; },
        "확정 금액과 추정·미확인 금액은 서로 다른 성격이므로 한 평균으로 섞지 않고 구분별로 계산했습니다.");
      h += ucGroupTable("도로 유형별", r.official, function(x){ return typeLabel(x.s.type); });
      h += ucGroupTable("신설·확장·개량 사업별", r.official, function(x){ return specOf(x.s).kind; });
      h += ucGroupTable("교량·터널 비율별", r.official, function(x){
        const rt = specRatioInfo(x.s);
        if(rt.state !== "complete") return rt.state === "partial" ? "일부만 확인(비율 미확정)" : "비율 미확인";
        if(rt.over) return "검토 필요(연장 초과)";
        if(rt.total === 0) return "구조물 없음(0%)";
        if(rt.total < 20) return "20% 미만";
        if(rt.total < 50) return "20~50%";
        return "50% 이상";
      }, "교량·터널 연장이 모두 확인된 사업만 비율 구간에 넣습니다. 일부만 확인된 사업은 개별 비율만 표시하고 전체 비율은 계산하지 않습니다.");
      h += ucGroupTable("산정 기준연도별", r.official, function(x){
        return x.year ? (x.year + "년") : "산정 기준연도 미확인";
      }, "산정 기준연도는 원문에 금액의 기준 시점이 표기된 경우에만 표시하며, 준공연도·자료 발행연도로 대체하지 않습니다.");
      h += ucGroupTable("사업연도(참고)별", r.official, function(x){
        return x.refYear ? (x.refYear + "년("+(x.item && x.item.ref ? x.item.ref.src : "참고")+")") : "미확인";
      }, "사업연도는 금액의 물가 수준이 아니라 사업 시기를 보여 주는 참고값입니다. 연도 간 금액을 현재가치로 환산하지 않았습니다.");
    } else {
      h += '<div class="empty">현재 조건에서 <b>'+esc(UC_CUR)+'</b> <b>원문 확인</b> 통과 자료가 없습니다.<br><span style="font-size:11.5px">자동 판정 참고 자료 '+(sa?sa.n:0)+'건 · 제외 '+r.excluded+'건은 아래 설명과 목록을 확인하세요.</span></div>';
    }
    if(sa){
      h += '<div class="stat-h">자동 판정 참고 통계 (공식 통계 아님)</div>';
      h += '<div class="tblwrap"><table class="tbl"><thead><tr><th>구분</th><th>대상</th><th>평균</th><th>중앙값</th><th>최솟값</th><th>최댓값</th></tr></thead><tbody>'
        + '<tr><td>자동 판정(출처 명칭 기반)</td><td>'+sa.n+'</td><td>'+fmtNum(sa.avg,1)+'</td><td>'+fmtNum(sa.med,1)+'</td><td>'+fmtNum(sa.min,1)+'</td><td>'+fmtNum(sa.max,1)+'</td></tr>'
        + '</tbody></table></div><div class="stat-sub">원문 행 대응이 저장되어 있지 않아 출처 명칭·사업명으로만 범위를 판정한 값입니다. 공식(원문 확인) 통계와 섞지 않습니다.</div>';
    }
    const ds = dupCostSummary();
    if(ds.checked || ds.suspect || ds.separate){
      h += '<div class="stat-sub" style="color:#b45309">· 같은 종류·같은 금액이 여러 구간에 있는 자료 — 중복 확인 <b>'+ds.checked+'</b>건 · 중복 의심 <b>'+ds.suspect+'</b>건 · 별개 사업 <b>'+ds.separate+'</b>건. 중복 확인·의심은 단위 통계에서 분리했고, 별개 사업은 사업명·노선·발주기관이 달라 그대로 집계했습니다(원본 삭제 없음).</div>';
    }
    h += '<div class="map-linenote">· 단위 사업비는 <b>비용과 연장이 같은 원문 행에서 확인된 '+esc(UC_CUR)+'</b>만 계산했습니다(원문 확인). 출처 명칭만으로 판정한 자료는 자동 판정으로 따로 표시하며 공식 통계에 넣지 않습니다.<br>'
      + '· 서로 다른 비용 종류(총사업비·사업비·공사비·건설비·도급액·설계비)를 섞은 평균은 내지 않습니다.<br>'
      + '· 확정·추정·미확인은 원문 표기로만 나눴고, 산정 기준연도가 없으면 준공연도·발행연도를 대신 쓰지 않습니다. 물가 보정도 하지 않았습니다. 복수 비용 중 첫 값을 임의로 쓰지 않습니다.</div>';
    return h;
  }

