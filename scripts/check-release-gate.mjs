#!/usr/bin/env node
/** V3.425 Release & Save Sync Gate: before any dev->public transfer,
 * prove (1) game version stamp exists, (2) save fixtures v2+v3 parse
 * with the exact loader shape, (3) candidate firestore.rules is NOT
 * silently part of the transfer (its fingerprint is reported, publish
 * stays the owner's separate word). Exit 1 loudly on any failure. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let fail = 0;
const ok = (c, name, detail = '') => {
  console.log(`${c ? 'OK  ' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!c) fail++;
};

const guard = readFileSync(join(root, 'src/game/updateGuard.ts'), 'utf8');
const version = guard.match(/GAME_VERSION = '(V[\d.]+)'/)?.[1];
ok(Boolean(version), 'game version stamp', version ?? 'missing');

for (const v of [2, 3]) {
  const path = join(root, `tests/fixtures/save-v${v}.json`);
  ok(existsSync(path), `fixture save-v${v} exists`);
  if (!existsSync(path)) continue;
  const save = JSON.parse(readFileSync(path, 'utf8'));
  ok(save.version === v, `fixture v${v} version field`);
  ok(Array.isArray(save.cubes) && save.cubes.length === 144, `fixture v${v} 144 cubes`);
  if (v === 3) {
    ok(Array.isArray(save.bridges) && Array.isArray(save.systemNotices),
      'fixture v3 bridges+systemNotices present');
  }
}

const rules = readFileSync(join(root, 'firestore.rules'), 'utf8');
const fp = createHash('sha256').update(rules).digest('hex').slice(0, 8);
ok(true, 'candidate rules fingerprint (publish = owner word only)', fp);
ok(rules.includes("hasOnly(['saveJson', 'updatedAt', 'totalMonths'])"),
  'cloudKingdoms write shape matches client payload');


// V3.430 SHA-256 manifest: every transferable source file hashed;
// candidate rules hashed separately and excluded from transfer set.
const walk=(d)=>readdirSync(join(root,d)).flatMap(n=>{const r=`${d}/${n}`;
  return statSync(join(root,r)).isDirectory()?walk(r):[r];});
const files=[...walk('src'),'index.html'].sort();
const manifest=files.map(path=>({path,sha256:createHash('sha256').update(readFileSync(join(root,path))).digest('hex')}));
const digest=createHash('sha256').update(manifest.map(m=>m.path+m.sha256).join('\n')).digest('hex');
ok(manifest.length>100,'sha256 manifest files',String(manifest.length));
ok(!manifest.some(m=>m.path==='firestore.rules'),'candidate rules excluded from transfer manifest');
// V3.2560: stored manifest must match current tree/version;
// it froze at V3.2555 while digests were claimed per slice.
if(!process.argv.includes('--write')){
  let stored=null;
  try{stored=JSON.parse(readFileSync(join(root,'release-manifest.json'),'utf8'));}catch{}
  ok(Boolean(stored)&&stored.version===version&&stored.digest===digest,
    'manifest fresh',stored?`${stored.version} vs ${version}`:'missing');
}
if(process.argv.includes('--write')){
  writeFileSync(join(root,'release-manifest.json'),JSON.stringify({version,digest,files:manifest,excluded:['firestore.rules (candidate, owner word only)','tests/','docs/','PLANS/']},null,1));
  console.log('release-manifest.json written, digest',digest.slice(0,16));
}

if (fail) { console.error(`release-gate: ${fail} failure(s) — DO NOT TRANSFER`); process.exit(1); }
console.log(`release-gate ok: ${version}, fixtures v2+v3, rules fp ${fp}, manifest ${manifest.length} files digest ${digest.slice(0,16)}`);
