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
            return '<tr>'+["field","before","after","checkedAt","source","reason","status"].map(function(k){ const v=r[k];return '<td>'+((v===null||v===undefined||v==='')?NA:esc(typeof v==='object'?JSON.stringify(v):String(v)))+'</td>'; }).join("")+'</tr>';
          }).join("")+'</tbody></table></div>';
    }
    h += '<div class="mc-note">· 저장 항목: '+CHANGE_FIELDS.map(esc).join(" · ")+'<br>· '+(rows.length?'변경 전 값과 확인 근거를 기록에 보존합니다.':'실제 변경 기록이 없으므로 가상의 이력을 만들지 않습니다.')+' 자동 변경 감지·알림은 API 연동 이후 개발 예정입니다.</div></div>';
    return h;
  }

