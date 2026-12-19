// V3.1355 — V3.1352/V3.1354 taught the advisor summaries and
// the day-rollover toast that stored water with no standing
// well reaches nobody, but the satisfaction panel's food/water
// card still printed a planning estimate of water days beside
// its own locked line: 5000 stored units and a stopped well
// read «تقدير أيام المية حوالي 59 يوم» while thirst scored
// zero. The card names the locked water instead of days.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { foodWaterStockView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1355, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31355-food-water-locked-days-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const stoppedWell = base.cubes.map((c: any) =>
  c.themeId === 'well' || c.secondThemeId === 'well'
    ? { ...c, degraded: true } : c);
const noWell = base.cubes.map((c: any) =>
  c.themeId === 'well' || c.secondThemeId === 'well'
    ? { ...c, themeId: 'house', secondThemeId: undefined } : c);
const view = (cubes: any, water: number) => foodWaterStockView({
  ...base, cubes, warehouse: { ...base.warehouse, water },
});

{
  const v: any = view(stoppedWell, 5000);
  const text = v.linesAr.join(' ');
  ok('stopped well: no water-days estimate',
    !/تقدير أيام المية حوالي \d+ يوم/.test(text), text.slice(-300));
  ok('stopped well: locked water named',
    text.includes('أيام المية مش محسوبة') && text.includes('مفيش بئر شغال'),
    text.slice(-300));
}
{
  const v: any = view(noWell, 5000);
  const text = v.linesAr.join(' ');
  ok('no well: no water-days estimate',
    !/تقدير أيام المية حوالي \d+ يوم/.test(text), text.slice(-300));
}
{
  const v: any = view(base.cubes, 5000);
  const text = v.linesAr.join(' ');
  ok('working well: estimate stays',
    text.includes('تقدير أيام المية'), text.slice(-300));
  ok('working well: no locked line',
    !text.includes('أيام المية مش محسوبة'), text.slice(-300));
}
for (const line of (view(stoppedWell, 5000) as any).linesAr) {
  for (const seg of String(line).split('\n')) {
    ok('line under 12 words', seg.trim().split(/\s+/).filter(Boolean).length < 12, seg);
  }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31355 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
