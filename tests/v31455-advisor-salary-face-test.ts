// V3.1455 — the advisor card's salary line always read
// «مرتب المستشار 5 ذهب» even in the first month, where enabling
// is free (V3.1452), and in a month already paid, where
// re-enabling is free (V3.1451). A new king with under 5 gold
// read a charge that would never happen. The line now names
// the real price of pressing «شغّل المساعدة» right now.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');
const advisor: any = await import('../src/game/advisor');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1455, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31455-advisor-salary-face-test.ts'"));

const line = advisor.advisorHelpFaceLineAr;
ok('face line helper exists', typeof line === 'function');

if (typeof line === 'function') {
  const first = line({ totalMonths: 0, advisorHelp: undefined });
  ok('first month declares no salary',
    first.includes('أول شهر بلا مرتب') && !first.includes('5 ذهب'), first);
  const paid = line({ totalMonths: 3,
    advisorHelp: { enabled: false, paidMonth: 3 } });
  ok('paid month declares salary paid',
    paid.includes('مرتب الشهر مدفوع') && !paid.includes('5 ذهب'), paid);
  const unpaid = line({ totalMonths: 3, advisorHelp: undefined });
  ok('unpaid month declares the 5 gold salary',
    unpaid.includes('مرتب المستشار 5 ذهب'), unpaid);
  const stale = line({ totalMonths: 3,
    advisorHelp: { enabled: false, paidMonth: 2 } });
  ok('last month paid does not claim this month',
    stale.includes('مرتب المستشار 5 ذهب'), stale);
  const running = line({ totalMonths: 3,
    advisorHelp: { enabled: true, paidMonth: 3 } });
  ok('running help still declares the salary',
    running.includes('مرتب المستشار 5 ذهب'), running);
  for (const l of [first, paid, unpaid, stale, running]) {
    ok('line under 12 words', l.split(/\s+/).length < 12, l);
    ok('line keeps the promise', l.includes('ينبّه ويجهّز، لا يصرف'), l);
  }
}

const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('overlay shows the honest line',
  overlay.includes('advisorHelpFaceLineAr(state)') &&
  !overlay.includes('>مرتب المستشار 5 ذهب'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
