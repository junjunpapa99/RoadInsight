  /* ================= v1.9 · 업체별 실적 분석 ================= */
  const CP = {kw:"", sector:"전체", design:"전체", part:"전체", sel:null, limit:20, open:{}};
  function recordPass(r){
    if(CP.sector !== "전체" && r.sector !== CP.sector) return false;
    if(CP.design !== "전체" && r.design !== CP.design) return false;
    if(CP.part !== "전체" && r.part !== CP.part) return false;
    return true;
  }
  function coPasses(c){
    if(CP.sector !== "전체" && c.sectors.indexOf(CP.sector) < 0) return false;
    return c.records.some(recordPass);
  }
  function coMatches(c, kw){
    if(!kw) return true;
    const k = kw.toLowerCase().replace(/\s+/g,"");
    if(c.cid === kw) return true;
    if(c.name.toLowerCase().replace(/\s+/g,"").indexOf(k) >= 0) return true;
    return c.variants.some(function(v){ return v.toLowerCase().replace(/\s+/g,"").indexOf(k) >= 0; });
  }
  function coFiltersHTML(){
    const sec = [["전체","전체"],["설계사","설계사"],["시공사","시공사"],["감리·CM","감리·CM"]];
    $("#cSector").innerHTML = sec.map(function(x){
      return '<button data-csector="'+esc(x[0])+'" class="'+(CP.sector===x[0]?"on":"")+'">'+esc(x[1])+'</button>';
    }).join("");
    const dg = [["전체","전체"],["기본설계","기본설계"],["실시설계","실시설계"]];
    $("#cDesign").innerHTML = dg.map(function(x){
      return '<button data-cdesign="'+esc(x[0])+'" class="'+(CP.design===x[0]?"on":"")+'">'+esc(x[1])+'</button>';
    }).join("");
    const pt = [["전체","전체"],["대표사","대표사"],["공동도급","공동도급"],["단독","단독"]];
    $("#cPart").innerHTML = pt.map(function(x){
      return '<button data-cpart="'+esc(x[0])+'" class="'+(CP.part===x[0]?"on":"")+'">'+esc(x[1])+'</button>';
    }).join("");
    $("#cDesignRow").style.display = (CP.sector==="설계사" || CP.design!=="전체") ? "" : "none";
  }
  function coStats(c){
    const recs = c.records.filter(recordPass);
    const secs = new Set(recs.map(function(r){ return r.secId; }));
    const biz = recs.filter(function(r){ return r.level === "사업"; });
    const unit = recs.filter(function(r){ return r.level === "공구"; });
    const mainSecs = new Set(recs.filter(function(r){ return r.part === "대표사"; }).map(function(r){ return r.secId; }));
    const jvSecs = new Set(recs.filter(function(r){ return r.part === "공동도급"; }).map(function(r){ return r.secId; }));
    const ids = new Set(), rows = new Set(), rowsNoId = new Set();
    const myNames = [c.name].concat(c.variants || []).map(normCompanyName);
    recs.forEach(function(r){
      const s = secById.get(r.secId);
      (s && s.contracts || []).forEach(function(x){
        if(!x.party) return;
        const hit = x.partyCid ? (x.partyCid === c.cid) : (myNames.indexOf(normCompanyName(x.party)) >= 0);
        if(!hit) return;
        const rk = [r.secId, x.scope||"", x.unit||"", x.party].join("|");
        rows.add(rk);
        if(x.contractId) ids.add(x.contractId); else rowsNoId.add(rk);
      });
    });
    const parts = {};
    recs.forEach(function(r){ parts[r.part] = (parts[r.part]||0)+1; });
    return {recs:recs, secs:secs, biz:biz, unit:unit, mainSecs:mainSecs, jvSecs:jvSecs,
            contractIds:ids.size, contractRows:rows.size, partyUnknown:rowsNoId.size, parts:parts};
  }
  function miniBars(map, total, color){
    const rows = Array.from(map.entries()).sort(function(a,b){ return b[1]-a[1] || String(a[0]).localeCompare(String(b[0]),"ko"); });
    const max = rows.length ? rows[0][1] : 1;
    return rows.map(function(x){
      const pct = Math.max(3, Math.round(x[1]/max*100));
      return '<div class="mini-bar"><span class="lb" title="'+esc(x[0])+'">'+esc(x[0])+'</span>'
        + '<span class="tr"><span class="fl" style="width:'+pct+'%;'+(color?'background:'+color:'')+'"></span></span>'
        + '<span class="v">'+x[1]+'</span></div>';
    }).join("") || '<div class="mc-note">표시할 기록이 없습니다.</div>';
  }
  function groupCount(list, keyFn){
    const m = new Map();
    list.forEach(function(x){ const k = keyFn(x); if(k==null || k==="") return; m.set(k, (m.get(k)||0)+1); });
    return m;
  }
  function coPartners(c){
    const map = new Map();
    SEC.forEach(function(s){
      const groups = [];
      const co = s.construction || {};
      if(co.orgs && co.orgs.length) groups.push({role:"시공", ort:co.orgs});
      (co.units||[]).forEach(function(u){ if(u.orgs && u.orgs.length) groups.push({role:"시공", ort:u.orgs}); });
      if(co.supervision && co.supervision.length) groups.push({role:"감리", ort:co.supervision});
      if(s.basicDesign && s.basicDesign.orgs) groups.push({role:"기본설계", ort:s.basicDesign.orgs});
      if(s.detailDesign && s.detailDesign.orgs) groups.push({role:"실시설계", ort:s.detailDesign.orgs});
      groups.forEach(function(g){
        if(g.ort.length < 2) return;
        const mine = g.ort.filter(function(o){ return o.cid === c.cid; });
        if(!mine.length) return;
        if(!mine.some(function(o){ return partLabel(g.ort, o, g.role) === "공동도급"; })) return;
        g.ort.forEach(function(o){
          if(o.cid && o.cid !== c.cid) map.set(o.cid, (map.get(o.cid)||0)+1);
        });
      });
    });
    return Array.from(map.entries()).sort(function(a,b){ return b[1]-a[1]; }).map(function(x){
      return {c:CO.get(x[0]), n:x[1]};
    }).filter(function(x){ return x.c; });
  }
  function caccHTML(id, title, count, body, open){
    return '<div class="cacc'+(open?' open':'')+'" data-cacc="'+esc(id)+'">'
      + '<button type="button">'+esc(title)+'<span class="cnt">'+esc(String(count))+'</span><span class="chev">▾</span></button>'
      + '<div class="cacc-body">'+body+'</div></div>';
  }
  function coStatBoxes(c){
    if(!c){
      return '<div class="cstat">'
        + '<div class="cs"><b>—</b><span>참여 사업 수</span><small>업체 선택 시</small></div>'
        + '<div class="cs"><b>—</b><span>계약·공구 수</span><small>사업 / 공구 구분</small></div>'
        + '<div class="cs"><b>—</b><span>대표사 참여</span><small>원문 표기 기준</small></div>'
        + '<div class="cs"><b>—</b><span>공동도급 참여</span><small>지분 표기 기준</small></div>'
        + '</div>';
    }
    const st = coStats(c);
    return '<div class="cstat">'
      + '<div class="cs"><b>'+st.secs.size+'</b><span>참여 사업 수</span><small>중복 제거</small></div>'
      + '<div class="cs"><b>'+st.biz.length+' / '+st.unit.length+'</b><span>계약·공구 수</span><small>사업 / 공구 기록</small></div>'
      + '<div class="cs"><b>'+st.mainSecs.size+'</b><span>대표사 참여</span><small>원문 대표사 표기</small></div>'
      + '<div class="cs"><b>'+st.jvSecs.size+'</b><span>공동도급 참여</span><small>지분 100% 미만</small></div>'
      + '</div>';
  }
  function companyHomeHTML(){
    const top = Array.from(CO.values()).filter(function(c){ return c.records.length; })
      .sort(function(a,b){ return b.secs.size - a.secs.size || a.name.localeCompare(b.name,"ko"); }).slice(0,12);
    let h = coStatBoxes(null);
    h += '<div class="cnote">업체를 선택하면 <b>참여 사업 수·사업/공구 기록 수·대표사/공동도급 참여</b>와 연도별·발주기관별·도로유형별 실적, 공동도급 참여업체, 참여 사업 및 공구 목록을 보여 줍니다.</div>';
    h += '<div class="sec-title">분석 항목</div>';
    ["연도별 참여 실적","발주기관별 참여 실적","도로 유형별 참여 실적","공동도급 참여업체","참여 사업 및 공구 목록"].forEach(function(t,i){
      h += '<div class="cacc" data-cacc-empty="'+i+'"><button type="button">'+esc(t)+'<span class="cnt">—</span><span class="chev">▾</span></button></div>';
    });
    h += '<div class="sec-title">참여 사업 많은 업체</div><div class="chips" style="flex-wrap:wrap;overflow:visible">'
      + top.map(function(c){
          return '<button class="chip" data-ckw="'+esc(c.name)+'">'+esc(c.name)+'<span class="num">'+c.secs.size+'</span></button>';
        }).join("")
      + '</div>';
    h += '<div class="cnote">집계는 표준 식별값(companyId) 기준입니다. (주)·주식회사·㈜·공백 표기 차이만 통합하고, 상호가 다른 별도 법인은 합치지 않았습니다. 계약 ID가 없는 참여 기록은 <b>확정 계약 건수로 세지 않습니다.</b></div>';
    return h;
  }
  function companyResultsHTML(list){
    let h = '<div class="sec-title">검색 결과 · 업체 '+list.length+'곳</div>';
    h += '<div class="cres-list">' + list.slice(0, CP.limit).map(function(c){
      return '<button class="cres" data-csel="'+esc(c.cid)+'"><span class="nm">'+esc(c.name)+'</span>'
        + '<span class="sec">'+esc(c.sectors.join("·") || "업종 미확인")+'</span>'
        + '<span class="n">'+c.secs.size+'</span></button>';
    }).join("") + '</div>';
    if(list.length > CP.limit){
      h += '<button class="more-btn" data-cmore="1">업체 더 보기 · '+CP.limit+' / '+list.length+'곳</button>';
    }
    return h;
  }
  function companyDetailHTML(c){
    const st = coStats(c);
    const recs = st.recs;
    let h = '<div style="margin:0 2px 8px"><button class="more-link" data-cback="1" style="padding-left:0">‹ 업체 목록으로</button></div>';
    h += '<div class="comp-card"><div class="sec-top"><h3 style="flex:1;min-width:0">'+esc(c.name)+'</h3>'
      + '<div class="badges">'+c.sectors.map(function(x){ return '<span class="tag">'+esc(x)+'</span>'; }).join("")+'</div></div>'
      + '<div class="meta"><span class="pill">업체 식별값 <b>'+esc(c.cid)+'</b></span>'
      + (c.consortium?'<span class="pill" style="background:#fef3c7;color:#92400e">컨소시엄 명의</span>':'')
      + '<span class="pill">참여 기록 <b>'+recs.length+'</b>건</span></div>'
      + (c.variants.length>1?'<div class="variants">표기 통합 · '+c.variants.map(esc).join(" / ")+'</div>':'')
      + '</div>';
    h += coStatBoxes(c);
    h += '<div class="cnote">· <b>확정 계약(계약 ID 확인) '+st.contractIds+'건</b> · 참여 기록 '+recs.length+'건 · 계약 원문 행 '+st.contractRows+'건 — 계약 ID가 없는 참여 기록은 확정 계약 건수로 세지 않습니다(계약 ID 미기재 '+st.partyUnknown+'건).<br>'
      + '· 참여 형태: 대표사 '+(st.parts["대표사"]||0)+'건 · 공동도급 '+(st.parts["공동도급"]||0)+'건 · 단독 '+(st.parts["단독"]||0)+'건 · <b>미확인 '+(st.parts["미확인"]||0)+'건</b>(원문에 대표사·지분 표기가 없어 단독으로 판단하지 않음)<br>'
      + '· <b>수주금액 산정 불가</b> — 업체별 계약금액과 지분율이 함께 확인된 자료가 없습니다. 사업 전체 사업비·공사비를 업체 수주금액으로 나누어 계산하지 않습니다.</div>';

    const byYear = groupCount(recs, function(r){ return partYear(r); });
    h += caccHTML("year","연도별 참여 기록", recs.length, miniBars(byYear, recs.length), true);
    const byAg = groupCount(recs, function(r){ const s = secById.get(r.secId); return (s && (s.client || s.agency)) || "발주기관 미확인"; });
    h += caccHTML("agency","발주기관별 참여 기록", byAg.size, miniBars(byAg, recs.length), false);
    const byType = groupCount(recs, function(r){ const s = secById.get(r.secId); return s ? typeLabel(s.type) : null; });
    h += caccHTML("type","도로 유형별 참여 기록", byType.size, miniBars(byType, recs.length, "#0d9488"), false);
    const partners = coPartners(c);
    h += caccHTML("jv","공동도급 참여업체", partners.length,
      partners.length ? partners.slice(0,20).map(function(p){
        return '<button class="crec" data-csel="'+esc(p.c.cid)+'"><span class="role">공동</span><span class="tx"><b>'+esc(p.c.name)+'</b><span>함께 참여 '+p.n+'건</span></span></button>';
      }).join("") : '<div class="mc-note">공동도급으로 함께 참여한 업체가 확인되지 않았습니다.</div>', false);
    const rows = recs.slice().sort(function(a,b){
      const sa = secById.get(a.secId), sb = secById.get(b.secId);
      const oa = sa ? STATUS_ORDER.indexOf(sa.status) : 9, ob = sb ? STATUS_ORDER.indexOf(sb.status) : 9;
      return oa - ob;
    });
    h += caccHTML("list","참여 사업 및 공구 목록", rows.length,
      rows.slice(0,40).map(function(r){
        const s = secById.get(r.secId);
        if(!s) return "";
        return '<button class="crec" data-sec="'+esc(s.id)+'"><span class="role">'+esc(r.role)+'</span><span class="tx"><b>'+esc(s.name)+'</b>'
          + '<span>'+esc(typeLabel(s.type))+' · '+esc(s.status)+(r.level==="공구"?' · 공구 '+esc(r.unit):'')+(r.share?' · 지분 '+esc(r.share):'')+(r.part?' · '+esc(r.part):'')+'</span></span></button>';
      }).join("") + (rows.length>40?'<div class="mc-note">외 '+(rows.length-40)+'건은 조건을 좁혀 확인하세요.</div>':''), false);
    return h;
  }
  function renderCompanies(){
    coFiltersHTML();
    const body = $("#cBody");
    if(CP.sel){
      const c = CO.get(CP.sel);
      if(c){ body.innerHTML = companyDetailHTML(c); return; }
      CP.sel = null;
    }
    if(CP.kw){
      const found = Array.from(CO.values()).filter(function(c){ return coMatches(c, CP.kw) && coPasses(c); })
        .sort(function(a,b){ return b.secs.size - a.secs.size || a.name.localeCompare(b.name,"ko"); });
      body.innerHTML = found.length ? companyResultsHTML(found)
        : '<div class="empty"><div class="big">🏢</div>“'+esc(CP.kw)+'” 로 참여한 사업이 없습니다.<br><span style="font-size:11.5px">상호 일부만 입력해 보세요 (예: 현대, 유신)</span></div>';
      return;
    }
    body.innerHTML = companyHomeHTML();
  }
  (function bindCompanies(){
    $("#cSearch").addEventListener("input", function(e){
      CP.kw = e.target.value.trim(); CP.sel = null; CP.limit = 20; renderCompanies();
    });
    $("#cSector").addEventListener("click", function(e){
      const b = e.target.closest("[data-csector]"); if(!b) return;
      CP.sector = b.getAttribute("data-csector"); CP.sel = null;
      if(CP.sector !== "설계사") CP.design = "전체";
      renderCompanies();
    });
    $("#cDesign").addEventListener("click", function(e){
      const b = e.target.closest("[data-cdesign]"); if(!b) return;
      CP.design = b.getAttribute("data-cdesign"); CP.sel = null; renderCompanies();
    });
    $("#cPart").addEventListener("click", function(e){
      const b = e.target.closest("[data-cpart]"); if(!b) return;
      CP.part = b.getAttribute("data-cpart"); CP.sel = null; renderCompanies();
    });
    $("#cBody").addEventListener("click", function(e){
      if(e.target.closest("[data-cback]")){
        CP.sel = null; CP.kw = ""; $("#cSearch").value = ""; renderCompanies(); window.scrollTo(0,0); return;
      }
      const sel = e.target.closest("[data-csel]");
      if(sel){ CP.sel = sel.getAttribute("data-csel"); CP.kw = ""; $("#cSearch").value = ""; renderCompanies(); window.scrollTo(0,0); return; }
      const kw = e.target.closest("[data-ckw]");
      if(kw){ CP.kw = kw.getAttribute("data-ckw"); CP.sel = null; $("#cSearch").value = CP.kw; renderCompanies(); window.scrollTo(0,0); return; }
      if(e.target.closest("[data-cmore]")){ CP.limit += 20; renderCompanies(); return; }
      const acc = e.target.closest("[data-cacc]");
      if(acc){ acc.classList.toggle("open"); return; }
      const empty = e.target.closest("[data-cacc-empty]");
      if(empty){ empty.classList.toggle("open"); return; }
    });
  })();

