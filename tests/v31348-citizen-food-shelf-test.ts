// V3.1348 — V3.1343-V3.1347 taught the advisor, the food guide
// and the food/water card that staffed shelf food is real, but
// the citizen-food view (citizen card + HUD details) still named
// warehouse and pantries only: a full staffed bakery shelf
// beside an empty warehouse read «مخزن المملكة 0 وحدة» with no
// shelf line while a month of food stood for sale. The view
// counts and names the staffed shelf now; an unstaffed shelf
// still sells nobody, and clothes are not food.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1348, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31348-citizen-food-shelf-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
const view = (stores: any) => citizenFoodNeedVarietyEffectView({
  ...base, warehouse, chains: { ...base.chains, stores },
} as any);

// 142:1 is the founding bakery, staffed at genesis; the
// founding shop 129:0 holds no worker yet (V3.1343-V3.1347).
{
  const v: any = view({ '142:1': { bread: 3000, clothes: 500 } });
  const text = v.linesAr.join(' ');
  ok('staffed shelf food counted', v.shelfFood === 3000, String(v.shelfFood));
  ok('view names the shelf stock', text.includes('رف المحل 3000'), text.slice(0, 200));
  ok('clothes are not food', v.shelfFood !== 3500, String(v.shelfFood));
}
{
  const v: any = view({ '129:0': { crops: 3000 } });
  ok('unstaffed shelf sells nobody', v.shelfFood === 0, String(v.shelfFood));
  ok('no shelf line when unstaffed',
    !v.linesAr.join(' ').includes('رف المحل 3000'));
}
{
  const v: any = view({});
  ok('empty shelf honestly zero', v.shelfFood === 0, String(v.shelfFood));
}
for (const line of (view({ '142:1': { bread: 3000 } }) as any).linesAr) {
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

console.log(`\n==== V31348 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
