// V3.2741 — Release Assurance gates A-D.
// A manifest completeness (src+index+public), B build-input
// fingerprints, C live-artifact checker (fetch+content-type,
// public domain refused), D CURATED validity ratchet.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version stamp shape', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
const GUARD_FILE = 'tests/v32741-release-assurance-test.ts';
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8').includes(`'${GUARD_FILE}'`));

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p.split('\\').join('/')];
  }).sort();
const sha256 = (p: string) =>
  createHash('sha256').update(readFileSync(p)).digest('hex');
const manifestText = readFileSync('release-manifest.json', 'utf8');
const manifest: any = JSON.parse(manifestText);
const entries: any[] = Array.isArray(manifest.files) ? manifest.files : [];
const buildInputs: any[] =
  Array.isArray(manifest.buildInputs) ? manifest.buildInputs : [];
const entryPaths = entries.map((e) => String(e.path));

const srcFiles = walk('src');
const publicFiles = walk('public');
const publicBytes = publicFiles
  .reduce((sum, p) => sum + statSync(p).size, 0);

// --- Gate A
ok('A public baseline: 33 files 4716834 bytes',
  publicFiles.length === 33 && publicBytes === 4716834,
  `${publicFiles.length} files ${publicBytes} bytes`);
const expected = [...srcFiles, 'index.html', ...publicFiles].sort();
ok('A manifest set equals src + index.html + public set',
  JSON.stringify([...entryPaths].sort()) === JSON.stringify(expected),
  `manifest ${entryPaths.length} vs tree ${expected.length}`);
ok('A public/_headers fingerprinted', entryPaths.includes('public/_headers'));
ok('A manifest does not fingerprint itself',
  !entryPaths.includes('release-manifest.json'));
ok('A entries sorted deterministically by path',
  JSON.stringify(entryPaths) === JSON.stringify([...entryPaths].sort()));
ok('A no duplicate manifest paths',
  new Set(entryPaths).size === entryPaths.length);
ok('A every entry hash and size match file bytes',
  entries.every((e) => existsSync(e.path) &&
    e.sha256 === sha256(e.path) && e.size === statSync(e.path).size));
ok('A every entry classified',
  entries.every((e) => ['src', 'index', 'public'].includes(e.class)));
ok('A no unresolved LFS pointer masquerading as content',
  entries.every((e) => !readFileSync(e.path).subarray(0, 64)
    .toString('utf8').startsWith('version https://git-lfs.github.com/spec/')));
const excluded: any[] =
  Array.isArray(manifest.excluded) ? manifest.excluded : [];
ok('A every exclusion carries a recorded reason',
  excluded.length > 0 &&
  excluded.every((e) => typeof e.reason === 'string' && e.reason.length > 0));
ok('A public and build inputs no longer silently excluded',
  !excluded.some((e) => String(e.path ?? e).startsWith('public')));
ok('A candidate rules excluded with reason',
  excluded.some((e) => e.path === 'firestore.rules'));
ok('A manifest version current', manifest.version === GAME_VERSION,
  manifest.version);

// --- Gate B
const buildPaths = buildInputs.map((e) => String(e.path));
for (const p of ['package.json', 'package-lock.json', 'bun.lock',
  'vite.config.ts', 'scripts/entry-module-preload.mjs',
  '.nvmrc', 'tsconfig.json', '.env.example']) {
  ok(`B build input fingerprinted: ${p}`, buildPaths.includes(p));
}
ok('B vite.config.ts still imports entry-module-preload',
  readFileSync('vite.config.ts', 'utf8').includes('entry-module-preload'));
ok('B build input hashes and sizes match file bytes',
  buildInputs.every((e) => existsSync(e.path) &&
    e.sha256 === sha256(e.path) && e.size === statSync(e.path).size));
ok('B no real .env and no secret values in manifest',
  !entryPaths.includes('.env') && !buildPaths.includes('.env') &&
  !manifestText.includes('DISABLE_HMR'));
