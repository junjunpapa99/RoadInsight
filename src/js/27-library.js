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
    const cats = ["전체","인허가 절차","기준·법령","계획","시스템·데이터"];
    const f = document.getElementById("lbFilter");
    if(f) f.innerHTML = cats.map(function(c){
      const count = c==="전체" ? LIB.length+1 : c==="인허가 절차" ? 1 : LIB.filter(function(x){ return x.cat===c; }).length;
      return '<button data-lbcat="'+esc(c)+'" aria-pressed="'+(LIB_CAT===c)+'" class="'+(LIB_CAT===c?"on":"")+'">'+esc(c)+' <span style="opacity:.6;font-weight:700">'+count+'</span></button>';
    }).join("");
    const live = document.getElementById("lbLive");
    if(live) live.textContent = (LIB.length+1) + "개 자료 · 항목별 확인일 표기";
    const guide = document.getElementById("lbPermitGuide");
    if(guide){
      guide.hidden = LIB_CAT!=="전체" && LIB_CAT!=="인허가 절차";
      guide.open = LIB_CAT==="인허가 절차";
    }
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

