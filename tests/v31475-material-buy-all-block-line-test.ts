// V3.1475 — the aggregate «اشترِ الناقص من البورصة» button in
// the material card sits disabled whenever the treasury cannot
// cover the whole missing cost OR storage cannot fit it, but its
// face shows only the total silver: the binding reason lived
// inside the folded «تفاصيل الخامات» or behind picking a chip.
// The card must name the real blocker on its face: money short
// by the exact silver, storage not fitting, or both.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as materialRequirements from '../src/game/materialRequirements';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1475, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31475-material-buy-all-block-line-test.ts'"));

type View = {
  missingTypes: number;
  totalBuySilver: number;
  treasurySilver: number;
  canAffordBuyAll: boolean;
  fitsAllStorage: boolean;
};
const line = (materialRequirements as any).materialBuyAllBlockLineAr as
  | ((view: View) => string | null)
  | undefined;
ok('buy-all block line exists', typeof line === 'function');

if (line) {
  const base: View = {
    missingTypes: 2, totalBuySilver: 120, treasurySilver: 200,
    canAffordBuyAll: true, fitsAllStorage: true,
  };
  // Money short by 70, storage fits: name the exact shortfall.
  const money = line({ ...base, treasurySilver: 50, canAffordBuyAll: false });
  console.log('LINE', JSON.stringify(money));
  ok('money short names exact shortfall',
    typeof money === 'string' && money.includes('70'), String(money));
  ok('money line under 12 words',
    typeof money === 'string' &&
      money.trim().split(/\s+/).filter(Boolean).length < 12,
    String(money));
  // Storage does not fit, money covers: name storage.
  const storage = line({ ...base, fitsAllStorage: false });
  ok('storage block named',
    typeof storage === 'string' && storage.includes('التخزين'),
    String(storage));
  ok('storage line under 12 words',
    typeof storage === 'string' &&
      storage.trim().split(/\s+/).filter(Boolean).length < 12,
    String(storage));
  // Both block: both named, still under 12 words.
  const both = line({
    ...base, treasurySilver: 50, canAffordBuyAll: false,
    fitsAllStorage: false,
  });
  ok('both blocks named',
    typeof both === 'string' && both.includes('70') &&
      both.includes('التخزين'),
    String(both));
  ok('both line under 12 words',
    typeof both === 'string' &&
      both.trim().split(/\s+/).filter(Boolean).length < 12,
    String(both));
  // Half-silver shortfall keeps its half.
  const half = line({
    ...base, totalBuySilver: 120.5, treasurySilver: 50,
    canAffordBuyAll: false,
  });
  ok('half shortfall named exactly',
    typeof half === 'string' && half.includes('70.5'), String(half));
  // Buyable: silent. Nothing missing: silent.
  ok('buyable stays silent', line(base) === null);
  ok('nothing missing stays silent',
    line({ ...base, missingTypes: 0, totalBuySilver: 0,
      canAffordBuyAll: false }) === null);
}

// The card actually renders the line under the aggregate button.
const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('card renders buy-all block line',
  card.includes('materialBuyAllBlockLineAr(view)'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31475 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
