  Object.assign(window.RoadInsightV22,{
      quality:function(){ const Q=qStats(); return {cov:Q.cov.map(function(r){ return {k:r.it.k, ok:r.ok, no:r.no, rate:Math.round(r.rate*10)/10}; }),
        checks:Q.checks.map(function(x){ return {k:x.c.k, secs:x.secs, rows:x.rows.length}; }) }; },
      qualityXlsx:function(){ const b=qualityXlsx(); let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]); return btoa(s); },
  });
  navGo(location.pathname.startsWith("/settings/")?"settings":"quality");
