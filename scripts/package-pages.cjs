'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const root = path.resolve(__dirname,'..'), output = path.join(root,'_site');
function packageSite() {
  // Never serve the repository root: pending snapshots, tests and baseline stay out.
  if (fs.existsSync(output)) throw Error('Remove the existing _site directory before packaging.');
  const vendor = JSON.parse(fs.readFileSync(path.join(root,'assets/vendor/leaflet/vendor-manifest.json'),'utf8'));
  const files = ['index.html','css/app.css','js/app.js','data/data.js','assets/logo.svg',...vendor.map(x=>x.path)];
  if (new Set(files).size !== files.length) throw Error('Duplicate public file');
  for (const file of files) {
    if (!/^(?:index\.html|css\/app\.css|js\/app\.js|data\/data\.js|assets\/logo\.svg|assets\/vendor\/leaflet\/[a-zA-Z0-9_./-]+)$/.test(file) || file.split('/').includes('..')) throw Error('Invalid public file');
    const full = path.join(root,file), stat = fs.lstatSync(full);
    if (!stat.isFile() || stat.isSymbolicLink()) throw Error('Invalid public file');
    const target=path.join(output,file); fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(full,target);
  }
  fs.writeFileSync(path.join(output,'.nojekyll'),'');
  const manifest = Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.join(output,file))).digest('hex')]));
  fs.writeFileSync(path.join(output,'public-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  console.log('Packaged '+files.length+' reviewed public files. No collection output included.');
  return files;
}
if (require.main === module) packageSite();
module.exports={packageSite};
