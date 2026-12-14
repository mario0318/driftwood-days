'use strict';
// Runs every check, or only the ones named on the command line.
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const wanted=process.argv.slice(2);
const checks=fs.readdirSync(__dirname).filter(file=>/^check-.*\.cjs$/.test(file))
  .filter(file=>!wanted.length || wanted.some(name=>file.includes(name)));
if(!checks.length) {console.error('No check has that name.');process.exit(1);}
const failed=[];
for(const file of checks) {
  console.log(`\n${file}`);
  if(spawnSync(process.execPath,[path.join(__dirname,file)],{stdio:'inherit'}).status!==0) failed.push(file);
}
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : `\nAll ${checks.length} checks passed.`);
process.exitCode=failed.length ? 1 : 0;
