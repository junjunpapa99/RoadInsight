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

