import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(new URL('../../tools/coverage/package.json',import.meta.url));
const {createCoverageMap}=require('istanbul-lib-coverage');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'lineup-extra-coverage-'));
try {
  // Reuse the existing locked instrumentation and all of its fixtures.
  execFileSync(process.execPath,['--import',new URL('../../tools/coverage/run.mjs',import.meta.url).href,
    '--test','tests/engine.test.cjs','tests/entry.test.cjs','.github/lineup-coverage/engine-boundaries.cjs'],
    {cwd:root,env:{...process.env,LINEUP_COVERAGE_DIR:out},stdio:'inherit'});
  const map=createCoverageMap({});
  const modules=['engine.ts','game.ts','portraits.ts'];
  for(const file of fs.readdirSync(out)){
    const observed=JSON.parse(fs.readFileSync(path.join(out,file),'utf8'));
    for(const name of Object.keys(observed)){
      assert.ok(modules.includes(name));
      if(map.files().includes(name)){
        const previous=map.fileCoverageFor(name).toJSON();
        for(const key of ['statementMap','fnMap','branchMap'])assert.deepEqual(observed[name][key],previous[key]);
      }
    }
    map.merge(observed);
  }
  assert.deepEqual(map.files().sort(),modules);
  const total=map.getCoverageSummary();
  for(const kind of ['lines','branches']){
    const {covered,total:denominator,pct}=total[kind];
    console.log(`First-party browser app ${kind}: ${covered}/${denominator} (${pct}%)`);
  }
} finally {
  for(const file of fs.readdirSync(out))fs.unlinkSync(path.join(out,file));
  fs.rmdirSync(out);
}
