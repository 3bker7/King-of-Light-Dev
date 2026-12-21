// V3.1920 — multi-buy skipped-land toast printed bare counts
// («تعذّر شراء 5 من الأراضي المحددة:» … «و2 أخرى») while the
// success toast directly above it names the counted noun
// («تم شراء 2 أرضين», landsObjectCountAr). Name the skipped
// and remainder lands via the V3.1689 counted-noun family.
// Display only; no land price or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1920, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31920-multi-buy-skipped-land-count-test.ts'"));

const fresh = () => createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
const toastAr = (s: ReturnType<typeof fresh>) =>
  s.toasts.map((t) => t.message ?? '').join('\n---\n');

// Five invalid ids: all skipped, three named, remainder two.
const five = gameReducer(fresh(),
  { type: 'BUY_CUBES_MULTI', cubeIds: [-1, -2, -3, -4, -5] } as never);
const fiveAr = toastAr(five);
ok('skipped lands counted', fiveAr.includes('تعذّر شراء 5 أراضٍ من الأراضي المحددة:'), fiveAr);
ok('remainder lands counted', fiveAr.includes('و2 أرضين أخريين'), fiveAr);
ok('no bare skipped header', !/تعذّر شراء \d+ من/.test(fiveAr), fiveAr);
ok('no bare remainder', !/^و\d+ أخرى$/m.test(fiveAr), fiveAr);

// Two invalid ids: oblique dual in the header.
const two = gameReducer(fresh(),
  { type: 'BUY_CUBES_MULTI', cubeIds: [-1, -2] } as never);
const twoAr = toastAr(two);
ok('two skipped oblique dual', twoAr.includes('تعذّر شراء 2 أرضين من الأراضي المحددة:'), twoAr);

// Eleven invalid ids: accusative singular, remainder eight.
const eleven = gameReducer(fresh(),
  { type: 'BUY_CUBES_MULTI', cubeIds: [-1, -2, -3, -4, -5, -6, -7, -8, -9, -10, -11] } as never);
const elevenAr = toastAr(eleven);
ok('eleven skipped counted', elevenAr.includes('تعذّر شراء 11 أرضًا من الأراضي المحددة:'), elevenAr);
ok('eight remainder counted', elevenAr.includes('و8 أراضٍ أخرى'), elevenAr);

for (const f of [fiveAr, twoAr, elevenAr]) {
  for (const line of f.split('\n'))
    if (line !== '---') ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/game/gameState.ts', 'utf8');
ok('no bare skipped template', !src.includes('تعذّر شراء ${skipped.length} من'));
ok('no bare remainder template', !src.includes('`و${rest} أخرى`'));
ok('skipped counted via helper', src.includes('landsObjectCountAr(skipped.length)'));
ok('remainder counted via helper', src.includes('otherLandsObjectCountAr(rest)'));

let s = fresh();
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(fail === 0 ? `v31920 OK ${pass}/${pass}` : `v31920 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
