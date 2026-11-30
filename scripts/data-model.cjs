'use strict';
const assert = require('node:assert/strict');
const TYPES = ['고속도로', '국도', '광역도로'];
// Contract dates alone do not establish the actual construction/design status.
const STATUSES = ['검토중', '발주예정', '설계중', '시공중', '준공', '미확인'];
const ENTITY_KEYS = { sections: 'id', routes: 'id', companies: 'cid', tenderPlans: 'id' };
function normCompany(value) {
  return String(value || '').replace(/\s+/g, '').replace(/^(?:주식회사|\(주\)|㈜|\(유\)|유한회사)/, '').replace(/(?:주식회사|\(주\)|㈜|\(유\)|유한회사)$/, '').toLowerCase();
}
function safeJson(value, depth = 0) {
  assert.ok(depth < 25, '자료의 중첩 단계가 너무 깊습니다.');
  if (!value || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    assert.ok(!['__proto__', 'constructor', 'prototype'].includes(key), '허용되지 않은 자료 속성입니다.');
    safeJson(value[key], depth + 1);
  }
}
function sourceUrl(value) {
  const url = new URL(value);
  assert.ok(url.protocol === 'https:' && !url.username && !url.password, '출처는 인증정보 없는 HTTPS 주소여야 합니다.');
  for (const name of url.searchParams.keys()) assert.ok(!/^(?:servicekey|apikey|authorization|access_token|token)$/i.test(name), '인증키가 포함된 출처 주소는 저장할 수 없습니다.');
  if (url.hostname === 'data.ex.co.kr' && url.pathname.includes('/openapi/')) assert.ok(!url.searchParams.has('key'), '인증키가 포함된 주소는 저장할 수 없습니다.');
  return url.href;
}
function validateRelations(data) {
  safeJson(data);
  for (const [collection, id] of Object.entries(ENTITY_KEYS)) {
    assert.ok(Array.isArray(data[collection]), collection + ' 자료가 없습니다.');
    assert.equal(new Set(data[collection].map(x => x[id])).size, data[collection].length, collection + ' 식별값이 중복됩니다.');
    assert.ok(data[collection].every(x => typeof x[id] === 'string' && x[id].length > 0));
  }
  const routes = new Map(data.routes.map(r => [r.id, r])), companies = new Set(data.companies.map(c => c.cid)), sections = new Set(data.sections.map(s => s.id));
  for (const s of data.sections) {
    assert.ok(routes.has(s.routeId), '구간에 연결된 노선이 없습니다: ' + s.id);
    assert.ok(TYPES.includes(s.type) && STATUSES.includes(s.status), '도로 유형 또는 상태가 올바르지 않습니다.');
    assert.ok(s.km === null || s.km === undefined || (typeof s.km === 'number' && Number.isFinite(s.km) && s.km >= 0), '연장은 미확인(null) 또는 0 이상 숫자여야 합니다.');
    for (const orgs of [s.construction?.orgs, s.construction?.supervision, s.basicDesign?.orgs, s.detailDesign?.orgs]) {
      for (const org of orgs || []) if (org.cid) assert.ok(companies.has(org.cid), '참여업체 식별값이 존재하지 않습니다.');
    }
  }
  for (const cid of Object.values(data.companyIds)) assert.ok(companies.has(cid), '업체 표기 매핑의 식별값이 없습니다.');
  for (const plan of data.tenderPlans) assert.ok(sections.has(plan.secId), '발주계획에 연결된 구간이 없습니다.');
}
function coreStats(data) {
  const count = (rows, key) => rows.reduce((all, r) => { if (r[key] !== null && r[key] !== undefined && r[key] !== '') all[r[key]] = (all[r[key]] || 0) + 1; return all; }, {});
  const both = s => Boolean(s.coords?.start && s.coords?.end), any = s => Boolean(s.coords?.start || s.coords?.end);
  const coords = { withBoth: data.sections.filter(both).length, withAny: data.sections.filter(any).length, none: data.sections.filter(s => !any(s)).length, byType: {} };
  for (const type of ['국도', '고속도로', '광역도로']) {
    const rows = data.sections.filter(s => s.type === type);
    coords.byType[type] = { both: rows.filter(both).length, any: rows.filter(any).length, none: rows.filter(s => !any(s)).length };
  }
  const [expressway, national, wide] = TYPES.map(type => data.sections.filter(s => s.type === type).length);
  const [routesEx, routesNd, routesWide] = TYPES.map(type => data.routes.filter(r => r.type === type).length);
  return { total: data.sections.length, expressway, national, wide, routesEx, routesNd, routesWide, status: count(data.sections, 'status'),
    funding: count(data.sections.filter(s => s.type === '고속도로'), 'funding'), coords,
    pathRoad: data.sections.filter(s => s.pathKind === 'road' && s.path?.length > 1).length,
    companies: data.companies.length, tenderPlans: data.tenderPlans.length, orderPlan: new Set(data.tenderPlans.map(p => p.secId)).size,
    calsImg: data.sections.filter(s => s.cals?.imgUrl).length, calsDetail: data.sections.filter(s => s.cals?.detailUrl).length };
}
function updateDerived(data) {
  Object.assign(data.stats, coreStats(data));
  for (const route of data.routes) {
    const rows = data.sections.filter(s => s.routeId === route.id);
    route.count = rows.length;
    route.counts = rows.reduce((o, s) => { o[s.status] = (o[s.status] || 0) + 1; return o; }, {});
  }
}
module.exports = { TYPES, STATUSES, ENTITY_KEYS, normCompany, safeJson, sourceUrl, validateRelations, coreStats, updateDerived };
