const cp=require('node:child_process'),path=require('node:path');
const root=path.resolve(__dirname,'..');
for(const args of [['scripts/build.cjs'],['tests/verify.cjs'],['tests/data-update.cjs'],['tests/earth-unit.cjs'],['--test','tests/collection.test.cjs','tests/nara.test.cjs','tests/nara-full.test.cjs','tests/geo.test.cjs','tests/review.test.cjs','tests/admin.test.cjs','tests/approved-display.test.cjs','tests/cals.test.cjs']]){
  cp.execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'});
}
