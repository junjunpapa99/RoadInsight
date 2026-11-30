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

