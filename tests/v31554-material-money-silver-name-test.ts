// V3.1554 — material-card money routinely passes one gold:
// missing-material buy cost, buy-all shortfall, request escrow and
// open-request escrow are silver counts that can exceed 100, but
// the face named the raw silver count («شراء الناقص: 242 فضة»),
// hiding the gold part beside a treasury line that already names
// gold and silver.
import { readFileSync } from 'node:fs';
import {
  materialBuyAllBlockLineAr,
  materialRequirementsView,
} from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1554, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31554-material-money-silver-name-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const prices = { ...fresh.prices, wood: 60.5, stone: 60.5 };
const view = materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
  gold: 0.5, prices, cubes: fresh.cubes,
  materialRequests: [{
    id: 'r1', resource: 'wood', channel: 'market', quantity: 2,
    escrowSilver: 250.5, status: 'open',
  } as never],
});

ok('buy cost past a gold', view.totalBuySilver > 100,
  String(view.totalBuySilver));
ok('buy cost named gold and silver',
  view.linesAr.includes(
    `شراء الناقص: ${formatSilverAr(view.totalBuySilver)} من البورصة.`),
  view.linesAr.join(' | '));
ok('buy cost not raw silver count',
  !view.linesAr.some((l) => l.includes(`${view.totalBuySilver} فضة`)),
  view.linesAr.join(' | '));
ok('open escrow named gold and silver',
  view.linesAr.includes(
    `طلبات مفتوحة 1 طلب · ضمان ${formatSilverAr(250.5)}.`),
  view.linesAr.join(' | '));
ok('open escrow not raw silver count',
  !view.linesAr.some((l) => l.includes('250.5 فضة')),
  view.linesAr.join(' | '));

const block = materialBuyAllBlockLineAr(view);
ok('buy-all shortfall past a gold',
  view.totalBuySilver - view.treasurySilver > 100,
  String(view.totalBuySilver - view.treasurySilver));
ok('buy-all shortfall named gold and silver',
  block === `ناقصك ${formatSilverAr(view.totalBuySilver - view.treasurySilver)} عشان تشتري الناقص كله`,
  String(block));
ok('buy-all shortfall not raw silver count',
  !(block ?? '').includes(`${view.totalBuySilver - view.treasurySilver} فضة`),
  String(block));

const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('card entry money named gold and silver',
  card.includes('formatSilverAr(entry?.buySilver ?? 0)')
  && card.includes('formatSilverAr(entry?.requestSilver ?? 0)')
  && card.includes('formatSilverAr(r.escrowSilver)'));
ok('card entry money not raw silver count',
  !card.includes('${entry?.buySilver} فضة')
  && !card.includes('${entry?.requestSilver} فضة')
  && !card.includes('{r.escrowSilver} فضة'));
ok('every line under 12 words',
  view.linesAr.every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12),
  view.linesAr.filter((l) =>
    l.split(/\s+/).filter(Boolean).length >= 12).join(' | '));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31554 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
