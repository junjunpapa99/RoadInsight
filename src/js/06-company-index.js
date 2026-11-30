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

