// V3.1586 — the claim-funding explanation named the King's Coin
// price as a raw silver count. The coin price lives between 8 and
// 12 gold (800–1200 silver), so «عملات الملك باحتياطيها (1000 فضة)»
// hid the gold part, while the coin card already names gold/silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { claimPressFundingSpendView } from '../src/game/openGoals';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1586, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31586-claim-coin-price-silver-name-test.ts'"));

const line = (price: number) =>
  claimPressFundingSpendView(undefined, 10, 0, price, false, 0,
    1_700_000_000_000).linesAr.find((l) => l.includes('عملات الملك')) ?? '';

const anchor = line(1000);
ok('anchor price named gold', anchor.includes('(10 ذهب)'), anchor);
ok('anchor not raw silver count', !anchor.includes('1000 فضة'), anchor);

const mixed = line(1050);
ok('mixed price named gold and silver',
  mixed.includes('(10 ذهب و50 فضة)'), mixed);
ok('mixed not raw silver count', !mixed.includes('1050 فضة'), mixed);

const under = line(50);
ok('under-gold price stays silver',
  under.includes('(50 فضة)') && !under.includes('ذهب'), under);

for (const text of [anchor, mixed, under]) {
  ok('grammar gate passes', checkGrammar(text).pass, text);
  ok('line under 12 words',
    text.split(/\s+/).filter(Boolean).length < 12, text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31586 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
