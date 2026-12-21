// V3.1944 — the entry-screen provinces line printed its count bare
// and under a name used nowhere else («مقاطعاتك: 2»), while the
// sibling population line names its souls and the provinces panel
// names its provinces via provincesCountAr (V3.1925). The entry line
// now names its provinces the same way («ولاياتك: 2 ولايتان»).
// Display only; no province or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { provincesCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1944, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31944-entry-provinces-counted-noun-test.ts'"));

const src = readFileSync('src/game/strings.ts', 'utf8');
ok('no bare provinces count left', !src.includes('`مقاطعاتك: ${n}`'));
ok('provinces line names its provinces',
  src.includes('`ولاياتك: ${provincesCountAr(n)}`'));
ok('provincesCountAr imported', /provincesCountAr,/.test(src));

ok('zero provinces declared plainly',
  STRINGS.entry.provincesLine(0) ===
    'لا ولايات بعد — الأرض بانتظار أول ولاية',
  STRINGS.entry.provincesLine(0));
ok('one province named',
  STRINGS.entry.provincesLine(1) === 'ولاياتك: 1 ولاية',
  STRINGS.entry.provincesLine(1));
ok('two provinces dual',
  STRINGS.entry.provincesLine(2) === 'ولاياتك: 2 ولايتان',
  STRINGS.entry.provincesLine(2));
ok('three provinces plural',
  STRINGS.entry.provincesLine(3) === 'ولاياتك: 3 ولايات',
  STRINGS.entry.provincesLine(3));
ok('eleven provinces singular accusative',
  STRINGS.entry.provincesLine(11) === 'ولاياتك: 11 ولاية',
  STRINGS.entry.provincesLine(11));
ok('helper forms agree',
  provincesCountAr(2) === '2 ولايتان' && provincesCountAr(3) === '3 ولايات');

for (const n of [0, 1, 2, 3, 11]) {
  const line = STRINGS.entry.provincesLine(n);
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31944 OK ${pass}/${pass}` : `v31944 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
