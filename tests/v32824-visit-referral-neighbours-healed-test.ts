// V3.2824 — five stale neighbours healed to current law:
// exact version pins -> integer floors; visit movement notice
// suppressed when nobody displayed (V3.2820); referral pointer
// wording now «تفاصيل الدعوة موجودة في الإعدادات».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { visitKingdomPublishedSimulationView } from '../src/game/kingdomShape';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2824',
  Number(GAME_VERSION.replace('V3.', '')) >= 2824, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32824-visit-referral-neighbours-healed-test.ts'"));
const files = [
  'tests/v31020-golden-perf-diamond-plain-face-test.ts',
  'tests/v31021-claim-capacity-alert-visit-face-promise-test.ts',
  'tests/v31022-entry-guest-absence-ledger-advice-face-test.ts',
  'tests/v31030-fps-chip-referral-single-source-face-test.ts',
  'tests/v31032-claim-capacity-advisor-alert-visit-face-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const vv: any = visitKingdomPublishedSimulationView(null);
ok('unpublished visit declares no movement notice',
  !vv.linesAr.some((l: string) => l.includes('حركة السكان للعرض')));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
