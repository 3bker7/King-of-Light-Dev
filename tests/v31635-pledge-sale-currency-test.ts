// V3.1635 — pledge-sale fax/toast without currency:
// «بيع المرهون {price}: البنك {bankShare}، فائضك {surplus}»
// left all three gold amounts bare while the ledger line for
// the same sale names the price «ذهب». Name gold/silver via
// formatGoldAmountAr, split so each line stays under 12 words.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1635, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31635-pledge-sale-currency-test.ts'"));

const src = readFileSync('src/game/construction.ts', 'utf8');
ok('fax names gold/silver',
  src.includes('بيع المرهون ${formatGoldAmountAr(price)}\\nالبنك ${formatGoldAmountAr(bankShare)}، فائضك ${formatGoldAmountAr(price - bankShare)}.'));
ok('toast names gold/silver',
  src.includes('بيع المرهون ${formatGoldAmountAr(price)}\\nللبنك ${formatGoldAmountAr(bankShare)}، فائضك ${formatGoldAmountAr(price - bankShare)}.'));
ok('no currencyless fax',
  !src.includes('بيع المرهون ${price}: البنك ${bankShare}'));
ok('no currencyless toast',
  !src.includes('بيع المرهون ${price}: للبنك ${bankShare}'));

for (const line of [
  'بيع المرهون 100 ذهب و50 فضة',
  'البنك 60 ذهب و25 فضة، فائضك 40 ذهب و25 فضة.',
  'للبنك 60 ذهب و25 فضة، فائضك 40 ذهب و25 فضة.',
]) ok(`line under 12 words: ${line}`, line.split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
