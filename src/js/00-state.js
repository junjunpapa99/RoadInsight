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