ok('B env names allowlisted without values',
  Array.isArray(manifest.envNames) &&
  manifest.envNames.every((n: any) => /^[A-Z0-9_]+$/.test(String(n))));

// --- Gate C
const live = readFileSync('scripts/check-live-bundle.mjs', 'utf8');
ok('C live check fetches resources, not only reads HTML',
  /fetch\s*\(/.test(live) && live.includes('--full'));
ok('C live check inspects content type of each resource',
  /content-type/i.test(live));
ok('C live check covers CSS and public resources',
  live.includes('.css') && live.includes('public'));
ok('C default target is development domain',
  live.includes("https://dev-elsh3b.pages.dev/"));
ok('C public domain refused explicitly',
  /refus/i.test(live) && live.includes('nourelsh3b.pages.dev'));
// Real checker decision, imported from production script.
const checker: any = await import('../scripts/check-live-bundle.mjs');
ok('C checker exports classifyResource',
  typeof checker.classifyResource === 'function');
if (typeof checker.classifyResource === 'function') {
  const cl = checker.classifyResource;
  ok('C JS chunk served as HTML 200 fails',
    cl(200, 'text/html', '<!doctype html>', 'js') === 'FAIL');
  ok('C CSS served as HTML 200 fails',
    cl(200, 'text/html', '<html>', 'css') === 'FAIL');
  ok('C missing chunk 404 fails',
    cl(404, 'text/html', '<html>', 'js') === 'FAIL');
  ok('C real JS and CSS pass',
    cl(200, 'text/javascript', 'import', 'js') === 'PASS' &&
    cl(200, 'text/css', '.a{}', 'css') === 'PASS');
  ok('C public binary not mistaken for fallback',
    cl(200, 'image/webp', 'RIFF', 'public') === 'PASS');
  ok('C public domain target refused by checker',
    checker.assertDevTarget('https://nourelsh3b.pages.dev/') === false &&
    checker.assertDevTarget('https://dev-elsh3b.pages.dev/') === true);
}

// --- Gate D
ok('D curated validity checker exists',
  existsSync('scripts/check-curated-validity.mjs'));
const pkg: any = JSON.parse(readFileSync('package.json', 'utf8'));
ok('D package.json exposes check:curated script',
  typeof pkg.scripts?.['check:curated'] === 'string');
const runner: any = await import('../scripts/run-tests.mjs');
const curated: string[] = runner.CURATED;
ok('D CURATED at least 2173 entries', curated.length >= 2173,
  String(curated.length));
ok('D no duplicate CURATED paths',
  new Set(curated).size === curated.length);
ok('D every CURATED path exists on disk',
  curated.every((p) => existsSync(p)),
  curated.filter((p) => !existsSync(p)).slice(0, 5).join(','));
const currentPin = Number(GAME_VERSION.replace('V3.', ''));
const staleFiles = curated.filter((p) => {
  const src = readFileSync(p, 'utf8');
  return [...src.matchAll(/GAME_VERSION\s*===\s*'V3\.(\d+)'/g)]
    .some((m) => Number(m[1]) !== currentPin);
}).sort();
const baseline: any = existsSync('scripts/curated-stale-pin-baseline.json')
  ? JSON.parse(readFileSync('scripts/curated-stale-pin-baseline.json', 'utf8'))
  : { files: [] };
const baselineSet = new Set<string>(baseline.files ?? []);
ok('D no stale pin beyond recorded ratchet baseline',
  staleFiles.every((p) => baselineSet.has(p)),
  staleFiles.filter((p) => !baselineSet.has(p)).slice(0, 5).join(','));
ok('D baseline has no healed entries left (shrink-only)',
  [...baselineSet].every((p) => staleFiles.includes(p)),
  [...baselineSet].filter((p) => !staleFiles.includes(p)).slice(0, 5).join(','));
console.log(fail ? `${fail} FAIL (${pass} pass)` : `release-assurance ok ${pass}/${pass}`);
if (fail) process.exit(1);
