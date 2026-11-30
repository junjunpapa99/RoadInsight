  /* ---------- 공통 렌더 ---------- */
  const CHEONGS = ["서울청","원주청","대전청","익산청","부산청"];
  const AGENCYS = ["새만금청","행복청","LH","인천공항","한국공항","가덕도공단","새만금공사"];
  const STATUSES = ["전체"].concat(STATUS_ORDER.slice().reverse());
  const CHEONG_COLORS = {
    "서울청":["#dbeafe","#1d4ed8"], "원주청":["#ccfbf1","#0f766e"], "대전청":["#ede9fe","#6d28d9"],
    "익산청":["#fef3c7","#b45309"], "부산청":["#ffe4e6","#be123c"], "기타":["#f3f4f6","#4b5563"]
  };
  /* ---------- 도로 노선 마크 (고속국도 방패 · 일반국도 타원) ---------- */
  const MK_FONT = "'Noto Sans CJK KR','Noto Sans KR',Roboto,-apple-system,BlinkMacSystemFont,system-ui,sans-serif";
  const MK_CROWN = "M4.40 7.00 C5.03 6.33 7.25 3.95 8.20 3.00 C9.15 2.05 9.47 1.58 10.10 1.30 C10.73 1.02 10.88 1.10 12.00 1.30 C13.12 1.50 15.20 2.38 16.80 2.50 C18.40 2.62 20.17 2.32 21.60 2.00 C23.03 1.68 24.13 0.67 25.40 0.60 C26.67 0.53 27.93 1.28 29.20 1.60 C30.47 1.92 32.05 2.35 33.00 2.50 C33.95 2.65 33.93 2.62 34.90 2.50 C35.87 2.38 37.83 2.03 38.80 1.80 C39.77 1.57 40.07 1.10 40.70 1.10 C41.33 1.10 41.97 1.37 42.60 1.80 C43.23 2.23 43.67 2.83 44.50 3.70 C45.33 4.57 47.08 6.45 47.60 7.00 L45.7 14.2 L6.3 14.2 Z";
  const MK_BODY = "M6.55 15.40 H45.45 C45.64 16.43 46.21 20.05 46.60 21.60 C46.99 23.15 47.40 23.63 47.80 24.70 C48.20 25.77 48.60 26.88 49.00 28.00 C49.40 29.12 50.00 30.32 50.20 31.40 C50.40 32.48 50.32 33.43 50.20 34.50 C50.08 35.57 49.90 36.73 49.50 37.80 C49.10 38.87 48.83 39.82 47.80 40.90 C46.77 41.98 45.33 43.47 43.30 44.30 C41.27 45.13 38.18 45.43 35.60 45.90 C33.02 46.37 29.40 46.80 27.80 47.10 C26.20 47.40 26.30 47.60 26.00 47.70 C25.70 47.60 25.80 47.40 24.20 47.10 C22.60 46.80 18.98 46.37 16.40 45.90 C13.82 45.43 10.73 45.13 8.70 44.30 C6.67 43.47 5.23 41.98 4.20 40.90 C3.17 39.82 2.90 38.87 2.50 37.80 C2.10 36.73 1.92 35.57 1.80 34.50 C1.68 33.43 1.60 32.48 1.80 31.40 C2.00 30.32 2.60 29.12 3.00 28.00 C3.40 26.88 3.80 25.77 4.20 24.70 C4.60 23.63 5.01 23.15 5.40 21.60 C5.79 20.05 6.36 16.43 6.55 15.40 Z";
  function roadMark(type, no, h){
    h = h || 20;
    const num = (no==null ? "" : String(no)).trim();
    const isNum = /^[0-9]+$/.test(num);
    const dg = isNum ? num.length : 0;
    const txt = function(x, y, fs, W){
      return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+fs+'" font-weight="700" fill="#fff" font-family="'+MK_FONT+'">'+esc(num)+'</text>';
    };
    if(type === "광역도로"){
      const w = Math.round(h*10)/10;
      return '<svg class="mk" width="'+w+'" height="'+h+'" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
        + '<path d="M13.5 2.6 H26.5 L37.4 13.5 V26.5 L26.5 37.4 H13.5 L2.6 26.5 V13.5 Z" fill="#fff" stroke="#1e3a5f" stroke-width="3.4" stroke-linejoin="round"/>'
        + '</svg>';
    }
    if(type === "국도"){
      const W = dg>=3 ? 46 : dg===2 ? 40 : 34, H = 25;
      const w = Math.round(h*W/H*10)/10;
      const fs = dg>=3 ? 14 : dg===2 ? 18.5 : 19.5;
      return '<svg class="mk" width="'+w+'" height="'+h+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true" focusable="false">'
        + '<ellipse cx="'+(W/2)+'" cy="12.5" rx="'+(W/2-0.6)+'" ry="12.2" fill="#004FBD"/>'
        + (dg ? txt(W/2, (12.6+fs*0.355).toFixed(1), fs, W) : '') + '</svg>';
    }
    const W = 52, H = 48;
    const w = Math.round(h*W/H*10)/10;
    const fs = dg>=3 ? 17.5 : dg===2 ? 23 : 25.5;
    return '<svg class="mk" width="'+w+'" height="'+h+'" viewBox="0 0 '+W+' '+H+'" aria-hidden="true" focusable="false">'
      + '<path d="'+MK_CROWN+'" fill="#C00B0B"/><path d="'+MK_BODY+'" fill="#004FBD"/>'
      + (dg ? txt(26, 40.4, fs, W) : '') + '</svg>';
  }
  $$("[data-mark]").forEach(function(el){
    const k = el.getAttribute("data-mark");
    el.innerHTML = roadMark(k==="nd" ? "국도" : k==="wide" ? "광역도로" : "고속도로", "", +(el.getAttribute("data-h")||15));
  });
  const BRAND = $("#brandMark"); if(BRAND) BRAND.innerHTML = roadMark("고속도로", "", 22);
  function typeTag(t, no, h){
    const cls = t==="고속도로" ? "ex" : t==="광역도로" ? "wide" : "nd";
    return '<span class="ttag '+cls+'">'+roadMark(t, no, h||14)+'<span>'+t+'</span></span>';
  }
  function statusBadge(s){ return '<span class="badge b-'+s+'">'+s+'</span>'; }
  function fmtCost(v){
    if(!v && v !== 0) return "";
    const n = Number(v);
    if(!n) return "";
    return Math.round(n).toLocaleString()+"억원";
  }
  function fmtMoney(v){
    const n = Number(v);
    if(!n) return NA;
    if(n >= 10000){
      const jo = Math.floor(n/10000), rest = Math.round(n%10000);
      return jo.toLocaleString()+"조"+(rest?" "+rest.toLocaleString()+"억":"")+"원";
    }
    return Math.round(n).toLocaleString()+"억원";
  }
  const SPEC_ORDER = ["터널","교량","장대교","소교량","나들목","휴게소","횡단육교","버스정류장","평면교차","토공"];
  function specChips(sp){
    if(!sp) return "";
    return SPEC_ORDER.filter(function(k){ return sp[k]; }).map(function(k){
      const v = sp[k];
      const unit = k==="토공" ? "천㎥" : (v.n ? "개소" : "");
      let txt = k+" "+Number(v.n).toLocaleString()+(k==="토공"?unit:"개소");
      if(v.m) txt += "("+Number(v.m).toLocaleString()+"m)";
      return '<span class="xchip">'+esc(txt)+'</span>';
    }).join("");
  }
  function exSourceBox(s){
    const b = s.budget;
    let h = '<div class="xsrc"><div class="xhead">📊 한국도로공사 원본 자료</div>';
    if(b){
      h += '<div class="xrow"><span class="k">'+(b.kind==="확장중"?"확장사업":"건설사업")+'</span><b>'+esc(b.name)+(b.km?' · '+esc(b.km)+'km':'')+'</b></div>';
      h += '<div class="xrow"><span class="k">총사업비</span><b>'+esc(fmtMoney(b.total))+'</b></div>';
      h += '<div class="xrow"><span class="k">시행기간</span><b>'+esc(b.period)+'</b></div>';
      h += '<div class="xrow"><span class="k">예산</span><b>2025년까지 '+esc(fmtMoney(b.y2025))+' · 2026년 '+esc(fmtMoney(b.y2026))+' · 2027년이후 '+esc(fmtMoney(b.y2027))+'</b></div>';
    }
    if(s.spec){
      h += '<div class="xchips" style="margin:4px 0 2px">'+specChips(s.spec)+'</div>';
    }
    if(s.excon && s.excon.length){
      s.excon.forEach(function(r){
        h += '<div class="xrow"><span class="k">건설기록</span><b>'+esc(r.span)+(r.km?' · '+esc(r.km)+'km':'')+(r.period?' · '+esc(r.period):'')+(r.costEok?' · '+esc(fmtMoney(r.costEok)):'')+(r.ic?' · 나들목 '+esc(r.ic)+'개소':'')+'</b></div>';
      });
    }
    h += '<div style="font-size:10.5px;color:#9ca3af;margin-top:5px">건설공사·노선현황·출입시설 준공년도 원본 대조값(2026-07~08 기준)</div></div>';
    return h;
  }
  function routeExtra(r){
    let h = "";
    const proj = r.exProjects || [], fac = r.facilities || [], bud = r.budget || [];
    if(bud.length){
      h += '<details class="xdet"><summary>사업비·시행기간 '+bud.length+'건 (도로공사 원본)</summary><div class="xbody">';
      bud.forEach(function(b){
        h += '<div class="xrow"><span class="k">'+esc(b.kind)+'</span><b>'+esc(b.name)+' · '+esc(fmtMoney(b.total))+' · '+esc(b.period)+'</b></div>';
      });
      h += '</div></details>';
    }
    if(proj.length){
      h += '<details class="xdet"><summary>노선 건설공사 기록 '+proj.length+'건 (도로공사 원본)</summary><div class="xbody">';
      proj.forEach(function(p){
        h += '<div class="xrow"><span class="k">'+esc((p.period||"-").replace(/ ~ /g,"~"))+'</span><b>'+esc(p.span)+(p.km?' · '+esc(p.km)+'km':'')+(p.costEok?' · '+esc(fmtMoney(p.costEok)):'')+'</b></div>';
      });
      h += '</div></details>';
    }
    if(fac.length){
      h += '<details class="xdet"><summary>출입시설 '+fac.length+'개 준공년도 (도로공사 원본)</summary><div class="xbody"><div class="xchips">';
      fac.forEach(function(f){
        h += '<span class="xchip" title="'+esc(f.d||"")+'">'+esc(f.n)+(f.y?' '+esc(f.y):'')+'</span>';
      });
      h += '</div></div></details>';
    }
    return h;
  }
  function factPeriod(s){
    const c = s && s.construction;
    if(!c || !c.start || !c.end) return "";
    const f = d => d ? String(d).slice(0,7) : "";
    return f(c.start)+" ~ "+f(c.end);
  }
  const AGENCY_COLORS = {
    "새만금청":["#cffafe","#0e7490"], "행복청":["#e0e7ff","#3730a3"], "LH":["#dbeafe","#1d4ed8"],
    "인천공항":["#e0f2fe","#0369a1"], "한국공항":["#ede9fe","#6d28d9"], "가덕도공단":["#d1fae5","#047857"],
    "기타":["#f1f5f9","#475569"]
  };
  function agencyBadge(short, full){
    if(!short) return "";
    const col = AGENCY_COLORS[short] || AGENCY_COLORS["기타"];
    return '<span class="cb" style="background:'+col[0]+';color:'+col[1]+';" title="'+esc(full||short)+'">'+esc(short)+'</span>';
  }
  function typeBadges(s){
    if(s.type === "국도") return cheongBadge(s.cheong);
    if(s.type === "광역도로") return agencyBadge(s.agencyShort, s.agency);
    return fundingBadge(s);
  }
  function cheongBadge(c){
    if(!c) return "";
    const col = CHEONG_COLORS[c] || CHEONG_COLORS["기타"];
    return '<span class="cb" style="background:'+col[0]+';color:'+col[1]+';">'+esc(c)+'</span>';
  }
  function fundingBadge(s){
    if(s.type !== "고속도로" || !s.funding) return "";
    return s.funding === "민자"
      ? '<span class="fb priv">민자</span>'
      : '<span class="fb pub">재정</span>';
  }
  function orgNames(list){
    if(!list || !list.length) return "";
    return list.map(o => '<span class="org'+(o.main?' main':'')+'">'+esc(o.name)+(o.share?' <span class="sh">'+esc(o.share)+'</span>':'')+'</span>').join("");
  }
  function primaryCost(s){
    const c = (s.costs||[])[0];
    if(c) return c;
    if(s.costEok) return {kind:"공개 금액", eok:s.costEok, quality:"원문 기재", basis:""};
    if(s.estCostEok) return {kind:"추정사업비", eok:s.estCostEok, quality:"추정", basis:""};
    return null;
  }
  function costFactHTML(s){
    const c = primaryCost(s);
    if(!c) return "";
    return '<span class="fact cost">💰 '+esc(c.kind)+' '+esc(fmtCost(c.eok))+(c.quality==="추정" && c.kind.indexOf("추정")<0?' <b style="color:#b45309;font-weight:900">추정</b>':'')+'</span>';
  }
  function secFactsHTML(s){
    let h = "";
    if(s.status==="발주예정" && s.orderWhen){
      h += '<span class="fact" style="color:#5b21b6;background:#f5f3ff;border-color:#ddd6fe">🏷 발주 '+esc(s.orderWhen)+'</span>';
    }
    h += costFactHTML(s);
    if(factPeriod(s)) h += '<span class="fact term">📅 '+esc(factPeriod(s))+'</span>';
    if(!h && s.type==="국도") h = '<span class="fact na">사업비·공사기간 공개자료 없음</span>';
    return h ? '<div class="sec-facts">'+h+'</div>' : "";
  }
  function secCard(s){
    const r = routeById.get(s.routeId);
    const bits = [];
    if(s.km) bits.push(s.km+"km");
    if(s.type === "고속도로" && s.operator) bits.push(s.operator);
    else bits.push(s.client);
    if(s.type==="국도" && s.region) bits.push(s.region);
    const meta = (r?r.name:s.routeName) + ' · ' + bits.join(' · ');
    return '<button class="sec-card" data-sec="'+s.id+'">'
      + '<div class="sec-top"><div class="sec-name">'+esc(s.name)+'</div>'
      + '<div class="badges">'+favStarSpan(s.id)+typeBadges(s)+statusBadge(s.status)+'</div></div>'
      + '<div class="sec-meta">'+typeTag(s.type, s.routeNo, 14)
      + '<span>'+esc(meta)+'</span>'
      + (s.cals && s.cals.imgUrl?'<span class="ctag">🖼 위치도</span>':'')
      + '</div>'
      + secFactsHTML(s)
      + '</button>';
  }

