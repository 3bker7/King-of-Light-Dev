// V3.1633 — daily-bond shared project grant without currency:
// «طلب مشاركة خزينة {grantAsk}» left the treasury share a bare
// number while buildingAlerts names the same grantAsk «ذهب».
// grantAsk is whole gold; name ذهب. Display only, no economy
// number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveDailyBond } from '../src/game/dailyBond';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1633, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31633-daily-bond-grant-currency-test.ts'"));

const bond = readFileSync('src/game/dailyBond.ts', 'utf8');
ok('grant ask names gold',
  bond.includes('طلب مشاركة خزينة ${req.grantAsk ?? 0} ذهب'));
ok('no currencyless grant ask',
  !bond.includes('طلب مشاركة خزينة ${req.grantAsk ?? 0}`'));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
s = {
  ...s,
  landRequests: [{
    citizenId: s.citizens[0]?.id ?? 1,
    businessThemeId: 'shop',
    planTotal: 320,
    totalCost: 300,
    grantAsk: 40,
  } as never],
};
const line = deriveDailyBond(s).sharedProjectAr[0] ?? '';
ok('live line names grant gold', line.includes('طلب مشاركة خزينة 40 ذهب'), line);
ok('live line names plan gold', line.includes('إجمالي 320 ذهب'), line);
for (const l of line.split('\n'))
  ok(`line under 12 words: ${l}`, l.split(/\s+/).filter(Boolean).length < 12, l);

for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
