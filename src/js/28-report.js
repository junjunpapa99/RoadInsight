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
    const plans = sectionPlans(s);
    if(!plans.length) h += '<div class="pr-note">등록된 발주계획이 없습니다.</div>';
    else {
      h += '<table><thead><tr><th style="width:18%">분야</th><th style="width:16%">단계</th><th style="width:18%">일정</th><th style="width:16%">금액</th><th>비고</th></tr></thead><tbody>';
      plans.forEach(function(p){
        h += '<tr><td>'+esc(planLabel(p))+'</td><td>'+esc(planStageLabel(p))+'</td><td>'+esc(planDateInfo(p).text)+'</td>'
          + '<td>'+(p.amountEok?esc(fmtCost(p.amountEok)):NA)+'</td><td>'+esc(p.note||p.source||"")+'</td></tr>';
      });
      h += '</tbody></table><div class="pr-note">· 발주 일정·금액은 발주기관 사정으로 바뀔 수 있습니다.</div>';
    }
    const procurement = procurementStages(s);
    if(procurement.length) h += '<table><thead><tr><th>원문 단계</th><th>식별번호</th><th>원문 일자</th></tr></thead><tbody>'+procurement.map(function(p){ return '<tr><td>'+esc(p.stage)+'</td><td>'+esc(p.reference)+'</td><td>'+esc(p.date || NA)+'</td></tr>'; }).join("")+'</tbody></table>';
    /* 9 */
    const reviewed = sourceReviewDates(s);
    h += '<h3 class="pr">9. 자료 출처 및 확인일</h3>';
    h += '<table class="pr-kv"><tbody>'
      + kvRow("앱 데이터 기준일", esc(ST.baseDate))
      + kvRow("자료 수집일", safe(ev.collectedAt || reviewed.collectedAt))
      + kvRow("확인일", safe(ev.checkedAt || reviewed.checkedAt))
      + kvRow("원본 기준일", safe(ev.asOf || ((ev.sourceDates||[])[0])))
      + '</tbody></table>';
    if(ev.checkedAt && reviewed.checkedAt && ev.checkedAt !== reviewed.checkedAt) h += '<div class="pr-note">추가 원문 확인일 · '+esc(reviewed.checkedAt)+' (기존 제원 전체의 재확인일 아님)</div>';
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

