// V3.2766 — goal diamond reward plain face (dev only).
// Goals sim 2026-12-28: «+2 ماستان مسجلتان» on the goals
// face — redundant numeral before the dual and technical
// «مسجلة». Reward face now plain diamonds: «+ماستان»,
// «+ماسة», «+3 ماسات». Admin/registered-credit wording
// elsewhere unchanged. Public V0.08 untouched; Ahmed
// device proof owed.
import { readFileSync } from 'node:fs';
import { diamondsRewardAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2766',
  Number(GAME_VERSION.replace('V3.', '')) >= 2766, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32766-goal-diamond-plain-test.ts'"));
ok('dual without numeral', diamondsRewardAr(2) === 'ماستان', diamondsRewardAr(2));
ok('one plain', diamondsRewardAr(1) === 'ماسة', diamondsRewardAr(1));
ok('few counted', diamondsRewardAr(3) === '3 ماسات', diamondsRewardAr(3));
ok('many counted', diamondsRewardAr(20) === '20 ماسةً', diamondsRewardAr(20));

const goals = readFileSync('src/game/openGoals.ts', 'utf8');
ok('reward formatter plain',
  goals.includes('diamonds: (n) => `+${diamondsRewardAr(n)}`'));
ok('no registered wording on goals face',
  !goals.includes('registeredDiamondsCountAr'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
