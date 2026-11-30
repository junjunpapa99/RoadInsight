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
    ["최종 확인일", function(s){ return (s.evidence && s.evidence.checkedAt) || sourceReviewDates(s).checkedAt || null; }]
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

