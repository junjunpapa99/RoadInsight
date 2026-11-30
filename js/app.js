
(function(){
  "use strict";
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = v => String(v==null?"":v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const SEC = DATA.sections, RTS = DATA.routes;
  const secById = new Map(SEC.map(s => [s.id, s]));
  const routeById = new Map(RTS.map(r => [r.id, r]));
  const NA = "공개자료 없음";

  $("#topDate").textContent = ((DATA.meta && DATA.meta.baseDate)||"-").replace(/-/g,".") + " 기준";

  /* ================= v1.8 · 런타임 통계(내장 데이터 자동 계산) ================= */
  const STATUS_ORDER = ["검토중","발주예정","설계중","시공중","준공"];
  const STATUS_COLOR = {"검토중":"#94a3b8","발주예정":"#7c3aed","설계중":"#2563eb","시공중":"#d97706","준공":"#059669"};
  const ST = (function(){
    const byType = {"고속도로":0,"국도":0,"광역도로":0};
    const byStatus = {"검토중":0,"발주예정":0,"설계중":0,"시공중":0,"준공":0};
    SEC.forEach(function(s){
      byType[s.type] = (byType[s.type]||0) + 1;
      if(byStatus[s.status] != null) byStatus[s.status]++;
    });
    const routesByType = {"고속도로":0,"국도":0,"광역도로":0};
    RTS.forEach(function(r){ routesByType[r.type] = (routesByType[r.type]||0)+1; });
    const withCosts = SEC.filter(function(s){ return (s.costs||[]).length; }).length;
    const withContracts = SEC.filter(function(s){ return (s.contracts||[]).length; }).length;
    return {total:SEC.length, routes:RTS.length, byType:byType, byStatus:byStatus,
            routesByType:routesByType, withCosts:withCosts, withContracts:withContracts,
            baseDate:(DATA.meta&&DATA.meta.baseDate)||"-"};
  })();
  const ICON = {
    search:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path></svg>',
    route:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.2"></circle><circle cx="18" cy="18" r="2.2"></circle><path d="M8.2 6H14a3.5 3.5 0 0 1 0 7h-4a3.5 3.5 0 0 0 0 7h5.8"></path></svg>',
    map:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6.5v14L9 18l6 2.5 6-2.5v-14L15 6.5 9 4Z"></path><path d="M9 4v14M15 6.5v14"></path></svg>',
    calendar:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"></rect><path d="M3.5 10h17M8 3.5v3M16 3.5v3"></path><path d="M8 14h3M8 17h6"></path></svg>',
    building:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V8.5L10 5v15M10 20V9l8-3v14M2.5 20h19"></path><path d="M6.5 9.5v1M6.5 13v1M13.5 10v1M13.5 13.5v1M13.5 17v1"></path></svg>',
    chart:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V5M4 20h16"></path><path d="M8 17v-5M12.5 17V8M17 17v-3"></path><path d="m8 8 4-3 4 2 4-3"></path></svg>',
    link:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="7" r="2.3"></circle><circle cx="17" cy="17" r="2.3"></circle><path d="M9.3 7h3.2a3.2 3.2 0 0 1 0 6.4H9M14.7 17h-3.2a3.2 3.2 0 0 1 0-6.4H15"></path></svg>',
    star:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.9L12 3.6Z"></path></svg>',
    gear:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H11a1.7 1.7 0 0 0 1-1.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V11a1.7 1.7 0 0 0 1.6 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path></svg>',
    home:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"></path></svg>',
    info:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5M12 8v.2"></path></svg>',
    check:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 20 6v6.2c0 4.4-3.3 7.4-8 8.6-4.7-1.2-8-4.2-8-8.6V6l8-2.8Z"></path><path d="m8.6 12.1 2.3 2.3 4.5-4.6"></path></svg>',
    book:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13Z"></path><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5A1.5 1.5 0 0 0 20 18.5v-13Z"></path></svg>'
  };
  const SERVICES = [
    {k:"query", n:"사업 조회", d:"사업별 상세정보", i:"search"},
    {k:"routes", n:"노선 조회", d:"노선별 추진 이력", i:"route"},
    {k:"map", n:"사업 지도", d:"전국 도로사업", i:"map"},
    {k:"order", n:"발주 계획", d:"향후 발주사업", i:"calendar"},
    {k:"companies", n:"업체 실적", d:"설계·시공업체", i:"building"},
    {k:"stats", n:"통계 분석", d:"사업비·공사기간", i:"chart"},
    {k:"similar", n:"유사 사업", d:"사업 비교·단위사업비", i:"link"},
    {k:"interest", n:"관심 사업", d:"저장한 사업 관리", i:"star"},
    {k:"quality", n:"데이터 품질관리", d:"항목별 보유율·검증", i:"check"},
    {k:"library", n:"도로 자료실", d:"공식 기준·계획 자료", i:"book"},
    {k:"settings", n:"환경 설정", d:"데이터 관리", i:"gear"}
  ];
  function orderWhenText(w){
    if(!w) return "발주 시기 미정";
    const s = String(w);
    const y = (s.match(/(20\d{2})/)||[])[1];
    const mm = (s.match(/20\d{2}[.\-년\s]*(\d{1,2})/)||[])[1];
    let t = y ? y+"년"+(mm ? " "+(+mm)+"월" : "") : s;
    if(/잠정|예정/.test(s)) t += "(잠정)";
    return t + " 발주예정";
  }
  function openDev(title, body){
    $("#devTitle").textContent = title || "준비 중인 기능";
    $("#devBody").innerHTML = body || "이 기능은 다음 버전에서 제공할 예정입니다.";
    $("#devModal").classList.add("open");
  }
  function closeDev(){ $("#devModal").classList.remove("open"); }

  /* ---------- 공통 렌더 ---------- */
  const CHEONGS = ["서울청","원주청","대전청","익산청","부산청"];
  const AGENCYS = ["새만금청","행복청","LH","인천공항","한국공항","가덕도공단","새만금공사"];
  const STATUSES = ["전체","준공","시공중","설계중","발주예정","검토중"];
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

  /* ---------- 상세 ---------- */
  function stageBox(n, title, filled, body){
    return '<div class="tl-item '+(filled?'has':'')+'">'
      + '<div class="tl-dot">'+n+'</div>'
      + '<div class="tl-box '+(filled?'':'na')+'"><div class="tl-head"><b>'+title+'</b>'
      + (filled?'':'<span class="tag">'+NA+'</span>')+'</div>'+body+'</div></div>';
  }
  function designBody(d){
    if(!d) return "";
    let h = "";
    if(d.combined) h += '<div style="margin-bottom:4px"><span class="tag">기본·실시설계 통합용역</span></div>';
    if(d.orgs && d.orgs.length) h += '<div class="tl-sub">'+orgNames(d.orgs)+'</div>';
    else h += '<div class="tl-sub na">수행업체 '+NA+'</div>';
    if(d.period) h += '<div class="tl-sub">기간 · '+esc(d.period)+'</div>';
    else h += '<div class="tl-sub na">기간 · '+NA+'</div>';
    if(d.source) h += '<div class="tl-sub" style="font-size:11px;color:#9ca3af">출처 · '+esc(d.source.label)+'</div>';
    return h;
  }
  function constructionBody(s){
    const c = s.construction;
    if(!c) return '<div class="tl-sub na">시공 단계 공개자료 없음 (설계 단계 사업)</div>';
    let h = "";
    if(c.units && c.units.length){
      h += '<div class="tl-sub">공구별 시공사</div>';
      c.units.forEach(u => {
        const orgs = (u.orgs||[]).map(o => '<span class="org">'+esc(o.name)+(o.share?' <span class="sh">'+esc(o.share)+'</span>':'')+'</span>').join("") || '<span class="tag">시공사 미정</span>';
        h += '<div class="unit"><div class="u">'+esc(u.unit)+'</div><div class="c">'+orgs+(u.note?'<div style="font-size:11px;color:#9ca3af;margin-top:3px">'+esc(u.note)+'</div>':'')+'</div></div>';
      });
    } else if(c.orgs && c.orgs.length){
      h += '<div class="tl-sub">'+orgNames(c.orgs)+'</div>';
      if(c.supervision && c.supervision.length) h += '<div class="tl-sub" style="margin-top:2px">감리 · '+c.supervision.map(o=>esc(o.name)).join(", ")+'</div>';
    } else {
      h += '<div class="tl-sub na">시공사 '+NA+'</div>';
    }
    h += '<div class="tl-sub">착수일 · <b>'+(c.start?esc(c.start):NA)+'</b></div>';
    h += '<div class="tl-sub">'+(c.end?(s.status==="시공중"?'준공예정일':'준공일')+' <b>'+esc(c.end)+'</b>':'준공일/준공예정일 '+NA)+'</div>';
    if(s.exUnits && s.exUnits.length){
      h += '<div class="tl-sub" style="margin-top:7px">공구별 연장·시공기간</div>';
      s.exUnits.forEach(function(u){
        const _sd = isDateLike(u.start), _ed = isDateLike(u.end);
        const _span = [u.start, u.end].filter(Boolean).join(" ~ ");
        h += '<div class="unit"><div class="u">'+esc(u.unit)+'</div><div class="c">'+esc(u.km?u.km+'km':'연장 미기재')+(u.term?' · '+esc(u.term):'')+(u.start?'<div style="font-size:11px;color:#9ca3af;margin-top:2px">'+(_sd||_ed?'시공기간 ':'시점·종점 주소 ')+esc(_span)+'</div>':'')+'</div></div>';
      });
    }
    if(s.pd && s.pd.siteAddr) h += '<div class="tl-sub" style="margin-top:6px">현장주소(공공데이터 기재) · '+esc(s.pd.siteAddr)+'</div>';
    return h;
  }
  /* ---------- 위치도 ---------- */
  function fmtLL(p){
    const q = toLL(p);
    return q ? (Math.round(q[0]*10000)/10000)+', '+(Math.round(q[1]*10000)/10000) : "-";
  }
  function coordTierText(s){
    const c = coordOf(s);
    if(!c) return "좌표 미확인";
    if(c.mode === "cals+위치도") return "위치도 선형 좌표";
    if(c.tier === "정밀") return c.mode === "cals" ? "공사위치 주소 좌표" : "나들목·분기점 좌표";
    if(c.tier === "근사") return c.mode === "cals" ? "주소 좌표(일부)" : "지명·행정구역 중심 근사";
    if(c.tier === "부분") return "일부 지점만 확인";
    return "좌표 미확인";
  }
  function mapLinks(s){
    const c = coordOf(s);
    const q = (s.routeName ? s.routeName + " " : "") + s.name;
    let kakao, naver;
    if(c && (c.start || c.end)){
      const p = c.start || c.end;
      kakao = "https://map.kakao.com/link/map/"+encodeURIComponent(q.slice(0,40))+","+p[0]+","+p[1];
      naver = "https://map.naver.com/p?c="+p[1]+","+p[0]+",14,0,0,0,dh";
    } else {
      kakao = "https://map.kakao.com/?q="+encodeURIComponent(q);
      naver = "https://map.naver.com/p/search/"+encodeURIComponent(q);
    }
    return {kakao, naver};
  }
  function orderCard(s){
    const plans = s.tenderPlans || [];
    if(!plans.length && s.status !== "발주예정") return "";
    let h = '<div class="order-card"><h4>📌 발주 정보</h4>';
    if(plans.length){
      plans.forEach(function(p, i){
        const di = planDateInfo(p);
        if(plans.length > 1) h += '<div class="kv" style="border-top:1px solid #ede9fe;padding-top:8px;margin-top:4px"><span style="font-weight:900;color:#5b21b6">발주계획 '+(i+1)+'</span><span></span></div>';
        h += '<div class="kv"><span>'+esc(planLabel(p))+'</span><span>'+esc(planStageLabel(p))+'</span></div>';
        h += '<div class="kv"><span>발주 일정</span><span>'+esc(di.text)+'</span></div>';
        h += '<div class="kv"><span>원문 표기</span><span>'+esc(p.dateText || "자료 없음")+'</span></div>';
        h += '<div class="kv"><span>'+(p.amountKind || "추정금액")+'</span><span>'+(p.amountEok ? esc(fmtCost(p.amountEok)) : NA)+'</span></div>';
        h += '<div class="kv"><span>발주기관</span><span>'+esc(p.agency || s.client || NA)+'</span></div>';
        if(p.note) h += '<div class="mc-note" style="margin-top:2px">· '+esc(p.note)+'</div>';
        h += '<div style="text-align:right;margin-top:3px"><button type="button" class="more-link" data-plan="'+esc(p.id)+'" style="color:#6d28d9">발주계획 상세 ›</button></div>';
      });
    } else {
      const rows = [
        ["구분", (s.type || "") + (s.routeNo && s.routeNo!=="예정" ? " · " + s.routeNo + "호선" : "")],
        ["발주청", s.client || NA],
        ["발주·입찰 단계", s.orderStage || NA],
        ["발주 시기", s.orderWhen || NA],
        [(s.estCostBasis || "추정금액"), s.estCostEok ? fmtCost(s.estCostEok) : NA],
        ["구간", s.loc || NA]
      ];
      rows.forEach(function(r){ if(r[1]) h += '<div class="kv"><span>'+esc(r[0])+'</span><span>'+esc(r[1])+'</span></div>'; });
    }
    h += '<div class="mc-note" style="color:#7c3aed">· 발주계획·입찰공고는 발주기관 사정에 따라 시기와 금액이 바뀔 수 있습니다. 확정 내용은 아래 출처 원문에서 확인하세요.</div>';
    h += '</div>';
    return h;
  }
  function locCard(s){
    const c = coordOf(s);
    const links = mapLinks(s);
    const cals = s.cals || null;
    const hasImg = !!(cals && cals.imgUrl);
    const hasMap = !!(c && (c.start || c.end));
    const hasPath = !!(s.path && s.path.length > 1 && s.pathKind === "road");
    let h = '<div class="mapcard"><div class="mh"><b>📍 위치도</b><span class="mtag">'+esc(coordTierText(s))+'</span></div>';
    if(hasImg){
      h += '<div class="mtabs"><button type="button" class="on" data-ltab="map">지도·노선</button>'
        + '<button type="button" data-ltab="cals">칼스피아 위치도</button></div>';
    }
    h += '<div id="locTabMap">';
    if(hasMap){
      h += '<div id="locMap" class="locmap"></div>';
      h += '<div class="legend">'
        + (c.start?'<span><i style="background:#059669"></i>시점</span>':'<span style="color:#9ca3af">시점 좌표 없음</span>')
        + (c.end?'<span><i style="background:#e11d48"></i>종점</span>':'<span style="color:#9ca3af">종점 좌표 없음</span>')
        + (hasPath?'<span><i style="background:#2563eb"></i>도로 선형(점선)</span>'
                 :'<span><i style="background:#2563eb"></i>'+(c.start&&c.end?'연결선(직선)':'지점')+'</span>')+'</div>';
      const addr = c.addr || [];
      h += '<div class="mc-note">'
        + (c.start?'· 시점 '+fmtLL(c.start)+(addr[0]?' · '+esc(addr[0]):''):'')
        + (c.start&&c.end?'<br>':'')
        + (c.end?'· 종점 '+fmtLL(c.end)+(addr[1]?' · '+esc(addr[1]):''):'')
        + '</div>';
      if(hasPath){
        h += '<div class="mc-note" style="color:#2563eb">· 점선은 도로망 경로를 따라 단순화한 <b>참고용 개략 선형</b>'+(s.pathKm?' (약 '+s.pathKm+'km)':'')+'이며, 실제 노선·측량값이 아닙니다.</div>';
      } else if(c.start && c.end){
        h += '<div class="mc-note" style="color:#b45309">· 도로망 경로를 확인하지 못해 시점↔종점을 직선으로 표시했습니다(참고용).</div>';
      }
      if(c.tier === "근사") h += '<div class="mc-note" style="color:#b45309">· 시·군·읍면 중심 또는 지명 기준 근사 좌표입니다. 실제 노선 위치와 수 km 차이날 수 있습니다.</div>';
      if(c.note) h += '<div class="mc-note" style="color:#b45309">· '+esc(c.note)+'</div>';
    } else {
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:10px;padding:11px;color:#4b5563">'
        + '공개자료에서 이 구간의 시점·종점 좌표를 확인하지 못했습니다. 아래 버튼으로 구간명을 지도에서 바로 검색할 수 있습니다.'
        + (s.loc?'<br>· '+(s.cals?'CALS 공사위치':'구간')+' · '+esc(s.loc):'') + '</div>';
    }
    h += '</div>'; /* /locTabMap */
    if(hasImg){
      h += '<div id="locTabCals" style="display:none">'
        + '<div class="calsbox"><img class="calsimg" id="calsImg" decoding="async" alt="칼스피아 위치도" src="'+esc(safeImg(cals.imgData || cals.imgUrl) || "")+'">'
        + '<div class="calsfail" id="calsFail">건설CALS 위치도 이미지를 불러오지 못했습니다(외부 이미지 차단·일시 오류).<br><b>원문 보기</b> 버튼으로 칼스피아에서 바로 확인하세요.</div></div>'
        + '<div class="mc-note">· 건설CALS 등록 위치도 '+(cals.imgSource==="embed"?"(앱 표시용 축소본)":"원본")+' · 사업번호 '+esc(cals.siteNo)+' · 이미지를 누르면 크게 볼 수 있습니다.'
        + ' <a href="'+esc(safeUrl(cals.imgUrl)||"#")+'" target="_blank" rel="noopener" style="color:#2563eb;font-weight:700;text-decoration:none">원본 이미지 열기 ↗</a></div>'
        + '</div>';
    }
    if(cals && cals.detailUrl){
      h += '<div class="mc-btns"><a class="mbtn cals'+(hasImg?' img':'')+'" href="'+esc(safeUrl(cals.detailUrl)||"#")+'" target="_blank" rel="noopener">'
        + (hasImg?'🏛 칼스피아 위치도 · 상세 원문 보기':'🏛 칼스피아 사업상세 보기')+'</a></div>';
    }
    h += '<div class="mc-btns">'
      + '<a class="mbtn kakao" href="'+esc(links.kakao)+'" target="_blank" rel="noopener">카카오맵에서 보기</a>'
      + '<a class="mbtn naver" href="'+esc(links.naver)+'" target="_blank" rel="noopener">네이버지도에서 보기</a></div>';
    if(hasMap){
      h += '<div class="mc-note" style="color:#9ca3af">· 지도 타일이 보이지 않으면 아래 지도 앱 버튼을 이용하세요. 좌표는 공개 자료 기반이며 현장 측량값이 아닙니다.</div>';
    }
    h += '</div>';
    return h;
  }
  let LOCMAP = null;
  function mapFallback(msg){
    const el = document.getElementById("locMap");
    if(!el || el.querySelector(".lf")) return;
    const d = document.createElement("div");
    d.className = "lf";
    d.innerHTML = '<div><b>지도를 표시하지 못했습니다</b><br>'+esc(msg)+'<br>아래 지도 앱 버튼으로 위치를 확인하세요.</div>';
    el.appendChild(d);
  }
  function setLocTab(k){
    document.querySelectorAll("[data-ltab]").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-ltab")===k); });
    const m = document.getElementById("locTabMap"), cc = document.getElementById("locTabCals");
    if(m) m.style.display = (k==="map") ? "" : "none";
    if(cc) cc.style.display = (k==="cals") ? "" : "none";
    if(k==="map" && LOCMAP) setTimeout(function(){ try{ LOCMAP.invalidateSize(); }catch(e){} }, 60);
  }
  function openZoom(src){
    const box = document.getElementById("zoomBox"), img = document.getElementById("zoomImg");
    if(!box || !img || !src) return;
    img.src = src; box.classList.add("open");
  }
  function closeZoom(){
    const box = document.getElementById("zoomBox"), img = document.getElementById("zoomImg");
    if(!box) return;
    box.classList.remove("open");
    if(img) img.removeAttribute("src");
  }
  function initLocCard(s){
    document.querySelectorAll("[data-ltab]").forEach(function(b){
      b.addEventListener("click", function(){ setLocTab(b.getAttribute("data-ltab")); });
    });
    const img = document.getElementById("calsImg");
    if(img){
      img.addEventListener("click", function(){ openZoom(img.getAttribute("src")); });
      img.addEventListener("error", function(){
        img.style.display = "none";
        const f = document.getElementById("calsFail"); if(f) f.style.display = "block";
      });
      if(img.complete && img.naturalWidth === 0){ img.style.display = "none"; const f2 = document.getElementById("calsFail"); if(f2) f2.style.display = "block"; }
    }
    initLocMap(s);
  }
  /* OSM 정책에 맞게 앱을 식별한다. file:// 실행에서도 Referer를 위조하지 않는다. */
  function roadTileLayer(){
    const IdentifiedTiles = L.TileLayer.extend({
      createTile:function(coords, done){
        const img = document.createElement("img");
        img.alt = ""; img.setAttribute("role", "presentation");
        const controller = new AbortController();
        img._roadAbort = controller;
        const release = function(){
          if(img._roadUrl){ URL.revokeObjectURL(img._roadUrl); img._roadUrl = null; }
        };
        img.onload = function(){ release(); if(!img._roadDisposed) done(null, img); };
        img.onerror = function(){ release(); if(!img._roadDisposed) done(new Error("지도 이미지 표시 실패"), img); };
        fetch(this.getTileUrl(coords), {
          headers:{"X-Requested-With":"RoadInsight"},
          referrerPolicy:"strict-origin-when-cross-origin",
          signal:controller.signal
        }).then(function(response){
          if(!response.ok) throw new Error("지도 응답 HTTP " + response.status);
          return response.blob();
        }).then(function(blob){
          if(img._roadDisposed) return;
          img._roadUrl = URL.createObjectURL(blob); img.src = img._roadUrl;
        }).catch(function(error){
          release();
          if(!img._roadDisposed && error.name !== "AbortError") done(error, img);
        });
        return img;
      }
    });
    const layer = new IdentifiedTiles("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom:18, minZoom:5,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    });
    layer.on("tileunload tileabort", function(event){
      const tile = event.tile;
      if(!tile) return;
      tile._roadDisposed = true;
      if(tile._roadAbort) tile._roadAbort.abort();
      if(tile._roadUrl){ URL.revokeObjectURL(tile._roadUrl); tile._roadUrl = null; }
      tile.onload = tile.onerror = null;
    });
    return layer;
  }
  function initLocMap(s){
    const el = document.getElementById("locMap");
    if(!el) return;
    const c = coordOf(s);
    if(!c || !(c.start || c.end)) return;
    if(typeof L === "undefined" || !L.map){ mapFallback("지도 라이브러리를 불러오지 못했습니다(네트워크 확인)."); return; }
    try{
      if(LOCMAP){ try{ LOCMAP.remove(); }catch(e){} LOCMAP = null; }
      LOCMAP = L.map(el, {zoomControl:true, attributionControl:true, scrollWheelZoom:false});
      let errs = 0;
      const tiles = roadTileLayer();
      tiles.on("tileerror", function(){ errs++; if(errs >= 4) mapFallback("지도 타일을 불러오지 못했습니다(오프라인일 수 있습니다)."); });
      tiles.addTo(LOCMAP);
      function pin(color){
        return L.divIcon({className:"pinwrap", html:'<span class="pin" style="background:'+color+'"></span>', iconSize:[14,14], iconAnchor:[7,7]});
      }
      const pts = [];
      const shape = [];
      if(c.start){ L.marker(c.start, {icon: pin("#059669")}).addTo(LOCMAP).bindPopup("시점"); pts.push(c.start); shape.push(c.start); }
      if(c.end){ L.marker(c.end, {icon: pin("#e11d48")}).addTo(LOCMAP).bindPopup("종점"); pts.push(c.end); shape.push(c.end); }
      if(s.path && s.path.length > 1 && s.pathKind === "road"){
        shape.length = 0;
        s.path.forEach(function(p){ shape.push(p); });
      }
      if(shape.length >= 2) L.polyline(shape, {color:"#2563eb", weight:3.5, opacity:.9, dashArray:"8,7", lineCap:"round", lineJoin:"round"}).addTo(LOCMAP);
      LOCMAP.fitBounds(L.latLngBounds(pts.length ? pts : shape), {padding:[26,26], maxZoom:13});
      setTimeout(function(){ if(LOCMAP) LOCMAP.invalidateSize(); }, 80);
    }catch(e){ mapFallback("지도를 초기화하지 못했습니다."); }
  }

  function costPills(s){
    const cs = s.costs||[];
    if(!cs.length) return '<span class="pill" style="color:#9ca3af">사업비 <b>'+NA+'</b></span>';
    return cs.map(function(c){
      return '<span class="pill">'+esc(c.kind)+' <b>'+esc(fmtCost(c.eok))+'</b>'+(c.quality==="추정" && c.kind.indexOf("추정")<0?' <span style="color:#b45309;font-weight:900">추정</span>':'')+'</span>';
    }).join("");
  }
  function costBox(s){
    const cs = s.costs||[];
    let h = '<div class="blk"><div class="bh"><b>사업비 구성</b><span class="sub">금액 종류별</span></div>';
    if(!cs.length){
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:9px;padding:10px;color:#6b7280">공개자료에서 확인된 사업비가 없습니다. 금액 종류를 임의로 지정하지 않았습니다.</div>';
    } else {
      cs.forEach(function(c){
        const ct = (typeof costCertainty === "function") ? costCertainty(c).v : (c.quality==="추정"?"추정":"미확인");
        const q = ct==="확정"
          ? '<span class="cq conf">확정</span>'
          : (ct==="추정" ? '<span class="cq est">추정</span>' : '<span class="cq unk">미확인</span>');
        h += '<div class="cost-row"><div class="ck">'+esc(c.kind)+'</div><div class="cv"><b>'+esc(fmtMoney(c.eok))+'</b><span>'+esc(c.basis||"출처 원문")+'</span></div>'+q+'</div>';
      });
    }
    h += '<div class="mc-note">· 금액 종류는 출처 원문의 표기를 그대로 따릅니다. <b>확정</b>은 계약 금액(도급액)처럼 계약으로 확정된 값, <b>추정</b>은 원문에 추정으로 표기된 계획값, <b>미확인</b>은 원문에 확정·추정 구분이 없는 값입니다. 아래 ‘사업비 구조(분석용)’에 기준연도·적용범위를 함께 표시합니다.</div></div>';
    return h;
  }
  function stageContractsBox(s){
    const cs = s.contracts||[];
    let h = '<div class="blk"><div class="bh"><b>진행 단계 · 계약/발주</b><span class="sub">사업 단계와 계약 단계 구분</span></div>';
    h += '<div class="stage-line"><span class="sl-k">사업 진행 단계</span>'+statusBadge(s.status)+'</div>';
    h += '<div class="stage-line" style="margin-top:6px"><span class="sl-k">계약·발주 단계</span><span style="font-size:11px;color:#6b7280">'+esc(cs.length ? cs.length+"건" : "공개자료 없음")+'</span></div>';
    if(cs.length){
      cs.forEach(function(c){
        h += '<div class="ctr"><div class="cscope">'+esc(c.scope)+'</div><div class="cbody">'
          + '<b>'+esc(c.unit ? c.unit+" · "+(c.party||"참여업체 미확인") : (c.party||"참여업체 미확인"))+'</b>'
          + '<span class="cstage">'+esc(c.stage)+'</span>'
          + (c.when?'<span style="display:inline;font-size:10.5px;color:#6b7280"> · 발주 '+esc(c.when)+'</span>':'')
          + (c.note?'<span>'+esc(c.note)+'</span>':'')
          + '</div></div>';
      });
    } else {
      h += '<div class="mc-note" style="color:#6b7280">설계·시공 계약의 발주·입찰 단계가 공개자료에서 확인되지 않았습니다.</div>';
    }
    h += '<div class="mc-note">· 사업 진행 단계와 개별 설계·시공 계약의 발주·입찰 단계는 서로 다를 수 있습니다. 단계 표기는 출처 원문을 따랐습니다.</div></div>';
    return h;
  }
  function evidenceBox(s){
    const ev = s.evidence||{};
    const q = ev.quality||{};
    function qchip(label, v){
      const cls = (v==="원문 기재") ? "ok" : ((v&&v.indexOf("추정")>=0)||v==="발주계획(잠정 포함)" ? "est" : "no");
      return '<span class="qchip '+cls+'">'+esc(label)+' '+(v?esc(v):"미확인")+'</span>';
    }
    let h = '<div class="blk"><div class="bh"><b>자료 기준일 · 출처</b><span class="sub">확정/추정 구분</span></div>';
    h += '<div class="ev-grid">'
      + '<div class="ev-cell"><span>자료 원본 기준일</span><b>'+esc(ev.asOf || ((ev.sourceDates||[])[0]) || "개별 표기 없음")+'</b></div>'
      + '<div class="ev-cell"><span>데이터 수집일</span><b>'+esc(ev.collectedAt || "기록 없음")+'</b></div>'
      + '<div class="ev-cell"><span>실제 확인일</span><b>'+esc(ev.checkedAt || "기록 없음")+'</b></div>'
      + '<div class="ev-cell"><span>앱 데이터 기준일</span><b>'+esc(ev.baseDate || ST.baseDate)+'</b></div>'
      + '<div class="ev-cell"><span>출처</span><b>'+((s.sources||[]).length||0)+'건</b></div>'
      + '<div class="ev-cell"><span>지역 근거</span><b>'+esc(s.regionDerived ? (s.regionBasis||"사업명")+" 기준" : (s.region ? "원문 표기" : "미확인"))+'</b></div>'
      + '</div>';
    h += '<div class="qchips">'+qchip("사업비", q.cost)+qchip("공사기간", q.period)+qchip("참여업체", q.contractor)+qchip("발주단계", q.order)+'</div>';
    if(typeof datePrecisionHTML === "function") h += datePrecisionHTML(s);
    const regs = (s.regions && s.regions.search) || [];
    if(regs.length){
      h += '<div class="regchips">'+regs.map(function(r){ return '<span class="regchip">'+esc(r)+'</span>'; }).join("")+'</div>';
    }
    h += '<div class="mc-note">· 자료 원본 기준일은 출처의 발표·공시일, <b>수집일</b>은 앱에 내려받아 반영한 날, <b>확인일</b>은 원문 대조를 마친 날, 앱 데이터 기준일은 전체 내장 데이터의 기준일입니다. ‘미확인’은 추측하지 않고 비워 둔 항목입니다.</div></div>';
    return h;
  }
  function openDetail(id, opts){
    const s = secById.get(id); if(!s) return;
    const r = routeById.get(s.routeId);
    $("#sheet").dataset.secId = s.id;
    const fw = $("#sheetFavWrap"); if(fw) fw.innerHTML = favHeadHTML(s.id);
    $("#sheetTitle").textContent = (r?r.name:"") + " · " + s.name;
    let h = '<div class="hero"><div class="sec-top" style="align-items:flex-start"><h2 style="flex:1;min-width:0">'+esc(s.name)+'</h2>'
      + '<div class="badges">'+typeBadges(s)+statusBadge(s.status)+'</div></div>'
      + '<div class="meta">'+typeTag(s.type, s.routeNo, 16)
      + '<span class="pill">'+(r?esc(r.name):esc(s.routeName))+(s.type==='고속도로'&&r&&r.no&&r.no!=='예정'?' <b>'+esc(r.no)+'호선</b>':'')+'</span>'
      + '<span class="pill">연장 <b>'+(s.km?esc(s.km)+'km':NA)+'</b></span>'
      + (s.type==='고속도로'
          ? (s.funding==='민자'
              ? '<span class="pill" style="background:#fce7f3;color:#9d174d">민자'+(s.operator?' · 사업시행자 <b>'+esc(s.operator)+'</b>':'')+'</span>'
              : '<span class="pill" style="background:#eef2ff;color:#3730a3">재정 구간</span><span class="pill">발주청 <b>'+esc(s.client)+'</b></span>')
          : '<span class="pill">발주청 <b>'+esc(s.client)+'</b></span>')
      + (s.region?'<span class="pill">지역 <b>'+esc(regionText(s)||s.region)+'</b>'+(s.regionDerived?' <span style="color:#9ca3af;font-weight:700">('+esc(s.regionBasis||"사업명")+' 기준)</span>':'')+'</span>':'')
      + costPills(s)
      + (factPeriod(s)?'<span class="pill">공사기간 <b>'+esc(factPeriod(s))+'</b></span>'
          :(s.type==='국도'?'<span class="pill" style="color:#9ca3af">공사기간 <b>'+NA+'</b></span>':''))
      + '</div>'
      + (s.loc?'<div class="tl-sub" style="margin-top:9px">위치 · '+esc(s.loc)+'</div>':'')
      + (s.pd&&s.pd.outline?'<div class="tl-sub" style="margin-top:4px">사업개요 · '+esc(s.pd.outline)+'</div>':'')
      + (s.type==='고속도로'&&s.fundingNote?'<div class="tl-sub" style="margin-top:4px">민자 운영 · '+esc(s.fundingNote)+'</div>':'')
      + (s.note?'<div class="note">'+esc(s.note)+'</div>':'')
      + '</div>';

    h += '<div class="rep-bar"><button type="button" class="rep-btn" data-print="'+esc(s.id)+'">🖨 보고서 출력 (A4)</button><span>브라우저 인쇄 창에서 ‘PDF로 저장’을 선택하면 A4 세로형 보고서가 됩니다.</span></div>';
    h += orderCard(s);
    h += costBox(s);
    h += specBox(s);
    h += stageContractsBox(s);
    h += evidenceBox(s);
    h += costStructureBox(s);
    h += changeHistoryBox(s);
    h += locCard(s);

    h += '<div class="tl">';
    h += stageBox(1,"타당성조사", !!s.feasibility, s.feasibility
      ? ('<div class="tl-sub">'+esc(s.feasibility.org)+'</div><div class="tl-sub">시행 · '+esc(s.feasibility.period||NA)+'</div>'+(s.feasibility.source?'<div class="tl-sub" style="font-size:11px;color:#9ca3af">출처 · '+esc(s.feasibility.source.label)+'</div>':''))
      : '<div class="tl-sub na">수행기관·기간 '+NA+'</div>');
    h += stageBox(2,"기본설계", !!s.basicDesign, designBody(s.basicDesign));
    h += stageBox(3,"실시설계", !!s.detailDesign, designBody(s.detailDesign));
    h += stageBox(4,"시공", !!(s.construction && (s.construction.units || (s.construction.orgs&&s.construction.orgs.length) || s.construction.start || s.construction.end)), constructionBody(s));
    h += '</div>';
    if(s.budget || s.spec || (s.excon && s.excon.length)) h += exSourceBox(s);

    if(s.sources && s.sources.length){
      h += '<div class="srcs"><div class="sec-title">출처</div>';
      s.sources.forEach(x => {
        const _u = safeUrl(x.url);
        h += _u
          ? '<a class="src" href="'+esc(_u)+'" target="_blank" rel="noopener"><span class="ico">📄</span><span class="txt">'+esc(x.label)+(x.siteNos?'<div class="u">CALS 사업번호 '+esc(x.siteNos.join(", "))+'</div>':'')+'<div class="u">'+esc(x.url)+'</div></span></a>'
          : '<div class="src"><span class="ico">📄</span><span class="txt">'+esc(x.label)+'<div class="u">주소 확인 불가(https/http 아님) — 원문 주소: '+esc(x.url||"")+'</div></span></div>';
      });
      h += '</div>';
    }
    h += '<div class="foot">구간 ID · '+esc(s.id)+'<br>미확인 항목은 추측하지 않고 ‘'+NA+'’으로 표시했습니다.</div>';
    $("#sheetBody").innerHTML = h;
    $("#sheet").classList.add("open");
    $("#sheet").scrollTop = 0;
    document.body.style.overflow = "hidden";
    if(!(opts && opts.silent)) hPush({v:CUR_VIEW, sheet:s.id});
    setTimeout(function(){ initLocCard(s); }, 40);
  }
  $("#sheetBack").addEventListener("click", closeSheet);
  function closeSheet(opts){
    closeZoom();
    $("#sheet").classList.remove("open"); document.body.style.overflow = "";
    $("#sheet").dataset.secId = "";
    if(LOCMAP){ try{ LOCMAP.remove(); }catch(e){} LOCMAP = null; }
    if(!(opts && opts.silent) && history.state && history.state.sheet) history.back();
  }
  document.getElementById("zoomClose").addEventListener("click", closeZoom);
  document.getElementById("zoomBox").addEventListener("click", function(e){ if(e.target.id === "zoomBox") closeZoom(); });
  document.addEventListener("keydown", e => { if(e.key==="Escape") closeSheet(); });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-sec]");
    if(b) openDetail(b.getAttribute("data-sec"));
  });

  /* ---------- 화면 전환 · 홈 대시보드 (v1.9) ---------- */
  function resetAllFilters(){
    q.type = "전체"; q.route = null; q.keyword = ""; q.status = "전체"; q.sub = "전체"; q.limit = 60; q.all = true;
    const qs = $("#qSearch"); if(qs) qs.value = "";
    const hs = $("#homeSearch"); if(hs) hs.value = "";
    $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type === "전체"); });
    rf.type = "전체"; rf.status = "전체"; rf.region = "전체"; rf.sub = "전체";
    $$("#rSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type === "전체"); });
    $$("#rFilters button").forEach(function(x){ x.classList.toggle("on", x.dataset.st === "전체"); });
    renderQuery(); renderRoutes();
  }
  function setView(v){
    if(!document.getElementById("view-"+v)) v="home";
    $$("main.view").forEach(function(m){ m.classList.toggle("active", m.id==="view-"+v); });
    if(v==="home") renderHome();
    if(v==="all") renderAllMenu();
    if(v==="map") activateMap();
    if(v==="order") renderOrder();
    if(v==="companies") renderCompanies();
    if(v==="stats") renderStats();
    if(v==="similar") renderSimilar();
    if(v==="interest") renderInterest();
    if(v==="quality") renderQuality();
    if(v==="library") renderLibrary();
    CUR_VIEW = v;
    const tabKey = (v==="query")?"query":(v==="map")?"map":(v==="interest")?"interest":(v==="home")?"home":(v==="similar")?"":"all";
    $$("#tabbar button").forEach(function(b){
      const k = b.getAttribute("data-go") || b.getAttribute("data-svc");
      b.classList.toggle("on", k===tabKey);
    });
    $$("#sidebar [data-go],#sidebar [data-svc]").forEach(function(b){
      const k = b.getAttribute("data-go") || b.getAttribute("data-svc");
      b.classList.toggle("on", k===v);
    });
    window.scrollTo(0,0);
  }
  function runService(k){
    if(k==="similar"){ navGo("similar"); return; }
    if(k==="interest"){ navGo("interest"); return; }
    navGo(k);
  }
  document.addEventListener("click", function(e){
    const s = e.target.closest("[data-svc]");
    if(s){ runService(s.getAttribute("data-svc")); return; }
    const g = e.target.closest("[data-go]");
    if(g){
      if(g.hasAttribute("data-reset")) resetAllFilters();
      navGo(g.getAttribute("data-go")); return;
    }
  });
  function svcCardHTML(x){
    return '<button class="svc" data-svc="'+x.k+'">'
      + (x.soon ? '<span class="soon">개발 예정</span>' : '')
      + '<span class="si">'+(ICON[x.i]||ICON.search)+'</span>'
      + '<span class="sn">'+esc(x.n)+'</span><span class="sd">'+esc(x.d)+'</span></button>';
  }
  let HOME_READY = false;
  function renderHome(){
    $("#homeDate").textContent = ST.baseDate.replace(/-/g,".")+" 기준";
    const _sbDate = $("#sbDate"); if(_sbDate) _sbDate.textContent = ST.baseDate.replace(/-/g,".");
    const _sbCounts = $("#sbCounts"); if(_sbCounts) _sbCounts.textContent = ST.total+"개 구간 · "+ST.routes+"개 노선";
    const _hf = $("#homeFootDate"); if(_hf) _hf.textContent = ST.baseDate.replace(/-/g,".");
    $("#hcTotal").textContent = ST.total.toLocaleString();
    $("#hcRoutes").textContent = ST.routes.toLocaleString();
    $("#hcEx").textContent = ST.byType["고속도로"].toLocaleString();
    $("#hcNd").textContent = ST.byType["국도"].toLocaleString();
    $("#hcWide").textContent = ST.byType["광역도로"].toLocaleString();
    $("#homeBars").innerHTML = STATUS_ORDER.map(function(k){
      const v = ST.byStatus[k]||0;
      const pct = Math.max(2, Math.round(v/(ST.total||1)*1000)/10);
      return '<button class="sbar" data-hst="'+k+'"><span class="lb">'+k+'</span>'
        + '<span class="tr"><span class="fl" style="width:'+pct+'%;background:'+STATUS_COLOR[k]+'"></span></span>'
        + '<span class="vv">'+v.toLocaleString()+'건</span></button>';
    }).join("");
    $("#svcGrid").innerHTML = SERVICES.map(svcCardHTML).join("");
    const orders = SEC.filter(function(s){ return s.status==="발주예정"; })
      .sort(function(a,b){ return (b.estCostEok||0)-(a.estCostEok||0); });
    $("#homeOrders").innerHTML = orders.length
      ? orders.slice(0,3).map(function(s){
          return '<button class="order-item" data-sec="'+s.id+'">'
            + '<div class="ow">'+esc(orderWhenText(s.orderWhen))+'</div>'
            + '<div class="on">'+esc(s.name)+'</div>'
            + '<div class="oc">'+esc(s.client||s.agency||"발주기관 미확인")+'</div></button>';
        }).join("")
      : '<div class="order-empty">공개자료에서 확인된 발주예정 사업이 없습니다.</div>';
    if(!HOME_READY){
      HOME_READY = true;
      $("#view-home").addEventListener("click", function(e){
        const t = e.target.closest("[data-ftype]");
        if(t){
          q.type = t.getAttribute("data-ftype"); q.status="전체"; q.sub="전체"; q.route=null; q.keyword=""; q.limit=60; q.all=false;
          $("#qSearch").value="";
          $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type===q.type); });
          renderQuery(); setView("query"); return;
        }
        const st = e.target.closest("[data-hst]");
        if(st){
          q.type="전체"; q.status = st.getAttribute("data-hst"); q.sub="전체"; q.route=null; q.keyword=""; q.limit=60; q.all=false;
          $("#qSearch").value="";
          $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type==="전체"); });
          renderQuery(); setView("query"); return;
        }
      });
    }
  }
  function renderAllMenu(){
    const groups = [
      {t:"조회", ks:["query","routes","map","order"]},
      {t:"분석·비교", ks:["companies","stats","similar"]},
      {t:"관리", ks:["interest","quality","library"]},
      {t:"데이터·설정", ks:["settings"]}
    ];
    $("#allMenu").innerHTML = groups.map(function(g){
      return '<div class="sec-title">'+g.t+'</div><div class="menu-grid">'
        + g.ks.map(function(k){
            const x = SERVICES.filter(function(y){ return y.k===k; })[0];
            if(!x) return "";
            return '<button class="menu-row" data-svc="'+x.k+'">'
              + '<span class="mi">'+(ICON[x.i]||ICON.search)+'</span>'
              + '<span class="mt"><b>'+esc(x.n)+'</b><span>'+esc(x.d)+'</span></span>'
              + (x.soon?'<span class="soon">개발 예정</span>':'')+'</button>';
          }).join("")
        + '</div>';
    }).join("") + '<div class="home-foot">RoadInsight v2.2 · 전체 '+ST.total+'개 구간 · '+ST.routes+'개 노선</div>';
  }
  $("#devClose").addEventListener("click", closeDev);
  $("#devModal").addEventListener("click", function(e){ if(e.target.id==="devModal") closeDev(); });

  /* ---------- 조회 탭 ---------- */
  const q = { type:"전체", route:null, keyword:"", status:"전체", sub:"전체", limit:60, all:false };
  let SEC_CO = null;
  function secCompanyText(){
    if(!SEC_CO){
      SEC_CO = new Map();
      INDEX.forEach(function(x){ SEC_CO.set(x.sec, (SEC_CO.get(x.sec)||"")+" "+x.name); });
    }
    return SEC_CO;
  }
  function secHay(s){
    const parts = [s.name, s.fullName, s.routeName, s.routeNo, s.client, s.cheong, s.cheongFull,
                   s.agency, s.agencyShort, s.operator, s.loc, s.region, s.note, s.funding];
    if(s.regions && s.regions.search) parts.push(s.regions.search.join(" "));
    if(s.pd) parts.push(s.pd.siteAddr, s.pd.location, s.pd.workName, s.pd.outline);
    const co = secCompanyText().get(s.id);
    if(co) parts.push(co);
    return parts.filter(Boolean).join(" ").toLowerCase();
  }
  function qBase(){
    let list = SEC.filter(s => q.type==="전체" || s.type===q.type);
    if(q.keyword){
      const k = q.keyword.toLowerCase();
      list = list.filter(s => secHay(s).includes(k));
    }
    return list;
  }
  function qSubMatch(s){
    if(q.sub==="전체") return true;
    if(s.type==="국도") return s.cheong===q.sub;
    if(s.type==="광역도로") return s.agencyShort===q.sub;
    if(s.type==="고속도로") return s.funding===q.sub;
    return false;
  }
  function subChipsHTML(items, cur, attr){
    return items.map(function(it){
      const v = it[0], n = it[1];
      const on = cur===v ? "on sub-"+v : "";
      return '<button '+attr+'="'+esc(v)+'" class="'+on+'">'+esc(v)+
        ' <span style="opacity:.65;font-weight:700">'+n+'</span></button>';
    }).join("");
  }
  function subItemsFor(base, stOk, type){
    if(type==="국도"){
      return [["전체", base.filter(stOk).length]].concat(CHEONGS.map(function(c){
        return [c, base.filter(function(s){ return stOk(s) && s.cheong===c; }).length];
      }));
    }
    if(type==="광역도로"){
      return [["전체", base.filter(stOk).length]].concat(AGENCYS.map(function(a){
        return [a, base.filter(function(s){ return stOk(s) && s.agencyShort===a; }).length];
      }).filter(function(x){ return x[1] > 0; }));
    }
    return [["전체", base.filter(stOk).length],
            ["재정", base.filter(function(s){ return stOk(s) && s.funding==="재정"; }).length],
            ["민자", base.filter(function(s){ return stOk(s) && s.funding==="민자"; }).length]];
  }
  function renderQuery(){
    const base = qBase();
    const byStatus = {
      "전체": base.filter(qSubMatch).length
    };
    ["준공","시공중","설계중","발주예정","검토중"].forEach(function(k){
      byStatus[k] = base.filter(function(s){ return qSubMatch(s) && s.status===k; }).length;
    });
    $("#qStatus").innerHTML = STATUSES.map(function(k){
      return '<button data-st="'+k+'" class="'+(q.status===k?"on":"")+'">'+k+
        ' <span style="opacity:.6;font-weight:700">'+byStatus[k]+'</span></button>';
    }).join("");

    const wrap = $("#qSubWrap");
    if(q.type!=="전체"){
      wrap.style.display = "block";
      $("#qSubLbl").textContent = q.type==="국도" ? "지방국토관리청별" : q.type==="광역도로" ? "발주기관별" : "재정 / 민자";
      const st = function(s){ return q.status==="전체" || s.status===q.status; };
      const items = subItemsFor(base, st, q.type);
      if(!items.some(function(it){ return it[0]===q.sub; })) q.sub = "전체";
      $("#qSub").innerHTML = subChipsHTML(items, q.sub, "data-sub");
    } else {
      wrap.style.display = "none";
      q.sub = "전체";
    }

    const routes = RTS.filter(function(r){ return q.type==="전체" || r.type===q.type; })
      .map(function(r){
        return {r:r, n: base.filter(function(s){
          return s.routeId===r.id && (q.status==="전체" || s.status===q.status) && qSubMatch(s);
        }).length};
      }).filter(function(x){ return x.n > 0; });
    if(q.route && !routes.some(function(x){ return x.r.id===q.route; })) q.route = null;
    $("#qChips").innerHTML = routes.map(function(x){
      const r = x.r, cls = r.type==="고속도로" ? "ex" : r.type==="광역도로" ? "wide" : "nd";
      return '<button class="chip '+cls+(q.route===r.id?' on':'')+'" data-route="'+r.id+'" title="'+esc(r.name)+'">'
        + roadMark(r.type, r.no, r.type==="고속도로" ? 21 : 19)
        + esc(r.shortLabel||r.name)
        + '<span class="num">'+x.n+'</span></button>';
    }).join("") || '<div class="empty" style="padding:8px 10px;font-size:12px">조건에 맞는 노선이 없습니다.</div>';

    const filtered = base.filter(function(s){
      return (q.status==="전체" || s.status===q.status) && qSubMatch(s);
    });
    let h = "";
    if(q.route){
      const r = routeById.get(q.route);
      const ss = filtered.filter(function(s){ return s.routeId===q.route; });
      h = '<div class="sec-title">'+esc(r.name)+' · '+ss.length+'개 구간</div>'
        + (ss.length ? ss.map(secCard).join("") : '<div class="empty">조건에 맞는 구간이 없습니다.</div>');
    } else if(q.all){
      const hits = filtered.slice(0, q.limit);
      h = '<div class="sec-title">전체 사업 ' + filtered.length + '건</div>'
        + '<div class="cnt-note">검색어·사업 상태·청별·노선 필터를 모두 초기화한 전체 목록입니다.</div>'
        + (hits.length ? hits.map(secCard).join("") : '<div class="empty"><div class="big">📋</div>수록된 사업이 없습니다.</div>')
        + (filtered.length > hits.length ? '<button class="more-btn" data-qmore="1">더 보기 · '+hits.length+' / '+filtered.length+'건</button>' : '');
    } else if(q.keyword || q.status!=="전체" || q.sub!=="전체"){
      const tags = [];
      if(q.keyword) tags.push("'"+q.keyword+"'");
      if(q.status!=="전체") tags.push(q.status);
      if(q.sub!=="전체") tags.push(q.sub);
      const hits = filtered.slice(0, q.limit);
      h = '<div class="sec-title">'+(q.keyword?"검색":"필터")+' 결과 · '+(tags.length?esc(tags.join(" · "))+" · ":"")+filtered.length+'건'
        + '</div>'
        + (hits.length ? hits.map(secCard).join("") : '<div class="empty"><div class="big">📋</div>조건에 맞는 구간이 없습니다.</div>')
        + (filtered.length > hits.length
            ? '<button class="more-btn" data-qmore="1">더 보기 · '+hits.length+' / '+filtered.length+'건</button>'
            : (filtered.length > 60 ? '<div class="cnt-note" style="text-align:center;margin-top:8px">전체 '+filtered.length+'건을 모두 표시했습니다.</div>' : ''));
    } else {
      const scope = SEC.filter(function(s){ return q.type==="전체" || s.type===q.type; });
      const order = scope.filter(function(s){ return s.status==="발주예정"; })
        .sort(function(a,b){ return (b.estCostEok||0)-(a.estCostEok||0); });
      const plan = scope.filter(function(s){ return s.status==="설계중"; });
      plan.sort(function(a,b){ return (a.type==="고속도로"?0:1) - (b.type==="고속도로"?0:1); });
      const live = scope.filter(function(s){ return s.type==="고속도로" && s.status==="시공중"; }).slice(0,4);
      h = '<div class="empty" style="padding:14px 10px 2px"><div class="big">🔍</div>노선을 선택하거나 위 필터로 구간을 걸러 보세요.'
        + '<div style="margin-top:8px;font-size:11.5px;color:#9ca3af">수록 '+ST.total+'개 구간 · 고속도로 '+ST.byType["고속도로"]+' · 일반국도 '+ST.byType["국도"]+' · 광역·간선 '+ST.byType["광역도로"]+'</div></div>';
      h += '<div class="sec-title">🟪 발주·입찰 진행 사업 (발주예정 '+order.length+'건)'
        + (order.length>4?' · 금액순 4건':'')+'</div>'
        + order.slice(0,4).map(secCard).join("");
      h += '<div class="sec-title">🟦 설계·타당성 진행 사업 ('+plan.length+'건)'
        + (plan.length>5?' · 주요 5건':'')+'</div>' + plan.slice(0,5).map(secCard).join("");
      h += '<div class="sec-title">🟧 지금 공사 중인 고속도로</div>' + live.map(secCard).join("");
      h += '<div class="hint" style="margin-top:10px"><b>이렇게 찾으세요</b><br>'
        + '· <b>상태</b> 칩으로 준공·시공중·설계중·발주예정을 바로 걸러 볼 수 있습니다.<br>'
        + '· <b>국도</b>는 청별(서울·원주·대전·익산·부산), <b>고속도로</b>는 재정·민자로 나눠 볼 수 있습니다.<br>'
        + '· <b>광역도로</b>는 새만금청·행복청·LH·인천공항·한국공항·가덕도공단·새만금공사별로 걸러 볼 수 있습니다.<br>'
        + '· 구간을 누르면 <b>위치도</b>와 카카오·네이버지도 바로가기가 열립니다.</div>';
    }
    $("#qSections").innerHTML = h;
  }
  $$("#qSeg button").forEach(b => b.addEventListener("click", () => {
    $$("#qSeg button").forEach(x => x.classList.remove("on"));
    b.classList.add("on"); q.type = b.dataset.type; q.sub = "전체"; q.route = null; q.limit = 60; q.all = false; renderQuery();
  }));
  $("#qStatus").addEventListener("click", e => {
    const b = e.target.closest("[data-st]"); if(!b) return;
    q.status = b.getAttribute("data-st"); q.limit = 60; q.all = false; renderQuery();
  });
  $("#qSub").addEventListener("click", e => {
    const b = e.target.closest("[data-sub]"); if(!b) return;
    q.sub = b.getAttribute("data-sub"); q.route = null; q.limit = 60; q.all = false; renderQuery();
  });
  $("#qSearch").addEventListener("input", e => { q.keyword = e.target.value.trim(); q.limit = 60; q.all = false; renderQuery(); });
  $("#qSections").addEventListener("click", e => {
    const b = e.target.closest("[data-qmore]"); if(!b) return;
    q.limit += 60; renderQuery();
  });
  $("#qChips").addEventListener("click", e => {
    const b = e.target.closest("[data-route]"); if(!b) return;
    const id = b.getAttribute("data-route");
    q.route = (q.route===id) ? null : id;
    q.limit = 60; q.all = false; renderQuery();
    if(q.route) window.scrollTo({top: 0, behavior:"smooth"});
  });

  /* ---------- 노선 탭 ---------- */
  const rf = { type:"전체", status:"전체", region:"전체", sub:"전체" };
  function rSubMatch(s){
    if(rf.sub==="전체") return true;
    if(s.type==="국도") return s.cheong===rf.sub;
    if(s.type==="고속도로") return s.funding===rf.sub;
    if(s.type==="광역도로") return s.agencyShort===rf.sub;
    return false;
  }
  function regionMatch(s, r){
    if(r==="전체") return true;
    if(s.region===r) return true;
    const R = s.regions;
    return !!(R && R.search && R.search.indexOf(r)>=0);
  }
  function regions(){
    const sido = new Map();
    SEC.forEach(function(s){
      const R = s.regions || {sido:[], sigungu:[]};
      (R.sido||[]).forEach(function(d){
        if(!sido.has(d)) sido.set(d, new Set());
      });
      (R.sigungu||[]).forEach(function(g){
        const d = g.sido || "기타";
        if(!sido.has(d)) sido.set(d, new Set());
        sido.get(d).add(g.name);
      });
    });
    return Array.from(sido.entries())
      .sort(function(a,b){ return a[0].localeCompare(b[0], "ko"); })
      .map(function(e){ return {sido:e[0], items:Array.from(e[1]).sort(function(a,b){ return a.localeCompare(b, "ko"); })}; });
  }
  function renderRoutes(){
    $$("#rSeg button").forEach(b => b.classList.toggle("on", b.dataset.type===rf.type));
    $$("#rFilters button").forEach(b => b.classList.toggle("on", b.dataset.st===rf.status));
    const base = SEC.filter(function(s){ return rf.type==="전체" || s.type===rf.type; });
    const wrap = $("#rSubWrap");
    if(rf.type!=="전체"){
      wrap.style.display = "block";
      $("#rSubLbl").textContent = rf.type==="국도" ? "지방국토관리청별" : rf.type==="광역도로" ? "발주기관별" : "재정 / 민자";
      const st = function(s){ return rf.status==="전체" || s.status===rf.status; };
      const items = subItemsFor(base, st, rf.type);
      if(!items.some(function(it){ return it[0]===rf.sub; })) rf.sub = "전체";
      $("#rSub").innerHTML = subChipsHTML(items, rf.sub, "data-sub");
    } else {
      wrap.style.display = "none"; rf.sub = "전체";
    }
    const opts = ['<option value="전체">지역 전체 (시도·시군구)</option>'].concat(regions().map(function(g){
      return '<optgroup label="'+esc(g.sido)+'">'
        + '<option value="'+esc(g.sido)+'"'+(rf.region===g.sido?" selected":"")+'>'+esc(g.sido)+' 전체</option>'
        + g.items.map(function(x){
            return '<option value="'+esc(x)+'"'+(rf.region===x?" selected":"")+'>'+esc(x)+'</option>';
          }).join("")
        + '</optgroup>';
    })).join("");
    $("#rRegion").innerHTML = opts;
    let h = "";
    RTS.filter(function(r){ return rf.type==="전체" || r.type===rf.type; }).forEach(function(r){
      const ss = SEC.filter(function(s){
        return s.routeId===r.id && (rf.status==="전체" || s.status===rf.status)
          && regionMatch(s, rf.region) && rSubMatch(s);
      });
      if(!ss.length) return;
      const che = [];
      if(r.type==="국도"){
        const set = new Set(ss.map(function(s){ return s.cheong; }));
        set.forEach(function(c){ che.push(cheongBadge(c)); });
      } else if(r.type==="광역도로"){
        const set = new Set(ss.map(function(s){ return s.agencyShort; }));
        set.forEach(function(a){ che.push(agencyBadge(a)); });
      } else {
        const set = new Set(ss.map(function(s){ return s.funding; }));
        ["민자","재정"].forEach(function(f){
          if(set.has(f)) che.push(f==="민자" ? '<span class="fb priv">민자</span>' : '<span class="fb pub">재정</span>');
        });
      }
      h += '<div class="acc" data-acc="'+r.id+'"><button class="acc-head">'
        + roadMark(r.type, r.no, r.type==="고속도로" ? 26 : 22)
        + '<span class="nm">'+esc(r.name)+'</span>'+che.join("")+'<span class="cnt">'+ss.length+'</span><span style="color:#9ca3af">▾</span></button>'
        + '<div class="acc-body">'+routeExtra(r)+ss.map(secCard).join("")+'</div></div>';
    });
    $("#rList").innerHTML = h || '<div class="empty"><div class="big">'+roadMark("고속도로","",54)+'</div>조건에 맞는 노선이 없습니다.</div>';
  }
  $$("#rSeg button").forEach(b => b.addEventListener("click", function(){
    rf.type = b.dataset.type; rf.sub = "전체"; renderRoutes();
  }));
  $$("#rFilters button").forEach(b => b.addEventListener("click", () => {
    rf.status = b.dataset.st; renderRoutes();
  }));
  $("#rSub").addEventListener("click", function(e){
    const b = e.target.closest("[data-sub]"); if(!b) return;
    rf.sub = b.getAttribute("data-sub"); renderRoutes();
  });
  $("#rRegion").addEventListener("change", e => { rf.region = e.target.value; renderRoutes(); });
  $("#rList").addEventListener("click", e => {
    const head = e.target.closest(".acc-head");
    if(head){ head.parentElement.classList.toggle("open"); }
  });

  /* ================= v1.9 · 공통 집계 ================= */
  const INDEX = [];
  function buildIndex(){
    SEC.forEach(s => {
      const push = (list, role, unit, level) => (list||[]).forEach(o => {
        if(!o || !o.name) return;
        INDEX.push({sec:s.id, role:role, name:o.name, share:o.share||"", unit:unit||"", level:level, cid:o.cid||null, main:!!o.main});
      });
      if(s.construction){
        push(s.construction.orgs, "시공사", "", "사업");
        if(s.construction.units) s.construction.units.forEach(u => push(u.orgs, "시공사", u.unit, "공구"));
        push(s.construction.supervision, "감리", "", "사업");
      }
      push(s.basicDesign && s.basicDesign.orgs, "기본설계", "", "사업");
      push(s.detailDesign && s.detailDesign.orgs, "실시설계", "", "사업");
    });
  }
  buildIndex();
  /* 상호 표준화: (주)·주식회사·㈜·(유)·공백 표기만 제거. 상호가 다르면 합치지 않는다. */
  function normCompanyName(name){
    let n = String(name||"").replace(/\s+/g,"");
    n = n.replace(/^(주식회사|\(주\)|㈜|\(유\)|유한회사)/,"");
    n = n.replace(/(주식회사|\(주\)|㈜|\(유\)|유한회사)$/,"");
    return n.toLowerCase();
  }
  function typeLabel(t){ return t==="국도" ? "일반국도" : t==="광역도로" ? "광역·간선" : t; }
  function yearOfText(t){
    const m = String(t||"").match(/(19|20)\d{2}/);
    return m ? +m[0] : null;
  }
  function projYear(s){
    if(s.construction && s.construction.start) return +String(s.construction.start).slice(0,4);
    const p = (s.detailDesign && s.detailDesign.period) || (s.basicDesign && s.basicDesign.period) || (s.feasibility && s.feasibility.period);
    if(p){ const y = yearOfText(p); if(y) return y; }
    const oy = yearOfText(s.orderWhen);
    return oy || null;
  }
  function regionText(s){
    if(!s) return "";
    const names = ((s.regions && s.regions.sigungu) || []).map(g => g.name);
    if(names.length) return s.region ? (s.region + " " + names.slice(0,3).join("·")) : names.slice(0,3).join("·");
    return s.region || "";
  }
  function partLabel(list, o, role){
    if(o.main) return "대표사";
    const raw = String(o.share||"").trim();
    if(!raw) return "미확인";
    const sh = parseFloat(raw.replace(/[^0-9.]/g,""));
    if(!isNaN(sh) && sh < 100) return "공동도급";
    if(!isNaN(sh) && sh === 100) return "단독";
    return "미확인";
  }

  const CO = (function(){
    const map = new Map();
    function ensure(cid, name){
      if(!map.has(cid)) map.set(cid, {cid:cid, name:name, variants:[], sectors:[], consortium:false, records:[], secs:new Set()});
      return map.get(cid);
    }
    if(DATA.companies && DATA.companies.length){
      DATA.companies.forEach(function(c){
        const e = ensure(c.cid, c.name);
        e.variants = (c.variants || [c.name]).slice();
        e.sectors = (c.sectors || []).slice();
        e.consortium = !!c.consortium;
      });
    }
    SEC.forEach(function(s){
      const push = function(list, role, sector, design, unit, level){
        if(!list || !list.length) return;
        list.forEach(function(o){
          if(!o || !o.name) return;
          let cid = o.cid;
          if(!cid) cid = "co-x-" + normCompanyName(o.name);
          const c = ensure(cid, o.name);
          if(c.variants.indexOf(o.name) < 0) c.variants.push(o.name);
          if(c.sectors.indexOf(sector) < 0) c.sectors.push(sector);
          const key = [s.id, role, design||"", unit||"", level||"", cid].join("|");
          if(c.records.some(function(r){ return r.key === key; })) return;
          c.records.push({key:key, cid:cid, secId:s.id, role:role, sector:sector, design:design,
                          unit:unit||"", level:level, share:o.share||"", main:!!o.main, part:partLabel(list, o, role)});
          c.secs.add(s.id);
        });
      };
      const co = s.construction || {};
      push(co.orgs, "시공", "시공사", null, "", "사업");
      (co.units||[]).forEach(function(u){ push(u.orgs, "시공", "시공사", null, u.unit, "공구"); });
      push(co.supervision, "감리", "감리·CM", null, "", "사업");
      push(s.basicDesign && s.basicDesign.orgs, "기본설계", "설계사", "기본설계", "", "사업");
      push(s.detailDesign && s.detailDesign.orgs, "실시설계", "설계사", "실시설계", "", "사업");
    });
    return map;
  })();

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

  /* ================= v1.9 · 전국 도로사업 지도 ================= */
  const MAP_STATUS = {"준공":"#16a34a","시공중":"#ea580c","설계중":"#2563eb","발주예정":"#7c3aed","검토중":"#64748b"};
  const MAP = {type:"고속도로", route:"전체", sub:"전체", scale:"전체", region:"전체", status:"전체", sel:null,
               limit:60, noCoord:false, map:null, group:null, tiles:null, tileErr:0, layers:new Map()};
  function secHasCoord(s){ const c = coordOf(s); return !!(c.start || c.end); }
  function secShapeKind(s){
    const c = coordOf(s);
    if(!c.start && !c.end) return "none";
    if(c.mode === "cals+위치도") return "confirmed";
    if(s.pathKind === "road" && s.path && s.path.length > 1) return "road";
    if(c.start && c.end) return "straight";
    return "pin";
  }
  function secExpand(s){ return /확장/.test(s.name||"") || (s.budget && s.budget.kind === "확장중"); }
  function mapBase(){ return SEC.filter(function(s){ return s.type === MAP.type; }); }
  function mapFiltered(){
    let list = mapBase();
    if(MAP.status !== "전체") list = list.filter(function(s){ return s.status === MAP.status; });
    if(MAP.route && MAP.route !== "전체") list = list.filter(function(s){ return s.routeId === MAP.route; });
    if(MAP.sub !== "전체"){
      if(MAP.type === "국도") list = list.filter(function(s){ return s.cheong === MAP.sub; });
      else if(MAP.type === "광역도로") list = list.filter(function(s){ return s.agencyShort === MAP.sub; });
      else list = list.filter(function(s){ return s.funding === MAP.sub; });
    }
    if(MAP.type === "고속도로" && MAP.scale === "확장") list = list.filter(secExpand);
    if(MAP.type === "광역도로" && MAP.region !== "전체"){
      list = list.filter(function(s){
        if(s.region === MAP.region) return true;
        return !!((s.regions && s.regions.search || []).indexOf(MAP.region) >= 0);
      });
    }
    return list;
  }
  function mapLegendHTML(){
    const st = ["준공","시공중","설계중","발주예정","검토중"].map(function(k){
      return '<span><i class="dot" style="background:'+MAP_STATUS[k]+'"></i>'+k+'</span>';
    }).join("");
    return '<div class="lg-row">'+st+'</div>'
      + '<div class="lg-row"><span><i class="ln"></i>위치도로 확인된 선형</span>'
      + '<span><i class="ln dash"></i>도로망 기반 개략 선형</span>'
      + '<span><i class="ln dot"></i>직선 연결</span>'
      + '<span><i class="pin"></i>위치 마커(한 점만 확인)</span></div>';
  }
  function renderMapControls(){
    $$("#mapTabs button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-mtype") === MAP.type); });
    const routes = RTS.filter(function(r){ return r.type === MAP.type; });
    const base = mapBase();
    const cnt = new Map();
    base.forEach(function(s){ cnt.set(s.routeId, (cnt.get(s.routeId)||0)+1); });
    const rlabel = function(r){
      const no = (r.no && r.no !== "예정") ? r.no + "호선 " : "";
      return no + r.name + " (" + (cnt.get(r.id)||0) + ")";
    };
    $("#mapRoute").innerHTML = '<option value="전체">노선 전체 ('+routes.length+')</option>'
      + routes.map(function(r){
          return '<option value="'+esc(r.id)+'">'+esc(rlabel(r))+'</option>';
        }).join("");
    if(!routes.some(function(r){ return r.id === MAP.route; })) MAP.route = "전체";
    $("#mapRoute").value = MAP.route;

    let subItems = [];
    if(MAP.type === "국도"){
      $("#mapSubLbl").textContent = "지방국토관리청";
      subItems = [["전체","전체"]].concat(CHEONGS.map(function(c){
        return [c, c.replace("청","")+"청 " + base.filter(function(s){ return s.cheong === c; }).length];
      }));
    } else if(MAP.type === "광역도로"){
      $("#mapSubLbl").textContent = "발주기관";
      const ags = AGENCYS.filter(function(a){ return base.some(function(s){ return s.agencyShort === a; }); });
      subItems = [["전체","전체"]].concat(ags.map(function(a){ return [a, a]; }));
    } else {
      $("#mapSubLbl").textContent = "구분";
      subItems = [["전체","전체"],["재정","재정"],["민자","민자"],["@@확장","확장"]];
    }
    $("#mapSub").innerHTML = subItems.map(function(x){
      const v = x[0] === "@@확장" ? "확장" : x[0];
      const on = (x[0] === "@@확장") ? (MAP.scale === "확장") : (MAP.sub === v && MAP.scale !== "확장");
      const label = x[0] === "@@확장" ? "확장" : x[1];
      return '<button data-msub="'+esc(v)+'" class="'+(on?"on":"")+'">'+esc(label)+'</button>';
    }).join("");

    const regionRow = $("#mapRegionRow");
    if(MAP.type === "광역도로"){
      regionRow.hidden = false;
      const regs = new Map();
      base.forEach(function(s){ (s.regions && s.regions.sido || []).forEach(function(d){ regs.set(d, (regs.get(d)||0)+1); }); });
      $("#mapRegion").innerHTML = '<option value="전체">지역 전체</option>'
        + Array.from(regs.entries()).sort(function(a,b){ return a[0].localeCompare(b[0],"ko"); }).map(function(x){
            return '<option value="'+esc(x[0])+'">'+esc(x[0])+' ('+x[1]+')</option>';
          }).join("");
      if(!Array.from(regs.keys()).some(function(k){ return k === MAP.region; })) MAP.region = "전체";
      $("#mapRegion").value = MAP.region;
    } else {
      regionRow.hidden = true;
      MAP.region = "전체";
    }

    const stCnt = {};
    base.forEach(function(s){ stCnt[s.status] = (stCnt[s.status]||0)+1; });
    $("#mapStatus").innerHTML = ["전체"].concat(STATUS_ORDER.slice().reverse()).map(function(k){
      const n = k === "전체" ? base.length : (stCnt[k]||0);
      return '<button data-mst="'+esc(k)+'" class="'+(MAP.status===k?"on":"")+'">'+esc(k)+' <span style="opacity:.6">'+n+'</span></button>';
    }).join("");
    $("#mapLegend").innerHTML = mapLegendHTML();
  }
  function mapItemHTML(s, noCoord){
    const color = MAP_STATUS[s.status] || "#64748b";
    const sub = (s.type === "국도" ? (s.cheong||"") : s.type === "광역도로" ? (s.agencyShort||"") : (s.funding||""))
      + (s.routeName ? " · " + s.routeName.replace(/\(.*\)/,"") : "");
    return '<div class="mitem'+(MAP.sel===s.id?" on":"")+'" data-msec="'+esc(s.id)+'">'
      + '<span class="sw" style="background:'+color+'"></span>'
      + '<span class="tx"><b>'+esc(s.name)+'</b><span>'+esc(sub)+(noCoord?' · 좌표 없음':'')+'</span></span>'
      + '<span class="st" style="background:'+color+'1a;color:'+color+'">'+esc(s.status)+'</span>'
      + '<button class="go" type="button" data-mgo="'+esc(s.id)+'">상세</button></div>';
  }
  function renderMapList(){
    const all = mapFiltered();
    const rank = {시공중:0, 설계중:1, 발주예정:2, 검토중:3, 준공:4};
    all.sort(function(a,b){ return (rank[a.status]||9) - (rank[b.status]||9) || String(a.name).localeCompare(String(b.name),"ko"); });
    const onMap = all.filter(secHasCoord);
    const noMap = all.filter(function(s){ return !secHasCoord(s); });
    $("#mapCount").textContent = typeLabel(MAP.type) + " 사업 목록 " + all.length + "건";
    $("#mapSelInfo").textContent = "지도 표시 " + onMap.length + "건 · 좌표 없음 " + noMap.length + "건";
    const hits = onMap.slice(0, MAP.limit);
    $("#mapList").innerHTML = hits.length ? hits.map(function(s){ return mapItemHTML(s,false); }).join("")
      : '<div class="empty" style="padding:18px 10px;font-size:12px">조건에 맞는 좌표 보유 사업이 없습니다.</div>';
    $("#mapMore").hidden = onMap.length <= hits.length;
    if(!$("#mapMore").hidden) $("#mapMore").textContent = "더 보기 · " + hits.length + " / " + onMap.length + "건";
    $("#mapNoCoordCnt").textContent = noMap.length;
    $("#mapNoCoordList").innerHTML = noMap.length ? noMap.map(function(s){ return mapItemHTML(s,true); }).join("")
      : '<div class="empty" style="padding:14px 10px;font-size:12px">좌표가 없는 사업이 없습니다.</div>';
    $("#mapNoCoordBtn").classList.toggle("on", MAP.noCoord);
    $("#mapNoCoordList").hidden = !MAP.noCoord;
  }
  function mapMsg(text){
    const el = $("#mapMsg");
    if(!el) return;
    if(!text){ el.hidden = true; el.textContent = ""; return; }
    el.hidden = false; el.textContent = text;
  }
  function ensureMap(){
    if(MAP.map){ MAP.map.invalidateSize(); return true; }
    const el = document.getElementById("nationMap");
    if(!el) return false;
    if(typeof L === "undefined" || !L.map){
      mapMsg("지도 라이브러리를 불러오지 못했습니다(네트워크 확인). 아래 목록과 사업 상세의 위치도로 이용할 수 있습니다.");
      return false;
    }
    try{
      MAP.map = L.map(el, {zoomControl:false, attributionControl:true, scrollWheelZoom:false});
      MAP.map.setView([36.4,127.8], 7);
      MAP.tiles = roadTileLayer();
      MAP.tiles.on("tileerror", function(){
        MAP.tileErr++;
        if(MAP.tileErr >= 4) mapMsg("외부 지도 타일을 불러오지 못했습니다(오프라인·차단). 내장 좌표와 선형만 표시 중이며, 정확한 위치는 사업 상세의 위치도에서 확인하세요.");
      });
      MAP.tiles.addTo(MAP.map);
      MAP.map.on("click", function(){ /* 지도 빈 곳 클릭 시 선택만 해제 */ });
      return true;
    }catch(e){
      mapMsg("지도를 초기화하지 못했습니다. 아래 목록을 이용하세요.");
      return false;
    }
  }
  function drawMap(){
    if(!MAP.map) return;
    if(MAP.group){ MAP.map.removeLayer(MAP.group); }
    MAP.group = L.layerGroup().addTo(MAP.map);
    MAP.layers.clear();
    const bounds = [];
    mapFiltered().forEach(function(s){
      const kind = secShapeKind(s);
      if(kind === "none") return;
      const color = MAP_STATUS[s.status] || "#64748b";
      let layer = null;
      if(kind === "road" || kind === "straight" || kind === "confirmed"){
        const _c = coordOf(s);
        const pts = (s.path && s.path.length > 1 && kind !== "straight") ? s.path : [_c.start, _c.end];
        layer = L.polyline(pts, {color:color, weight:(kind==="confirmed"?4.5:3.2), opacity:.92,
          dashArray:(kind==="road"?"7,6":(kind==="straight"?"2,7":null)),
          lineCap:"round", lineJoin:"round"});
        pts.forEach(function(p){ bounds.push(p); });
      } else {
        const _c2 = coordOf(s);
        const p = _c2.start || _c2.end;
        layer = L.circleMarker(p, {radius:5, color:"#fff", weight:2, fillColor:color, fillOpacity:1});
        bounds.push(p);
      }
      layer.bindTooltip(esc(s.name), {sticky:true, direction:"top"});
      layer.on("click", function(e){
        if(e && e.originalEvent){ L.DomEvent.stopPropagation(e); }
        selectMapSec(s.id, {pan:false, open:true});
      });
      layer.addTo(MAP.group);
      MAP.layers.set(s.id, layer);
    });
    if(bounds.length){
      try{ MAP.map.fitBounds(L.latLngBounds(bounds), {padding:[22,22], maxZoom:9}); }catch(e){}
    } else {
      MAP.map.setView([36.4,127.8], 7);
    }
    setTimeout(function(){ if(MAP.map) MAP.map.invalidateSize(); }, 60);
  }
  function flyToSection(s){
    if(!MAP.map) return;
    const kind = secShapeKind(s);
    if(kind === "none") return;
    try{
      if(kind === "pin"){
        const _cp = coordOf(s);
        MAP.map.setView(_cp.start || _cp.end, 12);
      } else {
        const _c = coordOf(s);
        const pts = (s.path && s.path.length > 1 && kind !== "straight") ? s.path : [_c.start, _c.end];
        MAP.map.fitBounds(L.latLngBounds(pts), {padding:[40,40], maxZoom:12});
      }
    }catch(e){}
  }
  function selectMapSec(id, opts){
    opts = opts || {};
    const s = secById.get(id);
    if(!s) return;
    if(MAP.sel && MAP.layers.has(MAP.sel)){
      const prev = MAP.layers.get(MAP.sel);
      const ps = secById.get(MAP.sel);
      try{ if(prev.setStyle) prev.setStyle({weight: (ps && secShapeKind(ps)==="pin")?2:3.2, opacity:.92}); }catch(e){}
    }
    MAP.sel = id;
    const lyr = MAP.layers.get(id);
    if(lyr){
      try{ if(lyr.setStyle) lyr.setStyle({weight:6, opacity:1}); lyr.bringToFront(); }catch(e){}
    }
    $$("#mapList .mitem, #mapNoCoordList .mitem").forEach(function(x){
      x.classList.toggle("on", x.getAttribute("data-msec") === id);
    });
    const cur = document.querySelector('#mapList .mitem.on, #mapNoCoordList .mitem.on');
    if(cur && cur.scrollIntoView) cur.scrollIntoView({block:"nearest"});
    const info = $("#mapSelInfo");
    if(info) info.textContent = s.name + " · " + s.status + " · 상세는 목록의 [상세] 버튼";
    if(opts.pan !== false) flyToSection(s);
    if(opts.open) openDetail(id);
  }
  function activateMap(){
    const live = document.getElementById("mapLive");
    if(live) live.textContent = typeLabel(MAP.type) + " 전체 " + mapBase().length + "건";
    renderMapControls();
    renderMapList();
    const ok = ensureMap();
    if(ok){ drawMap(); setTimeout(function(){ if(MAP.map) MAP.map.invalidateSize(); }, 120); }
  }
  (function bindMap(){
    $("#mapTabs").addEventListener("click", function(e){
      const b = e.target.closest("[data-mtype]"); if(!b) return;
      MAP.type = b.getAttribute("data-mtype");
      MAP.route = "전체"; MAP.sub = "전체"; MAP.scale = "전체"; MAP.status = "전체"; MAP.region = "전체"; MAP.sel = null; MAP.limit = 60;
      activateMap();
    });
    $("#mapRoute").addEventListener("change", function(e){ MAP.route = e.target.value; MAP.sel = null; renderMapControls(); renderMapList(); drawMap(); });
    $("#mapSub").addEventListener("click", function(e){
      const b = e.target.closest("[data-msub]"); if(!b) return;
      const v = b.getAttribute("data-msub");
      if(v === "확장"){ MAP.scale = (MAP.scale === "확장") ? "전체" : "확장"; MAP.sub = "전체"; }
      else { MAP.sub = v; MAP.scale = "전체"; }
      MAP.sel = null; renderMapControls(); renderMapList(); drawMap();
    });
    $("#mapStatus").addEventListener("click", function(e){
      const b = e.target.closest("[data-mst]"); if(!b) return;
      MAP.status = b.getAttribute("data-mst"); MAP.sel = null; renderMapControls(); renderMapList(); drawMap();
    });
    $("#mapRegion").addEventListener("change", function(e){ MAP.region = e.target.value; MAP.sel = null; renderMapList(); drawMap(); });
    $("#mapHomeBtn").addEventListener("click", function(){
      MAP.route = "전체"; MAP.sub = "전체"; MAP.scale = "전체"; MAP.status = "전체"; MAP.region = "전체"; MAP.sel = null;
      renderMapControls(); renderMapList(); drawMap();
      if(MAP.map) MAP.map.setView([36.4,127.8], 7);
    });
    $("#mapZoomIn").addEventListener("click", function(){ if(MAP.map) MAP.map.zoomIn(); });
    $("#mapZoomOut").addEventListener("click", function(){ if(MAP.map) MAP.map.zoomOut(); });
    $("#mapNoCoordBtn").addEventListener("click", function(){ MAP.noCoord = !MAP.noCoord; renderMapList(); });
    $("#mapMore").addEventListener("click", function(){ MAP.limit += 60; renderMapList(); });
    $("#mapList").addEventListener("click", function(e){
      const go = e.target.closest("[data-mgo]");
      if(go){ openDetail(go.getAttribute("data-mgo")); return; }
      const it = e.target.closest("[data-msec]");
      if(it) selectMapSec(it.getAttribute("data-msec"), {pan:true});
    });
    $("#mapNoCoordList").addEventListener("click", function(e){
      const go = e.target.closest("[data-mgo]");
      if(go){ openDetail(go.getAttribute("data-mgo")); return; }
      const it = e.target.closest("[data-msec]");
      if(it){ const id = it.getAttribute("data-msec"); $$("#mapList .mitem, #mapNoCoordList .mitem").forEach(function(x){ x.classList.toggle("on", x.getAttribute("data-msec")===id); }); MAP.sel = id; }
    });
    window.addEventListener("resize", function(){
      if(!MAP.map) return;
      clearTimeout(MAP._rz);
      MAP._rz = setTimeout(function(){ try{ MAP.map.invalidateSize(); }catch(e){} }, 150);
    });
  })();

  /* ================= v1.9 · 발주 계획 ================= */
  const PLAN_ROWS = (DATA.tenderPlans || []).map(function(p){
    return {p:p, s:secById.get(p.secId) || null};
  }).filter(function(x){ return x.s; });
  const ORD = {year:"전체", month:"전체", agency:"전체", type:"전체", field:"전체", stage:"전체",
               amountKind:"전체", sort:"date", mode:"list", limit:60, calYear:null, mOpen:{}};
  function planDateInfo(p){
    if(p.dateKind === "month" && p.year) return {cls:"", text:p.year + "." + ("0"+p.month).slice(-2)};
    if(p.dateKind === "year") return {cls:"undecided", text:(p.year ? p.year + "년 (월 미정)" : "일정 미정")};
    return {cls:"none", text:"자료 없음"};
  }
  function planLabel(p){
    return (p.fieldLabel || p.field || "발주분야 미확인");
  }
  function planStageLabel(p){ return p.stage || "미확인"; }
  function ordOrdered(){
    let list = PLAN_ROWS.slice();
    if(ORD.year !== "전체"){
      list = list.filter(function(x){
        if(ORD.year === "미정") return x.p.year == null;
        return String(x.p.year) === ORD.year;
      });
    }
    if(ORD.month !== "전체"){
      list = list.filter(function(x){ return String(x.p.month) === ORD.month; });
    }
    if(ORD.agency !== "전체") list = list.filter(function(x){ return (x.p.agency || x.s.client || x.s.agency || "") === ORD.agency; });
    if(ORD.type !== "전체") list = list.filter(function(x){ return x.s.type === ORD.type; });
    if(ORD.field !== "전체") list = list.filter(function(x){ return x.p.field === ORD.field; });
    if(ORD.stage !== "전체") list = list.filter(function(x){ return planStageLabel(x.p) === ORD.stage; });
    if(ORD.amountKind !== "전체") list = list.filter(function(x){ return (x.p.amountKind || "자료 없음") === ORD.amountKind; });
    return list;
  }
  function ordSorted(list){
    const arr = list.slice();
    if(ORD.sort === "amount"){
      arr.sort(function(a,b){
        const ka = a.p.amountKind || "\uFFFF", kb = b.p.amountKind || "\uFFFF";
        if(ka !== kb) return ka < kb ? -1 : 1;
        return (b.p.amountEok||-1) - (a.p.amountEok||-1);
      });
    } else {
      arr.sort(function(a,b){
        const ka = a.p.year ? a.p.year*100 + (a.p.month||0) : 999999;
        const kb = b.p.year ? b.p.year*100 + (b.p.month||0) : 999999;
        return ka - kb;
      });
    }
    return arr;
  }
  function fillSelect(el, items, cur){
    el.innerHTML = items.map(function(x){
      return '<option value="'+esc(x[0])+'">'+esc(x[1])+'</option>';
    }).join("");
    el.value = items.some(function(x){ return x[0] === cur; }) ? cur : items[0][0];
    return el.value;
  }
  function renderOrderFilters(){
    const yCnt = new Map();
    PLAN_ROWS.forEach(function(x){ const k = x.p.year ? String(x.p.year) : "미정"; yCnt.set(k, (yCnt.get(k)||0)+1); });
    const years = Array.from(yCnt.keys()).sort().map(function(y){ return [y, y === "미정" ? "연도 미정 ("+yCnt.get(y)+")" : y + "년 ("+yCnt.get(y)+")"]; });
    ORD.year = fillSelect($("#ordYear"), [["전체","전체 ("+PLAN_ROWS.length+")"]].concat(years), ORD.year);
    const mBase = PLAN_ROWS.filter(function(x){
      if(ORD.year === "전체") return true;
      if(ORD.year === "미정") return x.p.year == null;
      return String(x.p.year) === ORD.year;
    });
    const mCnt = new Map();
    mBase.forEach(function(x){ if(x.p.month) mCnt.set(x.p.month, (mCnt.get(x.p.month)||0)+1); });
    const months = Array.from(mCnt.keys()).sort(function(a,b){ return a-b; }).map(function(m){ return [String(m), m + "월 ("+mCnt.get(m)+")"]; });
    ORD.month = fillSelect($("#ordMonth"), [["전체","전체"]].concat(months), ORD.month);
    const ags = Array.from(new Set(PLAN_ROWS.map(function(x){ return x.p.agency || x.s.client || x.s.agency; }).filter(Boolean)))
      .sort(function(a,b){ return String(a).localeCompare(String(b),"ko"); });
    ORD.agency = fillSelect($("#ordAgency"), [["전체","전체"]].concat(ags.map(function(a){ return [a, a]; })), ORD.agency);
    const fieldLabel = {기본설계:"기본설계", 실시설계:"실시설계", 설계:"설계(기본·실시 통합)", 시공:"시공", 건설사업관리:"건설사업관리"};
    const fieldAll = ["기본설계","실시설계","설계","시공","건설사업관리"];
    ORD.field = fillSelect($("#ordField"), [["전체","전체"]].concat(fieldAll.map(function(f){
      const n = PLAN_ROWS.filter(function(x){ return x.p.field === f; }).length;
      return [f, fieldLabel[f] + " (" + n + ")"];
    })), ORD.field);
    const types = [["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]].filter(function(t){
      return PLAN_ROWS.some(function(x){ return x.s.type === t[0]; });
    });
    ORD.type = fillSelect($("#ordType"), [["전체","전체"]].concat(types), ORD.type);
    const stageLabel = {"발주계획":"발주계획","사전규격":"사전규격","입찰공고":"입찰공고","계약":"계약","미확인":"미확인","검토":"검토 단계"};
    const stageAll = ["발주계획","사전규격","입찰공고","계약","미확인","검토"];
    ORD.stage = fillSelect($("#ordStage"), [["전체","전체"]].concat(stageAll.map(function(s){
      const n = PLAN_ROWS.filter(function(x){ return planStageLabel(x.p) === s; }).length;
      return [s, stageLabel[s] + " (" + n + ")"];
    })), ORD.stage);
    const akCnt = new Map();
    PLAN_ROWS.forEach(function(x){ const k = x.p.amountKind || "자료 없음"; akCnt.set(k, (akCnt.get(k)||0)+1); });
    const aks = Array.from(akCnt.keys()).sort(function(a,b){ return akCnt.get(b)-akCnt.get(a); });
    ORD.amountKind = fillSelect($("#ordAmountKind"), [["전체","전체 ("+PLAN_ROWS.length+")"]].concat(aks.map(function(k){
      return [k, k + " (" + akCnt.get(k) + ")"];
    })), ORD.amountKind);
  }
  function ordCardHTML(x){
    const p = x.p, s = x.s;
    const di = planDateInfo(p);
    const amount = p.amountEok ? fmtCost(p.amountEok) : "공개자료 없음";
    return '<div class="ord-card" role="button" tabindex="0" data-plan="'+esc(p.id)+'">'
      + '<div class="ord-top"><span class="ord-date '+di.cls+'">'+esc(di.text)+'</span>'
      + (p.tentative?'<span class="ord-tag">잠정·예정</span>':'')
      + '<span class="ord-tag field">'+esc(planLabel(p))+'</span>'
      + '<span class="ord-tag stage'+(planStageLabel(p)==="미확인"?' na':'')+'">'+esc(planStageLabel(p))+'</span></div>'
      + '<div class="ord-name">'+esc(s.name)+'</div>'
      + '<div class="ord-ag">'+esc(p.agency || s.client || s.agency || "발주기관 미확인")+' · '+esc(typeLabel(s.type))+'</div>'
      + '<div class="ord-kv">'
      + '<div><span>금액</span><b>'+(p.amountEok?esc(amount):"공개자료 없음")+'</b></div>'
      + '<div><span>금액 종류</span><b>'+esc(p.amountKind || "자료 없음")+'</b></div>'
      + '<div class="full"><span>발주 예정일</span><b>'+esc(p.dateText || "자료 없음")+'</b></div>'
      + '<div class="full"><span>출처</span><b>'+esc(p.source || "공개자료 없음")+'</b></div>'
      + '</div>'
      + (function(){ const ms = (typeof planMilestones === "function") ? planMilestones(p) : []; return ms.length ? '<div class="ord-ms">'+ms.map(function(m){ return '<span>'+esc(m.k)+' '+esc(m.v)+'</span>'; }).join("")+'</div>' : ''; })()
      + (p.note?'<div class="cnote" style="margin:8px 0 0">· '+esc(p.note)+'</div>':'')
      + '<div style="margin-top:7px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
      + '<button type="button" class="more-link" data-plan="'+esc(p.id)+'" style="padding:0;color:#6d28d9">발주계획 상세 ›</button>'
      + (p.sourceUrl?'<a href="'+esc(safeUrl(p.sourceUrl)||"#")+'" target="_blank" rel="noopener" style="font-size:10.5px;font-weight:800;color:#2563eb;text-decoration:none">출처 원문 열기 ↗</a>':'')
      + '</div></div>';
  }
  function renderOrderBody(){
    const list = ordSorted(ordOrdered());
    $("#ordCount").textContent = "발주계획 " + list.length + "건";
    if(ORD.mode === "cal"){
      const years = Array.from(new Set(list.map(function(x){ return x.p.year ? String(x.p.year) : "미정"; }))).sort();
      let y = ORD.calYear && years.indexOf(String(ORD.calYear)) >= 0 ? String(ORD.calYear) : (years[0] || "미정");
      ORD.calYear = y;
      const sel = list.filter(function(x){ return (x.p.year ? String(x.p.year) : "미정") === y; });
      let h = '<div class="cal-year"><div class="filters" id="ordCalYears">'+years.map(function(v){
            return '<button data-cyear="'+esc(v)+'" class="'+(v===y?"on":"")+'">'+esc(v === "미정" ? "연도 미정" : v+"년")+'</button>';
          }).join("")+'</div></div>';
      if(y === "미정"){
        h += '<div class="ord-list">'+sel.map(ordCardHTML).join("")+'</div>';
      } else {
        h += '<div class="ord-cal">';
        const openKey = function(m){ return y + "-" + m; };
        for(let m=1; m<=12; m++){
          const items = sel.filter(function(x){ return x.p.month === m; });
          const open = !!ORD.mOpen[openKey(m)];
          const shown = open ? items : items.slice(0,3);
          h += '<div class="cal-m"><h4><span>'+m+'월</span><span>'+items.length+'</span></h4>'
            + (items.length ? shown.map(function(x){
                return '<button class="cal-item" type="button" data-plan-sec="'+esc(x.s.id)+'"><b>'+esc(x.s.name)+'</b>'
                  + '<span>'+esc(planLabel(x.p))+' · '+(x.p.amountEok?esc(fmtCost(x.p.amountEok)):"금액 미확인")+'</span></button>';
              }).join("") : '<div class="cal-empty">–</div>')
            + (items.length>3 && !open ? '<button class="cal-more" type="button" data-cmore="'+m+'">전체 '+items.length+'건 보기 ▾</button>' : '')
            + (items.length>3 && open ? '<button class="cal-more" type="button" data-cmore="'+m+'">접기 ▴</button>' : '')
            + '</div>';
        }
        h += '</div>';
        const undated = sel.filter(function(x){ return x.p.dateKind === "year"; });
        h += '<div class="cal-undated"><h4>연도만 확인 · 월 미정 ('+undated.length+'건)</h4>'
          + (undated.length ? undated.map(function(x){
              return '<button class="cal-item" type="button" data-plan-sec="'+esc(x.s.id)+'"><b>'+esc(x.s.name)+'</b>'
                + '<span>'+esc(x.p.dateText||"연도만 확인")+' · '+esc(planLabel(x.p))+' · '+(x.p.amountEok?esc(fmtCost(x.p.amountEok)):"금액 미확인")+'</span></button>';
            }).join("") : '<div class="cal-empty">월 미정 발주계획이 없습니다.</div>')
          + '</div>';
      }
      $("#ordBody").innerHTML = h;
      const ybar = document.getElementById("ordCalYears");
      if(ybar) ybar.addEventListener("click", function(e){
        const b = e.target.closest("[data-cyear]"); if(!b) return;
        ORD.calYear = b.getAttribute("data-cyear"); renderOrderBody();
      });
      const cbar = document.getElementById("ordBody");
      if(cbar && !cbar.__cmBound){
        cbar.__cmBound = true;
        cbar.addEventListener("click", function(e){
          const b = e.target.closest("[data-cmore]"); if(!b) return;
          const k = String(ORD.calYear) + "-" + b.getAttribute("data-cmore");
          ORD.mOpen[k] = !ORD.mOpen[k];
          renderOrderBody();
        });
      }
      return;
    }
    const hits = list.slice(0, ORD.limit);
    let obody = "";
    if(!hits.length){
      obody = '<div class="empty"><div class="big">📅</div>조건에 맞는 발주계획이 없습니다.<br><span style="font-size:11.5px">발주연도·발주기관 필터를 확인하세요.</span></div>';
    } else if(ORD.sort === "amount"){
      const gm = new Map();
      hits.forEach(function(x){ const k = x.p.amountKind || "금액 종류 자료 없음"; if(!gm.has(k)) gm.set(k, []); gm.get(k).push(x); });
      obody = '<div class="map-linenote" style="margin:0 0 8px">· 금액 종류가 다른 발주계획은 같은 기준으로 비교하지 않습니다. <b>금액 종류별로 묶어</b> 각각 금액 내림차순으로 표시합니다.</div>'
        + Array.from(gm.keys()).map(function(k){
            return '<div class="sec-title" style="margin-top:10px">'+esc(k)+' <span style="color:#9ca3af;font-weight:800">'+gm.get(k).length+'건</span></div>'
              + '<div class="ord-list">'+gm.get(k).map(ordCardHTML).join("")+'</div>';
          }).join("");
    } else {
      obody = '<div class="ord-list">'+hits.map(ordCardHTML).join("")+'</div>';
    }
    $("#ordBody").innerHTML = obody
      + (list.length>hits.length?'<button class="more-btn" data-omore="1">더 보기 · '+hits.length+' / '+list.length+'건</button>':'');
  }
  function renderOrder(){
    $("#ordBiz").textContent = new Set(PLAN_ROWS.map(function(x){ return x.s.id; })).size;
    renderOrderFilters();
    $$("#ordSort button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-sort") === ORD.sort); });
    $$("#ordMode button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-mode") === ORD.mode); });
    renderOrderBody();
  }
  (function bindOrder(){
    ["ordYear","ordMonth","ordAgency","ordField","ordType","ordStage","ordAmountKind"].forEach(function(id){
      document.getElementById(id).addEventListener("change", function(e){
        const tail = id.replace("ord","");
        const key = tail.charAt(0).toLowerCase() + tail.slice(1);
        ORD[key] = e.target.value;
        if(key === "year") ORD.month = "전체";
        renderOrder();
      });
    });
    $("#ordSort").addEventListener("click", function(e){
      const b = e.target.closest("[data-sort]"); if(!b) return;
      ORD.sort = b.getAttribute("data-sort"); renderOrder();
    });
    $("#ordMode").addEventListener("click", function(e){
      const b = e.target.closest("[data-mode]"); if(!b) return;
      ORD.mode = b.getAttribute("data-mode"); renderOrder();
    });
    $("#ordBody").addEventListener("click", function(e){
      if(e.target.closest("a")) return;
      if(e.target.closest("[data-omore]")){ ORD.limit += 60; renderOrderBody(); return; }
      const pl = e.target.closest("[data-plan]");
      if(pl){ openPlanDetail(pl.getAttribute("data-plan")); return; }
      const c = e.target.closest("[data-plan-sec]");
      if(c){ openDetail(c.getAttribute("data-plan-sec")); }
    });
    $("#ordBody").addEventListener("keydown", function(e){
      if(e.key !== "Enter") return;
      const pl = e.target.closest("[data-plan]");
      if(pl){ e.preventDefault(); openPlanDetail(pl.getAttribute("data-plan")); return; }
      const c = e.target.closest("[data-plan-sec]");
      if(c){ e.preventDefault(); openDetail(c.getAttribute("data-plan-sec")); }
    });
  })();

  /* ================= v1.9 · 통계 분석 ================= */


  /* ---------- 설정 ---------- */
  function paintSettings(){
    const st = $("#sStatus");
    st.className = "status";
    st.textContent = "검토 후 승인된 내장 데이터로 표시합니다. API 수집은 GitHub Actions에서 별도로 실행하며, 이 화면에서는 인증키를 입력하거나 저장하지 않습니다.";
    const idx = (f) => SEC.filter(f).length;
    const coordAny = idx(function(x){ return x.coords && (x.coords.start || x.coords.end); });
    const coordBoth = idx(function(x){ return x.coords && x.coords.start && x.coords.end; });
    const calsImg = idx(function(x){ return x.cals && x.cals.imgUrl; });
    const pathRoad = idx(function(x){ return x.path && x.path.length > 1 && x.pathKind === "road"; });
    $("#sStats").innerHTML =
      '<div class="kv"><span>고속도로 노선 / 구간</span><span>'+ST.routesByType["고속도로"]+' / '+ST.byType["고속도로"]+'</span></div>'
      + '<div class="kv"><span>일반국도 노선 / 구간</span><span>'+ST.routesByType["국도"]+' / '+ST.byType["국도"]+'</span></div>'
      + '<div class="kv"><span>광역·간선도로 노선 / 구간</span><span>'+ST.routesByType["광역도로"]+' / '+ST.byType["광역도로"]+'</span></div>'
      + '<div class="kv"><span>합계 (노선 / 구간)</span><span>'+ST.routes+' / '+ST.total+'</span></div>'
      + '<div class="kv"><span>준공 / 시공중 / 설계중 / 발주예정 / 검토중</span><span>'+["준공","시공중","설계중","발주예정","검토중"].map(function(k){ return ST.byStatus[k]||0; }).join(" / ")+'</span></div>'
      + '<div class="kv"><span>사업비 종류가 구분된 구간</span><span>'+ST.withCosts+' / '+ST.total+'</span></div>'
      + '<div class="kv"><span>계약·발주 단계가 정리된 구간</span><span>'+ST.withContracts+' / '+ST.total+'</span></div>'
      + '<div class="kv"><span>위치도 좌표 확보</span><span>'+coordAny+' / '+ST.total+'구간</span></div>'
      + '<div class="kv"><span>도로 선형(점선) 경로</span><span>'+pathRoad+' / '+coordBoth+'구간</span></div>'
      + '<div class="kv"><span>칼스피아 위치도 이미지</span><span>'+calsImg+' / '+ST.total+'구간</span></div>'
      + '<div class="kv"><span>표준 식별값으로 집계한 업체</span><span>'+CO.size+'개사</span></div>'
      + '<div class="kv"><span>등록된 발주계획</span><span>'+PLAN_ROWS.length+'건 · 사업 '+new Set(PLAN_ROWS.map(function(x){ return x.s.id; })).size+'개</span></div>'
      + '<div class="kv"><span>지역 보강(사업명·위치 기준)</span><span>'+(DATA.stats.regionFilled||0)+'건 · 미확인 '+(DATA.stats.regionUnresolved||0)+'건</span></div>'
      + '<div class="kv"><span>프로그램 / 데이터 / 규격 버전</span><span>v'+esc((DATA.versionInfo&&DATA.versionInfo.programVersion)||"2.2")+' / '+esc((DATA.versionInfo&&DATA.versionInfo.dataVersion)||(DATA.meta&&DATA.meta.version)||"2.0")+' / '+esc((DATA.versionInfo&&DATA.versionInfo.schemaVersion)||"2.2")+'</span></div>'
      + '<div class="kv"><span>데이터 기준일 / 반영일 / 전체 검토일</span><span>'+esc(ST.baseDate)+' / '+esc((DATA.meta&&DATA.meta.updatedAt)||ST.baseDate)+' / '+esc((DATA.meta&&DATA.meta.checkedAt)||ST.baseDate)+'</span></div>'
      + '<div style="font-size:10.5px;color:#9ca3af;margin-top:4px;line-height:1.6">'+esc((DATA.meta&&DATA.meta.versionPolicy)||"프로그램·데이터·규격 버전을 구분합니다.")+'</div>'
      + '<div class="kv"><span>사업별 수집일 기준</span><span>출처별 수집일은 사업 상세 참고</span></div>'
      + '<div class="kv"><span>비용 항목 종류</span><span>'+((DATA.meta&&DATA.meta.costKinds)||["총사업비","공사비","도급액","추정사업비"]).join(" / ")+'</span></div>'
      + (((DATA.meta && DATA.meta.collectionDates)||[]).length ? '<div style="font-size:10.5px;font-weight:800;color:#374151;margin-top:12px">자료별 수집일</div><div class="src-list" style="margin-top:4px">' + DATA.meta.collectionDates.map(function(x){ return '<div class="kv"><span>'+esc(x.source)+'</span><span>'+esc(x.collectedAt)+'</span></div>'; }).join("") + '</div>' : '')
      + '<div style="font-size:10.5px;color:#9ca3af;margin-top:8px;line-height:1.6">'+(DATA.meta&&DATA.meta.qualityNote?esc(DATA.meta.qualityNote):"금액 종류는 출처 원문 표기를 따릅니다.")+'</div>';
  }
  $("#sClear").addEventListener("click", () => {
    const st = $("#sStatus");
    try {
      localStorage.removeItem("roadHistory.apiKey");
      localStorage.removeItem("roadHistory.apiUrl");
      st.className = "status ok";
      st.textContent = "이 브라우저에 저장된 이전 API 인증키·요청 주소를 삭제했습니다.";
    } catch(e) {
      st.className = "status err";
      st.textContent = "브라우저 저장소에 접근할 수 없습니다. 브라우저 설정에서 이 사이트의 저장정보를 삭제하세요.";
    }
  });
  $("#sDl").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(DATA, null, 1)], {type:"application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "road_history_data_"+DATA.meta.baseDate+".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 3000);
    const d = $("#dlStatus"); d.style.display="block"; d.className="status ok";
    d.textContent = "내장 데이터 "+ST.total+"개 구간을 JSON으로 저장했습니다.";
  });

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

  /* ================= 2. 관심 사업(FAV) ================= */
  const FAV_KEY = "roadHistory.interest.v1";
  let FAV = (function(){
    try{
      const a = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      if(!Array.isArray(a)) return [];
      return a.filter(function(x){ return typeof x === "string" && secById.has(x); });
    }catch(e){ return []; }
  })();
  const STAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.9L12 3.6Z"></path></svg>';
  const STAR_ON = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 3.6 2.6 5.3 5.9.9-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.9L12 3.6Z"></path></svg>';
  function favSync(){
    const n = FAV.length;
    ["tabFavN","sbFavN"].forEach(function(id){
      const el = document.getElementById(id);
      if(!el) return;
      el.textContent = String(n);
      el.hidden = n === 0;
    });
    const cnt = document.getElementById("favCnt");
    if(cnt) cnt.textContent = String(n);
  }
  function favSave(){
    let ok = true;
    try{ localStorage.setItem(FAV_KEY, JSON.stringify(FAV)); }
    catch(e){ ok = false; }
    favSync();
    if(!ok && !window.__favWarnShown){
      window.__favWarnShown = true;
      alert("관심 사업을 브라우저에 저장하지 못했습니다(저장 공간 부족 또는 저장 차단). 목록은 이 화면에서만 유지되며, JSON 내보내기로 보관할 수 있습니다.");
    }
    return ok;
  }
  function favHas(id){ return FAV.indexOf(id) >= 0; }
  function favToggle(id){
    if(!secById.has(id)) return false;
    const i = FAV.indexOf(id);
    if(i >= 0) FAV.splice(i,1); else FAV.unshift(id);
    favSave();
    /* 화면 내 모든 별 상태 갱신 */
    document.querySelectorAll('[data-fav="'+id+'"]').forEach(function(el){
      el.classList.toggle("on", favHas(id));
      el.innerHTML = favHas(id) ? STAR_ON : STAR;
      if(el.classList.contains("fav-btn")) el.innerHTML = (favHas(id)?STAR_ON:STAR) + " 관심 " + (favHas(id)?"등록됨":"등록");
    });
    if(CUR_VIEW === "interest") renderInterest();
    return favHas(id);
  }
  function favHeadHTML(id){
    const on = favHas(id);
    return '<button type="button" class="fav-mini'+(on?" on":"")+'" data-fav="'+esc(id)+'" aria-label="관심 사업 등록·해제" aria-pressed="'+(on?"true":"false")+'">'+(on?STAR_ON:STAR)+'</button>';
  }
  function favStarSpan(id){
    const on = favHas(id);
    return '<span class="fav-mini'+(on?" on":"")+'" data-fav="'+esc(id)+'" role="button" tabindex="0" aria-label="관심 사업 등록·해제">'+(on?STAR_ON:STAR)+'</span>';
  }
  function favBtnHTML(id){
    const on = favHas(id);
    return '<button type="button" class="fav-btn'+(on?" on":"")+'" data-fav="'+esc(id)+'">'+(on?STAR_ON:STAR)+' 관심 '+(on?"등록됨":"등록")+'</button>';
  }
  let FAV_GRP = "type";
  function favItemHTML(s){
    const r = routeById.get(s.routeId);
    const plans = (s.tenderPlans || []).length;
    return '<div class="fav-item">'
      + '<button type="button" class="tx" data-sec="'+esc(s.id)+'">'
      + '<b>'+esc(s.name)+'</b>'
      + '<span>'+esc(typeLabel(s.type))+(s.routeNo && s.routeNo!=="예정" ? " "+esc(s.routeNo)+"호선" : "")+' · '+esc(r?r.name:(s.routeName||"노선 미확인"))+' · '+esc(s.status)+'</span>'
      + '<span>'+(nz(s.km)!==null?esc(s.km)+'km · ':"")+esc(s.client||s.agency||"발주기관 미확인")+(plans?' · 발주계획 '+plans+'건':'')+'</span>'
      + '</button>'
      + '<div class="side">'
      + (plans?'<button type="button" data-plans="'+esc(s.id)+'">발주 정보</button>':'')
      + '<button type="button" data-fav="'+esc(s.id)+'">해제</button>'
      + '</div></div>';
  }
  function renderInterest(){
    favSync();
    const tabs = document.getElementById("favTabs");
    if(tabs) tabs.querySelectorAll("button").forEach(function(b){ b.classList.toggle("on", b.getAttribute("data-fgrp") === FAV_GRP); });
    const body = document.getElementById("favBody");
    if(!body) return;
    const list = FAV.map(function(id){ return secById.get(id); }).filter(Boolean);
    if(!list.length){
      body.innerHTML = '<div class="fav-empty"><div style="font-size:30px;margin-bottom:8px">⭐</div>'
        + '아직 저장한 사업이 없습니다.<br><b>사업 상세</b> 또는 <b>사업 조회 목록</b>의 별 버튼으로 관심 사업을 등록하세요.<br>'
        + '<div style="margin-top:10px"><button type="button" class="xbtn" data-go="query">사업 조회로 이동</button></div></div>';
      return;
    }
    let h = "";
    if(FAV_GRP === "none"){
      h += list.map(favItemHTML).join("");
    } else {
      const groups = new Map();
      list.forEach(function(s){
        const k = FAV_GRP === "type" ? typeLabel(s.type) : (s.status || "미확인");
        if(!groups.has(k)) groups.set(k, []);
        groups.get(k).push(s);
      });
      const keys = Array.from(groups.keys()).sort(FAV_GRP === "type"
        ? function(a,b){ return ["고속도로","일반국도","광역·간선"].indexOf(a) - ["고속도로","일반국도","광역·간선"].indexOf(b); }
        : function(a,b){ return STATUS_ORDER.indexOf(a) - STATUS_ORDER.indexOf(b); });
      keys.forEach(function(k){
        h += '<div class="fav-group">'+esc(k)+'<span>'+groups.get(k).length+'건</span></div>';
        h += groups.get(k).map(favItemHTML).join("");
      });
    }
    body.innerHTML = h;
  }
  function favExport(){
    const out = {
      app:"RoadInsight", version:V2.ver,
      dataVersion:(DATA.meta && DATA.meta.dataVersion) || "2.0",
      schemaVersion:(DATA.schema && DATA.schema.version) || "2.2",
      exportedAt:new Date().toISOString(),
      baseDate:ST.baseDate, count:FAV.length,
      ids:FAV.slice(),
      items:FAV.map(function(id){
        const s = secById.get(id);
        return {id:id, name:s.name, type:s.type, status:s.status, routeName:s.routeName, km:s.km};
      }),
      /* v2.2: 내보낸 파일에도 완성된 데이터 규격·확장 구조를 함께 보관(가져오기는 ids만 사용) */
      schema:DATA.schema, ingestion:DATA.ingestion, entityMapping:DATA.entityMapping,
      extension:{
        reviewQueue:DATA.reviewQueue || [],
        changeLogs:DATA.changeLogs || [],
        syncLogs:DATA.syncLogs || []
      },
      versionInfo:DATA.versionInfo || null
    };
    try{
      const blob = new Blob([JSON.stringify(out, null, 2)], {type:"application/json;charset=utf-8"});
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "roadinsight_interest_"+ST.baseDate.replace(/-/g,"")+".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(a.href); }, 3000);
    }catch(e){
      alert("관심 사업 내보내기에 실패했습니다: "+e.message);
    }
  }
  /* ================= 3. 유사 사업 비교 ================= */
  const SIM = {
    type:"전체", kind:"전체", kmMin:"", kmMax:"", lanes:"전체", speed:"전체", agency:"전체",
    yearFrom:"", yearTo:"", status:"전체", bridge:"전체", ck:"전체", costMin:"", costMax:"",
    sel:[], limit:30, view:"table", msg:""
  };
  function simSelReset(){ SIM.sel = []; }
  function simSelHas(id){ return SIM.sel.indexOf(id) >= 0; }
  function simSelToggle(id){
    SIM.msg = "";
    const i = SIM.sel.indexOf(id);
    if(i >= 0){ SIM.sel.splice(i,1); }
    else {
      if(SIM.sel.length >= 5){ SIM.msg = "비교는 최대 5개 사업까지 선택할 수 있습니다. 하나를 해제한 뒤 선택하세요."; return; }
      SIM.sel.push(id);
    }
  }
  function simOpts(pairs, cur){
    return pairs.map(function(p){
      return '<option value="'+esc(p[0])+'"'+(String(cur)===String(p[0])?" selected":"")+'>'+esc(p[1])+'</option>';
    }).join("");
  }
  function simSelF(label, key, pairs, cur, na){
    return '<label class="sim-f'+(na?" na":"")+'"><span>'+esc(label)+(na?' <b class="fna">자료 미확인</b>':'')+'</span>'
      + '<select data-simkey="'+key+'"'+(na?" disabled":"")+'>'+simOpts(pairs, cur)+'</select></label>';
  }
  function simInpF(label, key, val, ph, dis, note){
    return '<label class="sim-f'+(dis?" na":"")+'"><span>'+esc(label)+(note?' <b class="fna">'+esc(note)+'</b>':'')+'</span>'
      + '<input type="number" inputmode="decimal" min="0" data-simkey="'+key+'" value="'+esc(val)+'" placeholder="'+esc(ph||"")+'"'+(dis?" disabled":"")+'></label>';
  }
  function costOf(s, kind){
    const list = (s.costs || []).filter(function(c){ return c.kind === kind && nz(c.eok) !== null && +c.eok > 0; });
    if(!list.length) return null;
    if(list.length > 1) return {eok:null, kind:kind, quality:list[0].quality || "", basis:list[0].basis || "", multi:true, n:list.length};
    return {eok:+list[0].eok, kind:kind, quality:list[0].quality || "", basis:list[0].basis || "", multi:false, n:1};
  }
  function mainCost(s){
    const c = primaryCost(s);
    if(!c || nz(c.eok) === null) return null;
    return {eok:+c.eok, kind:c.kind || "금액", quality:c.quality || "", basis:c.basis || "", multi:false, n:1};
  }
  function simCost(s){ return SIM.ck === "전체" ? mainCost(s) : costOf(s, SIM.ck); }
  function costDisplay(s){
    const cm = costMeta(s);
    if(!cm.items.length) return null;
    if(cm.items.length === 1) return fmtNum(cm.items[0].eok) + "억원 (" + cm.items[0].kind + (cm.items[0].certainty === "추정" ? "·추정" : "") + ")";
    return cm.items.map(function(it){ return it.kind + " " + fmtNum(it.eok) + "억원"; }).join(" · ") + " (복수 기록 · 선택 안 함)";
  }
  function partyNames(s){
    const names = [];
    const add = function(list){ (list||[]).forEach(function(o){ if(o && o.name && names.indexOf(o.name) < 0) names.push(o.name); }); };
    const c = s.construction || {};
    add(c.orgs);
    (c.units||[]).forEach(function(u){ add(u.orgs); });
    add(s.detailDesign && s.detailDesign.orgs);
    add(s.basicDesign && s.basicDesign.orgs);
    return names;
  }
  function cmpValue(s, key){
    const sp = specOf(s);
    switch(key){
      case "name": return s.name;
      case "route": {
        const r = routeById.get(s.routeId);
        const nm = (r && r.name) || s.routeName || "";
        return nm + (s.routeNo && s.routeNo !== "예정" ? " (" + typeLabel(s.type) + " " + s.routeNo + "호선)" : "");
      }
      case "org": return s.client || s.agency || null;
      case "km": return nz(s.km) === null ? null : fmtNum(s.km, 2) + "km";
      case "lanes": return sp.lanes ? sp.lanes + "차로" : null;
      case "speed": return sp.speed === null ? null : sp.speed + " km/h";
      case "width": return sp.width === null ? null : sp.width + " m";
      case "bridge": return sp.bN === null ? null : (sp.bN + "개소" + (sp.bM !== null ? " / " + fmtNum(sp.bM) + "m" : " / 연장 미확인"));
      case "tunnel": return sp.tuN === null ? null : (sp.tuN + "개소" + (sp.tuM !== null ? " / " + fmtNum(sp.tuM) + "m" : " / 연장 미확인"));
      case "ratio": { const rt = specRatioInfo(s); return rt.text || null; }
      case "cost": {
        const cd = costDisplay(s);
        if(cd) return cd;
        const c = simCost(s);
        return c ? (fmtNum(c.eok) + "억원 (" + c.kind + (c.quality === "추정" ? "·추정" : "") + ")") : null;
      }
      case "design": return sp.design || null;
      case "build": return sp.build || null;
      case "parties": {
        const n = partyNames(s);
        if(!n.length) return null;
        return n.slice(0,4).join(", ") + (n.length > 4 ? " 외 " + (n.length-4) + "곳" : "");
      }
      default: return null;
    }
  }
  const CMP_ROWS = [
    ["사업명","name"],["노선명","route"],["발주기관","org"],["사업연장","km"],
    ["차로 수","lanes"],["설계속도","speed"],["도로 폭원","width"],["교량","bridge"],["터널","tunnel"],["교량·터널 비율","ratio"],
    ["사업비","cost"],["설계기간","design"],["공사기간","build"],["참여업체","parties"]
  ];
  function simSelBarHTML(){
    return '<div class="sim-selbar"><b>선택 사업 <span class="n">'+SIM.sel.length+'</span> / 5건</b>'
      + '<span style="font-size:10.5px;color:#4338ca">'+esc(SIM.msg || "검색 결과에서 최대 5개까지 선택")+'</span>'
      + '<span style="display:flex;gap:6px"><button type="button" class="ghost" data-simclear="1">선택 해제</button>'
      + '<button type="button" data-simgo="1">선택 사업 비교 보기</button></span></div>';
  }
  function renderSimilar(){
    const f = document.getElementById("simFilters");
    if(f) f.innerHTML = simFiltersHTML();
    renderSimBody();
    const xb = document.getElementById("xbarSim");
    if(xb && !xb.innerHTML) xb.innerHTML = xlsxBarHTML("sim");
  }
  /* ================= 4. 단위 사업비 분석 ================= */
  const UC_KINDS = [["총사업비","총사업비"],["공사비","공사비"],["건설비","건설비"],["도급액","도급액"],["설계비","설계비"]];
  let UC_CUR = "공사비";


  /* 단위 공사비 직접 계산 */
  document.addEventListener("input", function(e){
    const i = e.target.closest && e.target.closest(".uc-calc");
    if(!i) return;
    const box = i.closest(".uc-calcbox");
    if(!box) return;
    const kmEl = box.querySelector('.uc-calc[data-c="km"]');
    const costEl = box.querySelector('.uc-calc[data-c="cost"]');
    const km = kmEl ? parseFloat(kmEl.value) : NaN;
    const cost = costEl ? parseFloat(costEl.value) : NaN;
    const out = box.querySelector(".uc-out");
    if(!out) return;
    if(isFinite(km) && isFinite(cost) && km > 0){
      const v = cost / km;
      out.innerHTML = fmtNum(Math.round(v*10)/10, 1) + ' <small>억원/km</small>';
    } else {
      out.innerHTML = '— <small>억원/km</small>';
    }
  });

  /* ================= 5. 관심/유사 화면 공통 이벤트 ================= */
  document.addEventListener("click", function(e){
    const f = e.target.closest("[data-fav]");
    if(f){
      e.preventDefault(); e.stopPropagation();
      if(CUR_VIEW === "interest" && e.target.closest(".fav-item .side") && e.target.closest("[data-fav]")){
        const id = f.getAttribute("data-fav");
        const i = FAV.indexOf(id);
        if(i >= 0){ FAV.splice(i,1); favSave(); renderInterest(); }
        return;
      }
      favToggle(f.getAttribute("data-fav"));
      return;
    }
  }, true);
  document.addEventListener("keydown", function(e){
    if(e.key !== "Enter" && e.key !== " ") return;
    const f = e.target.closest && e.target.closest('.fav-mini[role="button"]');
    if(f){ e.preventDefault(); favToggle(f.getAttribute("data-fav")); }
  });

  /* 발주계획 연결(관심 사업에서) */
  document.addEventListener("click", function(e){
    const p = e.target.closest("[data-plans]");
    if(!p) return;
    e.preventDefault(); e.stopPropagation();
    const s = secById.get(p.getAttribute("data-plans"));
    if(s) openDetail(s.id);
  }, true);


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

  /* ================= 8. 엑셀(XLSX) — 순수 JS OOXML ================= */
  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  const CRC_T = (function(){
    const t = new Uint32Array(256);
    for(let n=0; n<256; n++){
      let c = n;
      for(let k=0; k<8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8){
    let c = 0xFFFFFFFF;
    for(let i=0; i<u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function u8cat(list){
    let len = 0;
    list.forEach(function(a){ len += a.length; });
    const out = new Uint8Array(len);
    let off = 0;
    list.forEach(function(a){ out.set(a, off); off += a.length; });
    return out;
  }
  function zipStore(files){
    const enc = new TextEncoder();
    const now = new Date();
    const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds()/2)) & 0xFFFF;
    const dosDate = (((now.getFullYear()-1980) << 9) | ((now.getMonth()+1) << 5) | now.getDate()) & 0xFFFF;
    const parts = [], central = [];
    let offset = 0;
    files.forEach(function(f){
      const nb = enc.encode(f.name), data = f.data, crc = crc32(data);
      const lh = new Uint8Array(30 + nb.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true); dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
      dv.setUint16(26, nb.length, true); dv.setUint16(28, 0, true);
      lh.set(nb, 30);
      parts.push(lh, data);
      const ch = new Uint8Array(46 + nb.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, nb.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
      ch.set(nb, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    const cdSize = central.reduce(function(a,b){ return a + b.length; }, 0);
    const eocd = new Uint8Array(22), ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    return u8cat(parts.concat(central, [eocd]));
  }
  function xmlEsc(v){
    return String(v).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]; })
                    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
  }
  function xlCol(i){
    let s = "", n = i + 1;
    while(n > 0){ const r = (n-1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n-1)/26); }
    return s;
  }
  function cellXml(ref, v, style){
    if(v === null || v === undefined || v === "") return "";
    if(typeof v === "number" && isFinite(v)){
      return '<c r="'+ref+'" s="'+(style || 2)+'"><v>'+v+'</v></c>';
    }
    return '<c r="'+ref+'" s="'+(style || 5)+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEsc(v)+'</t></is></c>';
  }
  function xlString(str){ return new TextEncoder().encode(str); }
  const XL_STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="#,##0.0"/></numFmts>'
    + '<fonts count="3"><font><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="10"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font></fonts>'
    + '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
    + '<fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="2"><border/><border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right>'
    + '<top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FFD1D5DB"/></bottom></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="6">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    + '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function xlWidth(v){
    const s = String(v === null || v === undefined ? "" : v);
    let w = 0;
    for(let i=0; i<s.length; i++){
      const c = s.charCodeAt(i);
      w += (c > 0x2E80) ? 2 : 1;
    }
    return w;
  }
  function calcWidths(headers, rows){
    return headers.map(function(h, i){
      let w = xlWidth(h) + 2;
      rows.slice(0, 300).forEach(function(r){
        const l = xlWidth(r[i]) + 1;
        if(l > w) w = l;
      });
      return Math.max(9, Math.min(48, w));
    });
  }
  function buildSheetXml(title, meta, headers, rows, widths, sheetTab){
    const infoCols = Math.min(Math.max(headers.length, 1), 6);
    const infoLastCol = xlCol(infoCols - 1);
    const infoWidth = Math.max(12, widths.slice(0, infoCols).reduce(function(sum, width){ return sum + width; }, 0) - 4);
    const metaLines = String(meta == null ? "" : meta).split(/\r?\n/).reduce(function(sum, line){ return sum + Math.max(1, Math.ceil(xlWidth(line) / infoWidth)); }, 0);
    const metaHeight = Math.min(409, Math.max(30, (metaLines + 1) * 15));
    let sd = "";
    sd += '<row r="1" ht="20" customHeight="1">'+cellXml("A1", title, 4)+'</row>';
    sd += '<row r="2" ht="'+metaHeight+'" customHeight="1">'+cellXml("A2", meta, 5)+'</row>';
    let hd = "";
    headers.forEach(function(h, i){ hd += cellXml(xlCol(i)+"3", h, 1); });
    sd += '<row r="3" ht="32" customHeight="1">'+hd+'</row>';
    rows.forEach(function(r, ri){
      const rn = ri + 4;
      let cells = "";
      r.forEach(function(v, ci){
        const st = (typeof v === "number" && isFinite(v)) ? (String(v).indexOf(".") >= 0 ? 3 : 2) : 5;
        cells += cellXml(xlCol(ci)+rn, v, st);
      });
      sd += '<row r="'+rn+'">'+cells+'</row>';
    });
    const lastCol = xlCol(Math.max(headers.length,1)-1);
    const cols = '<cols>'+widths.map(function(w,i){ return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'; }).join("")+'</cols>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      + '<sheetFormatPr defaultRowHeight="15"/>' + cols
      + '<sheetData>'+sd+'</sheetData>'
      + '<autoFilter ref="A3:'+lastCol+(rows.length+3)+'"/>'
      + (infoCols > 1 ? '<mergeCells count="2"><mergeCell ref="A1:'+infoLastCol+'1"/><mergeCell ref="A2:'+infoLastCol+'2"/></mergeCells>' : '')
      + '</worksheet>';
  }
  function xlsxBytes(title, meta, headers, rows, sheetName){
    const widths = calcWidths(headers, rows);
    const safe = String(sheetName || "Sheet1").replace(/[\[\]:*?\/\\]/g," ").slice(0,31) || "Sheet1";
    const contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + '</Types>';
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + '</Relationships>';
    const workbook = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
      + '<sheets><sheet name="'+xmlEsc(safe)+'" sheetId="1" r:id="rId1"/></sheets></workbook>';
    const wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
      + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
      + '</Relationships>';
    const sheet = buildSheetXml(title, meta, headers, rows, widths, safe);
    return zipStore([
      {name:"[Content_Types].xml", data:xlString(contentTypes)},
      {name:"_rels/.rels", data:xlString(rels)},
      {name:"xl/workbook.xml", data:xlString(workbook)},
      {name:"xl/_rels/workbook.xml.rels", data:xlString(wbRels)},
      {name:"xl/styles.xml", data:xlString(XL_STYLES)},
      {name:"xl/worksheets/sheet1.xml", data:xlString(sheet)}
    ]);
  }
  function xlsxMeta(){
    return "자료 기준일 " + ST.baseDate
      + " · 수집·확인 " + ((DATA.meta && (DATA.meta.checkedAt || DATA.meta.updatedAt)) || ST.baseDate)
      + " · 출처: 건설CALS 일반국도 공사정보·한국도로공사 공개자료·공공데이터포털(15052289·15001306)·나라장터 발주계획·입찰공고·보도자료"
      + " · 금액 단위: 억원(원화) · 비용 종류는 ‘금액 종류’ 열 표기 · 추정 여부는 ‘금액 구분’ 열 표기"
      + " · 사업비·사업연장은 숫자 셀, 빈 셀은 미확인(공개자료 없음) — 0으로 채우지 않음";
  }
  const SEC_COLS = [
    ["사업ID", function(s){ return s.id; }],
    ["도로유형", function(s){ return typeLabel(s.type); }],
    ["노선번호", function(s){ return s.routeNo || null; }],
    ["노선명", function(s){ const r = routeById.get(s.routeId); return r ? r.name : (s.routeName || null); }],
    ["사업명", function(s){ return s.name; }],
    ["사업 구분", function(s){ return specOf(s).kind; }],
    ["발주기관", function(s){ return s.client || s.agency || null; }],
    ["지방청", function(s){ return s.cheongFull || s.cheong || null; }],
    ["추진 상태", function(s){ return s.status; }],
    ["사업연장(km)", function(s){ return nz(s.km); }],
    ["차로 수", function(s){ return specOf(s).lanes; }],
    ["설계속도(km/h)", function(s){ return specOf(s).speed; }],
    ["도로 폭원(m)", function(s){ return specOf(s).width; }],
    ["교량(개소)", function(s){ return specOf(s).bN; }],
    ["교량 연장(m)", function(s){ return specOf(s).bM; }],
    ["터널(개소)", function(s){ return specOf(s).tuN; }],
    ["터널 연장(m)", function(s){ return specOf(s).tuM; }],
    ["토공량(천㎥)", function(s){ return specOf(s).earth; }],
    ["나들목·분기점(개소)", function(s){ return specOf(s).ic; }],
    ["교량·터널 비율(%)", function(s){ return specRatioPrint(s); }],   /* v2.2: 화면·유사 분석과 같은 specRatioInfo 기준(0% 포함, 일부 확인·초과는 빈칸) */
    ["비용 항목 수", function(s){ return costMeta(s).items.length; }],
    ["사업비(억원)", function(s){ const cm = costMeta(s); return cm.items.length === 1 ? cm.items[0].eok : null; }],
    ["사업비 종류", function(s){ const cm = costMeta(s); return cm.items.length === 1 ? cm.items[0].kind : null; }],
    ["금액 구분", function(s){ const cm = costMeta(s); return cm.items.length === 1 ? (cm.items[0].certainty + "·" + cm.items[0].stage) : null; }],
    ["비용 판정", function(s){ const cm = costMeta(s); return cm.items.length ? cm.items.map(function(it){ return it.kind + ":" + it.verdict; }).join(" · ") : null; }],
    ["적용 범위", function(s){ const cm = costMeta(s); return cm.items.length ? Array.from(new Set(cm.items.map(function(it){ return it.scope; }))).join(" · ") : null; }],
    ["범위 식별정보", function(s){ const cm = costMeta(s); return cm.items.length ? cm.items.map(function(it){ return it.scopeId || "미확인"; }).join(" · ") : null; }],
    ["비용 기준연도", function(s){ return specOf(s).costYear; }],
    ["설계기간", function(s){ return specOf(s).design; }],
    ["공사기간", function(s){ return specOf(s).build; }],
    ["지역", function(s){ return regionText(s) || s.region || null; }],
    ["최종 확인일", function(s){ return (s.evidence && (s.evidence.checkedAt || s.evidence.baseDate)) || null; }]
  ];
  function secRows(list, cols){
    cols = cols || SEC_COLS;
    return list.map(function(s){
      return cols.map(function(c){ try{ return c[1](s); }catch(e){ return null; } });
    });
  }
  function qFiltered(){
    let list = SEC.filter(function(s){ return q.type === "전체" || s.type === q.type; });
    if(q.keyword){
      const k = q.keyword.toLowerCase();
      list = list.filter(function(s){ return secHay(s).indexOf(k) >= 0; });
    }
    list = list.filter(function(s){ return (q.status === "전체" || s.status === q.status) && qSubMatch(s); });
    if(q.route) list = list.filter(function(s){ return s.routeId === q.route; });
    return list;
  }
  function coContractInfo(c){
    const ids = new Set(), rows = new Set();
    const myNames = [c.name].concat(c.variants || []).map(normCompanyName);
    c.records.forEach(function(r){
      const s = secById.get(r.secId);
      (s && s.contracts || []).forEach(function(x){
        if(!x.party) return;
        const hit = x.partyCid ? (x.partyCid === c.cid) : (myNames.indexOf(normCompanyName(x.party)) >= 0);
        if(!hit) return;
        rows.add([r.secId, x.scope||"", x.unit||"", x.party].join("|"));
        if(x.contractId) ids.add(x.contractId);
      });
    });
    return {ids:ids.size, rows:rows.size};
  }
  const CO_COLS = [
    ["업체 식별값", function(c){ return c.cid; }],
    ["업체명", function(c){ return c.name; }],
    ["표기 통합", function(c){ return (c.variants||[]).join(" / "); }],
    ["업종", function(c){ return (c.sectors||[]).join("·"); }],
    ["참여 사업 수", function(c){ return new Set(c.records.map(function(r){ return r.secId; })).size; }],
    ["사업 단위 기록", function(c){ return c.records.filter(function(r){ return r.level === "사업"; }).length; }],
    ["공구 단위 기록", function(c){ return c.records.filter(function(r){ return r.level === "공구"; }).length; }],
    ["확정 계약(계약ID) 건", function(c){ return coContractInfo(c).ids; }],
    ["계약 원문 행", function(c){ return coContractInfo(c).rows; }],
    ["대표사 사업", function(c){ return new Set(c.records.filter(function(r){ return r.part === "대표사"; }).map(function(r){ return r.secId; })).size; }],
    ["공동도급 사업", function(c){ return new Set(c.records.filter(function(r){ return r.part === "공동도급"; }).map(function(r){ return r.secId; })).size; }],
    ["참여형태 미확인 기록", function(c){ return c.records.filter(function(r){ return r.part === "미확인"; }).length; }],
    ["수주금액(억원)", function(c){ return null; }],
    ["수주금액 산정 근거", function(c){ return "업체별 계약금액·지분율 미확인 — 산정 불가(사업 사업비를 업체 수주액으로 나누지 않음)"; }]
  ];
  const PLAN_COLS = [
    ["발주계획 ID", function(x){ return x.p.id; }],
    ["사업ID", function(x){ return x.s.id; }],
    ["사업명", function(x){ return x.s.name; }],
    ["도로유형", function(x){ return typeLabel(x.s.type); }],
    ["발주분야", function(x){ return planLabel(x.p); }],
    ["입찰 단계", function(x){ return planStageLabel(x.p); }],
    ["발주연도", function(x){ return x.p.year; }],
    ["발주월", function(x){ return x.p.month; }],
    ["일정 표기", function(x){ return x.p.dateText || null; }],
    ["일정 구분", function(x){ return x.p.dateKind === "month" ? "월 단위" : x.p.dateKind === "year" ? "연도만(월 미정)" : "자료 없음"; }],
    ["잠정·예정", function(x){ return x.p.tentative ? "잠정·예정" : "확정 표기"; }],
    ["발주기관", function(x){ return x.p.agency || x.s.client || x.s.agency || null; }],
    ["금액(억원)", function(x){ return nz(x.p.amountEok); }],
    ["금액 종류", function(x){ return x.p.amountKind || null; }],
    ["입찰공고일", function(x){ const m = planMilestones(x.p).filter(function(y){ return y.k === "입찰공고일"; })[0]; return m ? m.v : null; }],
    ["PQ 제출일", function(x){ const m = planMilestones(x.p).filter(function(y){ return y.k === "PQ 제출일"; })[0]; return m ? m.v : null; }],
    ["본입찰일", function(x){ const m = planMilestones(x.p).filter(function(y){ return y.k === "본입찰일"; })[0]; return m ? m.v : null; }],
    ["계약예정일", function(x){ const m = planMilestones(x.p).filter(function(y){ return y.k === "계약예정일"; })[0]; return m ? m.v : null; }],
    ["출처", function(x){ return x.p.source || null; }],
    ["원문 URL", function(x){ return x.p.sourceUrl || null; }],
    ["비고", function(x){ return x.p.note || null; }]
  ];
  const SIM_COLS = [
    ["사업ID", function(s){ return s.id; }],
    ["사업명", function(s){ return cmpValue(s, "name"); }],
    ["노선명", function(s){ return cmpValue(s, "route"); }],
    ["발주기관", function(s){ return cmpValue(s, "org"); }],
    ["사업연장(km)", function(s){ return nz(s.km); }],
    ["차로 수", function(s){ return specOf(s).lanes; }],
    ["설계속도(km/h)", function(s){ return specOf(s).speed; }],
    ["도로 폭원(m)", function(s){ return specOf(s).width; }],
    ["교량(개소)", function(s){ return specOf(s).bN; }],
    ["교량 연장(m)", function(s){ return specOf(s).bM; }],
    ["터널(개소)", function(s){ return specOf(s).tuN; }],
    ["터널 연장(m)", function(s){ return specOf(s).tuM; }],
    ["사업비(억원)", function(s){ const cm = costMeta(s); return cm.items.length === 1 ? cm.items[0].eok : null; }],
    ["사업비 종류", function(s){ const cm = costMeta(s); return cm.items.length === 1 ? cm.items[0].kind : null; }],
    ["비용 판정", function(s){ const cm = costMeta(s); return cm.items.length ? cm.items.map(function(it){ return it.kind + ":" + it.verdict; }).join(" · ") : null; }],
    ["복수 비용 표시", function(s){ return costDisplay(s); }],
    ["설계기간", function(s){ return specOf(s).design; }],
    ["공사기간", function(s){ return specOf(s).build; }],
    ["참여업체", function(s){ return cmpValue(s, "parties"); }],
    ["참고 유사도(%)", function(s){ const base = secById.get(SIM.sel[0]); if(!base || base.id === s.id) return null; const sc = simScore(base, s); return sc.score; }],
    ["유사도 산정 제외", function(s){ const base = secById.get(SIM.sel[0]); if(!base || base.id === s.id) return "기준 사업"; const sc = simScore(base, s); return sc.excl.join(", "); }]
  ];
  function xlsxBarHTML(screen){
    const map = {
      query:[["all","전체 사업 목록"],["filtered","현재 검색·필터 결과"]],
      order:[["plans","발주계획 목록"]],
      companies:[["companies","업체별 참여 실적"]],
      stats:[["stats","통계분석 결과"]],
      sim:[["similar","유사 사업 비교 결과"]]
    };
    return (map[screen]||[]).map(function(it){
      return '<button type="button" class="xbtn" data-xlsx="'+it[0]+'">⇩ 엑셀 · '+it[1]+'</button>';
    }).join("");
  }

  /* ================= 9. 화면 기록 · 초기화 ================= */
  function v20Init(){
    /* 엑셀 버튼 */
    ["xbarQuery","xbarOrder","xbarCo","xbarStats","xbarSim"].forEach(function(id){
      const el = document.getElementById(id);
      if(!el) return;
      const screen = {xbarQuery:"query",xbarOrder:"order",xbarCo:"companies",xbarStats:"stats",xbarSim:"sim"}[id];
      el.innerHTML = xlsxBarHTML(screen);
    });
    document.addEventListener("click", function(e){
      const b = e.target.closest("[data-xlsx]");
      if(!b) return;
      e.preventDefault();
      const n = exportXlsx(b.getAttribute("data-xlsx"));
      if(n >= 0){
        b.setAttribute("data-done","1");
        const old = b.textContent;
        b.textContent = "⇩ 저장됨 ("+n+"행)";
        setTimeout(function(){ b.textContent = old; b.removeAttribute("data-done"); }, 2200);
      }
    });
    /* 뒤로 가기 기록 */
    try{ history.replaceState({v:CUR_VIEW || "home", sheet:null}, "", location.hash || "#home"); }catch(e){}
    window.addEventListener("popstate", function(e){
      const st = e.state || {v:"home", sheet:null};
      const open = $("#sheet").classList.contains("open");
      const cur = $("#sheet").dataset.secId || "";
      if(st.sheet && String(st.sheet).indexOf("plan:") === 0){
        const pid = String(st.sheet).slice(5);
        if(!open || cur !== st.sheet) openPlanDetail(pid, {silent:true});
      } else if(st.sheet){
        if(!open || cur !== st.sheet) openDetail(st.sheet, {silent:true});
      } else if(open){
        closeSheet({silent:true});
      }
      setView(st.v || "home");
    });
    /* 유사 사업 */
    const sf = document.getElementById("simFilters");
    if(sf){
      sf.addEventListener("change", function(e){
        const k = e.target.getAttribute("data-simkey");
        if(!k) return;
        SIM[k] = e.target.value;
        SIM.limit = 30;
        if(k === "ck" || k === "type") sf.innerHTML = simFiltersHTML();
        renderSimBody();
      });
      sf.addEventListener("input", function(e){
        const k = e.target.getAttribute("data-simkey");
        if(!k || e.target.tagName !== "INPUT") return;
        SIM[k] = e.target.value;
        SIM.limit = 30;
        renderSimBody();
      });
      sf.addEventListener("click", function(e){
        const v = e.target.closest("[data-sview]");
        if(v){ SIM.view = v.getAttribute("data-sview"); sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
    }
    const srun = document.getElementById("simRun");
    if(srun) srun.addEventListener("click", function(){ SIM.limit = 30; renderSimBody(); window.scrollTo({top:0,behavior:"smooth"}); });
    const sreset = document.getElementById("simReset");
    if(sreset) sreset.addEventListener("click", function(){
      Object.assign(SIM, {type:"전체",kind:"전체",kmMin:"",kmMax:"",lanes:"전체",speed:"전체",agency:"전체",
        yearFrom:"",yearTo:"",status:"전체",bridge:"전체",ck:"전체",costMin:"",costMax:"",limit:30,msg:""});
      SIM.sel = [];
      if(sf) sf.innerHTML = simFiltersHTML();
      renderSimBody();
    });
    const slist = document.getElementById("simList");
    if(slist) slist.addEventListener("click", function(e){
      if(e.target.closest("[data-simmore]")){ SIM.limit += 30; renderSimBody(); return; }
      const b = e.target.closest("[data-simsel]");
      if(b){ simSelToggle(b.getAttribute("data-simsel")); renderSimBody(); }
    });
    const scmp = document.getElementById("simCompare");
    if(scmp) scmp.addEventListener("click", function(e){
      const b = e.target.closest("[data-simsel]");
      if(b){ simSelToggle(b.getAttribute("data-simsel")); renderSimBody(); }
    });
    const sbar = document.getElementById("simSelBar");
    if(sbar) sbar.addEventListener("click", function(e){
      if(e.target.closest("[data-simclear]")){ SIM.sel = []; SIM.msg = ""; renderSimBody(); return; }
      if(e.target.closest("[data-simgo]")){
        const c = document.getElementById("simCompare");
        if(c) c.scrollIntoView({behavior:"smooth", block:"start"});
      }
    });
    /* 단위 사업비 기준 선택 */
    document.addEventListener("change", function(e){
      const sel = e.target.closest && e.target.closest(".uc-kind");
      if(!sel) return;
      UC_CUR = sel.value;
      const box = sel.closest("#simUnitCost");
      if(box){ box.innerHTML = unitCostHTML(simFiltered(), "sim"); return; }
      const sb = document.getElementById("statUnitCost");
      if(sb) sb.innerHTML = unitCostHTML(SEC, "stats");
    });
    /* 관심 사업 */
    const fx = document.getElementById("favExport");
    if(fx) fx.addEventListener("click", favExport);
    const fi = document.getElementById("favImport");
    const ff = document.getElementById("favFile");
    if(fi && ff){
      fi.addEventListener("click", function(){ ff.value = ""; ff.click(); });
      ff.addEventListener("change", function(){ if(ff.files && ff.files[0]) favImportFile(ff.files[0]); });
    }
    const ft = document.getElementById("favTabs");
    if(ft) ft.addEventListener("click", function(e){
      const b = e.target.closest("[data-fgrp]");
      if(!b) return;
      FAV_GRP = b.getAttribute("data-fgrp");
      renderInterest();
    });
    favSync();
    /* 테스트·외부 연동용 */
    window.RoadInsightV2 = {
      version:V2.ver, spec:function(id){ return SPEC.get(id); }, specCount:function(){ return SPEC.size; },
      favIds:function(){ return FAV.slice(); }, favToggle:favToggle,
      sim:function(){ return {count:simFiltered().length, sel:SIM.sel.slice()}; },
      filter:function(){ return qFiltered().length; },
      unitCost:function(kind){ const r = ucAnalyze(SEC, kind || UC_CUR); return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, counts:r.counts, stats:ucStats(r.official), autoStats:ucStats(r.auto)}; },
      xlsxBytes:function(type){ const p = xlsxBuild(type); return {name:p.fileTag, b64:(function(){
        const b = xlsxBytes(p.title, xlsxMeta(), p.headers, p.rows, p.sheetName);
        let s = ""; for(let i=0;i<b.length;i++) s += String.fromCharCode(b[i]);
        return btoa(s);
      })(), rows:p.rows.length, headers:p.headers.length}; },
      statsRows:function(){ return statsRows().length; },
      milestones:function(id){ const r = PLAN_ROWS.filter(function(x){ return x.p.id === id; })[0]; return r ? planMilestones(r.p) : null; },
      openPlan:openPlanDetail, openDetail:openDetail, view:function(){ return CUR_VIEW; }
    };
  }


  /* ================= v2.2 모듈 C · 비용 구조 · 단위 사업비 · 유사도 · 품질관리 ================= */
/* =====================================================================
   RoadInsight v2.2 — 모듈 C
   비용 구조(기준연도·확정·적용범위·판정근거) · 단위 사업비 검증
   · 유사 사업 가중치 · 통계분석 · 데이터 확장 구조
   ===================================================================== */

  const V22 = {ver:"2.2", checkedAt:"2026-11-28"};
  try{ V21.ver = "2.2"; }catch(e){}
  try{ V2.ver = "2.2"; }catch(e){}

  /* ================= 1. 공통 유틸 (날짜·URL·확정구분) ================= */
  function safeUrl(u){
    if(u===null || u===undefined) return null;
    const s = String(u).trim();
    if(/[\u0000-\u001f]/.test(s)) return null;
    if(!/^https?:\/\/[^\s]+$/i.test(s)) return null;
    return s;
  }
  function safeImg(u){
    if(u===null || u===undefined) return null;
    const s = String(u).trim();
    if(/[\u0000-\u001f]/.test(s) === false && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
    return safeUrl(s);
  }
  function pad2(n){ return ("0"+n).slice(-2); }
  function toLL(v){
    if(!v) return null;
    if(Object.prototype.toString.call(v) === "[object Array]" && v.length >= 2 && isFinite(v[0]) && isFinite(v[1])) return [+v[0], +v[1]];
    if(typeof v === "object" && isFinite(v.lat) && isFinite(v.lng)) return [+v.lat, +v.lng];
    return null;
  }
  function coordOf(s){
    const c = (s && s.coords) || {};
    return {start:toLL(c.start), end:toLL(c.end), mode:c.mode, tier:c.tier,
            addr:c.addr || [], note:c.note, center:toLL(c.center)};
  }
  function dParse(v){
    if(v===null || v===undefined || v==="") return {kind:"none", raw:""};
    const s = String(v).trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if(m){
      const y = +m[1], mo = +m[2], d = +m[3];
      const dt = new Date(Date.UTC(y, mo-1, d));
      if(dt.getUTCFullYear()===y && dt.getUTCMonth()===mo-1 && dt.getUTCDate()===d)
        return {kind:"day", y:y, mo:mo, d:d, iso:y+"-"+pad2(mo)+"-"+pad2(d)};
      return {kind:"invalid", raw:s};
    }
    m = s.match(/^(\d{4})-(\d{1,2})$/);
    if(m && +m[2]>=1 && +m[2]<=12) return {kind:"month", y:+m[1], mo:+m[2], iso:m[1]+"-"+pad2(+m[2])};
    m = s.match(/^(\d{4})$/);
    if(m) return {kind:"year", y:+m[1], iso:m[1]};
    return {kind:"invalid", raw:s};
  }
  function dKey(p){
    if(!p) return null;
    if(p.kind==="day") return p.iso;
    if(p.kind==="month") return p.iso+"-01";
    if(p.kind==="year") return p.y+"-01-01";
    return null;
  }
  const BASE_D = dParse(ST.baseDate);
  const BASE_ISO = BASE_D.kind==="day" ? BASE_D.iso : ST.baseDate;

  function normProjName(v){
    return String(v||"").replace(/\(주\)|주식회사|㈜/g,"").replace(/[\s\-_·.,()\[\]「」『』]/g,"").toLowerCase();
  }
  function tolKm(km){ const k = Math.abs(Number(km)||0); return Math.max(0.05, k*0.01); }
  function pdKm(pd){
    if(!pd) return null;
    const t = String(pd.outline || "").replace(/&gt;/g,">").replace(/&lt;/g,"<").replace(/&amp;/g,"&");
    let m = t.match(/(?:^|[^0-9.])([0-9]+(?:\.[0-9]+)?)\s*(?:km|KM|Km|㎞)/);
    if(!m) m = t.match(/연장[^0-9]{0,8}([0-9]+(?:\.[0-9]+)?)/);
    return m ? Math.round(+m[1]*1000)/1000 : null;
  }
  function yearListFrom(s){
    const out = [];
    const add = function(y){ if(y && out.indexOf(y)<0) out.push(y); };
    const ev = s.evidence || {};
    (ev.sourceDates || []).forEach(function(d){ add(yearOfText(d)); });
    (s.sources || []).forEach(function(x){ add(yearOfText(x.label)); });
    add(yearOfText(ev.asOf)); add(yearOfText(ev.checkedAt));
    return out;
  }

  /* ================= 2. 비용 항목 메타 구조 ================= */
  const COST_SCOPE_VALUES = ["전체 사업","개별 구간","공구","계약 단위","미확인"];
  const GRADE = {OFF:"원문 확인", AUTO:"자동 판정", MIS:"범위 불일치", UNK:"미확인"};
  const VERDICTS = ["원문 확인","자동 판정","범위 불일치","미확인","연장 미확인","복수 기록","중복 확인","중복 의심"];

  function costCertainty(c){
    const q = String((c && c.quality) || "");
    const k = String((c && c.kind) || "");
    if(q.indexOf("추정")>=0 || k.indexOf("추정")>=0) return {v:"추정", why:"원문에 추정 표기"};
    if(k === "도급액") return {v:"확정", why:"도급액(계약 시점 금액)으로 확인 — 최종 정산금액은 아님"};
    return {v:"미확인", why:"원문에 확정·추정 구분 없음"};
  }
  function contractInfo(s, c){
    const k = String((c && c.kind) || "");
    const q = String((c && c.quality) || "");
    const stage = k === "도급액" ? "도급(계약)금액" : ((k.indexOf("추정")>=0 || q.indexOf("추정")>=0) ? "추정 금액" : "금액 단계 미확인");
    return {first:null, changed:null, final:null,
            dogeup: k === "도급액" ? nz(c.eok) : null,
            stage:stage,
            note: k === "도급액"
              ? "도급액은 계약 시점 금액입니다. 최초·변경 계약금액 및 최종 정산금액 구분은 원문에서 확인되지 않습니다."
              : "최초 계약금액·변경 계약금액·최종 정산금액 구분은 원문에서 확인되지 않습니다."};
  }

  /* 2-1. 비용·연장이 확보된 원문 기록 식별 */
  function costEvidence(s, c){
    const b = String((c && c.basis) || "");
    const eok = nz(c && c.eok);
    if(/15052289/.test(b) && s.pd){
      const km = pdKm(s.pd);
      return {key:"pd", sameRow:true, id:"15052289 · " + String(s.pd.workName || s.pd.siteNo || ""),
              kindLabel:"공공데이터포털 국토교통부_도로 공사정보(15052289) 원문 행",
              rowName:String(s.pd.workName || ""), km:km, kmSrc:"같은 원문 행의 사업개요 연장",
              costSrc:"같은 원문 행의 도급액(amountWon)", sourceDate:null};
    }
    if(/건설중·확장중/.test(b) && s.budget){
      return {key:"budget", sameRow:true, id:"노선현황 · " + String(s.budget.name || ""),
              kindLabel:"한국도로공사 건설중·확장중 노선현황 원문 행",
              rowName:String(s.budget.name || ""), km:nz(s.budget.km), kmSrc:"같은 원문 행의 노선 연장",
              costSrc:"같은 원문 행의 총사업비", sourceDate:null};
    }
    if(c.kind === "건설비" && (s.excon || []).length){
      const rows = (s.excon || []).filter(function(r){ return r && nz(r.costEok) !== null; });
      let hit = rows.filter(function(r){ return eok !== null && Math.abs(nz(r.costEok) - eok) <= 0.6; })[0] || null;
      if(!hit && rows.length === 1) hit = rows[0];
      if(hit){
        return {key:"excon", sameRow:true, id:"건설공사 · " + String(hit.span || "원문 행"),
                kindLabel:"한국도로공사 고속도로 건설공사 원문 행",
                rowName:String(hit.span || ""), km:nz(hit.km), kmSrc:"같은 원문 행의 연장",
                costSrc:"같은 원문 행의 건설비", sourceDate:null, row:hit};
      }
      return {key:"excon-none", sameRow:false, id:"", kindLabel:"건설공사 원문", rowName:"",
              km:null, kmSrc:"", costSrc:"", sourceDate:null};
    }
    if(/건설CALS/.test(b) && s.pd){
      const km = pdKm(s.pd);
      return {key:"cals-label", sameRow:false, id:"건설CALS · " + String(s.cals && s.cals.siteNo || s.pd.workName || ""),
              kindLabel:"건설CALS 일반국도 공사정보 공사비(공사비는 CALS, 연장은 15052289 원문 행)",
              rowName:String(s.pd.workName || ""), km:km, kmSrc:"15052289 원문 행의 사업개요 연장(비용과 다른 기록)",
              costSrc:"건설CALS 공사비", sourceDate:null};
    }
    if(/설계중 노선 현황/.test(b)){
      const sd = (s.evidence && (s.evidence.sourceDates || [])[0]) || null;
      return {key:"label", sameRow:false, id:"설계중 노선현황 · " + String(s.name || ""),
              kindLabel:"한국도로공사 설계중 노선현황(15001306)", rowName:"",
              km:null, kmSrc:"", costSrc:"자료의 사업 1건", sourceDate:sd};
    }
    if(/사업현황/.test(b)){
      const sd = (s.evidence && (s.evidence.sourceDates || [])[0]) || null;
      return {key:"label", sameRow:false, id:"발주기관 사업현황 · " + String(s.name || ""),
              kindLabel:"발주기관(외청·산하기관) 사업현황", rowName:"",
              km:null, kmSrc:"", costSrc:"자료의 사업 1건", sourceDate:sd};
    }
    return {key:"none", sameRow:false, id:"", kindLabel:String(c.basis || "출처 미확인"), rowName:"",
            km:null, kmSrc:"", costSrc:"", sourceDate:null};
  }

  /* 2-2. 적용 범위 판정 (출처 명칭이 아니라 확보된 기록 기준) */
  function scopeInfo(s, c, ev){
    const km = nz(s.km);
    if(ev.key === "pd") return {v:"계약 단위", id:ev.rowName, why:"15052289 원문 1행(공사 1건)의 도급액", from:"동일 원문 행"};
    if(ev.key === "budget"){
      const bk = ev.km;
      if(bk !== null && km !== null && Math.abs(bk-km) <= tolKm(km))
        return {v:"전체 사업", id:ev.rowName, why:"노선현황 원문 행의 총사업비와 노선 연장이 이 구간과 일치", from:"동일 원문 행", whole:true};
      return {v:"전체 사업", id:ev.rowName,
              why:"노선현황 원문의 노선 전체 총사업비(행 연장 " + (bk===null?"미확인":bk+"km") + ")", from:"동일 원문 행", whole:true};
    }
    if(ev.key === "excon"){
      const n = (s.excon || []).length;
      if(n > 1 || /공구/.test(String(s.name||"")))
        return {v:"공구", id:ev.rowName, why:"건설공사 원문 공구 행(" + ev.rowName + ")의 건설비", from:"동일 원문 행"};
      return {v:"개별 구간", id:ev.rowName, why:"건설공사 원문 구간 행(" + ev.rowName + ")의 건설비", from:"동일 원문 행"};
    }
    if(ev.key === "label"){
      const b = String(c.basis || "");
      if(/설계중 노선 현황/.test(b))
        return {v:"개별 구간", id:String(s.name||""), why:"설계중 노선현황의 사업 1건 — 원문 행 대응은 저장되지 않아 명칭·사업명으로만 판정", from:"출처 명칭 기반 자동 판정"};
      return {v:"전체 사업", id:String(s.name||""), why:"발주기관 사업현황의 사업 1건 — 원문 행 대응은 저장되지 않아 명칭·사업명으로만 판정", from:"출처 명칭 기반 자동 판정"};
    }
    if(ev.key === "cals-label")
      return {v:"개별 구간", id:String(s.name||""), why:"건설CALS 사업 1건의 공사비 · 연장은 15052289 같은 사업 행에서 확인(다른 기록)", from:"출처·사업명 기반 자동 판정"};
    return {v:"미확인", id:"", why:"비용 적용 범위를 원문에서 확인하지 못함", from:"—"};
  }
  function kmScopeInfo(s, c, ev){
    const km = nz(s.km);
    if(km === null || km <= 0) return {v:"미확인", id:"", why:"사업연장 미확인", from:"—", km:null};
    if(ev.sameRow && ev.km !== null)
      return {v:(ev.key === "pd" ? "계약 단위" : ev.key === "budget" ? "전체 사업" : (/공구/.test(String(s.name||"")) || (s.excon||[]).length > 1 ? "공구" : "개별 구간")),
              id:ev.rowName, why:ev.kmSrc + "(" + ev.km + "km)", from:"동일 원문 행", km:ev.km,
              same:Math.abs(ev.km-km) <= tolKm(km)};
    return {v:"개별 구간", id:String(s.name||""), why:"사업연장 값만 확인 — 원문 행과의 대응 미확인", from:"자동 판정", km:km, same:false};
  }

  /* 2-3. 판정 등급 */
  function judgeCost(s, c, ev, sc, ks){
    const km = nz(s.km);
    if(ev.sameRow && sc.from === "동일 원문 행" && ks.from === "동일 원문 행"){
      if(sc.whole && ks.km !== null && (km === null || Math.abs(ks.km-km) > tolKm(km)))
        return {grade:GRADE.MIS, flag:"",
                why:"비용은 노선 전체(" + ks.km + "km) 총사업비인데 이 사업 구간은 " + (km===null?"연장 미확인":km + "km") + " — 적용 범위가 다름"};
      if(ks.same === false)
        return {grade:GRADE.OFF, flag:"검토 필요",
                why:"비용·연장이 같은 원문 행에서 확인되었으나, 그 행의 연장(" + ks.km + "km)이 사업연장(" + km + "km)과 다름"};
      return {grade:GRADE.OFF, flag:"", why:"비용과 연장이 같은 원문 행에서 함께 확인됨"};
    }
    if(sc.whole && ks.km !== null && (km === null || Math.abs(ks.km-km) > tolKm(km)))
      return {grade:GRADE.MIS, flag:"", why:"비용은 노선 전체 총사업비, 연장은 개별 구간 — 범위가 다름"};
    if(ev.key === "label")
      return {grade:GRADE.AUTO, flag:"", why:"원문 행 대응이 저장되어 있지 않아 출처 명칭·사업명 대응으로만 범위를 판정"};
    if(ev.key === "cals-label")
      return {grade:GRADE.AUTO, flag:"", why:"공사비와 연장을 서로 다른 기록(CALS / 15052289)에서 같은 사업명으로 연결 — 자동 판정"};
    if(ev.key === "none")
      return {grade:GRADE.UNK, flag:"", why:"비용의 원문 범위를 확인하지 못함"};
    return {grade:GRADE.UNK, flag:"", why:"판정 근거 부족"};
  }

  /* 2-4. 기준연도·확정 구조 */
  function costYearInfo(s, c, ev){
    const evi = s.evidence || {};
    const years = yearListFrom(s);
    const labels = (s.sources || []).map(function(x){ return String(x.label || ""); });
    let publish = null;
    for(let i=0;i<labels.length;i++){
      const m = labels[i].match(/((?:19|20)\d{2})[.\-](\d{1,2})(?:[.\-](\d{1,2}))?/);
      if(m){ publish = {y:+m[1], mo:+m[2], d:m[3]?+m[3]:null, label:labels[i]}; break; }
    }
    const srcDates = (evi.sourceDates || []).slice().sort();
    const sourceDate = ev.sourceDate || (srcDates.length ? srcDates[0] : null);
    const ci = contractInfo(s, c);
    return {basisYear:null,
            basisYearWhy:"금액의 산정 기준연도(물가 수준)는 원문에 표기되지 않음",
            candidates:years, publish:publish, sourceDate:sourceDate,
            checkedAt:evi.checkedAt || evi.baseDate || null,
            contract:ci,
            note:(years.length > 1 ? "자료 안에 여러 연도 표기가 있어 첫 연도를 기준연도로 임의 적용하지 않음" : "")};
  }

  /* 2-5. 사업 시기 참고연도 (금액 산정 기준연도와 분리) */
  function projYearRef(s){
    const c = s.construction || {};
    const e = dParse(c.end);
    if(e.y) return {y:e.y, src:(s.status==="준공" ? "준공연도" : "시공 종료예정연도")};
    const ex = s.excon || [];
    for(let i=0; i<ex.length; i++){
      const m = String(ex[i].period || "").match(/((?:19|20)\d{2})\s*$/);
      if(m) return {y:+m[1], src:"건설공사 원문 시행기간"};
    }
    const m2 = String((s.budget || {}).period || "").match(/((?:19|20)\d{2})\s*$/);
    if(m2) return {y:+m2[1], src:"노선현황 시행기간"};
    return {y:null, src:""};
  }

  /* 2-6. 중복 사업비 분류 (동일 금액만으로 확정하지 않음) */
  function dupClassOf(a, b){
    if(a.kind !== b.kind || Math.abs(a.eok - b.eok) > 0.01) return null;
    const aName = normProjName(a.s.name), bName = normProjName(b.s.name);
    const sameRoute = a.s.routeId && a.s.routeId === b.s.routeId;
    const sameClient = String(a.s.client||"") && String(a.s.client||"") === String(b.s.client||"");
    const aCals = a.s.cals && a.s.cals.siteNo, bCals = b.s.cals && b.s.cals.siteNo;
    const sameCals = aCals && bCals && aCals === bCals;
    const sameRowId = a.ev.id && b.ev.id && a.ev.id === b.ev.id;
    if(sameRowId || sameCals) return {cls:"중복 확인", why:"같은 원문 행(사업번호)이 두 구간에 중복 수록 — 반복 합산 방지"};
    if(aName && aName === bName && sameRoute) return {cls:"중복 확인", why:"사업명·노선이 같고 금액 종류·금액도 같음 — 같은 사업의 중복 수록"};
    if(aName && aName === bName) return {cls:"중복 의심", why:"사업명이 같고 금액 종류·금액이 같음 — 노선·공구·계약 단위 확인 필요"};
    if(sameRoute && sameClient) return {cls:"중복 의심", why:"같은 노선·발주기관에서 같은 금액 — 계약 단위·공구 확인 필요"};
    return {cls:"별개 사업", why:"사업명·노선·발주기관이 달라 같은 금액이 우연히 일치한 별개 사업"};
  }

  var COSTX = null;
  function buildCostX(){
    if(COSTX) return COSTX;
    COSTX = new Map();
    const flat = [];
    SEC.forEach(function(s){
      (s.costs || []).forEach(function(c, i){
        const eok = nz(c.eok);
        if(eok === null) return;
        const ev = costEvidence(s, c);
        const sc = scopeInfo(s, c, ev);
        const ks = kmScopeInfo(s, c, ev);
        const jd = judgeCost(s, c, ev, sc, ks);
        const y = costYearInfo(s, c, ev);
        const ct = costCertainty(c);
        const kmUse = (jd.grade === GRADE.OFF || jd.grade === GRADE.AUTO) ? (ks.km !== null ? ks.km : nz(s.km)) : nz(s.km);
        const rec = {s:s, c:c, i:i, kind:String(c.kind || "종류 미확인"), eok:eok,
          basis:c.basis || "", quality:c.quality || "",
          ev:ev, scope:sc.v, scopeId:sc.id, scopeWhy:sc.why, scopeFrom:sc.from,
          kmScope:ks.v, kmScopeId:ks.id, kmScopeWhy:ks.why, kmScopeFrom:ks.from,
          grade:jd.grade, flag:jd.flag, gradeWhy:jd.why,
          kmUse:kmUse, kmUseSrc:(jd.grade === GRADE.OFF && ks.from === "동일 원문 행" ? "원문 행 연장" : "사업연장"),
          kmDiff:(jd.grade === GRADE.OFF && ks.km !== null && nz(s.km) !== null && Math.abs(ks.km - nz(s.km)) > tolKm(nz(s.km))),
          certainty:ct.v, certaintyWhy:ct.why,
          stage:y.contract.stage, contract:y.contract,
          baseYear:y.basisYear, baseYearWhy:y.basisYearWhy, yearInfo:y,
          publishDate:(y.publish ? (y.publish.y + "-" + pad2(y.publish.mo) + (y.publish.d ? "-" + pad2(y.publish.d) : "")) : null),
          sourceDate:y.sourceDate, checkedAt:y.checkedAt,
          dupClass:"단일", dupWhy:"", dupWith:[],
          ref:projYearRef(s)};
        flat.push(rec);
      });
    });
    /* 1차: 같은 종류·금액 그룹 */
    const grp = new Map();
    flat.forEach(function(r){
      const k = r.kind + "|" + Math.round(r.eok*100)/100;
      if(!grp.has(k)) grp.set(k, []);
      grp.get(k).push(r);
    });
    grp.forEach(function(list){
      if(list.length < 2) return;
      list.forEach(function(a){
        const others = list.filter(function(b){ return b !== a && b.s.id !== a.s.id; });
        if(!others.length) return;
        const cls = others.map(function(b){ return {b:b, r:dupClassOf(a, b)}; }).filter(function(x){ return x.r; });
        if(!cls.length) return;
        const order = {"중복 확인":0, "중복 의심":1, "별개 사업":2};
        cls.sort(function(x, y){ return order[x.r.cls] - order[y.r.cls]; });
        const top = cls[0];
        a.dupClass = top.r.cls;
        a.dupWhy = top.r.why;
        a.dupWith = cls.map(function(x){ return x.b.s.id + " · " + x.b.s.name; });
      });
    });
    /* 2차: 사업 내 같은 종류 복수 기록 → 판정 */
    SEC.forEach(function(s){
      const items = flat.filter(function(r){ return r.s.id === s.id; });
      const kindCnt = {};
      items.forEach(function(r){ kindCnt[r.kind] = (kindCnt[r.kind]||0) + 1; });
      items.forEach(function(r){
        if(kindCnt[r.kind] > 1){ r.verdict = "복수 기록"; r.verdictWhy = "같은 사업·같은 종류 금액이 " + kindCnt[r.kind] + "건 — 첫 값 임의 선택 안 함"; return; }
        if(r.dupClass === "중복 확인"){ r.verdict = "중복 확인"; r.verdictWhy = r.dupWhy; return; }
        if(r.dupClass === "중복 의심"){ r.verdict = "중복 의심"; r.verdictWhy = r.dupWhy; return; }
        if(r.kmUse === null || r.kmUse <= 0){ r.verdict = "연장 미확인"; r.verdictWhy = "사업연장 미확인"; return; }
        if(r.grade === GRADE.OFF){ r.verdict = "원문 확인"; r.verdictWhy = r.gradeWhy; return; }
        if(r.grade === GRADE.AUTO){ r.verdict = "자동 판정"; r.verdictWhy = r.gradeWhy; return; }
        if(r.grade === GRADE.MIS){ r.verdict = "범위 불일치"; r.verdictWhy = r.gradeWhy; return; }
        r.verdict = "미확인"; r.verdictWhy = r.gradeWhy;
      });
    });
    const bySec = new Map();
    flat.forEach(function(r){
      if(!bySec.has(r.s.id)) bySec.set(r.s.id, []);
      bySec.get(r.s.id).push(r);
    });
    bySec.forEach(function(list, id){
      COSTX.set(id, {items:list.map(function(r){
        return {i:r.i, kind:r.kind, eok:r.eok, quality:r.quality, basis:r.basis,
                certainty:r.certainty, certaintyWhy:r.certaintyWhy, stage:r.stage, contract:r.contract,
                scope:r.scope, scopeId:r.scopeId, scopeWhy:r.scopeWhy, scopeFrom:r.scopeFrom,
                kmScope:r.kmScope, kmScopeId:r.kmScopeId, kmScopeWhy:r.kmScopeWhy, kmScopeFrom:r.kmScopeFrom,
                grade:r.grade, flag:r.flag, gradeWhy:r.gradeWhy, verdict:r.verdict, verdictWhy:r.verdictWhy,
                kmUse:r.kmUse, kmUseSrc:r.kmUseSrc, kmDiff:r.kmDiff,
                baseYear:r.baseYear, baseYearWhy:r.baseYearWhy, yearInfo:r.yearInfo,
                publishDate:r.publishDate, sourceDate:r.sourceDate, checkedAt:r.checkedAt,
                sourceLabel:r.ev.kindLabel, rowName:r.ev.rowName, evidenceId:r.ev.id,
                contractFirst:r.contract.first, contractChanged:r.contract.changed, contractFinal:r.contract.final,
                dupClass:r.dupClass, dupWhy:r.dupWhy, dupWith:r.dupWith,
                dup:r.dupClass === "중복 확인" || r.dupClass === "중복 의심",
                match:(r.verdict === "원문 확인" || r.verdict === "자동 판정"),
                matchWhy:r.verdictWhy,
                ref:r.ref};
      })});
    });
    return COSTX;
  }
  function ensureCostX(){ return COSTX || buildCostX(); }
  function costMeta(s){
    ensureCostX();
    const o = COSTX.get(s && s.id) || {items:[]};
    const items = o.items || [];
    return {items:items,
            any:items.length > 0,
            verified:items.filter(function(x){ return x.verdict === "원문 확인"; }),
            official:items.filter(function(x){ return x.verdict === "원문 확인"; }),
            auto:items.filter(function(x){ return x.verdict === "자동 판정"; }),
            certainCnt:{확정:items.filter(function(x){ return x.certainty==="확정"; }).length,
                        추정:items.filter(function(x){ return x.certainty==="추정"; }).length,
                        미확인:items.filter(function(x){ return x.certainty==="미확인"; }).length},
            scopeCnt:function(v){ return items.filter(function(x){ return x.scope===v; }).length; },
            years:items.filter(function(x){ return x.baseYear; })};
  }
  function dupCostSecCount(){
    let n = 0;
    SEC.forEach(function(s){
      if(costMeta(s).items.some(function(x){ return x.dupClass === "중복 확인" || x.dupClass === "중복 의심"; })) n++;
    });
    return n;
  }
  function dupCostSummary(){
    const out = {groups:0, checked:0, suspect:0, separate:0, secs:0, checkedSecs:[], suspectSecs:[], separateSecs:[]};
    SEC.forEach(function(s){
      costMeta(s).items.forEach(function(it){
        if(it.dupClass === "중복 확인"){ out.checked++; if(out.checkedSecs.indexOf(s.id)<0) out.checkedSecs.push(s.id); }
        else if(it.dupClass === "중복 의심"){ out.suspect++; if(out.suspectSecs.indexOf(s.id)<0) out.suspectSecs.push(s.id); }
        else if(it.dupClass === "별개 사업"){ out.separate++; if(out.separateSecs.indexOf(s.id)<0) out.separateSecs.push(s.id); }
      });
    });
    out.secs = dupCostSecCount();
    return out;
  }
  function judgeSummary(pool){
    const out = {items:0, secs:0, oficialSecs:0, autoSecs:0, byVerdict:{}};
    VERDICTS.forEach(function(v){ out.byVerdict[v] = 0; });
    (pool || SEC).forEach(function(s){
      const cm = costMeta(s);
      if(!cm.items.length) return;
      out.secs++;
      let off = false, aut = false;
      cm.items.forEach(function(it){
        out.items++;
        if(out.byVerdict[it.verdict] != null) out.byVerdict[it.verdict]++;
        if(it.verdict === "원문 확인") off = true;
        if(it.verdict === "자동 판정") aut = true;
      });
      if(off) out.oficialSecs++;
      if(aut) out.autoSecs++;
    });
    return out;
  }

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

  /* ================= 4. 사업비 구조 블록 (상세화면) ================= */
  function costStructureBox(s){
    const cm = costMeta(s);
    let h = '<div class="blk"><div class="bh"><b>🧾 사업비 구조 (분석용)</b><span class="sub">종류 · 판정 · 기준연도 · 확정 · 적용범위</span></div>';
    if(!cm.items.length){
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:9px;padding:10px;color:#6b7280">공개자료에서 확인된 비용 항목이 없습니다. 금액을 임의로 만들지 않았습니다.</div></div>';
      return h;
    }
    cm.items.forEach(function(it){
      const badge = it.verdict === "원문 확인" ? "conf" : it.verdict === "자동 판정" ? "est" : "unk";
      h += '<div class="cost-row" style="align-items:flex-start"><div class="ck">'+esc(it.kind)
        + (it.dup ? '<div style="font-size:9px;color:#b45309;font-weight:800;margin-top:2px">' + esc(it.dupClass) + '</div>' : '')+'</div>'
        + '<div class="cv"><b>'+(it.eok===null?NA:esc(fmtMoney(it.eok)))+'</b>'
        + '<span>'+esc(it.basis || "출처 원문")+'</span>'
        + '<span style="display:block;font-size:10px;color:#6b7280;margin-top:2px">범위 ' + esc(it.scope) + (it.scopeId ? " · " + esc(it.scopeId) : "") + ' · 근거 ' + esc(it.scopeFrom)
        + ' · 연장범위 ' + esc(it.kmScope) + (it.kmUseSrc ? "(" + esc(it.kmUseSrc) + " " + (it.kmUse===null?"미확인":esc(it.kmUse)+"km") + ")" : "") + '</span>'
        + '<span style="display:block;font-size:10px;color:#6b7280;margin-top:1px">기준연도 ' + (it.baseYear ? esc(it.baseYear+"년") : '<b style="color:#b45309">산정 기준연도 미확인</b>')
        + (it.sourceDate ? " · 자료 기준일 " + esc(it.sourceDate) : "") + (it.publishDate ? " · 발행 " + esc(it.publishDate) : "") + '</span>'
        + '<span style="display:block;font-size:10px;color:#9ca3af;margin-top:1px">금액 단계 ' + esc(it.stage) + ' · 계약금액 구조 최초 ' + (it.contractFirst?esc(fmtNum(it.contractFirst))+"억원":"미확인") + ' / 변경 ' + (it.contractChanged?esc(fmtNum(it.contractChanged))+"억원":"미확인") + ' / 최종 정산 ' + (it.contractFinal?esc(fmtNum(it.contractFinal))+"억원":"미확인") + ' · 확인일 ' + esc(it.checkedAt || "미확인") + '</span>'
        + (it.ref.y?'<span style="display:block;font-size:10px;color:#9ca3af;margin-top:1px">참고: 사업연도 '+it.ref.y+'년('+esc(it.ref.src)+')</span>':'')
        + '</div>'
        + '<span class="cq '+badge+'">'+esc(it.verdict)+'</span></div>';
      h += '<div class="mc-note" style="margin:-2px 0 6px">· ' + esc(it.gradeWhy) + ' · 확정 판단: ' + esc(it.certaintyWhy) + ' · 금액 단계: ' + esc(it.contract.note)
        + (it.dup ? '<br>· ' + esc(it.dupClass) + ' — ' + esc(it.dupWhy) + (it.dupWith.length ? ' (같은 금액: ' + esc(it.dupWith.join(" / ")) + ')' : '') : '') + '</div>';
    });
    const v = cm.verified;
    const rt = specRatioInfo(s);
    if(v.length === 1 && v[0].kmUse){
      const per = (v[0].eok / v[0].kmUse);
      h += '<div class="mc-note" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:8px 9px;color:#166534">· <b>단위 사업비(원문 확인)</b> — '+esc(v[0].kind)+' '+esc(fmtNum(v[0].eok))+'억원 ÷ '+esc(v[0].kmUse)+'km(' + esc(v[0].kmUseSrc) + ') = <b>'+fmtNum(Math.round(per*10)/10,1)+'억원/km</b> ('+esc(v[0].certainty)+', 산정 기준연도 '+(v[0].baseYear?esc(v[0].baseYear+"년"):"미확인")+')'
        + (v[0].kmDiff ? '<br>· 원문 행 연장과 사업연장이 달라 <b>검토 필요</b> — 계산에는 원문 행 연장을 사용했습니다.' : '') + '</div>';
    } else if(cm.auto.length === 1 && cm.items.filter(function(x){ return x.match; }).length === 1 && cm.auto[0].kmUse){
      const a = cm.auto[0];
      h += '<div class="mc-note" style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 9px;color:#92400e">· <b>자동 판정 참고</b> — '+esc(a.kind)+' '+esc(fmtNum(a.eok))+'억원 ÷ '+esc(nz(s.km))+'km = <b>'+fmtNum(Math.round(a.eok/nz(s.km)*10)/10,1)+'억원/km</b>. 원문 행 대응이 저장되어 있지 않아 공식(원문 확인) 통계와 분리해 표시합니다.</div>';
    } else if(nz(s.km) === null || nz(s.km) <= 0){
      h += '<div class="mc-note" style="color:#b45309">· 사업연장이 확인되지 않아 단위 사업비를 계산하지 않습니다(0으로 나누지 않음).</div>';
    } else if(cm.items.some(function(x){ return x.verdict !== "원문 확인"; })){
      h += '<div class="mc-note" style="color:#b45309">· 비용의 범위가 원문 행에서 확인되지 않았거나 사업연장 범위와 달라 이 사업은 단위 사업비 <b>원문 확인 통계에서 제외</b>됩니다.</div>';
    }
    if(rt.state === "partial" || rt.state === "unknown" || rt.over){
      h += '<div class="mc-note" style="color:#b45309">· 교량·터널 비율 — ' + esc(rt.why) + '</div>';
    }
    h += '<div class="mc-note">· 확정 여부는 원문 표기(추정/도급액)로만 나눴습니다. 추정 표기가 없다는 이유만으로 확정 금액으로 보지 않으며, 도급액은 계약 시점 금액으로 최종 정산금액이 아닙니다.<br>· 산정 기준연도가 확인되지 않으면 비워 두고 자료 발행연도·기준일은 참고로만 표시합니다(물가 보정 없음, 복수 연도 중 첫 값 임의 적용 없음).</div></div>';
    return h;
  }

  /* ================= 5. 사업 변경 이력 구조 ================= */
  const CHANGE_FIELDS = ["사업 ID","변경 항목","변경 전 값","변경 후 값","변경 확인일","자료 출처","변경 사유","확인 상태"];
  const CHANGE_LOG = Array.isArray(DATA.changeLogs) && DATA.changeLogs.length ? DATA.changeLogs : (Array.isArray(DATA.changeHistory) ? DATA.changeHistory : []);
  function changeHistoryBox(s){
    const rows = CHANGE_LOG.filter(function(x){ return x && x.secId === s.id; });
    let h = '<div class="blk"><div class="bh"><b>🕓 사업 변경 이력</b><span class="sub">기록 구조 · 자동 감지 아님</span></div>';
    if(!rows.length){
      h += '<div class="mc-note" style="background:#f9fafb;border:1px dashed #d1d5db;border-radius:9px;padding:10px;color:#6b7280">등록된 변경 이력 없음</div>';
    } else {
      h += '<div style="overflow-x:auto"><table class="chg-tbl"><thead><tr>'+CHANGE_FIELDS.slice(1).map(function(f){ return '<th>'+esc(f)+'</th>'; }).join("")+'</tr></thead><tbody>'
        + rows.map(function(r){
            return '<tr>'+["field","before","after","checkedAt","source","reason","status"].map(function(k){ return '<td>'+(r[k]?esc(r[k]):NA)+'</td>'; }).join("")+'</tr>';
          }).join("")+'</tbody></table></div>';
    }
    h += '<div class="mc-note">· 저장 항목: '+CHANGE_FIELDS.map(esc).join(" · ")+'<br>· '+(rows.length?'변경 전 값과 확인 근거를 기록에 보존합니다.':'실제 변경 기록이 없으므로 가상의 이력을 만들지 않습니다.')+' 자동 변경 감지·알림은 API 연동 이후 개발 예정입니다.</div></div>';
    return h;
  }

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

  /* ================= 7. 유사 사업 분석 v2.2 (가중치) ================= */
  const SIMW_DEFAULT = {type:20, kind:20, km:15, lanes:15, br:15, sp:10, cost:5};
  const SIMW_LABEL = {type:"도로 유형", kind:"신설·확장·개량", km:"사업연장", lanes:"차로 수",
                      br:"교량·터널 비율", sp:"설계속도·폭원", cost:"동일 기준 사업비"};
  let SIMW = Object.assign({}, SIMW_DEFAULT);
  Object.assign(SIM, {matchType:false, matchKind:false, noCost:false});
  function simWeightTotal(){ return Object.keys(SIMW_DEFAULT).reduce(function(a,k){ return a + (+SIMW[k]||0); }, 0); }
  function simActiveKeys(){
    return Object.keys(SIMW_DEFAULT).filter(function(k){ return (+SIMW[k]||0) > 0 && !(k === "cost" && SIM.noCost); });
  }
  function simWeightsHTML(){
    let h = '<div class="wt-grid">';
    Object.keys(SIMW_DEFAULT).forEach(function(k){
      h += '<label class="sim-f"><span>'+esc(SIMW_LABEL[k])+' <b style="color:#9ca3af">%</b></span>'
        + '<input type="number" min="0" max="100" step="1" data-wkey="'+k+'" value="'+(SIMW[k])+'"></label>';
    });
    h += '</div>';
    const tot = simWeightTotal();
    h += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">'
      + '<span data-wtotal style="font-size:10.5px;font-weight:800;color:'+(Math.round(tot)===100?'#15803d':'#b45309')+'">가중치 합 '+tot+'%'+(Math.round(tot)===100?'':' · 100%로 맞추면 그대로, 아니면 합계 기준으로 재정규화')+'</span>'
      + '<button type="button" class="qbtn" data-wreset="1">가중치 초기화</button></div>';
    h += '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:7px;font-size:11px;font-weight:700;color:#374151">'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="matchType"'+(SIM.matchType?' checked':'')+'> 도로 유형 일치</label>'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="matchKind"'+(SIM.matchKind?' checked':'')+'> 사업 구분 일치</label>'
      + '<label style="display:flex;align-items:center;gap:4px"><input type="checkbox" data-simopt="noCost"'+(SIM.noCost?' checked':'')+'> 사업비 제외 검색</label>'
      + '<span style="font-size:10px;color:#9ca3af;font-weight:700">일치 조건은 검색 결과에서 기준 사업을 먼저 선택하면 적용됩니다.</span></div>';
    return h;
  }
  function simFiltersHTML(){
    const types = [["전체","전체"],["고속도로","고속도로"],["국도","일반국도"],["광역도로","광역·간선"]];
    const kinds = [["전체","전체"],["신설","신설"],["확장","확장"],["개량","개량"],["미확인","미확인"]];
    const kindCnt = {};
    SEC.forEach(function(s){ const k = specOf(s).kind || "미확인"; kindCnt[k] = (kindCnt[k]||0)+1; });
    const kindPairs = kinds.map(function(p){ return [p[0], p[0]==="전체" ? "전체" : p[1]+" ("+(kindCnt[p[0]]||0)+")"]; });
    const lanesVals = uniqNums(SEC.map(function(s){ return specOf(s).lanes; })).sort(function(a,b){ return laneNum(a)-laneNum(b); });
    const speedVals = uniqNums(SEC.map(function(s){ return specOf(s).speed; })).sort(function(a,b){ return a-b; });
    const ags = Array.from(new Set(SEC.map(function(s){ return s.client || s.agency; }).filter(Boolean))).sort(koSort);
    const statuses = [["전체","전체"]].concat(STATUS_ORDER.slice().reverse().map(function(k){
      const n = SEC.filter(function(s){ return s.status === k; }).length;
      return [k, k+" ("+n+")"];
    }));
    const costKinds = Array.from(new Set(SEC.reduce(function(a,s){ return a.concat((s.costs||[]).map(function(c){ return c.kind; })); }, [])));
    const ckPairs = [["전체","전체(선택 안 함)"]].concat(costKinds.map(function(k){
      const n = SEC.filter(function(s){ return (s.costs||[]).some(function(c){ return c.kind===k; }); }).length;
      return [k, k+" ("+n+")"];
    }));
    let h = "";
    h += '<div class="sim-row">';
    h += simSelF("도로 유형", "type", types, SIM.type);
    h += simSelF("사업 구분", "kind", kindPairs, SIM.kind);
    h += simInpF("사업연장 최소(km)", "kmMin", SIM.kmMin, "예: 5");
    h += simInpF("사업연장 최대(km)", "kmMax", SIM.kmMax, "예: 50");
    h += '</div><div class="sim-row">';
    h += simSelF("차로 수", "lanes", [["전체","전체"]].concat(lanesVals.map(function(v){ return [v, v+"차로"]; })), SIM.lanes, !lanesVals.length);
    h += simSelF("설계속도", "speed", [["전체","전체"]].concat(speedVals.map(function(v){ return [v, v+" km/h"]; })), SIM.speed, !speedVals.length);
    h += simSelF("발주기관", "agency", [["전체","전체"]].concat(ags.map(function(a){ return [a,a]; })), SIM.agency);
    h += simSelF("사업 추진 상태", "status", statuses, SIM.status);
    h += '</div><div class="sim-row">';
    h += simInpF("시행연도 (부터)", "yearFrom", SIM.yearFrom, "예: 2015");
    h += simInpF("시행연도 (까지)", "yearTo", SIM.yearTo, "예: 2026");
    h += simSelF("교량·터널 조건", "bridge", [["전체","전체"],["교량 확인","교량 제원 확인"],["교량 미확인","교량 제원 미확인"],["터널 확인","터널 제원 확인"],["터널 미확인","터널 제원 미확인"],["비율20","교량+터널 비율 20% 이상"]], SIM.bridge);
    h += simSelF("사업비 종류", "ck", ckPairs, SIM.ck);
    h += '</div><div class="sim-row">';
    h += simInpF("사업비 최소(억원)", "costMin", SIM.costMin, "예: 500", SIM.ck==="전체"||SIM.noCost, SIM.noCost?"사업비 제외":(SIM.ck==="전체"?"종류 선택 시":""));
    h += simInpF("사업비 최대(억원)", "costMax", SIM.costMax, "예: 5000", SIM.ck==="전체"||SIM.noCost, SIM.noCost?"사업비 제외":(SIM.ck==="전체"?"종류 선택 시":""));
    h += '<div class="sim-f" style="justify-content:flex-end"><span>선택 사업</span><div style="font-size:11.5px;font-weight:800;color:#3730a3;padding:8px 0">'+SIM.sel.length+' / 5건</div></div>';
    h += '<div class="sim-f" style="justify-content:flex-end"><span>비교 보기</span><div class="sim-tabs" style="margin:0" id="simViewTabs">'
      + '<button type="button" data-sview="table" class="'+(SIM.view==="table"?"on":"")+'">가로 표</button>'
      + '<button type="button" data-sview="card" class="'+(SIM.view==="card"?"on":"")+'">카드</button></div></div>';
    h += '</div>';
    h += '<div class="sim-row" style="display:block"><div style="font-size:11px;font-weight:900;color:#374151;margin:2px 0 2px">유사도 가중치 <span style="font-weight:700;color:#9ca3af">(기본값 · 변경 가능 · 0%는 평가 제외)</span></div>'+simWeightsHTML()+'</div>';
    h += '<div class="mc-note" style="margin:6px 0 0">· 미확인 항목은 유사도 계산에서 빼고, <b>평가에 참여한 항목의 가중치 합</b>으로 자료 충족률을 계산합니다(재정규화). 사업비 제외 옵션을 켜거나 가중치를 0으로 두면 그 항목은 분모에서도 빠집니다.<br>· 자료 충족률이 40% 미만이거나 비교 항목이 3개 미만이면 유사도 산정을 보류하며, 모든 가중치가 0이면 <b>산정 불가</b>입니다. 유사도는 참고 지표이며 사업의 우열·타당성을 판단하는 값이 아닙니다.</div>';
    return h;
  }
  function simFiltered(){
    const baseSel = SIM.sel.length ? secById.get(SIM.sel[0]) : null;
    const baseSp = baseSel ? specOf(baseSel) : null;
    return SEC.filter(function(s){
      const sp = specOf(s);
      if(SIM.matchType && baseSel && s.type !== baseSel.type) return false;
      if(SIM.matchKind && baseSp && (sp.kind || "미확인") !== (baseSp.kind || "미확인")) return false;
      if(SIM.type !== "전체" && s.type !== SIM.type) return false;
      if(SIM.kind !== "전체" && (sp.kind || "미확인") !== SIM.kind) return false;
      const km = nz(s.km);
      if(SIM.kmMin !== "" && (km === null || km < +SIM.kmMin)) return false;
      if(SIM.kmMax !== "" && (km === null || km > +SIM.kmMax)) return false;
      if(SIM.lanes !== "전체" && String(sp.lanes || "") !== SIM.lanes) return false;
      if(SIM.speed !== "전체" && String(sp.speed || "") !== SIM.speed) return false;
      if(SIM.agency !== "전체" && (s.client || s.agency || "") !== SIM.agency) return false;
      const y = projYear(s);
      if(SIM.yearFrom !== "" && (y === null || y < +SIM.yearFrom)) return false;
      if(SIM.yearTo !== "" && (y === null || y > +SIM.yearTo)) return false;
      if(SIM.status !== "전체" && s.status !== SIM.status) return false;
      if(SIM.bridge === "교량 확인" && sp.bN === null) return false;
      if(SIM.bridge === "교량 미확인" && sp.bN !== null) return false;
      if(SIM.bridge === "터널 확인" && sp.tuN === null) return false;
      if(SIM.bridge === "터널 미확인" && sp.tuN !== null) return false;
      if(SIM.bridge === "비율20"){ const rt = specRatioInfo(s); if(rt.state !== "complete" || rt.over || rt.total < 20) return false; }
      if(!SIM.noCost && SIM.ck !== "전체"){
        const c = costOf(s, SIM.ck);
        if(SIM.costMin !== "" && (!c || c.eok < +SIM.costMin)) return false;
        if(SIM.costMax !== "" && (!c || c.eok > +SIM.costMax)) return false;
      }
      return true;
    }).sort(function(a,b){
      const ta = ["고속도로","국도","광역도로"].indexOf(a.type), tb = ["고속도로","국도","광역도로"].indexOf(b.type);
      if(ta !== tb) return ta - tb;
      return (nz(b.km)||0) - (nz(a.km)||0);
    });
  }
  function simSimVal(va, vb){
    if(va === null || vb === null || va === undefined || vb === undefined || !isFinite(va) || !isFinite(vb)) return null;
    const mx = Math.max(Math.abs(va), Math.abs(vb)) || 1;
    return 1 - Math.min(1, Math.abs(va - vb) / mx);
  }
  /* 복수 비용 중 첫 값 임의 선택 금지 — 조건(종류·범위·확정·기준연도)을 만족하는 항목만 */
  function simCostPair(s){
    const cm = costMeta(s);
    const ok = cm.items.filter(function(it){
      return it.eok !== null && it.eok > 0 && it.verdict !== "중복 확인" && it.verdict !== "중복 의심" && it.verdict !== "복수 기록"
        && (it.verdict === "원문 확인" || it.verdict === "자동 판정");
    });
    if(ok.length !== 1) return null;
    const it = ok[0];
    return {kind:it.kind, eok:it.eok, certainty:it.certainty, stage:it.stage, scope:it.scope,
            baseYear:it.baseYear, sourceDate:it.sourceDate, grade:it.verdict};
  }
  function simScore(base, s){
    const a = specOf(base), b = specOf(s);
    const used = [], excl = [];
    const active = simActiveKeys();
    let wsum = 0, wden = 0, n = 0;
    const wOf = function(k){ return +SIMW[k] || 0; };
    function addW(key, sim, why){
      if(!(+SIMW[key] > 0)) return;              /* 가중치 0 → 평가·분모 모두 제외 */
      if(key === "cost" && SIM.noCost) return;   /* 사업비 제외 → 분모에서도 제외 */
      const w = wOf(key);
      wden += w;
      if(sim === null){ if(why) excl.push(SIMW_LABEL[key]+" — "+why); return; }
      wsum += w; n++;
      used.push({k:key, w:w, sim:sim});
    }
    addW("type", base.type === s.type ? 1 : 0);
    addW("kind", (a.kind && b.kind) ? (a.kind === b.kind ? 1 : 0) : null, "사업 구분 미확인");
    addW("km", simSimVal(nz(base.km), nz(s.km)), "사업연장 미확인");
    addW("lanes", simSimVal(laneNum(a.lanes), laneNum(b.lanes)), "차로 수 미확인");
    const ra = specRatioInfo(base), rb = specRatioInfo(s);
    let brSim = null, brWhy = "교량·터널 연장 미확인";
    if(ra.state === "complete" && rb.state === "complete"){
      if(ra.over || rb.over){ brWhy = "구조물 연장이 사업연장을 초과(검토 필요)"; }
      else { brSim = simSimVal(ra.total, rb.total); brWhy = ""; }
    } else if(ra.state === "partial" || rb.state === "partial"){ brWhy = "교량·터널 일부만 확인"; }
    addW("br", brSim, brWhy);   /* v2.2: 0% 확정(교량·터널 모두 없음)은 complete·total 0, 일부만 확인이면 partial로 평가 제외 */
    const sa = (a.speed !== null || a.width !== null) ? [a.speed, a.width] : null;
    const sb = (b.speed !== null || b.width !== null) ? [b.speed, b.width] : null;
    let spSim = null;
    if(sa && sb){
      const parts = [simSimVal(a.speed, b.speed), simSimVal(a.width, b.width)].filter(function(x){ return x !== null; });
      spSim = parts.length ? parts.reduce(function(x,y){ return x+y; },0)/parts.length : null;
    }
    addW("sp", spSim, "설계속도·폭원 미확인");
    let cSim = null, cWhy = SIM.noCost ? "" : "사업비 미확인";
    const ca = SIM.noCost ? null : simCostPair(base), cb = SIM.noCost ? null : simCostPair(s);
    if(ca && cb){
      if(ca.kind !== cb.kind) cWhy = "금액 종류 불일치";
      else if(ca.certainty !== cb.certainty) cWhy = "확정 구분 불일치";
      else if(ca.scope !== cb.scope) cWhy = "적용 범위 불일치";
      else if(ca.baseYear === null || cb.baseYear === null) cWhy = "산정 기준연도 미확인 — 연도 간 직접 비교 안 함";
      else if(ca.baseYear !== cb.baseYear) cWhy = "산정 기준연도 불일치("+ca.baseYear+" vs "+cb.baseYear+")";
      else cSim = simSimVal(ca.eok, cb.eok);
    } else if(!ca || !cb) cWhy = "비교 가능한 단일 비용 항목 없음(복수·미확인)";
    addW("cost", cSim, cWhy);
    const total = simWeightTotal();
    const coverage = wden > 0 ? Math.round(wsum / wden * 1000) / 10 : 0;
    const zero = total <= 0;
    const score = (!zero && n >= 3 && coverage >= 40 && wsum > 0) ? Math.round(used.reduce(function(x,u){ return x + u.w*u.sim; }, 0) / wsum * 100) : null;
    return {score:score, coverage:coverage, used:used.length, usedKeys:used.map(function(u){ return u.k; }),
            weighted:wsum, denom:wden, excl:excl,
            zero:zero, active:active.length, reason:(zero ? "가중치 0" : (n < 3 ? "비교 항목 부족" : (coverage < 40 ? "자료 충족률 부족" : "")))};
  }
  function simScoreNote(sc){
    if(sc.zero) return '산정 불가 <span style="font-size:9.5px;color:#b45309">(모든 가중치 0%)</span>';
    if(sc.score === null) return '산정 보류 <span style="font-size:9.5px;color:#9ca3af">(충족률 '+sc.coverage+'% · 비교 '+sc.used+'개)</span>';
    return sc.score + '% <span style="font-size:9.5px;color:#9ca3af">(충족률 '+sc.coverage+'%)</span>';
  }
  function simCompareHTML(){
    const list = SIM.sel.map(function(id){ return secById.get(id); }).filter(Boolean);
    if(!list.length){
      return '<div class="cmp-wrap"><div class="hint"><b>선택 사업 비교</b><br>아래 검색 결과에서 사업을 <b>최대 5개</b>까지 선택하면 사업명·노선·발주기관·연장·차로 수·설계속도·폭원·교량·터널·사업비·설계기간·공사기간·참여업체를 나란히 비교합니다. '
        + '미확인 항목은 <b>공개자료 없음</b>으로 표시하며, 그 항목은 유사도 산정에서 제외하고 남은 가중치로 다시 계산합니다.</div></div>';
    }
    const base = list[0];
    if(SIM.view === "card"){
      let h = '<div class="sim-cards">';
      list.forEach(function(s, si){
        const sc = simScore(base, s);
        h += '<div class="sim-card"><h4>'+esc(s.name)+(si === 0 ? ' <span class="tag" style="vertical-align:2px">기준 사업</span>' : '')+'</h4>';
        CMP_ROWS.slice(1).forEach(function(r){
          const v = cmpValue(s, r[1]);
          h += '<div class="kv"><span>'+esc(r[0])+'</span><span style="text-align:right;max-width:64%;word-break:keep-all">'+(v===null?'<span style="color:#a1a1aa;font-weight:700">'+NA+'</span>':esc(v))+'</span></div>';
        });
        h += '<div class="kv"><span>참고 유사도</span><span>'+(si === 0 ? '기준 사업' : simScoreNote(sc))+'</span></div>';
        h += '<div class="kv"><span>산정 제외</span><span style="font-weight:700;color:#9ca3af;text-align:right;max-width:64%;word-break:keep-all">'+esc(si === 0 ? '—' : (sc.excl.length?sc.excl.join(", "):"없음"))+'</span></div>';
        h += '<div style="margin-top:8px;display:flex;gap:6px"><button type="button" class="fav-btn" data-sec="'+esc(s.id)+'">상세정보</button>'
          + '<button type="button" class="fav-btn" data-simsel="'+esc(s.id)+'">비교에서 빼기</button></div>';
        h += '</div>';
      });
      return h + '</div>';
    }
    let h = '<div class="cmp-wrap"><div class="cmp-scroll"><table class="cmp-tbl"><thead><tr><th class="rowh">비교 항목</th>';
    list.forEach(function(s, i){
      h += '<th><button type="button" data-sec="'+esc(s.id)+'">사업 '+"ABCDE"[i]+'<br><span style="font-weight:700;color:#111827">'+esc(s.name.slice(0,26))+(s.name.length>26?"…":"")+'</span></button></th>';
    });
    h += '</tr></thead><tbody>';
    CMP_ROWS.forEach(function(r){
      h += '<tr><th class="rowh">'+esc(r[0])+'</th>';
      list.forEach(function(s){
        const v = cmpValue(s, r[1]);
        h += '<td class="'+(v===null?"na":"")+(r[1]==="km"?" num":"")+'">'+(v===null?NA:esc(v))+'</td>';
      });
      h += '</tr>';
    });
    h += '<tr><th class="rowh">참고 유사도</th>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td class="na">기준 사업</td>'; return; }
      h += '<td>'+simScoreNote(simScore(base, s))+'</td>';
    });
    h += '</tr><tr><th class="rowh">산정 제외 항목</th>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td class="na">—</td>'; return; }
      const sc = simScore(base, s);
      h += '<td style="white-space:normal;max-width:180px;color:#6b7280;font-size:10.5px">'+esc(sc.excl.length?sc.excl.join(", "):"없음")+'</td>';
    });
    h += '</tr></tbody></table></div>';
    h += '<div class="mc-note">· <b>비교 기준</b> — 가중치 '+Object.keys(SIMW_DEFAULT).map(function(k){ return SIMW_LABEL[k]+" "+SIMW[k]+"%"; }).join(" · ")+'.<br>'
      + '· 미확인 항목은 빼고, <b>평가에 참여한 항목의 가중치 합</b>으로 나눠 계산했습니다(재정규화). 가중치 0% 항목과 사업비 제외 옵션 항목은 분모에서도 빠집니다.<br>'
      + '· 사업비는 같은 금액 종류·확정 구분·적용 범위에 더해 <b>산정 기준연도까지 같을 때만</b> 비교합니다. 기준연도가 확인되지 않으면 평가에서 제외합니다.<br>'
      + '· 유사도는 참고 지표이며 사업성·타당성 판단값이 아닙니다.</div>';
    h += '</div>';
    return h;
  }
  function simListHTML(list){
    const hits = list.slice(0, SIM.limit);
    let h = "";
    if(!hits.length){
      return '<div class="empty"><div class="big">🔎</div>조건에 맞는 사업이 없습니다.<br><span style="font-size:11.5px">연장·차로 수·설계속도 조건을 넓혀 보세요.</span></div>';
    }
    const base = SIM.sel.length ? secById.get(SIM.sel[0]) : null;
    h += '<div class="sim-list">';
    hits.forEach(function(s){
      const sp = specOf(s), c = simCost(s), on = simSelHas(s.id);
      h += '<button type="button" class="sim-item'+(on?" on":"")+'" data-simsel="'+esc(s.id)+'">'
        + '<span class="ck">'+(on?"✓":"")+'</span>'
        + '<span class="tx"><b>'+esc(s.name)+'</b>'
        + '<span>'+esc(typeLabel(s.type))+(s.routeNo && s.routeNo!=="예정"?" "+esc(s.routeNo)+"호선":"")+' · '+esc(s.status)
        + (nz(s.km)!==null?' · '+esc(s.km)+'km':'')
        + (sp.kind?' · '+esc(sp.kind):'')
        + (sp.lanes?' · '+esc(sp.lanes)+'차로':'')
        + ' · '+(c?esc(fmtNum(c.eok)+'억원('+c.kind+')'):NA)
        + (base && base.id !== s.id ? ' · 유사도 '+simScoreNote(simScore(base, s)) : '')
        + '</span></span>'
        + '<span class="st" style="background:'+(STATUS_COLOR[s.status]||"#94a3b8")+'22;color:'+(STATUS_COLOR[s.status]||"#64748b")+'">'+esc(s.status)+'</span>'
        + '</button>';
    });
    h += '</div>';
    if(list.length > hits.length){
      h += '<button type="button" class="more-btn" data-simmore="1">더 보기 · '+hits.length+' / '+list.length+'건</button>';
    }
    return h;
  }
  function renderSimBody(){
    const list = simFiltered();
    const cnt = document.getElementById("simCnt");
    if(cnt) cnt.textContent = "검색 결과 " + list.length + "건 · 선택 " + SIM.sel.length + "/5 · 검색 조건에는 확인된 값만 사용합니다";
    const selbar = document.getElementById("simSelBar");
    if(selbar) selbar.innerHTML = simSelBarHTML();
    const cmp = document.getElementById("simCompare");
    if(cmp) cmp.innerHTML = simCompareHTML();
    const lb = document.getElementById("simList");
    if(lb) lb.innerHTML = simListHTML(list);
    const uc = document.getElementById("simUnitCost");
    if(uc) uc.innerHTML = unitCostHTML(list, "sim");
    const live = document.getElementById("simLive");
    if(live) live.textContent = "대상 " + list.length + "건";
    return list;
  }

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
      if(!M.agMap.has(k)) M.agMap.set(k, {n:0, doneActual:0, donePlan:0, doneCheck:0, doneNoDate:0, busy:0, design:0, plan:0, review:0});
      const e = M.agMap.get(k); e.n++;
      const b = statBucket(s); e[b]++;
      if(s.status === "시공중") e.busy++;
      else if(s.status === "설계중") e.design++;
      else if(s.status === "발주예정") e.plan++;
      else if(s.status === "검토중") e.review++;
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
    h += statTable(["발주기관","사업 수","실제 준공","준공예정","준공 확인 필요","일자 미확인","시공중","설계중","발주예정","검토중"],
      agRows.map(function(x){
        const e = x[1];
        return [x[0], e.n, e.doneActual, e.donePlan, e.doneCheck, e.doneNoDate, e.busy, e.design, e.plan, e.review];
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
      push("발주기관", x[0], e.n, "건", "실제 준공 "+e.doneActual+" · 준공예정 "+e.donePlan+" · 준공 확인 필요 "+e.doneCheck+" · 일자 미확인 "+e.doneNoDate+" · 시공중 "+e.busy+" · 설계중 "+e.design+" · 발주예정 "+e.plan+" · 검토중 "+e.review);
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

  /* ================= 9. 향후 API 기반 신규 사업 자동 등록·데이터 확장 구조 ================= */
  /* 완성 규격의 단일 원본은 scratch/v22_spec.json 이며, 빌드(build_v22.py)가 아래 자리에 주입하고
     같은 내용을 data2.v22.json의 schema/ingestion/entityMapping에 저장한다. */
  const V22_SPEC = {"schema":{"version":"2.2","programVersion":"2.2","dataVersion":"2.0","versionNote":"프로그램 버전(2.2)은 화면·집계 규격의 개정 번호이고, 규격 버전(schema.version 2.2)은 이 문서에 정의한 입수·식별자 규격의 개정 번호, 데이터 버전(DATA.meta.version 2.0)은 내장 데이터셋 자체의 버전입니다. 이번 개정은 코드·규격만 정리했고 데이터 값과 수집일·확인일은 바꾸지 않았으므로 meta.version은 2.0 그대로 둡니다. 데이터 값이 바뀌면 meta.version과 meta.updatedAt을, 규격만 바뀌면 schema.version과 프로그램 버전을 올립니다.","entities":{"route":{"key":"id","label":"노선","store":"DATA.routes","required":["id","name","type"],"optional":["no","length","fromto","shortLabel","count","counts","exProjects"],"fields":{"id":"노선 식별자(예: nd-1, ex-10, wide-1). 기존 값을 유지하고 재생성하지 않음","type":"고속도로 · 국도 · 광역도로","no":"노선 번호(국도 1호선이면 1, 고속도로 10호선이면 10)","name":"노선명(예: 경부고속도로). 동일 노선명만으로 자동 병합하지 않음","length":"노선 전체 연장(km). 구간 연장과 구분","fromto":"기점~종점 표기(원문)","count":"수록 구간 수(계산값)","counts":"상태별 구간 수(계산값)","exProjects":"고속도로 노선 전체 사업 이력(참고). 구간 제원에 적용하지 않음"}},"project":{"key":"name+routeId","label":"사업(논리 단위)","store":"별도 배열 없음 — DATA.sections[]를 사업 단위로 묶어 표현","required":["name","routeId"],"optional":["fullName","client","region","status","units"],"fields":{"name":"사업명(원문 표기). 같은 이름의 공구·차수 사업은 자동 병합하지 않음","routeId":"소속 노선 ID","units":"공구 목록(사업 안의 시공 구간 단위)"}},"section":{"key":"id","label":"사업 구간(현재 앱의 최소 사업 단위이자 지도·통계의 기본 단위)","store":"DATA.sections","required":["id","type","routeId","name","client","status"],"optional":["routeNo","routeName","fullName","km","region","loc","costs","costEok","contracts","construction","basicDesign","detailDesign","sources","evidence","coords","path","pathKind","pathKm","spec","cals","pd","excon","budget","tenderPlans","units"],"fields":{"id":"구간 식별자. 기존 값 유지(불변). 형식: {typePrefix}-{routeNo}-{원본 시스템 번호 또는 일련번호}","type":"고속도로 · 국도 · 광역도로","routeId":"DATA.routes의 id","name":"사업명(원문)","fullName":"사업명 전체 표기(원문)","client":"발주기관명(예: 익산지방국토관리청). agency·agencyShort와 같은 값을 가리킴","status":"추진 상태: 검토중 · 발주예정 · 설계중 · 시공중 · 준공","km":"사업연장(km). 미확인은 null(0으로 대체 금지)","loc":"사업 위치 텍스트(건설CALS 공사위치 주소 등). 좌표는 coords 참고","region":"광역 지역명(시·도)","costs":"비용 항목 배열(cost 엔터티)","contracts":"계약·수행 기록 배열(contract 엔터티)","spec":"원문 확인 제원(교량·터널·토공·나들목 등). 노선 전체 제원을 개별 구간에 적용하지 않음","coords":"지도 좌표 {start, end, center, tier, mode, addr}","path":"지도 선형 좌표 배열 [[lat,lng],…]","pathKind":"선형 구분: road(도로망 추종) · line(직선) · cals(위치도 확인)","tenderPlans":"이 구간의 발주계획 배열(plan 엔터티). DATA.tenderPlans와 같은 값을 공유"}},"unit":{"key":"sectionId+unit","label":"공구","store":"DATA.sections[].units","required":["unit"],"optional":["orgs","note"],"fields":{"unit":"공구명(예: 1공구, 3·5·6공구)","orgs":"공구별 참여업체 [{name, share, cid}]","note":"입찰 방식·경쟁사 등 원문 메모"}},"company":{"key":"cid","label":"업체","store":"DATA.companies + DATA.companyIds(원문 표기 → cid)","required":["cid","name"],"optional":["norm","variants","sectors","consortium"],"fields":{"cid":"표준 업체 식별자 co-xxxx. 기존 값 유지(불변)","name":"대표 상호(원문 표기 유지)","norm":"표기 통합 키: (주)·주식회사·㈜·공백만 제거한 이름. 같은 norm이면 같은 업체로 판정","variants":"같은 업체로 확인된 표기 목록(신규 규격의 aliases에 대응)","sectors":"업종 구분(시공사·설계사·감리·CM 등)","consortium":"공동도급 여부"}},"agency":{"key":"agencyId","label":"발주기관","store":"DATA.sections[].client 값 + (신규) DATA.agencies","required":["name"],"optional":["agencyId","shortName","type"],"fields":{"agencyId":"발주기관 식별자 ag-xxxx(신규). 국토교통부·지방국토관리청·한국도로공사·LH 등 기관 단위","name":"기관명(원문 표기)","shortName":"약칭(서울청·익산청 등)","type":"중앙부처 · 지방청 · 공공기관 · 지자체"}},"cost":{"key":"secId+kind+eok+basis","label":"비용 항목","store":"DATA.sections[].costs","required":["secId","kind","eok","basis"],"optional":["costId","quality","certainty","stage","scope","scopeId","baseYear","checkedAt","evidenceId"],"fields":{"kind":"금액 종류: 총사업비 · 사업비 · 공사비 · 건설비 · 도급액 · 설계비 · 보상비 · 추정사업비","eok":"금액(억원). 원문 단위를 억원으로 환산해 저장하고 원문 단위는 unit에 기록","basis":"출처 표기(원문 문서명)","quality":"원문 기재 · 추정 등 원문 품질 표기","certainty":"확정 · 추정 · 미확인","stage":"도급(계약)금액 · 추정 금액 · 금액 단계 미확인","scope":"적용 범위: 전체 사업 · 개별 구간 · 공구 단위 · 계약 단위 · 미확인","scopeId":"적용 범위 식별정보(사업명·공구명·공사번호)","baseYear":"산정 기준연도. 원문이 금액 기준 시점을 명시한 경우만","evidenceId":"비용과 연장이 같은 원문 행임을 보이는 원문 행 ID(신규). 있으면 원문 확인으로 판정"}},"contract":{"key":"contractId","label":"설계·시공·감리 계약","store":"DATA.sections[].contracts","required":["secId","party","stage"],"optional":["contractId","contractNo","awardNo","cid","scope","when","amountEok","unit","basis","unitName"],"fields":{"contractId":"앱 내부 계약 식별자(신규). 원문 계약번호가 없어도 생성하며, 값이 생기면 유지","contractNo":"나라장터 계약번호(원문). 없으면 null","awardNo":"낙찰·개찰번호(원문). 없으면 null","party":"계약 상대 업체명(원문 표기)","cid":"party를 DATA.companyIds로 매핑한 표준 업체 식별자","scope":"실시설계 · 시공 · 감리 · 감독 등","stage":"계약 체결·시공, 감리 계약 등 진행 단계","amountEok":"계약금액(억원). 도급액과 최종 정산금액을 섞지 않음"}},"plan":{"key":"planId","label":"발주계획·입찰 일정","store":"DATA.tenderPlans + DATA.sections[].tenderPlans","required":["planId","secId","year","stage"],"optional":["planNo","bidNo","field","fieldLabel","month","dateText","dateKind","tentative","agency","agencyId","amountEok","amountKind","source","sourceUrl","note"],"fields":{"planId":"앱 내부 발주계획 식별자. 기존 데이터의 id 값을 그대로 쓰며, 신규 등록 시에만 생성","planNo":"나라장터 발주계획번호(원문). 없으면 null","bidNo":"나라장터 입찰공고번호(차수 포함). 없으면 null","secId":"대상 사업 구간 ID","year":"발주 연도. 일정 미정이면 null","stage":"발주계획 · 사전규격 · 입찰공고 · 낙찰 · 계약","amountEok":"추정금액 또는 계획금액(억원). 확정 계약금액과 구분","tentative":"잠정 일정 여부"}}},"fieldMapping":[{"entity":"section","incoming":"sectionId","existing":"id","rule":"신규 구간은 기존 id 형식을 따라 만들고, 같은 사업이면 기존 id를 그대로 쓴다. id는 절대 재생성·재사용하지 않는다."},{"entity":"section","incoming":"projectName","existing":"name / fullName","rule":"원문 사업명을 name에, 전체 표기를 fullName에 넣는다. 사업명이 같다는 이유만으로 기존 구간에 합치지 않는다."},{"entity":"section","incoming":"lengthKm","existing":"km","rule":"km 단위로 저장. 미확인은 null. 0으로 대체하지 않는다."},{"entity":"section","incoming":"clientName / agencyName","existing":"client / agency / agencyShort","rule":"발주기관명을 client에 넣고 agency·agencyShort를 함께 채운다. 기관 식별자는 agencyId(ag-xxxx)."},{"entity":"section","incoming":"stage / progress","existing":"status","rule":"검토중·발주예정·설계중·시공중·준공 5단계로만 매핑하고, 확정할 수 없으면 검토 대기."},{"entity":"section","incoming":"regionName","existing":"region / regions","rule":"시·도 단위만 저장. 시군구는 regionBasis와 함께 표시."},{"entity":"section","incoming":"locationText","existing":"loc","rule":"주소·위치 원문 텍스트. 좌표와 섞지 않는다."},{"entity":"section","incoming":"coords {start,end,center,tier,mode,addr}","existing":"coords + loc","rule":"start·end·center는 [lat,lng] 배열. loc는 주소 텍스트로 따로 유지. 좌표가 없으면 null(직선·마커 표시는 지도에서만)."},{"entity":"section","incoming":"geometry / polyline","existing":"path + pathKind + pathKm","rule":"선형은 [[lat,lng],…]로 저장하고 pathKind로 도로망 추종(road)·직선(line)·위치도(cals)를 구분한다. pathKm은 선형 길이(km)이며 사업연장(km)과 다를 수 있다."},{"entity":"section","incoming":"calsSiteNo","existing":"cals.siteNo","rule":"건설CALS 공사번호(원본 시스템 식별번호). 상세 URL은 cals.detailUrl에 둔다."},{"entity":"section","incoming":"workName / outline","existing":"pd.workName / pd.outline","rule":"공공데이터포털 15052289 원문 행의 공사명·사업개요를 그대로 보관한다(가공하지 않음)."},{"entity":"section","incoming":"spec.bridge {count,lengthM}","existing":"spec.교량 {n,m}","rule":"교량 연장은 m 단위. 개소만 확인되면 n만 저장하고 m은 null. ‘없음’은 n=0·m 미기재로만 표기한다."},{"entity":"section","incoming":"spec.tunnel {count,lengthM}","existing":"spec.터널 {n,m}","rule":"위와 같음. 터널 키가 없는 원문은 ‘없음’이 아니라 ‘미확인’이다."},{"entity":"section","incoming":"spec.earthwork","existing":"spec.토공 {n}","rule":"원문 표기값을 단위 변환 없이 저장. 단위 미확인 상태를 유지한다."},{"entity":"section","incoming":"spec.ic","existing":"spec.나들목 {n}","rule":"나들목·분기점 개소."},{"entity":"plan","incoming":"planId","existing":"tenderPlans[].id (DATA.tenderPlans[].id와 동일 값)","rule":"planId는 곧 기존 id다. 신규 등록 시에만 plan-{secId}-{seq} 형식으로 만들고, 이후 변경·갱신에서도 같은 값을 유지한다. planId를 원본 시스템 번호로 쓰지 않는다."},{"entity":"plan","incoming":"planNo / bidNo / contractNo","existing":"tenderPlans[].planNo / bidNo (신규 필드)","rule":"원본 시스템 번호는 각각 별도 필드에 보관하고, 앱 내부 식별자(planId·id)와 분리한다."},{"entity":"company","incoming":"aliases[]","existing":"companies[].variants[] + DATA.companyIds{원문표기: cid}","rule":"aliases는 variants에 합집합으로 추가하고, 추가된 표기를 companyIds에 같은 cid로 등록한다. 새 표기가 기존 업체와 같은지 불명확하면 새 cid를 만들지 말고 검토 대기에 넣는다."},{"entity":"company","incoming":"companyId","existing":"companies[].cid","rule":"co-xxxx 형식. 기존 cid는 유지하고, 사업명·업체명만으로 기존 업체에 자동 확정하지 않는다."},{"entity":"agency","incoming":"agencyId","existing":"client / agency / agencyShort (신규: DATA.agencies)","rule":"발주기관은 기관명 정규화(공백·‘청’ 표기 통합) 후 ag-xxxx 식별자를 부여한다. 같은 기관의 표기 차이는 하나의 agencyId로 묶는다."},{"entity":"cost","incoming":"costId","existing":"costs[] 항목(신규 필드)","rule":"비용 항목에 안정적인 식별자를 부여해 변경 추적에 쓴다. 기존 costs에는 아직 값이 없어도 계산·표시에는 영향이 없다."},{"entity":"cost","incoming":"amountEok","existing":"costs[].eok","rule":"억원 단위로 환산해 저장하고 원문 단위·환산 근거는 basis에 남긴다. 추정·확정 금액을 섞지 않는다."},{"entity":"cost","incoming":"effectiveYear","existing":"costs[].baseYear","rule":"원문이 금액 기준 시점을 명시한 경우만. 준공연도·자료 발행연도로 대체하지 않는다."},{"entity":"contract","incoming":"contractNo / awardNo","existing":"contracts[].contractNo / awardNo (신규 필드)","rule":"나라장터 계약번호·낙찰번호를 별도 필드로 보관하고, 계약 상대는 party + cid로 연결한다."},{"entity":"contract","incoming":"amountEok","existing":"contracts[].amountEok (신규 필드)","rule":"도급액과 최종 정산금액을 구분한다. 확정되지 않은 금액은 넣지 않는다."}],"relations":{"route→section":{"parent":"route","child":"section","fk":"section.routeId","cardinality":"1:N","note":"노선이 없으면 구간을 등록하지 않고 새 노선을 검토 대기에 올린다."},"project→section":{"parent":"project","child":"section","fk":"section.name + section.routeId","cardinality":"1:N","note":"사업(논리 단위)은 같은 사업명·노선의 구간들을 묶어 표현한다. 자동 병합은 하지 않는다."},"section→unit":{"parent":"section","child":"unit","fk":"units[].unit (공구명)","cardinality":"1:N","note":"공구는 사업 안의 시공 구간 단위이며, 공구별 계약·업체는 unit에 붙인다."},"section→contract":{"parent":"section","child":"contract","fk":"contracts[].secId","cardinality":"1:N","note":"설계·시공·감리 계약은 구간에 붙이고, 공구 단위 계약은 unitName으로 공구를 가리킨다."},"section→cost":{"parent":"section","child":"cost","fk":"costs[].secId","cardinality":"1:N","note":"비용은 구간 단위로 저장하고, 적용 범위(scope)로 공구·계약 단위를 구분한다."},"section→plan":{"parent":"section","child":"plan","fk":"tenderPlans[].secId","cardinality":"1:N","note":"한 사업에 발주계획 여러 건을 둘 수 있다. DATA.tenderPlans와 sections[].tenderPlans는 같은 값(id)을 공유한다."},"company→contract":{"parent":"company","child":"contract","fk":"contracts[].cid","cardinality":"1:N","note":"업체는 표준 식별자(cid)로 연결한다. 표기만 같은 다른 법인은 합치지 않는다."},"agency→section":{"parent":"agency","child":"section","fk":"sections[].agencyId (미부여 시 client)","cardinality":"1:N","note":"발주기관별 통계는 agencyId 기준으로 집계한다."}},"idPolicy":{"stableIds":["section.id","route.id","company.cid","tenderPlans[].id(=planId)","cals.siteNo"],"generatedIds":{"company":"co-xxxx(기존 순번 유지, 신규는 다음 번호)","agency":"ag-xxxx(신규)","cost":"cost-{secId}-{seq}(신규)","contract":"ct-{secId}-{seq}(신규)","plan":"plan-{secId}-{seq}(신규, 기존 id가 없을 때만)"},"sourceNumbers":{"calsSiteNo":"건설CALS 공사번호(예: C2022034) — sections[].cals.siteNo","planNo":"나라장터 발주계획번호 — tenderPlans[].planNo(신규)","bidNo":"나라장터 입찰공고번호(차수 포함) — tenderPlans[].bidNo(신규)","preSpecNo":"나라장터 사전규격등록번호 — tenderPlans[].preSpecNo(신규)","awardNo":"나라장터 낙찰·개찰번호 — contracts[].awardNo(신규)","contractNo":"나라장터 계약번호 — contracts[].contractNo(신규)"},"rules":["원본 시스템 번호는 앱 내부 식별자(id·cid·planId)와 절대 같은 필드에 넣지 않는다.","기존 id·cid·planId는 데이터 갱신·재수집·재빌드 후에도 그대로 유지한다(재생성 금지).","같은 원본 번호가 이미 다른 항목에 연결되어 있으면 덮어쓰지 않고 검토 대기(reviewQueue)로 보낸다.","원본 번호가 없는 자료는 원문 출처·수집일과 함께 저장하고, 임의로 번호를 만들지 않는다."]},"constraints":["비용·연장은 같은 원문 행 대응(evidenceId)이 있을 때만 원문 확인으로 판정한다.","산정 기준연도는 원문 표기만 인정하고 준공연도·발행연도로 대체하지 않는다.","중복 확인·중복 의심 자료는 지우지 않고 분류만 한다.","미확인 값은 null로 두고 0으로 대체하지 않는다(0은 실제 0이 확인된 경우만).","사업명·업체명만 같은 것으로 동일 사업·업체를 자동 확정하지 않는다.","불명확하면 reviewQueue에 넣고 사람이 승인한 뒤에만 반영한다.","미확인 신규 값으로 기존 확인 값을 덮어쓰지 않는다(확인 값 우선, 충돌은 검토 대기).","기존 데이터 ID는 유지한다(삭제·재생성 금지)."],"validation":{"requiredFields":"entities.*.required 누락 시 reviewQueue 등록","types":"km·eok·m는 숫자 또는 null, 날짜는 YYYY-MM-DD 또는 YYYY-MM, 좌표는 [lat,lng] 범위(위도 -90~90, 경도 -180~180)","ranges":"km ≥ 0, eok ≥ 0, 구조물 연장 0 ≤ m ≤ 사업연장(초과 시 검토 필요)","duplicates":"id·cid·planId 중복 금지, 사업명 중복은 병합하지 않고 dupName 검사에 기록","reviewTriggers":["사업명 유사도 0.92 이상","업체 표기 통일 후 기존 업체와 불일치","원본 번호 충돌","음수·비정상 값","새 노선 번호"]}},"ingestion":{"version":"2.2","sources":["건설CALS 사업수행성과표(일반국도 공사정보)","공공데이터포털 15052289 국토교통부_도로 공사정보","한국도로공사 건설중·확장중 노선현황","한국도로공사 설계중 노선현황(15001306)","한국도로공사 고속도로 공사현황 OpenAPI(data.ex.co.kr)","발주기관 사업현황(행복청·LH·새만금개발청·공항공사 등)","나라장터 발주계획·사전규격·입찰공고·낙찰정보·계약정보(예정)"],"naraJangteo":{"status":"planned(미연동)","note":"서비스명은 공공데이터포털 표기 기준입니다. 실제 오퍼레이션명·응답 필드명은 활용신청 승인 후 문서로 확정해야 하며, 확정 전에는 필드명을 추측해 매핑하지 않습니다.","targets":[{"key":"orderPlan","name":"발주계획","service":"조달청_나라장터 발주계획현황서비스","op":"OrderPlanSttusService","idField":"발주계획번호","appMap":"tenderPlans[].planNo","stage":"발주계획","use":"연간·월간 발주계획으로 status=발주예정 구간의 일정·추정금액 보강","cycle":"월 1회"},{"key":"preSpec","name":"사전규격","service":"조달청_나라장터 사전규격정보서비스","op":"HrcspSsstndrdInfoService","idField":"사전규격등록번호","appMap":"tenderPlans[].preSpecNo","stage":"사전규격","use":"발주 전 규격 공개 단계 표시(의견 제출 기간)","cycle":"주 1회"},{"key":"bidNotice","name":"입찰공고","service":"조달청_나라장터 입찰공고정보서비스","op":"BidPublicInfoService","idField":"입찰공고번호(차수 포함)","appMap":"tenderPlans[].bidNo","stage":"입찰공고","use":"공고일·마감일·추정금액·참가자격","cycle":"일 1회"},{"key":"award","name":"낙찰정보","service":"조달청_나라장터 낙찰정보서비스","op":"ScsbidInfoService","idField":"낙찰·개찰번호","appMap":"contracts[].awardNo","stage":"낙찰","use":"낙찰업체·낙찰금액·낙찰률을 company cid와 연결","cycle":"일 1회"},{"key":"contract","name":"계약정보","service":"조달청_나라장터 계약정보서비스","op":"CntrctInfoService","idField":"계약번호","appMap":"contracts[].contractNo","stage":"계약","use":"계약일·계약금액·계약상대·공동도급 구성","cycle":"주 1회"}],"joinKeys":["입찰공고번호 → 낙찰정보 → 계약번호 순으로 연결","사업명·발주기관명만으로 사업을 확정하지 않고 원본 번호·사업번호 우선"]},"pipeline":["수집(fetch)","정규화(normalize)","식별자 매핑(entityMapping)","자동 검증(validate)","검토 대기(reviewQueue)","승인 반영(apply)","변경 기록(changeLogs)","동기화 기록(syncLogs)"],"stages":[{"step":"fetch","fn":"fetchSource(sourceKey, params)","input":"공공데이터 API·CSV·원문 문서","output":"rawRows[] + 수집일·원본 기준일"},{"step":"normalize","fn":"normalizeRow(raw)","input":"rawRows[]","output":"schema.entities 필드명으로 정규화한 row"},{"step":"entityMapping","fn":"mapEntity(row)","input":"정규화 row","output":"기존 id·cid·planId 후보 + 신뢰도"},{"step":"validate","fn":"validateRow(mapped)","input":"매핑 결과","output":"통과 / 검토 대기 사유"},{"step":"reviewQueue","fn":"enqueueReview(item)","input":"검토 대기 항목","output":"DATA.reviewQueue[]"},{"step":"apply","fn":"applyApproved(reviewId)","input":"사람이 승인한 항목","output":"sections·costs·contracts·tenderPlans 반영"},{"step":"changeLogs","fn":"logChange(before, after, reason)","input":"반영 전·후","output":"DATA.changeLogs[]"},{"step":"syncLogs","fn":"logSync(batch)","input":"배치 결과","output":"DATA.syncLogs[]"}],"batchSize":200,"dedupeKeys":["section: cals.siteNo (없으면 routeId+name+pd.workName)","cost: secId+kind+eok+basis","company: norm(표기 통합 이름)","plan: planNo(없으면 planId)","contract: contractNo(없으면 secId+party+scope+when)"],"idempotent":true,"identifierFields":{"section":["id","cals.siteNo"],"plan":["planId","planNo","bidNo","preSpecNo"],"contract":["contractId","contractNo","awardNo"],"company":["cid","norm","variants[]"],"agency":["agencyId","name"]},"schedule":"계획: GitHub Actions에서 일 1회 입찰공고·낙찰, 주 1회 사전규격·계약, 월 1회 발주계획 수집 → JSON 생성 → reviewQueue 검토 후 반영. 현재 미구현(자동 수집·배포 금지 요청)."},"entityMapping":{"version":"2.2","section":{"match":["cals.siteNo","pd.workName","name+routeId"],"threshold":"완전일치 우선, 유사도 0.92 이상은 검토 대기, 0.92 미만은 신규 후보","autoConfirm":false,"reviewQueueOnAmbiguous":true,"rule":"사업명만 같은 경우 자동으로 같은 사업으로 확정하지 않는다. 공구·차수 표기를 비교해 불명확하면 reviewQueue에 넣는다."},"company":{"norm":"(주)·주식회사·㈜·공백 제거(그 외 문자 유지)","aliases":"신규 aliases[] → DATA.companies[].variants[]에 합집합 추가","table":"DATA.companyIds{원문 표기: cid}","newCompanyPolicy":"표기 통합 후에도 기존 업체와 일치하지 않을 때만 새 cid 생성, 생성 시 reviewQueue 등록","autoConfirm":false,"rule":"업체명만 같은 다른 법인(예: OO건설 / OO건설산업)은 합치지 않는다."},"route":{"match":["routeNo+type","routeName"],"newRoutePolicy":"검토 후 반영(새 노선 번호는 자동 등록 금지)","autoConfirm":false},"cost":{"requireEvidence":true,"evidence":"evidenceId(원문 행 ID)가 있고 연장이 같은 행에서 확인될 때만 원문 확인","scopeFrom":["pd","budget","excon","label"],"baseYearPolicy":"원문 표기만","mergeRule":"같은 secId+kind+eok+basis는 같은 항목으로 보고 중복 추가하지 않는다."},"plan":{"planId":"기존 tenderPlans[].id 값을 그대로 사용","match":["planNo","bidNo","secId+year+field+stage"],"mergeRule":"planNo가 같으면 같은 계획으로 보고 일정·금액만 갱신. planNo가 없으면 같은 secId·차수·단계가 모두 같을 때만 같은 계획으로 본다.","autoConfirm":false},"contract":{"match":["contractNo","awardNo","secId+party+scope+when"],"mergeRule":"계약번호가 같으면 같은 계약. 계약번호가 없으면 업체·범위·시기가 모두 같을 때만 같은 계약으로 보고, 아니면 별도 기록으로 추가한다.","autoConfirm":false},"agency":{"norm":"기관명 공백·‘지방국토관리청/청’ 표기 통합","table":"DATA.agencies{name: agencyId}","newAgencyPolicy":"미확인 기관명은 새 agencyId를 만들지 않고 검토 대기"},"conflictPolicy":{"overwriteConfirmedValue":false,"preferExistingConfirmed":true,"keepExistingId":true,"onConflict":"reviewQueue 등록 + changeLogs에 충돌 사유 기록, 기존 값 유지","verifiedFlag":"evidence.checkedAt이 있는 값은 확인 값으로 보고 신규 미확인 값으로 덮어쓰지 않는다."}}} || {schema:{}, ingestion:{}, entityMapping:{}};

  /* 깊은 병합: 완성 규격(base)을 기준으로 내장 값(cur)을 덮는다.
     내장 값이 null·빈 배열·빈 객체·빈 문자열이면 base 값을 유지(미확인 값으로 규격을 비우지 않음). */
  function specMerge(base, cur){
    const out = JSON.parse(JSON.stringify(base || {}));
    const walk = function(dst, src){
      if(!src || typeof src !== "object") return dst;
      Object.keys(src).forEach(function(k){
        const sv = src[k], dv = dst[k];
        if(sv === undefined || sv === null) return;
        if(Array.isArray(sv)){
          if(sv.length) dst[k] = JSON.parse(JSON.stringify(sv));
          else if(dv === undefined) dst[k] = [];
          return;
        }
        if(typeof sv === "object"){
          if(dv && typeof dv === "object" && !Array.isArray(dv)){ walk(dv, sv); }
          else if(Object.keys(sv).length){ dst[k] = JSON.parse(JSON.stringify(sv)); }
          return;
        }
        if(sv !== "") dst[k] = sv;
        else if(dv === undefined) dst[k] = sv;
      });
      return dst;
    };
    return walk(out, cur);
  }
  const SPEC_REQUIRED = {
    schema:["version","programVersion","dataVersion","versionNote","entities","fieldMapping","relations","idPolicy","constraints","validation"],
    ingestion:["version","sources","naraJangteo","pipeline","stages","batchSize","dedupeKeys","idempotent","identifierFields","schedule"],
    entityMapping:["version","section","company","route","cost","plan","contract","agency","conflictPolicy"]
  };
  /* 필수 속성 '누락' 검사 — 객체 존재 여부가 아니라 필수 키·빈 배열·빈 객체까지 본다. */
  function specMissingKeys(obj, keys){
    if(!obj || typeof obj !== "object") return keys.slice();
    return keys.filter(function(k){
      const v = obj[k];
      if(v === undefined || v === null) return true;
      if(Array.isArray(v)) return v.length === 0;
      if(typeof v === "object") return Object.keys(v).length === 0;
      return (typeof v === "string" && v === "");
    });
  }
  const DATA_SCHEMA = specMerge(V22_SPEC.schema, DATA.schema);
  const INGESTION = specMerge(V22_SPEC.ingestion, DATA.ingestion);
  const ENTITY_MAPPING = specMerge(V22_SPEC.entityMapping, DATA.entityMapping);
  const REVIEW_QUEUE = Array.isArray(DATA.reviewQueue) ? DATA.reviewQueue : [];
  const CHANGE_LOGS = Array.isArray(DATA.changeLogs) ? DATA.changeLogs : CHANGE_LOG;
  const SYNC_LOGS = Array.isArray(DATA.syncLogs) ? DATA.syncLogs : [];
  function dataSpecMissing(){
    /* 존재 여부가 아니라 '실제 내장 DATA 객체'의 필수 속성 누락을 검사한다(빈 껍데기·빈 배열 포함). */
    const miss = [];
    [["schema",DATA.schema],["ingestion",DATA.ingestion],["entityMapping",DATA.entityMapping]].forEach(function(p){
      specMissingKeys(p[1], SPEC_REQUIRED[p[0]]).forEach(function(k){ miss.push(p[0]+"."+k); });
    });
    const ents = (DATA.schema && DATA.schema.entities) || {};
    ["route","project","section","unit","company","agency","cost","contract","plan"].forEach(function(k){
      if(!ents[k] || !Object.keys(ents[k]).length) miss.push("schema.entities."+k);
    });
    if(!(((DATA.ingestion && DATA.ingestion.stages) || []).length)) miss.push("ingestion.stages");
    if(!((((DATA.ingestion || {}).naraJangteo || {}).targets || []).length)) miss.push("ingestion.naraJangteo.targets");
    if(!Object.keys(((DATA.entityMapping || {}).conflictPolicy) || {}).length) miss.push("entityMapping.conflictPolicy");
    return miss;
  }
  /* 완성 규격 전체를 DATA에 항상 저장한다(빈 껍데기만 남기지 않음). 내장 값이 있으면 그 값을 우선하고 누락만 채운다. */
  function ensureDataSpec(){
    DATA.schema = specMerge(DATA_SCHEMA, DATA.schema);
    DATA.ingestion = specMerge(INGESTION, DATA.ingestion);
    DATA.entityMapping = specMerge(ENTITY_MAPPING, DATA.entityMapping);
    if(!Array.isArray(DATA.reviewQueue)) DATA.reviewQueue = [];
    if(!Array.isArray(DATA.changeLogs)) DATA.changeLogs = CHANGE_LOGS;
    if(!Array.isArray(DATA.syncLogs)) DATA.syncLogs = [];
    const metaV = (DATA.meta && DATA.meta.version) || "2.0";
    DATA.meta = DATA.meta || {};
    DATA.meta.dataVersion = DATA.meta.dataVersion || metaV;
    DATA.meta.programVersion = "2.2";
    DATA.meta.schemaVersion = DATA_SCHEMA.version;
    DATA.meta.versionPolicy = DATA.meta.versionPolicy ||
      ("프로그램 버전(v2.2)과 데이터 버전(meta.version " + metaV + ")을 분리합니다. 데이터 값·수집일·확인일을 바꾸지 않은 화면·규격 개정은 프로그램 버전만 올립니다.");
    DATA.versionInfo = {
      programVersion:"2.2", dataVersion:DATA.meta.dataVersion, schemaVersion:DATA_SCHEMA.version,
      baseDate:(DATA.meta && DATA.meta.baseDate) || null,
      updatedAt:(DATA.meta && DATA.meta.updatedAt) || null,
      checkedAt:(DATA.meta && DATA.meta.checkedAt) || null,
      note:DATA.meta.versionPolicy
    };
    return dataSpecMissing();
  }
  const DATA_SPEC_MISSING = ensureDataSpec();
  const DATA_EXT = {
    schema:DATA.schema, ingestion:DATA.ingestion, entityMapping:DATA.entityMapping,
    reviewQueue:DATA.reviewQueue, changeLogs:DATA.changeLogs, syncLogs:DATA.syncLogs,
    versions:{programVersion:"2.2", dataVersion:(DATA.meta && DATA.meta.dataVersion) || "2.0", schemaVersion:DATA_SCHEMA.version},
    missing:function(){ return dataSpecMissing(); },
    status:function(){ return {review:DATA.reviewQueue.length, changes:DATA.changeLogs.length, syncs:DATA.syncLogs.length}; },
    capacity:{
      current:SEC.length,
      indexes:["secById(id)","routeById(id)","CO(normName)","COSTX(secId)"],
      linearScans:["costMeta","specOf","ucAnalyze","simFiltered"],
      notes:["1,000건: 현재 O(n) 조회로 충분(로드 1회 인덱스 구축)","10,000건 이상: 비용 항목 평면 인덱스(kind·eok·secId)와 구간별 사전 집계 캐시 필요","API 증분 반영 시 changeLogs·syncLogs로 변경 추적, reviewQueue 승인 후 반영"]
    }
  };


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

  /* ================= 10. 도로 관련 정보자료실 ================= */
  const LIB_CHECKED = "2026-11-28";
  const LIB = [
    {cat:"기준·법령", name:"도로설계기준 (KDS 44 00 00)", org:"국토교통부 · 국가건설기준센터(한국건설기술연구원)",
     date:"2026-10-02 개정 고시(국토교통부고시 제2026-528호)", url:"https://www.kcsc.re.kr/standardCode/list/102044",
     note:"도로 분야 설계기준 코드 목록. 개정 고시문과 전문은 국가건설기준센터에서 게재."},
    {cat:"기준·법령", name:"도로의 구조·시설 기준에 관한 규칙", org:"법제처 국가법령정보센터 · 국토교통부",
     date:"시행 2026-06-03 (국토교통부령 제1588호, 2026-06-02 일부개정)", url:"https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EB%8F%84%EB%A1%9C%EC%9D%98%EA%B5%AC%EC%A1%B0%E3%86%8D%EC%8B%9C%EC%84%A4%EA%B8%B0%EC%A4%80%EC%97%90%EA%B4%80%ED%95%9C%EA%B7%9C%EC%B9%99",
     note:"차로·정지시거·보도 등 도로 구조 기준. 현행 조문과 개정 이력 확인."},
    {cat:"계획", name:"도로건설·관리계획 (도로법 제6조)", org:"국토교통부 · 각 도로관리청",
     date:"도로법 시행 2026-09-18 (법률 제21480호, 2026-03-17 일부개정)", url:"https://www.law.go.kr/%EB%B2%95%EB%A0%B9/%EB%8F%84%EB%A1%9C%EB%B2%95",
     note:"5년 단위로 관리청이 수립·고시하는 계획의 근거 조문. 상위 계획은 국가도로망종합계획(2021~2030, 2021-09-24 고시)."},
    {cat:"계획", name:"고속도로 건설계획", org:"국토교통부 도로정책과",
     date:"제2차 계획(2021~2025) 확정 2022-01-28 · 제3차(2026~2030) 수립 진행", url:"https://www.korea.kr/briefing/pressReleaseView.do?newsId=156493935",
     note:"국토교통부 보도자료 원문. 제3차 계획은 2026년 수립 절차 진행 중이며 확정 고시 전입니다."},
    {cat:"계획", name:"국도·국지도 건설계획", org:"국토교통부 도로건설과",
     date:"제5차 계획(2021~2025) 수립 2021-09-28 · 제6차(2026~2030) 수립 진행", url:"https://www.korea.kr/briefing/pressReleaseView.do?newsId=156472789",
     note:"제6차 계획은 2026년 하반기 고시 예정으로 확인되며, 확정 고시문은 확인 후 반영이 필요합니다."},
    {cat:"시스템·데이터", name:"국가건설기준센터 (KCSC)", org:"한국건설기술연구원",
     date:"2026-11-28 접속 확인 (기준 코드별 개정일은 개별 표기)", url:"https://www.kcsc.re.kr/",
     note:"KDS·KCS 건설기준 코드 검색·열람·제개정 이력."},
    {cat:"기준·법령", name:"국가법령정보센터", org:"법제처",
     date:"2026-11-28 접속 확인 (법령별 시행일은 개별 표기)", url:"https://www.law.go.kr/",
     note:"도로법·규칙·행정규칙의 현행 조문과 연혁."},
    {cat:"시스템·데이터", name:"건설CALS 건설사업정보시스템", org:"국토교통부",
     date:"화면 조회 기준일자 표시(고정 기준일 없음) · 2026-11-28 접속 확인", url:"https://www.calspia.go.kr/portal/stat/selectMolitRoadProjStat.do",
     note:"일반국도 공사정보(공사명·발주청·공사기간·공사비·참여업체·위치도). 이 앱 국도 데이터의 원본."},
    {cat:"시스템·데이터", name:"한국도로공사 고속도로 공공데이터 포털", org:"한국도로공사",
     date:"2026-11-28 접속 확인 (문서별 기준일 표기)", url:"https://data.ex.co.kr/",
     note:"고속도로 건설공사·건설중/확장중 노선현황·출입시설 준공년도 원본 문서와 OpenAPI."},
    {cat:"시스템·데이터", name:"나라장터 국가종합전자조달", org:"조달청",
     date:"2026-11-28 접속 확인 (공고별 게시일 표기)", url:"https://www.g2b.go.kr/",
     note:"입찰공고·발주계획·계약정보. 발주 단계 확인용."},
    {cat:"시스템·데이터", name:"공공데이터포털", org:"행정안전부 · 한국지능정보사회진흥원",
     date:"2026-11-28 접속 확인 (데이터별 수정일 표기)", url:"https://www.data.go.kr/",
     note:"국토교통부 도로 공사정보(15052289)·한국도로공사 설계중 노선현황(15001306) 등."},
    {cat:"시스템·데이터", name:"민자도로 관리지원센터 (CEPHIS)", org:"국토교통부 민자도로관리지원센터",
     date:"민자고속도로 현황 2024년말 기준", url:"https://cephis.koti.re.kr/portal/statistics/allstatistics.do",
     note:"민자고속도로 노선·구간·연장·운영기간·사업시행자 현황."}
  ];
  let LIB_CAT = "전체";
  function renderLibrary(){
    const cats = ["전체","기준·법령","계획","시스템·데이터"];
    const f = document.getElementById("lbFilter");
    if(f) f.innerHTML = cats.map(function(c){
      return '<button data-lbcat="'+esc(c)+'" class="'+(LIB_CAT===c?"on":"")+'">'+esc(c)+' <span style="opacity:.6;font-weight:700">'+(c==="전체"?LIB.length:LIB.filter(function(x){ return x.cat===c; }).length)+'</span></button>';
    }).join("");
    const live = document.getElementById("lbLive");
    if(live) live.textContent = LIB.length + "개 자료 · 확인일 " + LIB_CHECKED;
    const list = LIB.filter(function(x){ return LIB_CAT==="전체" || x.cat===LIB_CAT; });
    const body = document.getElementById("lbBody");
    if(body) body.innerHTML = list.map(function(x){
      const u = safeUrl(x.url);
      return '<div class="lib-card">'
        + '<div class="lh"><b>'+esc(x.name)+'</b><span class="cat">'+esc(x.cat)+'</span></div>'
        + '<div class="kv2">'
        + '<span>발행기관</span><b>'+esc(x.org)+'</b>'
        + '<span>기준일·개정일</span><b>'+esc(x.date)+'</b>'
        + '<span>확인일</span><b>'+esc(LIB_CHECKED)+'</b>'
        + '<span>설명</span><b>'+esc(x.note)+'</b>'
        + '</div>'
        + (u ? '<a class="lk" href="'+esc(u)+'" target="_blank" rel="noopener">원본 열기 ↗</a>'
             : '<div class="lk" style="background:#fff7ed;border-color:#fed7aa;color:#b45309">주소 미확인 — 임의 생성하지 않음</div>')
        + '<div class="u">'+esc(x.url)+'</div>'
        + '</div>';
    }).join("");
  }

  /* ================= 11. A4 사업 현황 보고서 ================= */
  function fmtDay(v){
    const p = dParse(v);
    if(p.kind === "day") return p.iso;
    if(p.kind === "month") return p.iso;
    if(p.kind === "year") return p.y + "년(연 단위)";
    return v ? String(v) : "";
  }
  function kvRow(k, v, cls){
    return '<tr><th>'+esc(k)+'</th><td'+(cls?' class="'+cls+'"':'')+'>'+(v===null||v===undefined||v===""?'<span class="pr-na">'+NA+'</span>':v)+'</td></tr>';
  }
  function miniMapSVG(s){
    const c = coordOf(s);
    let pts = [];
    if(s.path && s.path.length > 1 && s.pathKind === "road") pts = s.path.slice();
    else { if(c.start) pts.push(c.start); if(c.end) pts.push(c.end); }
    pts = pts.filter(function(p){ return Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]); });
    if(!pts.length) return "";
    let minLat = Math.min.apply(null, pts.map(function(p){ return p[0]; }));
    let maxLat = Math.max.apply(null, pts.map(function(p){ return p[0]; }));
    let minLng = Math.min.apply(null, pts.map(function(p){ return p[1]; }));
    let maxLng = Math.max.apply(null, pts.map(function(p){ return p[1]; }));
    const padLat = Math.max((maxLat-minLat)*0.12, 0.003), padLng = Math.max((maxLng-minLng)*0.12, 0.003);
    minLat -= padLat; maxLat += padLat; minLng -= padLng; maxLng += padLng;
    const W = 300, H = 200;
    const X = function(l){ return ((l-minLng)/((maxLng-minLng)||1))*(W-24)+12; };
    const Y = function(la){ return H-12-((la-minLat)/((maxLat-minLat)||1))*(H-24); };
    const dpath = pts.map(function(p, i){ return (i?"L":"M")+X(p[1]).toFixed(1)+" "+Y(p[0]).toFixed(1); }).join(" ");
    const st = (c.start && pts.indexOf(c.start)>=0) ? pts[0] : (pts[0]||null);
    let g = "";
    for(let i=1;i<4;i++){
      g += '<line x1="'+(i*W/4)+'" y1="0" x2="'+(i*W/4)+'" y2="'+H+'" stroke="#e5e7eb" stroke-width=".6"/>';
      g += '<line x1="0" y1="'+(i*H/4)+'" x2="'+W+'" y2="'+(i*H/4)+'" stroke="#e5e7eb" stroke-width=".6"/>';
    }
    const p0 = pts[0], p1 = pts[pts.length-1];
    return '<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="개략 위치도">'
      + '<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="#f8fafc"/>'+g
      + '<path d="'+dpath+'" fill="none" stroke="#2563eb" stroke-width="2.4" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>'
      + '<circle cx="'+X(p0[1]).toFixed(1)+'" cy="'+Y(p0[0]).toFixed(1)+'" r="4" fill="#059669"/>'
      + (pts.length>1?'<circle cx="'+X(p1[1]).toFixed(1)+'" cy="'+Y(p1[0]).toFixed(1)+'" r="4" fill="#e11d48"/>':'')
      + '<text x="6" y="14" font-size="10" fill="#6b7280" font-family="sans-serif">개략 위치도(내장 좌표)</text>'
      + '<text x="'+(W-8)+'" y="'+(H-6)+'" text-anchor="end" font-size="9" fill="#9ca3af" font-family="sans-serif">N ↑ · 측량값 아님</text>'
      + '</svg>';
  }
  function reportHTML(s){
    const r = routeById.get(s.routeId);
    const sp = specOf(s);
    const cm = costMeta(s);
    const ev = s.evidence || {};
    const now = new Date();
    const out = now.getFullYear()+"-"+pad2(now.getMonth()+1)+"-"+pad2(now.getDate())+" "+pad2(now.getHours())+":"+pad2(now.getMinutes());
    const safe = function(v){ return (v===null||v===undefined||v==="") ? '<span class="pr-na">'+NA+'</span>' : esc(String(v)); };
    let h = '<div class="pr-doc">';
    /* 1 */
    h += '<div class="pr-head">'
      + '<svg viewBox="0 0 100 85.7" aria-hidden="true"><path d="M0 85.7 L36.4 2.6 Q37.2 0 39.6 0 H60.9 Q63.3 0 64.1 2.6 L100 85.7 H71.9 L49.6 26.8 L27.1 85.7 Z" fill="#0e1726"/></svg>'
      + '<div><div class="wm">Road<i>Insight</i></div><div class="sub">ROAD INTELLIGENCE PLATFORM</div></div>'
      + '<div style="margin-left:auto;text-align:right;font-size:7.4pt;color:#6b7280">v2.2 · 데이터 기준일 '+esc(ST.baseDate)+'</div></div>'
      + '<div class="pr-title">1. RoadInsight · 도로사업 현황 보고서</div>'
      + '<div class="pr-meta">'+esc(s.name)+' · 출력일 '+esc(out)+'</div>';
    /* 2 */
    h += '<h3 class="pr">2. 사업개요</h3><table class="pr-kv"><tbody>'
      + kvRow("사업명", safe(s.name))
      + kvRow("도로 유형·노선", esc(typeLabel(s.type)) + (s.routeNo && s.routeNo!=="예정" ? " "+esc(s.routeNo)+"호선" : "") + (r ? " · "+esc(r.name) : (s.routeName?" · "+esc(s.routeName):"")))
      + kvRow("발주기관", safe(s.client || s.agency))
      + kvRow("추진 상태", esc(s.status))
      + kvRow("사업 위치", safe(s.loc || (s.pd && s.pd.mainSite)))
      + kvRow("사업연장", nz(s.km)===null ? null : esc(s.km)+" km")
      + kvRow("사업개요", safe((s.pd && s.pd.outline) || s.note))
      + '</tbody></table>';
    /* 3 */
    h += '<h3 class="pr">3. 사업 위치도</h3><div class="pr-map pr-block">'
      + '<figure>'+ (miniMapSVG(s) || '<div class="pr-note">내장 좌표가 없어 개략도를 그리지 않았습니다.</div>')
      + '<figcaption>내장 좌표 기반 개략도 · 시점(녹색)·종점(적색) · 실제 선형·측량값 아님</figcaption></figure>'
      + '<div style="flex:1;min-width:0">'
      + (s.cals && s.cals.imgUrl ? '<figure><img src="'+esc(safeImg(s.cals.imgData || s.cals.imgUrl) || "")+'" alt="건설CALS 위치도"><figcaption>건설CALS 등록 위치도(사업번호 '+esc(s.cals.siteNo||"-")+' · 이미지가 보이지 않으면 아래 원본 링크에서 확인)</figcaption></figure>' : '')
      + '<table class="pr-kv"><tbody>'
      + kvRow("시점 좌표", (coordOf(s).start) ? esc(fmtLL(coordOf(s).start)) : null)
      + kvRow("종점 좌표", (coordOf(s).end) ? esc(fmtLL(coordOf(s).end)) : null)
      + kvRow("좌표 근거", esc(coordTierText(s)))
      + '</tbody></table>'
      + '<div class="pr-note">· 위치도 이미지를 불러오지 못하면 아래 <b>원본 링크</b>에서 확인하세요: '
      + esc(safeUrl(s.cals && s.cals.detailUrl) || "공개자료 없음")
      + (safeUrl((mapLinks(s)||{}).kakao) ? '<br>· 지도 검색: <span class="pr-url">'+esc((mapLinks(s)||{}).kakao)+'</span>' : '')
      + '</div>'
      + '</div></div>';
    /* 4 */
    h += '<h3 class="pr">4. 도로사업 제원</h3><table class="pr-kv"><tbody>';
    h += kvRow("사업 구분", safe(sp.kind));
    h += kvRow("차로 수", sp.lanes ? esc(sp.lanes)+"차로" : null);
    h += kvRow("설계속도", sp.speed === null ? null : esc(sp.speed)+" km/h");
    h += kvRow("도로 폭원", sp.width === null ? null : esc(sp.width)+" m");
    h += kvRow("교량", sp.bN === null ? null : (sp.bN+"개소"+(sp.bM!==null?" / "+fmtNum(sp.bM)+"m":" / 연장 미확인")));
    h += kvRow("터널", sp.tuN === null ? null : (sp.tuN+"개소"+(sp.tuM!==null?" / "+fmtNum(sp.tuM)+"m":" / 연장 미확인")));
    const rt = specRatioInfo(s);
    h += kvRow("구조물 비율", rt.text);
    h += kvRow("토공량", sp.earth === null ? null : fmtNum(sp.earth)+" 천㎥");
    h += kvRow("나들목·분기점", sp.ic === null ? null : sp.ic+"개소");
    h += kvRow("설계기간", safe(sp.design));
    h += kvRow("공사기간", safe(sp.build));
    h += '</tbody></table>';
    /* 5 */
    h += '<h3 class="pr">5. 타당성조사·기본설계·실시설계·시공·준공 이력</h3>';
    const hist = [];
    hist.push(["타당성조사", s.feasibility ? ((s.feasibility.org||"수행기관 미확인")+" / "+(s.feasibility.period||"기간 미확인")) : null]);
    hist.push(["기본설계", s.basicDesign ? (((s.basicDesign.orgs||[]).map(function(o){ return o.name; }).join(", ")||"수행업체 미확인")+" / "+(s.basicDesign.period||"기간 미확인")) : null]);
    hist.push(["실시설계", s.detailDesign ? (((s.detailDesign.orgs||[]).map(function(o){ return o.name; }).join(", ")||"수행업체 미확인")+" / "+(s.detailDesign.period||"기간 미확인")) : null]);
    hist.push(["시공", qHasBuilder(s) ? ((s.construction.orgs||[]).map(function(o){ return o.name+(o.share?"("+o.share+")":""); }).join(", ")||"공구별 시공사 상세 참조")+" / "+(s.construction.start||"착공일 미확인")+" ~ "+(s.construction.end||"준공일 미확인") : null]);
    hist.push(["준공", (s.status==="준공" && s.construction && s.construction.end) ? (s.construction.end+" (상태 표기 준공)") : null]);
    h += '<table class="pr-kv"><tbody>'+hist.map(function(x){ return kvRow(x[0], x[1]===null?null:esc(x[1])); }).join("")+'</tbody></table>';
    h += '<div class="pr-note">· 원문에 없는 단계는 ‘공개자료 없음’으로 두었습니다. 상태 ‘준공’과 준공일이 어긋나면 상세 화면의 ‘준공 확인 필요’ 표시를 확인하세요.</div>';
    /* 6 */
    h += '<h3 class="pr">6. 사업비 및 비용 종류</h3>';
    if(!cm.items.length){
      h += '<div class="pr-note">공개자료에서 확인된 사업비가 없습니다.</div>';
    } else {
      h += '<table><thead><tr><th style="width:16%">금액 종류</th><th style="width:16%">금액</th><th style="width:16%">판정</th><th style="width:14%">적용 범위</th><th style="width:14%">확정·단계</th><th>기준연도 / 출처</th></tr></thead><tbody>';
      cm.items.forEach(function(it){
        h += '<tr><td>'+esc(it.kind)+'</td><td>'+(it.eok===null?NA:esc(fmtMoney(it.eok)))+'</td>'
          + '<td>'+esc(it.verdict)+'</td><td>'+esc(it.scope)+(it.scopeId?"<br><span style=\"font-size:6.8pt;color:#6b7280\">"+esc(it.scopeId)+"</span>":"")+'</td>'
          + '<td>'+esc(it.certainty)+'<br><span style="font-size:6.8pt;color:#6b7280">'+esc(it.stage)+'</span></td>'
          + '<td>'+(it.baseYear?esc(it.baseYear+"년"):'<span class="pr-warn">산정 기준연도 미확인</span>')
          + (it.sourceDate?"<br><span style=\"font-size:6.8pt;color:#6b7280\">자료 기준일 "+esc(it.sourceDate)+"</span>":"")
          + '<br><span style="font-size:6.8pt;color:#6b7280">'+esc(it.basis||"출처 원문")+'</span></td></tr>';
      });
      h += '</tbody></table>';
      const v = cm.verified;
      if(v.length === 1 && v[0].kmUse){
        h += '<div class="pr-note">· 단위 사업비(원문 확인): '+esc(v[0].kind)+' '+esc(fmtNum(v[0].eok))+'억원 ÷ '+esc(v[0].kmUse)+'km('+esc(v[0].kmUseSrc)+') = <b>'+fmtNum(Math.round(v[0].eok/v[0].kmUse*10)/10,1)+'억원/km</b> ('+esc(v[0].certainty)+'·'+esc(v[0].stage)+')</div>';
      } else if(nz(s.km) === null){
        h += '<div class="pr-note pr-warn">· 사업연장 미확인으로 단위 사업비를 계산하지 않았습니다.</div>';
      } else if(cm.auto.length){
        h += '<div class="pr-note pr-warn">· 자동 판정 참고(공식 통계 아님): '+esc(cm.auto[0].kind)+' '+esc(fmtNum(cm.auto[0].eok))+'억원 ÷ '+esc(nz(s.km))+'km = '+fmtNum(Math.round(cm.auto[0].eok/nz(s.km)*10)/10,1)+'억원/km — 원문 행 대응이 저장되지 않았습니다.</div>';
      } else if(cm.items.some(function(x){ return x.verdict !== "원문 확인"; })){
        h += '<div class="pr-note pr-warn">· 비용의 범위가 원문 행에서 확인되지 않았거나 사업연장 범위와 달라 단위 사업비 원문 확인 통계에서 제외됩니다.</div>';
      }
      h += '<div class="pr-note">· 산정 기준연도가 확인되지 않은 금액은 준공연도·자료 발행연도로 대체하지 않았고, 물가 보정도 하지 않았습니다. 도급액은 계약 시점 금액으로 최종 정산금액이 아닙니다.</div>';
    }
    /* 7 */
    h += '<h3 class="pr">7. 참여업체</h3>';
    const parties = [];
    const addP = function(label, list){ (list||[]).forEach(function(o){ if(o && o.name) parties.push([label, o.name+(o.share?" ("+o.share+")":"")]); }); };
    addP("시공", (s.construction||{}).orgs);
    (s.construction && s.construction.units || []).forEach(function(u){ addP("시공·"+(u.unit||""), u.orgs); });
    addP("감리·CM", (s.construction||{}).supervision);
    addP("기본설계", s.basicDesign && s.basicDesign.orgs);
    addP("실시설계", s.detailDesign && s.detailDesign.orgs);
    if(!parties.length) h += '<div class="pr-note">공개자료에서 확인된 참여업체가 없습니다.</div>';
    else {
      h += '<table><thead><tr><th style="width:24%">구분</th><th>업체</th></tr></thead><tbody>'
        + parties.slice(0,40).map(function(x){ return '<tr><td>'+esc(x[0])+'</td><td>'+esc(x[1])+'</td></tr>'; }).join("")
        + '</tbody></table>' + (parties.length>40?'<div class="pr-note">외 '+(parties.length-40)+'건</div>':'');
    }
    /* 8 */
    h += '<h3 class="pr">8. 발주계획</h3>';
    const plans = s.tenderPlans || [];
    if(!plans.length) h += '<div class="pr-note">등록된 발주계획이 없습니다.</div>';
    else {
      h += '<table><thead><tr><th style="width:18%">분야</th><th style="width:16%">단계</th><th style="width:18%">일정</th><th style="width:16%">금액</th><th>비고</th></tr></thead><tbody>';
      plans.forEach(function(p){
        h += '<tr><td>'+esc(planLabel(p))+'</td><td>'+esc(planStageLabel(p))+'</td><td>'+esc(planDateInfo(p).text)+'</td>'
          + '<td>'+(p.amountEok?esc(fmtCost(p.amountEok)):NA)+'</td><td>'+esc(p.note||p.source||"")+'</td></tr>';
      });
      h += '</tbody></table><div class="pr-note">· 발주 일정·금액은 발주기관 사정으로 바뀔 수 있습니다.</div>';
    }
    /* 9 */
    h += '<h3 class="pr">9. 자료 출처 및 확인일</h3>';
    h += '<table class="pr-kv"><tbody>'
      + kvRow("앱 데이터 기준일", esc(ST.baseDate))
      + kvRow("자료 수집일", safe(ev.collectedAt))
      + kvRow("확인일", safe(ev.checkedAt || ev.baseDate))
      + kvRow("원본 기준일", safe(ev.asOf || ((ev.sourceDates||[])[0])))
      + '</tbody></table>';
    if((s.sources||[]).length){
      h += '<table><thead><tr><th style="width:42%">자료</th><th>주소</th></tr></thead><tbody>'
        + s.sources.slice(0,8).map(function(x){ return '<tr><td>'+esc(x.label)+'</td><td style="font-size:7.4pt;word-break:break-all">'+esc(x.url||NA)+'</td></tr>'; }).join("")
        + '</tbody></table>';
    } else {
      h += '<div class="pr-note">등록된 출처가 없습니다.</div>';
    }
    /* 10 */
    h += '<h3 class="pr">10. 보고서 출력일 및 참고자료 안내</h3>'
      + '<div class="pr-foot">'
      + '· 보고서 출력일: '+esc(out)+' (Asia/Seoul)<br>'
      + '· 이 보고서는 RoadInsight v2.2 내장 공개자료('+esc(ST.baseDate)+' 기준)로 자동 생성했습니다. 확인되지 않은 항목은 <b>‘'+NA+'’</b>으로 표시하며 추측해 채우지 않았습니다.<br>'
      + '· 사업비는 금액 종류·확정 구분·산정 기준연도가 서로 다르므로 단순 합산·물가 환산하지 않았습니다. 단위 사업비는 비용과 연장이 같은 원문 행에서 확인된 자료만 계산합니다.<br>'
      + '· 위치도 좌표는 공개 주소·지명 기반이며 현장 측량값이 아닙니다. 개략 선형은 참고용입니다.<br>'
      + '· 원본 확인: 건설CALS(calspia.go.kr) · 한국도로공사 공공데이터(data.ex.co.kr) · 공공데이터포털(data.go.kr) · 나라장터(g2b.go.kr).<br>'
      + '· 관련 기준: 도로설계기준(KDS 44 00 00) · 도로의 구조·시설 기준에 관한 규칙 · 국가건설기준센터(kcsc.re.kr).'
      + '</div>';
    h += '</div>';
    return h;
  }
  function whenImagesReady(root, cb){
    const imgs = Array.prototype.slice.call(root.querySelectorAll("img"));
    if(!imgs.length) return cb();
    let pending = 0, done = false;
    const fin = function(){ if(done) return; done = true; cb(); };
    const timer = setTimeout(fin, 3000);
    imgs.forEach(function(im){
      if(im.complete) return;
      pending++;
      im.addEventListener("load", function(){ if(--pending <= 0){ clearTimeout(timer); fin(); } });
      im.addEventListener("error", function(){ if(--pending <= 0){ clearTimeout(timer); fin(); } });
    });
    if(pending === 0){ clearTimeout(timer); fin(); }
  }
  function printReport(id){
    const s = secById.get(id);
    if(!s) return;
    const root = document.getElementById("printRoot");
    if(!root) return;
    root.innerHTML = reportHTML(s);
    whenImagesReady(root, function(){
      setTimeout(function(){ try{ window.print(); }catch(e){ alert("인쇄 창을 열지 못했습니다: "+e.message); } }, 120);
    });
  }
  function comparePrintHTML(){
    const list = SIM.sel.map(function(id){ return secById.get(id); }).filter(Boolean);
    if(!list.length) return "";
    const base = list[0];
    const now = new Date();
    const out = now.getFullYear()+"-"+pad2(now.getMonth()+1)+"-"+pad2(now.getDate())+" "+pad2(now.getHours())+":"+pad2(now.getMinutes());
    let h = '<div class="pr-doc"><div class="pr-head">'
      + '<svg viewBox="0 0 100 85.7" aria-hidden="true"><path d="M0 85.7 L36.4 2.6 Q37.2 0 39.6 0 H60.9 Q63.3 0 64.1 2.6 L100 85.7 H71.9 L49.6 26.8 L27.1 85.7 Z" fill="#0e1726"/></svg>'
      + '<div><div class="wm">Road<i>Insight</i></div><div class="sub">ROAD INTELLIGENCE PLATFORM</div></div>'
      + '<div style="margin-left:auto;text-align:right;font-size:7.4pt;color:#6b7280">v2.2 · '+esc(ST.baseDate)+'</div></div>'
      + '<div class="pr-title">유사 사업 비교표</div>'
      + '<div class="pr-meta">기준 사업: '+esc(base.name)+' · 비교 '+list.length+'건 · 출력일 '+esc(out)+'</div>';
    h += '<table><thead><tr><th style="width:20%">비교 항목</th>'
      + list.map(function(s, i){ return '<th>사업 '+"ABCDE"[i]+'<br><span style="font-weight:700">'+esc(s.name)+'</span></th>'; }).join("")
      + '</tr></thead><tbody>';
    CMP_ROWS.forEach(function(r){
      h += '<tr><td style="font-weight:800">'+esc(r[0])+'</td>';
      list.forEach(function(s){
        const v = cmpValue(s, r[1]);
        h += '<td>'+(v===null?'<span class="pr-na">'+NA+'</span>':esc(v))+'</td>';
      });
      h += '</tr>';
    });
    h += '<tr><td style="font-weight:800">참고 유사도</td>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td>기준 사업</td>'; return; }
      const sc = simScore(base, s);
      h += '<td>'+(sc.zero?"산정 불가(가중치 0%)":(sc.score===null?("산정 보류(충족률 "+sc.coverage+"%)"):(sc.score+"% (충족률 "+sc.coverage+"%)")))+'</td>';
    });
    h += '</tr><tr><td style="font-weight:800">산정 제외</td>';
    list.forEach(function(s, i){
      if(i === 0){ h += '<td>—</td>'; return; }
      const sc = simScore(base, s);
      h += '<td style="font-size:7.6pt">'+esc(sc.excl.length?sc.excl.join(", "):"없음")+'</td>';
    });
    h += '</tr></tbody></table>';
    h += '<div class="pr-foot">· 가중치: '+Object.keys(SIMW_DEFAULT).map(function(k){ return SIMW_LABEL[k]+" "+SIMW[k]+"%"; }).join(" · ")+'<br>'
      + '· 미확인 항목은 산정에서 빼고 <b>평가에 참여한 항목의 가중치 합</b>으로 재정규화했습니다. 가중치 0%와 사업비 제외 옵션은 분모에서도 뺍니다. 자료 충족률 40% 미만 또는 비교 항목 3개 미만이면 산정을 보류하고, 가중치가 모두 0이면 산정 불가입니다. 사업비는 종류·확정·적용범위·산정 기준연도가 같을 때만 비교합니다.<br>'
      + '· 유사도는 참고 지표이며 사업성·타당성 판단값이 아닙니다. 미확인 값은 ‘'+NA+'’으로 표시했습니다.<br>'
      + '· 출력일 '+esc(out)+' · RoadInsight v2.2</div></div>';
    return h;
  }
  function printCompare(){
    const html = comparePrintHTML();
    const root = document.getElementById("printRoot");
    if(!root) return;
    if(!html){ alert("비교할 사업을 먼저 선택하세요. (최대 5개)"); return; }
    root.innerHTML = html;
    whenImagesReady(root, function(){
      setTimeout(function(){ try{ window.print(); }catch(e){ alert("인쇄 창을 열지 못했습니다: "+e.message); } }, 120);
    });
  }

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

  /* ================= 13. 관심 사업 가져오기 검증 강화 ================= */
  const FAV_MAX_BYTES = 1024*1024;
  const FAV_MAX_IDS = 2000;
  function favImportFile(file){
    if(!file){ return; }
    const nm = String(file.name || "");
    const tp = String(file.type || "");
    if(!/\.json$/i.test(nm) && tp !== "application/json"){
      alert("JSON 파일만 가져올 수 있습니다. RoadInsight에서 내보낸 .json 파일을 선택하세요.");
      return;
    }
    if(file.size > FAV_MAX_BYTES){
      alert("파일이 너무 큽니다(최대 1MB). 관심 사업 목록은 보통 수 KB입니다.");
      return;
    }
    const rd = new FileReader();
    rd.onerror = function(){ alert("파일을 읽지 못했습니다."); };
    rd.onload = function(){
      let data = null;
      try{ data = JSON.parse(String(rd.result || "")); }
      catch(e){ alert("JSON 파일을 읽을 수 없습니다. RoadInsight에서 내보낸 JSON인지 확인하세요."); return; }
      let ids = [];
      if(Array.isArray(data)) ids = data.map(function(x){ return typeof x === "string" ? x : (x && x.id); });
      else if(data && Array.isArray(data.ids)) ids = data.ids.slice();
      else if(data && Array.isArray(data.items)) ids = data.items.map(function(x){ return x && x.id; });
      if(!Array.isArray(ids) || !ids.length){ alert("가져올 수 있는 사업 ID가 없습니다."); return; }
      if(ids.length > FAV_MAX_IDS){
        alert("한 번에 가져올 수 있는 사업 수를 넘었습니다(최대 "+FAV_MAX_IDS+"건).");
        return;
      }
      ids = ids.filter(function(x){ return typeof x === "string" && x.length <= 80 && secById.has(x); });
      if(!ids.length){ alert("가져올 수 있는 사업 ID가 없습니다. (알 수 없는 ID는 제외했습니다)"); return; }
      let added = 0;
      ids.forEach(function(id){ if(FAV.indexOf(id) < 0){ FAV.push(id); added++; } });
      favSave(); renderInterest();
      alert("관심 사업 "+ids.length+"건 중 "+added+"건을 추가했습니다. (이미 저장된 사업은 제외)");
    };
    rd.readAsText(file, "utf-8");
  }

  /* ================= 14. 초기화 ================= */
  function v22Init(){
    const qx = document.getElementById("qlXlsx");
    if(qx) qx.addEventListener("click", exportQualityXlsx);
    const qc = document.getElementById("qlCloseList");
    if(qc) qc.addEventListener("click", function(){ const l=document.getElementById("qlList"); if(l){ l.hidden=true; l.innerHTML=""; } });
    const qb = document.getElementById("qlBody");
    if(qb) qb.addEventListener("click", function(e){
      const b = e.target.closest("[data-qitem]");
      if(!b) return;
      e.preventDefault();
      qShowList(b.getAttribute("data-qitem"), b.getAttribute("data-qkey"));
    });
    const ql = document.getElementById("qlList");
    if(ql) ql.addEventListener("click", function(e){
      if(e.target.closest("[data-qclose]")){ ql.hidden = true; ql.innerHTML = ""; return; }
      const w = e.target.closest("[data-qwhich]");
      if(w){ qShowList(QL_STATE.kind, QL_STATE.key, w.getAttribute("data-qwhich")); }
    });
    const lb = document.getElementById("lbFilter");
    if(lb) lb.addEventListener("click", function(e){
      const b = e.target.closest("[data-lbcat]");
      if(!b) return;
      LIB_CAT = b.getAttribute("data-lbcat");
      renderLibrary();
    });
    /* 보고서 인쇄 */
    document.addEventListener("click", function(e){
      const p = e.target.closest("[data-print]");
      if(p){ e.preventDefault(); printReport(p.getAttribute("data-print")); return; }
    });
    window.addEventListener("afterprint", function(){
      /* 인쇄 후에도 내용은 남겨 두되 화면에는 보이지 않음(printRoot는 인쇄 전용) */
    });
    /* 유사 사업 비교표 인쇄 버튼 */
    const act = document.querySelector("#view-similar .sim-actions");
    if(act && !document.getElementById("simPrint")){
      const b = document.createElement("button");
      b.type = "button"; b.className = "btn ghost"; b.id = "simPrint"; b.textContent = "비교표 인쇄";
      b.addEventListener("click", printCompare);
      act.appendChild(b);
    }
    /* 가중치·옵션 */
    const sf = document.getElementById("simFilters");
    if(sf){
      sf.addEventListener("input", function(e){
        const w = e.target.getAttribute && e.target.getAttribute("data-wkey");
        if(!w) return;
        const v = Math.max(0, Math.min(100, Math.round(+e.target.value || 0)));
        SIMW[w] = v;
        const tot = sf.querySelector("[data-wtotal]");
        if(tot){
          tot.textContent = "가중치 합 "+simWeightTotal()+"%";
          tot.style.color = Math.round(simWeightTotal())===100 ? "#15803d" : "#b45309";
        }
        renderSimBody();
      });
      sf.addEventListener("change", function(e){
        const o = e.target.getAttribute && e.target.getAttribute("data-simopt");
        if(o){
          SIM[o] = !!e.target.checked;
          SIM.limit = 30;
          sf.innerHTML = simFiltersHTML();
          renderSimBody();
          return;
        }
        const w = e.target.getAttribute && e.target.getAttribute("data-wkey");
        if(w){ sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
      sf.addEventListener("click", function(e){
        const r = e.target.closest("[data-wreset]");
        if(r){ SIMW = Object.assign({}, SIMW_DEFAULT); sf.innerHTML = simFiltersHTML(); renderSimBody(); }
      });
    }
    /* 제외 사유 목록 토글 */
    document.addEventListener("click", function(e){
      const b = e.target.closest("[data-ucx]");
      if(!b) return;
      const k = b.getAttribute("data-ucx");
      UC_OPEN = (UC_OPEN === k) ? null : k;
      const host = b.closest("#simUnitCost") ? document.getElementById("simUnitCost") : document.getElementById("statUnitCost");
      if(host) host.innerHTML = unitCostHTML(host.id === "simUnitCost" ? simFiltered() : SEC, host.id === "simUnitCost" ? "sim" : "stats");
    });
    /* 테스트·외부 연동용 */
    window.RoadInsightV22 = {
      version:"2.2",
      data:function(){ return {sections:SEC.length, routes:RTS.length, companies:CO.size, plans:PLAN_ROWS.length}; },
      cost:function(id){ return costMeta(secById.get(id)); },
      costScope:function(id){ const s=secById.get(id); if(!s) return null; return costMeta(s).items.map(function(it){ return {kind:it.kind, scope:it.scope, scopeId:it.scopeId, scopeFrom:it.scopeFrom, kmScope:it.kmScope, grade:it.grade, verdict:it.verdict, flag:it.flag, kmUse:it.kmUse, kmUseSrc:it.kmUseSrc, match:it.match, certainty:it.certainty, stage:it.stage, baseYear:it.baseYear, sourceDate:it.sourceDate, publishDate:it.publishDate, checkedAt:it.checkedAt, dupClass:it.dupClass}; }); },
      unit:function(kind){ const r=ucAnalyze(SEC, kind||UC_CUR); return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, counts:r.counts, stats:ucStats(r.official), autoStats:ucStats(r.auto)}; },
      judge:function(pool){ return judgeSummary(pool); },
      poolIds:function(kind, n, verdict){
        return SEC.filter(function(s){
          return costMeta(s).items.some(function(it){ return it.kind === kind && (!verdict || it.verdict === verdict); });
        }).slice(0, n||10).map(function(s){ return s.id; });
      },
      analyze:function(kind, ids){        const pool = Array.isArray(ids) ? ids.map(function(id){ return secById.get(id); }).filter(Boolean) : SEC;
        const r = ucAnalyze(pool, kind || UC_CUR);
        return {official:r.official.length, auto:r.auto.length, targets:r.targets, items:r.items, excluded:r.excluded, noCost:r.noCost, counts:r.counts, stats:ucStats(r.official)};
      },
      dup:function(){ return dupCostSummary(); },
      specRatio:function(id){ const s=secById.get(id); return s?specRatioInfo(s):null; },
      /* 구조물 비율 5개 케이스 단위 검증용 — {km, bM, bN, tuM, tuN} 또는 {km, spec:{교량:{n,m},터널:{n,m}}} */
      specRatioCalc:function(o){
        o = o || {};
        if(o.spec){
          const sp = buildSpec(Object.assign({id:"__ratio_tmp__"}, o));
          return specRatioCalc({bN:sp.bN, bM:sp.bM, tuN:sp.tuN, tuM:sp.tuM}, o.km);
        }
        return specRatioCalc({bN:o.bN, bM:o.bM, tuN:o.tuN, tuM:o.tuM}, o.km);
      },
      specRatioPrint:function(id){ const s=secById.get(id); return s?specRatioPrint(s):null; },
      dataSpec:function(){ return {schema:DATA.schema, ingestion:DATA.ingestion, entityMapping:DATA.entityMapping,
        missing:dataSpecMissing(), versions:Object.assign({}, DATA_EXT.versions)}; },
      /* 내장 규격이 비어 있거나 일부만 남은 경우 완성 규격으로 복구 — 누락 필수 속성 목록을 돌려준다 */
      ensureSpec:function(){ const m=ensureDataSpec(); return {missing:m, versions:Object.assign({}, DATA_EXT.versions)}; },
      dataJSON:function(){ return JSON.stringify(DATA); },
      review:function(){ return reviewItems(); },
      ext:function(){ return {status:DATA_EXT.status(), capacity:DATA_EXT.capacity, schema:DATA_SCHEMA.version,
        versions:Object.assign({}, DATA_EXT.versions), missing:DATA_EXT.missing(),
        pipeline:INGESTION.pipeline.slice()}; },
      classifyDup:function(a,b){
        if(!a || !b) return null;
        const ev = function(x){ return costEvidence(x.s, x.c); };
        const mk = function(x){ return {s:x.s, c:x.c, eok:nz(x.c.eok), kind:x.c.kind, ev:ev(x)}; };
        return dupClassOf(mk(a), mk(b));
      },
      quality:function(){ const Q=qStats(); return {cov:Q.cov.map(function(r){ return {k:r.it.k, ok:r.ok, no:r.no, rate:Math.round(r.rate*10)/10}; }),
        checks:Q.checks.map(function(x){ return {k:x.c.k, secs:x.secs, rows:x.rows.length}; }) }; },
      qualityXlsx:function(){ const b=qualityXlsx(); let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s); },
      xlsxBytes:function(type){ const p=xlsxBuild(type); const b=xlsxBytes(p.title, xlsxMeta(), p.headers, p.rows, p.sheetName);
        let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return {name:p.fileTag, b64:btoa(s), rows:p.rows.length, headers:p.headers.length}; },
      simScore:function(a,b){ const x=secById.get(a), y=secById.get(b); return x&&y?simScore(x,y):null; },
      view:function(v){ setView(v); return CUR_VIEW; },
      openDetail:function(id){ openDetail(id); },
      weights:function(){ return Object.assign({}, SIMW); },
      setWeights:function(w){ Object.keys(SIMW_DEFAULT).forEach(function(k){ if(w && w[k]!=null) SIMW[k] = Math.max(0, Math.min(100, Math.round(+w[k]||0))); }); return Object.assign({}, SIMW); },
      setNoCost:function(v){ SIM.noCost = !!v; return SIM.noCost; },
      changeFields:function(){ return CHANGE_FIELDS.slice(); },
      safeUrl:safeUrl, esc:esc, parseD:function(v){ return dParse(v); },
      favImport:function(f){ favImportFile(f); },
      favIds:function(){ return FAV.slice(); },
      favToggle:favToggle,
      dateLike:isDateLike,
      reportHTML:function(id){ const s=secById.get(id); return s?reportHTML(s):null; },
      compareHTML:function(){ return comparePrintHTML(); },
      statusBucket:function(){ const M=statsModel(); return {actual:M.doneActual.length, plan:M.donePlan.length, check:M.doneCheck.length, noDate:M.doneNoDate.length}; }
    };
  }


  /* ---------- 시작 ---------- */
  $("#homeSearchForm").addEventListener("submit", function(e){
    e.preventDefault();
    const v = $("#homeSearch").value.trim();
    q.type = "전체"; q.status = "전체"; q.sub = "전체"; q.route = null; q.keyword = v; q.limit = 60; q.all = false;
    $("#qSearch").value = v;
    $$("#qSeg button").forEach(function(x){ x.classList.toggle("on", x.dataset.type==="전체"); });
    renderQuery();
    setView("query");
  });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape") closeDev(); });
  renderQuery();
  renderRoutes();
  renderCompanies();
  paintSettings();
  renderHome();
  renderAllMenu();
  setView("home");
  v20Init();
  v22Init();
})();
