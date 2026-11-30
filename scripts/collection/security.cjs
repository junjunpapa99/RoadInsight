'use strict';
const crypto = require('node:crypto');
const sha = x => crypto.createHash('sha256').update(x).digest('hex');
function secretValue(value) {
  if (typeof value !== 'string' || value.trim().length < 8) throw Error('SECRET_MISSING');
  let key = value.trim();
  // Portal supplies both decoded and URL-encoded keys. URLSearchParams encodes once.
  if (/%[a-f0-9]{2}/i.test(key)) {
    try { key = decodeURIComponent(key); } catch { throw Error('SECRET_ENCODING'); }
  }
  if (/[\r\n\x00]/.test(key)) throw Error('SECRET_ENCODING');
  return key;
}
function secretForms(keys) {
  const forms = new Set();
  for (const key of keys.filter(Boolean)) {
    forms.add(key);
    let value = key;
    for (let n = 0; n < 3; n++) { value = encodeURIComponent(value); forms.add(value); }
    forms.add(Buffer.from(key).toString('base64'));
  }
  return [...forms].flatMap(x => [x, x.replace(/%[0-9a-f]{2}/gi, y => y.toLowerCase())]);
}
function assertNoSecrets(text, keys) {
  if (secretForms(keys).some(x => x && text.includes(x))) throw Error('SECRET_IN_OUTPUT');
  if (/"(?:serviceKey|apiKey|authorization|access_token)"\s*:/i.test(text)) throw Error('CREDENTIAL_FIELD_IN_OUTPUT');
}
function safeError(error) {
  const code = String(error && error.message || '');
  const allowed = new Set(['SECRET_MISSING','SECRET_ENCODING','SECRET_IN_OUTPUT','CREDENTIAL_FIELD_IN_OUTPUT',
    'ENDPOINT_NOT_ALLOWED','API_HTTP_FAILED','RESPONSE_TOO_LARGE','API_NOT_JSON','ROW_SCHEMA_CHANGED',
    'API_AUTH_OR_SERVICE_FAILED','API_ROWS_MISSING','INVALID_PAGINATION','PAGINATION_NOT_HONORED',
    'TOTAL_CHANGED_DURING_COLLECTION','INCOMPLETE_PAGE','REPEATED_PAGE','PAGE_LIMIT_EXCEEDED',
    'INVALID_SOURCE_GROUP','BASE_DATA_CHANGED']);
  return allowed.has(code) ? code : 'COLLECTION_FAILED';
}
module.exports = { sha, secretValue, assertNoSecrets, safeError };
