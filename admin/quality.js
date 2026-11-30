  /* ================= v2.2 모듈 D · 자료실 · 보고서 · 엑셀 ================= */
/* =====================================================================
   RoadInsight v2.2 — 모듈 D
   데이터 품질관리 · 도로 자료실 · A4 보고서 인쇄 · 엑셀(품질관리 포함) · 초기화
   ===================================================================== */

  /* ================= 9. 데이터 품질관리 ================= */
  function qOrgCids(s){
    const out = [];
    const add = function(list){ (list||[]).forEach(function(o){ if(o && o.cid) out.push({cid:o.cid, name:o.name||""}); }); };
    const c = s.construction || {};
    add(c.orgs); add(c.supervision);
    (c.units||[]).forEach(function(u){ add(u.orgs); });
    add(s.basicDesign && s.basicDesign.orgs);
    add(s.detailDesign && s.detailDesign.orgs);
    return out;
  }
  function qHasBuilder(s){
    const c = s.construction || {};
    return !!((c.orgs && c.orgs.length) || (c.units||[]).some(function(u){ return u.orgs && u.orgs.length; }));
  }
  function qPeriod(s){
    const c = s.construction || {};
    if(c.start && c.end) return true;
    if(s.detailDesign && s.detailDesign.period) return true;
    if(s.basicDesign && s.basicDesign.period) return true;
    return false;
  }
  const Q_ITEMS = [
    {k:"km", name:"사업연장", desc:"사업연장(km) 값 보유", test:function(s){ return nz(s.km)!==null && nz(s.km)>0; }},
    {k:"cost", name:"사업비 및 비용 종류", desc:"금액과 금액 종류가 함께 있는 비용 항목", test:function(s){ return costMeta(s).items.some(function(x){ return x.eok!==null; }); }},
    {k:"costYear", name:"사업비 기준연도", desc:"금액의 산정 기준연도가 원문에 표기(준공·발행연도 대체 없음)", test:function(s){ return costMeta(s).items.some(function(x){ return x.baseYear!==null; }); }},
    {k:"costScope", name:"사업비 적용범위", desc:"비용이 적용되는 범위(전체 사업·개별 구간 등) 확인", test:function(s){ return costMeta(s).items.some(function(x){ return x.scope!=="미확인"; }); }},
    {k:"client", name:"발주기관", desc:"발주청·발주기관 표기", test:function(s){ return !!(s.client || s.agency); }},
    {k:"period", name:"사업기간", desc:"착공·준공일 또는 설계기간", test:function(s){ return qPeriod(s); }},
    {k:"basic", name:"기본설계 정보", desc:"기본설계 수행업체·기간", test:function(s){ return !!(s.basicDesign && s.basicDesign.orgs && s.basicDesign.orgs.length); }},
    {k:"detail", name:"실시설계 정보", desc:"실시설계 수행업체·기간", test:function(s){ return !!(s.detailDesign && s.detailDesign.orgs && s.detailDesign.orgs.length); }},
    {k:"builder", name:"시공사 정보", desc:"시공사(공구 포함)", test:qHasBuilder},
    {k:"cm", name:"건설사업관리업체 정보", desc:"감리·건설사업관리 업체", test:function(s){ return !!((s.construction||{}).supervision||[]).length; }},
    {k:"coord", name:"좌표 및 선형", desc:"시점·종점 좌표(선형은 상세 표시)", test:function(s){ const c=s.coords||{}; return !!(c.start || c.end); }},
    {k:"cals", name:"칼스피아 위치도", desc:"건설CALS 등록 위치도 이미지", test:function(s){ return !!(s.cals && s.cals.imgUrl); }},
    {k:"source", name:"원본 출처 및 확인일", desc:"출처 1건 이상 + 확인일 기록", test:function(s){ const ev=s.evidence||{}; return !!((s.sources||[]).length && (ev.checkedAt||ev.baseDate)); }},
    {k:"contract", name:"계약 ID", desc:"계약 식별값이 있는 계약 기록", test:function(s){ return (s.contracts||[]).some(function(c){ return !!c.contractId; }); }}
  ];
  function qGroup(list, keyFn){
    const m = new Map();
    list.forEach(function(s){ const k=keyFn(s); if(!m.has(k)) m.set(k,[]); m.get(k).push(s); });
    return m;
  }
  const Q_CHECKS = [
    {k:"dupId", name:"중복 사업 ID", sev:"err", desc:"같은 사업 ID가 두 번 이상 등록", run:function(){
      const g = qGroup(SEC, function(s){ return s.id; });
      const rows = [];
      g.forEach(function(list, k){ if(list.length>1) list.forEach(function(s){ rows.push({s:s, detail:"ID "+k+" · "+list.length+"건"}); }); });
      return {rows:rows, note:"식별자 충돌 — 표시·저장이 꼬일 수 있음"};
    }},
    {k:"dupName", name:"중복 의심 사업명", sev:"warn", desc:"사업명이 같은 사업이 2건 이상", run:function(){
      const g = qGroup(SEC, function(s){ return String(s.name||"").trim(); });
      const rows = [];
      g.forEach(function(list, k){ if(list.length>1 && k) list.forEach(function(s){ rows.push({s:s, detail:list.length+"건 동일 사업명 — 공구·차수 여부 확인 필요"}); }); });
      return {rows:rows, note:"같은 사업을 나눠 수록했거나 실제 별개 사업일 수 있음(자동 삭제 금지)"};
    }},
    {k:"orphanRoute", name:"미연결 노선 ID", sev:"err", desc:"routeId가 노선 목록에 없음", run:function(){
      const rows = [];
      SEC.forEach(function(s){ if(s.routeId && !routeById.has(s.routeId)) rows.push({s:s, detail:"routeId "+s.routeId}); });
      return {rows:rows, note:"노선 조회·지도 연결이 되지 않음"};
    }},
    {k:"orphanCo", name:"미연결 업체 ID", sev:"err", desc:"업체 식별값(cid)이 업체 목록에 없음", run:function(){
      const rows = [], seen = new Set();
      SEC.forEach(function(s){
        qOrgCids(s).forEach(function(o){
          if(!o.cid || CO.has(o.cid) || DATA.companyIds && DATA.companyIds[o.name]) return;
          const key = s.id+"|"+o.cid;
          if(seen.has(key)) return;
          seen.add(key);
          rows.push({s:s, detail:o.cid+" · "+o.name});
        });
      });
      return {rows:rows, note:"업체 실적 집계에서 별도 업체로 잡힘"};
    }},
    {k:"badDate", name:"잘못된 날짜 형식", sev:"err", desc:"YYYY-MM-DD 형식이 아니거나 없는 날짜", run:function(){
      const rows = [];
      const fields = [["착공일", function(s){ return (s.construction||{}).start; }],["준공일", function(s){ return (s.construction||{}).end; }],["확인일", function(s){ return (s.evidence||{}).checkedAt; }]];
      SEC.forEach(function(s){
        fields.forEach(function(f){
          const v = f[1](s);
          if(v===null || v===undefined || v==="") return;
          const p = dParse(v);
          if(p.kind === "invalid") rows.push({s:s, detail:f[0]+" ‘"+v+"’ — 날짜 형식 확인 필요"});
        });
        (s.exUnits||[]).forEach(function(u){
          ["start","end"].forEach(function(k){
            const v = u[k]; if(!v) return;
            if(!isDateLike(v)) return;              /* 공구 시점·종점 주소는 날짜가 아님 */
            if(dParse(v).kind === "invalid") rows.push({s:s, detail:"공구 "+(u.unit||"")+" "+k+" ‘"+v+"’"});
          });
        });
      });
      return {rows:rows, note:"형식이 잘못된 날짜만 대상 · 월/연 단위 표기는 오류가 아닌 정밀도 차이로 따로 표시"};
    }},
    {k:"reversed", name:"착공일·준공일 역전", sev:"err", desc:"착공일이 준공일보다 늦음", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        const c = s.construction || {};
        const a = dParse(c.start), b = dParse(c.end);
        const ka = dKey(a), kb = dKey(b);
        if(ka && kb && ka > kb) rows.push({s:s, detail:(c.start||"")+" → "+(c.end||"")});
      });
      return {rows:rows, note:"공사기간 계산이 음수가 됨"};
    }},
    {k:"badCoord", name:"비정상 좌표", sev:"err", desc:"좌표 범위를 벗어나거나 위·경도가 뒤바뀐 값", run:function(){
      const rows = [];
      let objForm = 0;
      SEC.forEach(function(s){
        const c = s.coords || {};
        ["start","end"].forEach(function(k){
          const raw = c[k];
          if(!raw) return;
          if(!Array.isArray(raw) && raw && typeof raw === "object" && raw.lat) objForm++;
          const p = toLL(raw);
          if(p === null){ rows.push({s:s, detail:k+" 좌표 형식 오류(값 확인 필요)"}); return; }
          const lat = p[0], lng = p[1];
          if(lat < 33 || lat > 39.6 || lng < 124 || lng > 132.6){
            rows.push({s:s, detail:k+" "+lat+", "+lng+(lat>100?" · 위·경도 뒤바뀜 의심":" · 국내 범위 밖")});
          }
        });
      });
      return {rows:rows, note:"지도 표시 위치가 실제와 크게 달라질 수 있음"+(objForm?(" · 객체형(lat/lng) 좌표 "+objForm+"건은 형식만 다르고 값이 정상이어 화면에서 정규화해 표시"):"")};
    }},
    {k:"badNum", name:"음수·비정상 사업비·연장", sev:"warn", desc:"0 이하 값 또는 단위 사업비 이상치", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        const km = nz(s.km);
        if(km !== null && km <= 0) rows.push({s:s, detail:"사업연장 "+km+"km"});
        costMeta(s).items.forEach(function(it){
          if(it.eok !== null && it.eok <= 0) rows.push({s:s, detail:it.kind+" "+it.eok+"억원"});
          else if(it.eok !== null && km && km > 0){
            const per = it.eok/km;
            if(per < 0.5 || per > 3000) rows.push({s:s, detail:it.kind+" "+fmtNum(it.eok)+"억원 ÷ "+km+"km = "+fmtNum(Math.round(per*10)/10,1)+"억원/km(원본 값 확인 필요)"});
          }
        });
      });
      return {rows:rows, note:"오래된 기준연도 금액이거나 원본 단위 차이일 수 있음 — 값을 고치지 않고 검토 대상으로만 표시"};
    }},
    {k:"costRange", name:"비용 범위 판정", sev:"warn", desc:"원문 행 대응·범위가 확인되지 않거나 다른 비용", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        costMeta(s).items.forEach(function(it){
          if(it.verdict === "범위 불일치") rows.push({s:s, detail:it.kind+" · "+it.gradeWhy});
          else if(it.verdict === "미확인") rows.push({s:s, detail:it.kind+" · "+it.gradeWhy});
        });
      });
      return {rows:rows, note:"원문 행 대응·적용 범위가 확인된 비용만 공식 통계에 넣고, 불일치·미확인은 제외하고 표시"};
    }},
    {k:"statusPeriod", name:"사업 상태·기간 불일치", sev:"warn", desc:"상태와 착공·준공일이 서로 맞지 않음", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        const c = s.construction || {};
        const b = dKey(dParse(c.end));
        const st = s.status;
        if(st === "준공" && b && b > BASE_ISO) rows.push({s:s, detail:"상태 준공인데 준공일("+c.end+")이 기준일 이후 — 준공 확인 필요"});
        if((st === "시공중" || st === "설계중") && b && b <= BASE_ISO) rows.push({s:s, detail:"상태 "+st+"인데 예정 준공일("+c.end+")이 이미 경과 — 준공 확인 필요"});
        if((st === "발주예정" || st === "검토중") && c.start) rows.push({s:s, detail:"상태 "+st+"인데 착공일("+c.start+") 기록"});
      });
      return {rows:rows, note:"예정일 경과만으로 실제 준공으로 처리하지 않음 — 근거 확인 필요(군위~의성·안동~영덕은 15052289 준공일과도 다름)"};
    }},
    {k:"kmRowDiff", name:"원문 행 연장·사업연장 불일치", sev:"warn", desc:"비용과 연장이 같은 원문 행인데 앱 사업연장과 다름", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        costMeta(s).items.forEach(function(it){
          if(it.kmDiff) rows.push({s:s, detail:it.kind+" · 원문 행 "+it.kmUse+"km / 사업연장 "+nz(s.km)+"km · 계산에는 원문 행 연장 사용"});
        });
      });
      return {rows:rows, note:"범위(원문 행)는 확인되었으나 사업연장 값과 달라 검토 필요 — 원본 값 유지"};
    }},
    {k:"structOver", name:"구조물 연장 초과", sev:"warn", desc:"교량+터널 연장이 사업연장보다 큼", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        const rt = specRatioInfo(s);
        if(rt.over) rows.push({s:s, detail:"교량 "+fmtNum(specOf(s).bM||0)+"m + 터널 "+fmtNum(specOf(s).tuM||0)+"m &gt; 사업연장 "+nz(s.km)+"km · 검토 필요"});
      });
      return {rows:rows, note:"구조물 비율 계산에서 제외(0으로 대체하지 않음) · 원본 값 유지"};
    }},
    {k:"earthUnit", name:"토공량 값 검토", sev:"warn", desc:"확장 사업의 토공량(천㎥) 수치 크기 점검", run:function(){
      const rows = [];
      SEC.forEach(function(s){
        const e = s.spec && s.spec.토공 && nz(s.spec.토공.n);
        if(e === null || e === undefined) return;
        const exp = (s.budget && s.budget.kind === "확장중") || /확장/.test(String(s.name||""));
        if(!exp) return;
        const per = nz(s.km) ? e/nz(s.km) : null;
        rows.push({s:s, detail:"토공량 "+fmtNum(e)+" 천㎥"+(per!==null?" · "+fmtNum(Math.round(per*10)/10,1)+" 천㎥/km · "+(per > 5000 ? "수치 크기 검토 필요" : "확인 범위 내"):"")});
      });
      return {rows:rows, note:"단위 천㎥ · 원본 수치 유지 · 수치 크기는 별도 검토"};
    }},
    {k:"dupCost", name:"중복 사업비", sev:"warn", desc:"같은 종류·금액이 여러 구간에 등록", run:function(){
      const rows = [];
      const ds = dupCostSummary();
      SEC.forEach(function(s){
        costMeta(s).items.forEach(function(it){
          if(it.dupClass === "중복 확인" || it.dupClass === "중복 의심")
            rows.push({s:s, detail:it.kind+" "+fmtNum(it.eok)+"억원 · "+it.dupClass+" — "+it.dupWhy+(it.dupWith.length?" / "+it.dupWith.join(" · "):"")});
        });
      });
      return {rows:rows, note:"중복 확인 "+ds.checked+"건 · 중복 의심 "+ds.suspect+"건 · 별개 사업 "+ds.separate+"건(사업명·노선·발주기관이 달라 중복 아님) — 원본 자동 삭제 없음"};
    }}
  ];
  let Q_CACHE = null;
  function qStats(){
    if(Q_CACHE) return Q_CACHE;
    const cov = Q_ITEMS.map(function(it){
      let ok = 0; const miss = [];
      SEC.forEach(function(s){ if(it.test(s)) ok++; else miss.push(s); });
      return {it:it, total:SEC.length, ok:ok, no:SEC.length-ok, rate:SEC.length?ok/SEC.length*100:0, miss:miss};
    });
    const checks = Q_CHECKS.map(function(c){
      const r = c.run();
      const uniq = new Set(r.rows.map(function(x){ return x.s.id; }));
      return {c:c, rows:r.rows, note:r.note, secs:uniq.size};
    });
    Q_CACHE = {cov:cov, checks:checks};
    return Q_CACHE;
  }
  function qPct(v){ return Math.round(v*10)/10; }
  /* 기존 데이터 이상 항목 재검토 — 모두 원본 값을 고치지 않고 근거만 표시 */
  function reviewItems(){
    const out = [];
    const row = function(name, ids, now, verdict, action){ out.push({name:name, ids:ids, now:now, verdict:verdict, action:action}); };
    ["군위-의성", "안동-영덕"].forEach(function(k){
      const s = SEC.filter(function(x){ return String(x.name||"").indexOf(k) >= 0; })[0];
      if(!s) return;
      const c = s.construction || {};
      row(k + " (준공일/상태)", [s.id],
        "상태 " + s.status + " · 시공 준공일 " + (c.end || "미확인") + (s.pd && s.pd.end ? " · 15052289 준공일 " + s.pd.end : "") + " · 기준일 " + ST.baseDate,
        (c.end && String(c.end) > ST.baseDate) ? "준공일이 기준일 이후 — 준공 확인 필요" : "상태·기간 일치",
        "원본 유지");
    });
    [["문산~도라산", "md"], ["당진~천안", "dj"]].forEach(function(p){
      const s = SEC.filter(function(x){ return String(x.name||"").indexOf(p[0]) >= 0; })[0];
      if(!s) return;
      const b = s.budget || {};
      const c0 = (s.costs || [])[0] || {};
      row(p[0] + " (적용 범위)", [s.id],
        "비용 " + (c0.kind||"") + " " + (c0.eok!=null?fmtNum(c0.eok)+"억원":"-") + "(노선 " + (b.km!=null?b.km+"km":"미확인") + ") · 사업연장 " + (s.km!=null?s.km+"km":"미확인"),
        "범위 불일치 — 노선 전체 총사업비를 개별 구간에 적용할 수 없음",
        "단위 사업비 제외 · 원본 유지");
    });
    const dup231 = SEC.filter(function(s){ return costMeta(s).items.some(function(it){ return it.kind === "공사비" && Math.abs(it.eok-231) < 0.01; }); });
    if(dup231.length) row("231억원 동일 금액 " + dup231.length + "건", dup231.map(function(s){ return s.id; }),
      dup231.map(function(s){ return s.name + "(" + (s.routeName||s.routeId) + ")"; }).join(" / "),
      "별개 사업 — 사업명·노선·발주기관이 모두 달라 중복 아님", "각각 집계 · 원본 유지");
    const exp = SEC.filter(function(s){ return s.spec && s.spec.토공 && nz(s.spec.토공.n) !== null && ((s.budget && s.budget.kind === "확장중") || /확장/.test(String(s.name||""))); });
    if(exp.length){
      const odd = exp.filter(function(s){ return nz(s.km) && (nz(s.spec.토공.n)/nz(s.km)) > 5000; });
      row("확장 " + exp.length + "건 토공량 값", exp.map(function(s){ return s.id; }),
        exp.map(function(s){ return s.name + " 토공량 " + fmtNum(s.spec.토공.n) + " 천㎥"; }).join(" / "),
        odd.length + "건 수치 크기 검토 필요 · 나머지 " + (exp.length-odd.length) + "건은 확인 범위",
        "단위 천㎥ · 원본 수치 유지");
    }
    const obj = [];
    SEC.forEach(function(s){
      const c = s.coords || {};
      ["start","end","center"].forEach(function(k){
        const v = c[k];
        if(v && !Array.isArray(v) && typeof v === "object" && isFinite(v.lat) && isFinite(v.lng)) obj.push({s:s, k:k, v:v});
      });
    });
    if(obj.length) row("객체형 좌표 " + Array.from(new Set(obj.map(function(x){ return x.s.id; }))).length + "건(사업)", Array.from(new Set(obj.map(function(x){ return x.s.id; }))),
      obj.map(function(x){ return x.s.name + " " + x.k + " {lat,lng}"; }).join(" / ") + " · 좌표값 " + obj.length + "개",
      "형식만 다르고 값은 국내 범위 — 화면에서 정규화해 표시", "값 변환 없이 표시 · 원본 유지");
    const nm = new Map();
    SEC.forEach(function(s){ nm.set(s.name, (nm.get(s.name)||0)+1); });
    const dupN = Array.from(nm.entries()).filter(function(x){ return x[1] > 1; });
    if(dupN.length) row("동일 사업명 " + dupN.reduce(function(a,x){ return a+x[1]; },0) + "건(" + dupN.length + "개 이름)",
      SEC.filter(function(s){ return nm.get(s.name) > 1; }).map(function(s){ return s.id; }),
      dupN.map(function(x){ return x[0] + " " + x[1] + "건"; }).join(" / "),
      "공구·차수 구분 여부 확인 필요 — 별개 사업일 수 있음", "자동 병합·삭제 안 함");
    return out;
  }
  function renderQuality(){
    const Q = qStats();
    const avg = Q.cov.reduce(function(a,x){ return a + x.rate; }, 0)/Q.cov.length;
    const errCnt = Q.checks.filter(function(x){ return x.c.sev==="err"; }).reduce(function(a,x){ return a + x.secs; }, 0);
    const warnCnt = Q.checks.filter(function(x){ return x.c.sev==="warn"; }).reduce(function(a,x){ return a + x.secs; }, 0);
    const live = document.getElementById("qlLive");
    if(live) live.textContent = "사업 " + ST.total + "건 · 항목 " + Q.cov.length + "개 · 검증 " + Q.checks.length + "개";
    let totalRows = 0;
    const uniqSecs = new Set();
    Q.checks.forEach(function(x){ totalRows += x.rows.length; x.rows.forEach(function(r){ uniqSecs.add(r.s.id); }); });
    let h = "";
    h += '<div class="qsum">'
      + '<div class="stbox"><div class="v">'+ST.total.toLocaleString()+'</div><div class="k">검사 대상 사업</div><div class="s">내장 데이터 전체</div></div>'
      + '<div class="stbox"><div class="v">'+Q.checks.length+'</div><div class="k">검증 항목 수</div><div class="s">오류 ' + Q.checks.filter(function(x){ return x.c.sev==="err"; }).length + ' · 주의 ' + Q.checks.filter(function(x){ return x.c.sev==="warn"; }).length + '</div></div>'
      + '<div class="stbox"><div class="v">'+totalRows+'</div><div class="k">이상 기록 수</div><div class="s">검증 항목별 기록 합(중복 포함)</div></div>'
      + '<div class="stbox"><div class="v">'+uniqSecs.size+'</div><div class="k">고유 사업 수</div><div class="s">이상 기록이 있는 사업(중복 제거)</div></div>'
      + '</div>';
    h += '<div class="mc-note" style="margin:-2px 0 10px">· 14개 자료 항목 평균 보유율 <b>'+qPct(avg)+'%</b> · 오류 검증 대상 ' + errCnt + '건 · 주의 검증 대상 ' + warnCnt + '건(사업 수 합) — 검증 항목 수·이상 기록 수·고유 사업 수는 서로 다른 기준입니다.';
    const js = judgeSummary(SEC);
    h += '<div class="qsec">비용 범위 판정 등급 <span>원문 확인 / 자동 판정 / 범위 불일치 / 미확인</span></div>';
    h += '<div class="qrow"><div class="nm"><b>비용 항목 ' + js.items + '건 · 고유 사업 ' + js.secs + '건</b><span>출처 명칭만으로 범위를 확정하지 않고, 비용과 연장이 같은 원문 행에서 확인되었는지로 나눴습니다.</span></div>'
      + '<div class="qmeta"><span>원문 확인 <b>' + (js.byVerdict["원문 확인"]||0) + '</b></span><span>자동 판정 <b>' + (js.byVerdict["자동 판정"]||0) + '</b></span><span>범위 불일치 <b class="na">' + (js.byVerdict["범위 불일치"]||0) + '</b></span><span>미확인 <b class="na">' + (js.byVerdict["미확인"]||0) + '</b></span></div></div>';
    h += '<div class="qsec">항목별 자료 보유율 <span>전체 / 확인 / 미확인 / 보유율</span></div>';
    Q.cov.forEach(function(r){
      const pct = qPct(r.rate);
      h += '<div class="qrow">'
        + '<div class="nm"><b>'+esc(r.it.name)+'</b><span>'+esc(r.it.desc)+'</span></div>'
        + '<div class="qmeta">'
          + '<span>전체 <b>'+r.total+'</b></span>'
          + '<span>확인 <b>'+r.ok+'</b></span>'
          + '<span>미확인 <b class="na">'+r.no+'</b></span>'
          + '<button type="button" class="go" data-qitem="cov" data-qkey="'+esc(r.it.k)+'">목록 보기</button>'
        + '</div>'
        + '<div class="qbar"><span class="tr"><i style="width:'+Math.max(1,pct)+'%"></i></span><em>'+pct+'%</em></div>'
        + '</div>';
    });
    h += '<div class="qsec">검증 항목 <span>오류와 자료 미확인을 구분</span></div>';
    Q.checks.forEach(function(x){
      const sev = x.c.sev;
      h += '<div class="qrow">'
        + '<div class="nm"><b>'+esc(x.c.name)+'</b><span>'+esc(x.c.desc)+' · '+esc(x.note)+'</span></div>'
        + '<div class="qmeta">'
          + '<span class="sev '+sev+(x.secs?"":" ok")+'">'+(x.secs?esc((sev==="err"?"오류 ":"주의 ")+x.secs+"건"):"이상 없음")+'</span>'
          + (x.secs?'<button type="button" class="go" data-qitem="chk" data-qkey="'+esc(x.c.k)+'">대상 보기</button>':'<span style="font-size:10px;color:#15803d;font-weight:800">검증 통과</span>')
        + '</div>'
        + '</div>';
    });
    const odd = SEC.filter(function(s){
      return s.spec && s.spec.토공 && nz(s.spec.토공.n) !== null && (s.budget && s.budget.kind === "확장중" || /확장/.test(s.name||""));
    });
    h += '<div class="mc-note" style="margin-top:10px">· <b>토공 항목 점검</b> — 토공량 단위는 <b>천㎥</b>이며, 원본 열 ‘토공(천)’의 수치를 변환 없이 그대로 표시합니다. 개소 수·연장과 혼용하지 않습니다. 확장 사업 '+odd.length+'건의 수치 크기는 별도로 점검하며 원본 값은 유지합니다.</div>';
    h += '<div class="mc-note">· 같은 종류·같은 금액이 여러 구간에 등록된 자료는 사업명·노선·공구·계약ID·적용범위·출처를 함께 보고 <b>중복 확인 / 중복 의심 / 별개 사업</b>으로 나눴습니다(중복 확인·의심 '+dupCostSecCount()+'건 — 단위 통계와 분리, 원본 삭제 없음).</div>';
    const RV = reviewItems();
    h += '<div class="qsec">기존 데이터 이상 항목 재검토 <span>'+RV.length+'개 항목 · 전부 원본 유지</span></div>';
    RV.forEach(function(x){
      h += '<div class="qrow" style="display:block">'
        + '<div class="nm"><b>'+esc(x.name)+'</b><span>'+esc(x.now)+'</span></div>'
        + '<div class="mc-note" style="margin:4px 0 0">· <b>판정</b> '+esc(x.verdict)+' · <b>조치</b> '+esc(x.action)+'</div>'
        + '</div>';
    });
    h += '<div class="mc-note">· 검증 항목 수 '+Q.checks.length+'개 · 이상 기록 '+totalRows+'건 · 고유 사업 '+uniqSecs.size+'건은 서로 다른 기준입니다. 이상 기록이 있어도 원본 값을 자동으로 고치거나 삭제하지 않습니다.</div>';
    const ext = DATA_EXT.status();
    h += '<div class="qsec">향후 API 자동 등록 준비 구조 <span>화면·메뉴 변경 없음</span></div>';
    const vv = DATA_EXT.versions || {};
    h += '<div class="qrow"><div class="nm"><b>DATA.schema · ingestion · entityMapping · reviewQueue · changeLogs · syncLogs</b><span>신규 사업 자동 등록 시 수집 → 정규화 → 식별자 매핑 → 자동 검증 → 검토 대기 → 승인 반영 → 변경·동기화 기록 순서로 쓰는 <b>완성 규격</b>을 내장 데이터에 함께 저장했습니다(필수 속성 누락 '+DATA_EXT.missing().length+'건).</span></div>'
      + '<div class="qmeta"><span>프로그램 <b>v'+esc(vv.programVersion||"2.2")+'</b></span><span>데이터 <b>'+esc(vv.dataVersion||"2.0")+'</b></span><span>규격 <b>'+esc(vv.schemaVersion||"2.2")+'</b></span><span>검토 대기 <b>'+ext.review+'</b></span><span>변경 기록 <b>'+ext.changes+'</b></span><span>동기화 기록 <b>'+ext.syncs+'</b></span></div></div>';
    h += '<div class="mc-note" style="margin-top:6px">· 현재 '+DATA_EXT.capacity.current+'건은 구간·노선·업체 사전 인덱스(secById·routeById·CO·COSTX)로 조회합니다. 1,000건은 현 구조로 충분하고, 10,000건 이상은 비용 항목 평면 인덱스와 구간별 사전 집계 캐시가 필요합니다 — 자세한 내용은 인수인계 문서(CODEX_HANDOFF_v22.md)에 정리했습니다.</div>';
    const body = document.getElementById("qlBody");
    if(body) body.innerHTML = h;
    const closeBtn = document.getElementById("qlCloseList");
    if(closeBtn) closeBtn.onclick = function(){ const l=document.getElementById("qlList"); if(l){ l.hidden = true; l.innerHTML = ""; } };
  }
  let QL_STATE = {kind:"cov", key:"", which:"miss"};
  function qShowList(kind, key, which){
    const Q = qStats();
    const box = document.getElementById("qlList");
    if(!box) return;
    QL_STATE = {kind:kind, key:key, which: which || (QL_STATE.key === key ? QL_STATE.which : "miss")};
    let title = "", list = [], tabs = "";
    if(kind === "cov"){
      const r = Q.cov.filter(function(x){ return x.it.k === key; })[0];
      if(!r) return;
      const miss = QL_STATE.which === "miss";
      title = r.it.name + " · " + (miss ? "미확인 " + r.no + "건" : "확인 " + r.ok + "건") + " / 전체 " + r.total + "건";
      list = (miss ? r.miss : SEC.filter(function(s){ return r.it.test(s); })).map(function(s){
        return {s:s, detail:(nz(s.km)!==null?fmtNum(s.km)+"km · ":"")+typeLabel(s.type)+" · "+s.status+(miss?"":" · 확인됨")};
      });
      tabs = '<span class="qbtn-group"><button type="button" class="qbtn'+(miss?" on":"")+'" data-qwhich="miss">미확인 '+r.no+'</button>'
        + '<button type="button" class="qbtn'+(miss?"":" on")+'" data-qwhich="ok">확인 '+r.ok+'</button></span>';
    } else {
      const x = Q.checks.filter(function(y){ return y.c.k === key; })[0];
      if(!x) return;
      title = x.c.name + " · 대상 " + x.secs + "건";
      list = x.rows.map(function(r){ return {s:r.s, detail:r.detail}; });
    }
    box.innerHTML = '<h4><span>'+esc(title)+'</span><span style="display:flex;gap:5px;align-items:center">'+tabs+'<button type="button" class="qbtn" data-qclose="1">닫기</button></span></h4>'
      + '<div class="ql-body">'
      + (list.length ? list.slice(0,300).map(function(x){
          return '<button type="button" class="ql-row" data-sec="'+esc(x.s.id)+'"><span style="flex:1;min-width:0"><b>'+esc(x.s.name)+'</b><span>'+esc(x.detail)+'</span></span></button>';
        }).join("") : '<div class="mc-note">해당 사업이 없습니다.</div>')
      + (list.length>300?'<div class="mc-note">외 '+(list.length-300)+'건</div>':'')
      + '</div>';
    box.hidden = false;
    box.scrollIntoView({behavior:"smooth", block:"nearest"});
  }

