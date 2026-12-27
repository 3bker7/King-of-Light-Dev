#!/usr/bin/env node
/** Release & Save Sync Gate: before any dev->public transfer,
 * prove four gates A-D: (A) game version stamp + manifest
 * completeness over src/** + index.html + public/**, (B) build-input
 * fingerprints, (C) save fixtures v2+v3 parse with the exact loader
 * shape, (D) candidate firestore.rules is NOT silently part of the
 * transfer (its fingerprint is reported, publish stays the owner's
 * separate word). Exit 1 loudly on any failure. V3.2741 widened the
 * manifest from 433 src-only files to include public/** and build
 * inputs (Release Assurance slice). */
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


// SHA-256 manifest: every transferable file hashed with size+class;
// build inputs hashed separately; candidate rules excluded with reason.
const walk=(d)=>readdirSync(join(root,d),{withFileTypes:true}).flatMap(e=>{
  const r=`${d}/${e.name}`;return e.isDirectory()?walk(r):[r];}).sort();
const entry=(path,cls)=>{const bytes=readFileSync(join(root,path));
  if(bytes.subarray(0,64).toString('utf8')
    .startsWith('version https://git-lfs.github.com/spec/'))
    throw new Error(`unresolved LFS pointer: ${path}`);
  return {path,sha256:createHash('sha256').update(bytes).digest('hex'),
    size:bytes.length,class:cls};};
const files=[...walk('src').map(p=>entry(p,'src')),entry('index.html','index'),
  ...walk('public').map(p=>entry(p,'public'))]
  .sort((a,b)=>a.path<b.path?-1:1);
const BUILD_INPUTS=['package.json','package-lock.json','bun.lock',
  'vite.config.ts','scripts/entry-module-preload.mjs','.nvmrc',
  'tsconfig.json','.env.example'];
const buildInputs=BUILD_INPUTS.map(p=>entry(p,'build-input'));
const envNames=[...new Set(walk('src').flatMap(p=>
  [...readFileSync(join(root,p),'utf8').matchAll(/VITE_[A-Z0-9_]+/g)]
    .map(m=>m[0])))].sort();
const excluded=[
  {path:'firestore.rules',reason:'candidate, owner word only; separate fingerprint gate'},
  {path:'firebase.json',reason:'Firebase project config, not transferable game content'},
  {path:'.firebaserc',reason:'Firebase project alias, not transferable game content'},
  {path:'tests/',reason:'verified through CURATED suite, not shipped'},
  {path:'docs/',reason:'documentation, not shipped'},
  {path:'PLANS/',reason:'planning records, not shipped'},
  {path:'release-manifest.json',reason:'the manifest never fingerprints itself'},
];
const digest=createHash('sha256').update(
  [...files,...buildInputs].map(m=>m.path+m.sha256+m.size).join('\n'))
  .digest('hex');
ok(files.length>100,'sha256 manifest files',String(files.length));
ok(files.some(m=>m.path==='public/_headers'),'public/_headers fingerprinted');
ok(buildInputs.length===BUILD_INPUTS.length,'build inputs fingerprinted',
  String(buildInputs.length));
ok(!files.some(m=>m.path==='firestore.rules'),'candidate rules excluded from transfer manifest');
// Stored manifest must match current tree/version (V3.2560 lesson:
// it froze at V3.2555 while digests were claimed per slice).
if(!process.argv.includes('--write')){
  let stored=null;
  try{stored=JSON.parse(readFileSync(join(root,'release-manifest.json'),'utf8'));}catch{}
  ok(Boolean(stored)&&stored.version===version&&stored.digest===digest,
    'manifest fresh',stored?`${stored.version} vs ${version}`:'missing');
}
if(process.argv.includes('--write')){
  writeFileSync(join(root,'release-manifest.json'),
    JSON.stringify({version,digest,files,buildInputs,envNames,excluded},null,1));
  console.log('release-manifest.json written, digest',digest.slice(0,16));
}

if (fail) { console.error(`release-gate: ${fail} failure(s) — DO NOT TRANSFER`); process.exit(1); }
console.log(`release-gate ok: ${version}, fixtures v2+v3, rules fp ${fp}, manifest ${files.length} files + ${buildInputs.length} build inputs digest ${digest.slice(0,16)}`);
