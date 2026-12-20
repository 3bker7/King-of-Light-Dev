// V3.1652 — tax-policy mood amounts bare beside named twins:
// hudDetails names the same tax mood delta in «نقطة»
// («أثر سياسة الأجور على المزاج -5 نقطة»), while the decree
// projection («والمزاج -5»), the advisor «أثر المزاج» tile, and
// the observatory decision chain («أثر مزاج -5») left it bare;
// the decree actual («مزاج الشعب 63») and the chain reputation
// («سمعة 63») left the 0..100 scale unnamed while satisfaction
// faces name «من 100». Name the unit/scale everywhere.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { measureDecreeActuals } from '../src/game/decrees';
import { policyChain } from '../src/game/integrationAudit';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1652, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31652-tax-mood-points-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);

// Decree projection: take, grant, and cancel all name mood points.
const taxed = gameReducer(s, { type: 'SET_TAX_POLICY', mode: 'take', percent: 10 } as never);
const takeDecree = taxed.decrees[taxed.decrees.length - 1];
ok('take decree mood names points',
  /والمزاج -\d+ نقاط$/.test(takeDecree?.projectedAr ?? ''),
  takeDecree?.projectedAr);
const granted = gameReducer(s, { type: 'SET_TAX_POLICY', mode: 'grant', percent: 10 } as never);
const grantDecree = granted.decrees[granted.decrees.length - 1];
ok('grant decree mood names points',
  /والمزاج \+\d+ نقاط$/.test(grantDecree?.projectedAr ?? ''),
  grantDecree?.projectedAr);
const cancelled = gameReducer(taxed, { type: 'SET_TAX_POLICY', mode: 'none', percent: 0 } as never);
const cancelDecree = cancelled.decrees[cancelled.decrees.length - 1];
ok('cancel decree mood names points',
  (cancelDecree?.projectedAr ?? '').includes('أثر المزاج 0 نقطة'),
  cancelDecree?.projectedAr);
for (const d of [takeDecree, grantDecree, cancelDecree]) {
  if (d && d.projectedAr.split('\n').some((l) => words(l) >= 12)) {
    ok('decree projection under 12 words', false, d.projectedAr);
  }
}
ok('decree projections under 12 words', true);

// Decree actual: observed satisfaction names its 0..100 scale.
const measured = measureDecreeActuals(
  [{ ...takeDecree, month: 3, actualAr: null, actualValue: null } as never],
  3,
  { taxWithheld: 40, grantsPaid: 0 } as never,
  63,
);
ok('decree actual mood names scale',
  (measured[0]?.actualAr ?? '').includes('ومزاج الشعب 63 من 100'),
  measured[0]?.actualAr ?? '');

// Observatory decision chain: mood points + reputation scale.
const chain = policyChain({ ...s, taxPolicy: { mode: 'take', percent: 20 }, arrears: 100 } as never);
ok('chain mood names points',
  /أثر مزاج -\d+ نقاط/.test(chain.lineAr), chain.lineAr);
ok('chain reputation names scale',
  /سمعة \d+ من 100/.test(chain.lineAr), chain.lineAr);
for (const line of chain.lineAr.split('\n')) {
  if (words(line) >= 12) ok('chain line under 12 words', false, line);
}
ok('chain lines under 12 words', true);

// Advisor «أثر المزاج» tile value names points.
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor mood tile names points',
  overlay.includes('`+${pointsCountAr(Math.abs(taxMoodDelta))}`') &&
  overlay.includes('`-${pointsCountAr(Math.abs(taxMoodDelta))}`'));

let t = s;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
