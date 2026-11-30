'use strict';
const fs = require('node:fs'), path = require('node:path');
const { collectService } = require('./collection/client.cjs');
const { createReview } = require('./collection/review.cjs');
const { enrichForCollection } = require('./collection/geo-review.cjs');
const { sha, secretValue, assertNoSecrets, safeError } = require('./collection/security.cjs');
const root = path.resolve(__dirname, '..');
async function main() {
  const group = process.argv[2] || 'all';
  if (!['all','odcloud','ex'].includes(group)) throw Error('INVALID_SOURCE_GROUP');
  const services = JSON.parse(fs.readFileSync(path.join(root,'config/api-sources.json'),'utf8')).filter(s => group === 'all' || s.kind === group);
  const keys = {};
  for (const service of services) keys[service.secret] ||= secretValue(process.env[service.secret]);
  const dataFile = path.join(root,'data/data.json'), dataBytes = fs.readFileSync(dataFile), dataHash = sha(dataBytes);
  const data = JSON.parse(dataBytes);
  require('./approved-data.cjs').verifyApprovedData(root, data);
  const at = new Date().toISOString(), snapshots = [];
  // Sequential requests keep provider load small. A failed source aborts the complete run.
  for (const service of services) {
    const snapshot = await collectService(service, keys[service.secret]);
    snapshots.push({ ...snapshot, fetchedAt:at, sourceDocumentation:service.swaggerUrl || service.documentation });
    console.log(service.id + ': complete (' + snapshot.totalCount + ' source rows)');
  }
  if (sha(fs.readFileSync(dataFile)) !== dataHash) throw Error('BASE_DATA_CHANGED');
  const review = createReview(snapshots, data, dataHash, at);
  const geoState=await enrichForCollection(review,{root,initialize:process.env.GEO_INITIALIZE_STATE==='true',secrets:Object.values(keys)});
  console.log('Location review: '+JSON.stringify(review.geoEnrichment));
  const files = { 'snapshots.json':snapshots, 'pending-review.json':review };
  const serialized = Object.fromEntries(Object.entries(files).map(([name,value]) => [name,JSON.stringify(value,null,2)+'\n']));
  for (const value of Object.values(serialized)) assertNoSecrets(value,Object.values(keys));
  const output = path.join(root,'collection-output',at.replace(/[:.]/g,'-')+'-'+group);
  fs.mkdirSync(output,{recursive:true});
  for (const [name,value] of Object.entries(serialized)) fs.writeFileSync(path.join(output,name),value,{flag:'wx'});
  const manifest = { formatVersion:1,generatedAt:at,group,complete:true,canonicalDataChanged:false,baseDataSha256:dataHash,
    files:Object.fromEntries(Object.entries(serialized).map(([name,value])=>[name,sha(value)])),
    geoEnrichment:review.geoEnrichment,geoStateSaved:geoState.stateSaved,
    sources:snapshots.map(x=>({id:x.serviceId,title:x.title,count:x.totalCount,pages:x.pages.length})) };
  fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  console.log('Review artifact prepared. Canonical data unchanged.');
}
if (require.main === module) main().catch(error=>{console.error(safeError(error));process.exitCode=1;});
module.exports = { main };
