'use strict';
const { sha, assertNoSecrets } = require('./security.cjs');
const ALLOWED_HOSTS = new Set(['api.odcloud.kr', 'data.ex.co.kr', 'apis.data.go.kr']);
const TRANSIENT_NETWORK_CODES = new Set([
  'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'EPIPE', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET',
]);
function integer(x) {
  if (!/^\d+$/.test(String(x))) throw Error('INVALID_PAGINATION');
  const n = Number(x);
  if (!Number.isSafeInteger(n)) throw Error('INVALID_PAGINATION');
  return n;
}
function parseJson(text) {
  try { return JSON.parse(text); } catch { throw Error('API_NOT_JSON'); }
}
async function requestJson(url, fetcher = fetch, parse = parseJson) {
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname) || url.username || url.password || url.port) throw Error('ENDPOINT_NOT_ALLOWED');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetcher(url, { signal: controller.signal, redirect: 'error', headers: { Accept: 'application/json' } });
    if (!response.ok) {
      const error = Error('API_HTTP_FAILED');
      error.httpStatus = response.status;
      const retryAfter = response.headers.get('retry-after');
      if (retryAfter) {
        const ms = /^\d+$/.test(retryAfter) ? Number(retryAfter) * 1000 : Date.parse(retryAfter) - Date.now();
        if (Number.isSafeInteger(ms)) error.retryAfterMs = Math.max(0, ms);
      }
      throw error;
    }
    if (Number(response.headers.get('content-length')) > 5 * 1024 * 1024) throw Error('RESPONSE_TOO_LARGE');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 5 * 1024 * 1024) throw Error('RESPONSE_TOO_LARGE');
      chunks.push(chunk);
    }
    return parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    if (controller.signal.aborted) throw Error('API_TIMEOUT');
    if (TRANSIENT_NETWORK_CODES.has(error.cause?.code ?? error.code)) throw Error('API_NETWORK_FAILED');
    if (error instanceof TypeError) throw Error('API_TRANSPORT_FAILED');
    throw error;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}
function validateRow(row, fields, keys) {
  if (!row || Array.isArray(row) || typeof row !== 'object') throw Error('ROW_SCHEMA_CHANGED');
  const actual = Object.keys(row).sort(), expected = [...fields].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw Error('ROW_SCHEMA_CHANGED');
  if (Object.values(row).some(x => x !== null && !['string','number','boolean'].includes(typeof x))) throw Error('ROW_SCHEMA_CHANGED');
  assertNoSecrets(JSON.stringify(row), keys);
  return row;
}
async function collectService(service, key, options = {}) {
  const fetcher = options.fetcher || fetch;
  const perPage = service.kind === 'ex' ? 10 : 100;
  const pages = [], rows = [], seen = new Set(); let expectedTotal;
  for (let page = 1; page <= 1000; page++) {
    const url = new URL(service.endpoint);
    if (service.kind === 'ex') {
      url.searchParams.set('key', key); url.searchParams.set('type', 'json');
      url.searchParams.set('pageNo', String(page)); url.searchParams.set('numOfRows', String(perPage));
    } else {
      url.searchParams.set('serviceKey', key); url.searchParams.set('returnType', 'JSON');
      url.searchParams.set('page', String(page)); url.searchParams.set('perPage', String(perPage));
    }
    const json = await requestJson(url, fetcher);
    if (service.kind === 'ex' && json.code !== 'SUCCESS') throw Error('API_AUTH_OR_SERVICE_FAILED');
    const batch = service.kind === 'ex' ? json.list : json.data;
    if (!Array.isArray(batch)) throw Error('API_ROWS_MISSING');
    const total = integer(service.kind === 'ex' ? json.count : json.totalCount);
    const actualPage = integer(service.kind === 'ex' ? json.pageNo : json.page);
    const actualSize = integer(service.kind === 'ex' ? json.numOfRows : json.perPage);
    if (actualPage !== page || actualSize !== perPage || total > 100000) throw Error('PAGINATION_NOT_HONORED');
    if (expectedTotal === undefined) expectedTotal = total;
    if (total !== expectedTotal) throw Error('TOTAL_CHANGED_DURING_COLLECTION');
    if (service.kind !== 'ex' && (integer(json.currentCount) !== batch.length || integer(json.matchCount) !== total)) throw Error('INVALID_PAGINATION');
    const wanted = Math.min(perPage, Math.max(0, total - rows.length));
    if (batch.length !== wanted) throw Error('INCOMPLETE_PAGE');
    batch.forEach(row => validateRow(row, service.fields, [key]));
    // EX embeds page metadata in every row. Exclude it only from repeat detection.
    const digestRows = batch.map(row => Object.fromEntries(Object.entries(row).filter(([k]) => !['pageNo','numOfRows','pagingYn'].includes(k))));
    const digest = sha(JSON.stringify(digestRows));
    if (batch.length && seen.has(digest)) throw Error('REPEATED_PAGE');
    seen.add(digest); rows.push(...batch);
    pages.push({ page, rowCount: batch.length, sha256: sha(JSON.stringify(batch)) });
    if (rows.length === total) return { serviceId: service.id, title: service.title, endpoint: service.endpoint, totalCount: total, pages, rows };
  }
  throw Error('PAGE_LIMIT_EXCEEDED');
}
module.exports = { requestJson, collectService, validateRow };
