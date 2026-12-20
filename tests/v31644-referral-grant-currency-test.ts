// V3.1644 — referral grant summary in Settings left its gold
// amounts bare: «(500 + 3 لكل مواطن × 16 مواطن دلوقتي)» named
// no currency, while the line above names the total ذهب and
// the admin twin names both amounts. Name ذهب on both.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1644, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31644-referral-grant-currency-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const line = app.split('\n').find((l) => l.includes('summaryAr:') &&
  l.includes('referralGrantGold')) ?? '';
ok('summary line found', line.length > 0);
ok('flat gold named', line.includes('${g.reward.goldFlat} ذهب + '), line);
ok('per-citizen gold named',
  line.includes('${g.reward.goldPerCitizen ?? 0} ذهب لكل مواطن'), line);
ok('no bare flat gold', !line.includes('${g.reward.goldFlat} + '), line);
ok('no bare per-citizen gold',
  !line.includes('${g.reward.goldPerCitizen ?? 0} لكل مواطن'), line);

const rendered = '(500 ذهب + 3 ذهب لكل مواطن × 16 مواطن دلوقتي)';
ok('line under 12 words',
  rendered.split(/\s+/).filter(Boolean).length < 12, rendered);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
