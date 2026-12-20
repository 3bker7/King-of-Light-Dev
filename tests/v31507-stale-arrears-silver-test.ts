// V3.1507 — stale-line filter read wage arrears as whole gold
// only: a stored arrears line was dropped as "resolved" while
// 99 silver of arrears still stood (gold 0).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { filterStaleAdvisorLines } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1507, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31507-stale-arrears-silver-test.ts'"));

const line: any = {
  severity: 'high',
  textAr: 'متأخرات رواتب مجمعة 99 فضة — تتسوى مع الرواتب.',
  action: { type: 'open_bank' },
};

const silverOnly = filterStaleAdvisorLines([line], [], 0, [],
  { arrears: 0, arrearsSilver: 99 } as any);
ok('silver-only arrears keeps stored line', silverOnly.length === 1,
  String(silverOnly.length));

const mixed = filterStaleAdvisorLines([line], [], 0, [],
  { arrears: 2, arrearsSilver: 99 } as any);
ok('gold+silver arrears keeps stored line', mixed.length === 1);

const resolved = filterStaleAdvisorLines([line], [], 0, [],
  { arrears: 0, arrearsSilver: 0 } as any);
ok('fully settled arrears drops stored line', resolved.length === 0);

const unknown = filterStaleAdvisorLines([line], [], 0, []);
ok('unknown arrears keeps stored line', unknown.length === 1);

const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('overlay passes silver remainder',
  overlay.includes('arrearsSilver: state.salarySystem?.unpaidSilver'));
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('diagnosis view passes silver remainder',
  (advisor.match(/arrearsSilver: state\.salarySystem\?\.unpaidSilver/g) ?? []).length >= 2);

let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!s && Number.isFinite(s.gold));

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
