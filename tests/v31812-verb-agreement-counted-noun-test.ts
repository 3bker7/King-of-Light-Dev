// V3.1812 — counted-verb agreement kept the plural verb for
// 11-99 («11 قريبًا يسكنون», «11 قادمًا ينتظرون», «11 تعافوا»),
// while the counted noun beside it is accusative singular and
// takes the singular verb («يسكن/ينتظر/تعافى»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1812, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31812-verb-agreement-counted-noun-test.ts'"));

const mod: any = await import('../src/game/countNounAr');
const { waitingVerbAr, newcomersWaitingCountAr, recoveredVerbAr,
  relativesLivingAr } = mod;

// waiting: 1/2/3-10 unchanged, 11-99 singular, compounds by tail.
ok('waiting 1 singular', waitingVerbAr?.(1) === 'ينتظر', waitingVerbAr?.(1));
ok('waiting 2 dual', waitingVerbAr?.(2) === 'ينتظران', waitingVerbAr?.(2));
ok('waiting 3 plural', waitingVerbAr?.(3) === 'ينتظرون', waitingVerbAr?.(3));
ok('waiting 10 plural', waitingVerbAr?.(10) === 'ينتظرون', waitingVerbAr?.(10));
ok('waiting 11 singular', waitingVerbAr?.(11) === 'ينتظر', waitingVerbAr?.(11));
ok('waiting 99 singular', waitingVerbAr?.(99) === 'ينتظر', waitingVerbAr?.(99));
ok('waiting 103 plural', waitingVerbAr?.(103) === 'ينتظرون', waitingVerbAr?.(103));
ok('waiting 111 singular', waitingVerbAr?.(111) === 'ينتظر', waitingVerbAr?.(111));
ok('newcomers 11 line',
  newcomersWaitingCountAr?.(11) === '11 قادمًا ينتظر',
  newcomersWaitingCountAr?.(11));
ok('newcomers 3 line',
  newcomersWaitingCountAr?.(3) === '3 قادمين ينتظرون',
  newcomersWaitingCountAr?.(3));

// recovered: same classification.
ok('recovered 1 singular', recoveredVerbAr?.(1) === 'تعافى', recoveredVerbAr?.(1));
ok('recovered 2 dual', recoveredVerbAr?.(2) === 'تعافيا', recoveredVerbAr?.(2));
ok('recovered 3 plural', recoveredVerbAr?.(3) === 'تعافوا', recoveredVerbAr?.(3));
ok('recovered 11 singular', recoveredVerbAr?.(11) === 'تعافى', recoveredVerbAr?.(11));
ok('recovered 103 plural', recoveredVerbAr?.(103) === 'تعافوا', recoveredVerbAr?.(103));
ok('recovered 111 singular', recoveredVerbAr?.(111) === 'تعافى', recoveredVerbAr?.(111));

// relatives living elsewhere: noun and verb agree at 11+.
ok('relatives 1 line',
  relativesLivingAr?.(1) === '1 قريب يسكن بيتًا آخر', relativesLivingAr?.(1));
ok('relatives 2 line',
  relativesLivingAr?.(2) === '2 قريبان يسكنان بيتًا آخر', relativesLivingAr?.(2));
ok('relatives 3 line',
  relativesLivingAr?.(3) === '3 أقارب يسكنون بيتًا آخر', relativesLivingAr?.(3));
ok('relatives 11 line',
  relativesLivingAr?.(11) === '11 قريبًا يسكن بيتًا آخر', relativesLivingAr?.(11));
ok('relatives 103 line',
  relativesLivingAr?.(103) === '103 أقارب يسكنون بيتًا آخر', relativesLivingAr?.(103));
ok('relatives 111 line',
  relativesLivingAr?.(111) === '111 قريبًا يسكن بيتًا آخر', relativesLivingAr?.(111));

const src = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('no fixed plural waiting verb',
  !src.includes("n === 1 ? 'ينتظر' : n === 2 ? 'ينتظران' : 'ينتظرون'"));
ok('no fixed plural recovered verb',
  !src.includes("n === 1 ? 'تعافى' : n === 2 ? 'تعافيا' : 'تعافوا'"));
ok('no fixed plural living verb',
  !src.includes("n === 1 ? 'يسكن' : n === 2 ? 'يسكنان' : 'يسكنون'"));

for (const line of [
  newcomersWaitingCountAr?.(11) ?? '',
  `11 ${recoveredVerbAr?.(11) ?? ''}`,
  relativesLivingAr?.(11) ?? '',
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
