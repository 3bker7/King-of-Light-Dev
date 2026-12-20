// V3.1496 — King's Coin amounts themselves are exact coin parts
// (125 cents = one coin and 25 parts; parts are already named
// «أجزاء عملة ملكية» in openGoals), but the coin card, advisor
// balance, build-dock toggle and both paid coin notes printed bare
// decimals («1.25 عملة», «رصيدك: 1.00», «دُفع 1.00»). Name whole
// coins and parts; no logic/number change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  createKingsCoinState, formatCoinsAr, kingsCoinLines,
} from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1496, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31496-kings-coin-parts-test.ts'"));

ok('125 cents names coin and parts',
  formatCoinsAr(125) === 'عملة واحدة و25 جزءًا', formatCoinsAr(125));
ok('25 cents under one coin still shows',
  formatCoinsAr(25) === '25 جزءًا من عملة الملك', formatCoinsAr(25));
ok('whole coins keep their count',
  formatCoinsAr(100) === 'عملة واحدة'
  && formatCoinsAr(200) === 'عملتان'
  && formatCoinsAr(500) === '5 عملات'
  && formatCoinsAr(1100) === '11 عملة'
  && formatCoinsAr(0) === '0 عملة',
  [100, 200, 500, 1100, 0].map(formatCoinsAr).join(' | '));

const coin = {
  ...createKingsCoinState(),
  unlocked: true,
  coinCents: 125,
  salaryOwedCents: 25,
  lifetimeIssuedCents: 325,
  lifetimeBurnedCents: 100,
};
const lines = kingsCoinLines(coin, 1_700_000_000_000);
const byLabel = (part: string) =>
  lines.find((l) => l.labelAr.includes(part))?.valueAr ?? '';
ok('card balance names coin and parts, not decimal',
  byLabel('رصيدك من عملة الملك') === 'عملة واحدة و25 جزءًا',
  byLabel('رصيدك من عملة الملك'));
ok('owed salary under one coin still shows',
  byLabel('راتب مستحق') === '25 جزءًا من عملة الملك',
  byLabel('راتب مستحق'));
ok('lifetime counters name parts, not decimal',
  byLabel('إجمالي ما صدر') === '3 عملات و25 جزءًا'
  && byLabel('إجمالي ما اتحرق') === 'عملة واحدة',
  `${byLabel('إجمالي ما صدر')} | ${byLabel('إجمالي ما اتحرق')}`);
ok('coin lines under 12 words',
  lines.every((l) => l.valueAr.split('\n').every((s) => words(s) < 12)),
  JSON.stringify(lines));

const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor balance names parts, not decimal',
  advisor.includes('formatCoinsAr(state.kingsCoin.coinCents)')
  && !advisor.includes('(state.kingsCoin.coinCents / 100).toFixed(2)'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('build-dock toggle names parts, not decimal',
  dock.includes('formatCoinsAr(kingsCoinCents)')
  && !dock.includes('(kingsCoinCents / 100).toFixed(2)'));
const gameState = readFileSync('src/game/gameState.ts', 'utf8');
ok('both paid coin notes name parts, not decimal',
  (gameState.match(/formatCoinsAr\(spend\.coinsUsedCents\)/g) ?? []).length === 2
  && !gameState.includes('(spend.coinsUsedCents / 100).toFixed(2)'));
const openGoals = readFileSync('src/game/openGoals.ts', 'utf8');
ok('goal reward label names parts, not decimal coin',
  openGoals.includes('formatCoinsAr(Math.round(n * 100))')
  && !openGoals.includes('`+${n} عملة ملكية`'));
ok('half-coin reward names its parts',
  formatCoinsAr(50) === '50 جزءًا من عملة الملك', formatCoinsAr(50));
ok('paid coin note under 12 words',
  words(`دُفع ${formatCoinsAr(125)} (11 ذهب و25 فضة من الاحتياطي)`) < 12,
  `دُفع ${formatCoinsAr(125)} (11 ذهب و25 فضة من الاحتياطي)`);

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
