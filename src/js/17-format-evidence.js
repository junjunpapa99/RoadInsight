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

