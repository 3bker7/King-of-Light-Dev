// V3.1558 — world-market purchase/collect/pending-claim amounts are
// silver totals routinely past one gold, but their faces named the
// raw silver count («تم تحصيل 250 فضة»), hiding the gold part.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1558, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31558-market-money-silver-name-test.ts'"));

const base: any = createFreshGameState(1767225600000, 11);
const rich: any = { ...base, gold: 100, treasurySilver: 0, toasts: [] };

const bought: any = gameReducer(rich, {
  type: 'APPLY_MARKET_PURCHASE', resource: 'wheat', qty: 10,
  buyerPaysSilver: 250, sellerNameAr: 'مملكة مجاورة',
} as any);
const buyToast = bought.toasts.map((t: any) => t.message).join('\n');
ok('purchase named gold and silver',
  buyToast.includes(`مقابل ${formatSilverAr(250)}`), buyToast);
ok('purchase not raw silver count',
  !buyToast.includes('250 فضة'), buyToast);

const collected: any = gameReducer(rich, {
  type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 250,
  claimUpdatedAt: 1000,
} as any);
const collectToast = collected.toasts.map((t: any) => t.message).join('\n');
ok('collect named gold and silver',
  collectToast.includes(`تم تحصيل ${formatSilverAr(250)}`), collectToast);
ok('collect not raw silver count',
  !collectToast.includes('250 فضة'), collectToast);

// Pending-claim away line lives in App.tsx (network path); pin its face.
const app = readFileSync('src/App.tsx', 'utf8');
ok('pending claim named gold and silver',
  app.includes('لديك ${formatSilverAr(claimSilver)} مستحقات'));
ok('pending claim not raw silver count',
  !app.includes('لديك ${claimSilver} فضة'));

ok('every line under 12 words',
  [buyToast, collectToast]
    .flatMap((m) => m.split('\n'))
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  [buyToast, collectToast].join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31558 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
