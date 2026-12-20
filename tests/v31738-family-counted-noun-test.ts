// V3.1738 — family counted forms printed fixed: business signal
// «3 أسرة احتاجت», pantry «عند 3 أسرة», defection «رحيل مسجل
// 3 أسرة», while 3-10 takes plural, 2 the dual (genitive after
// عند), 11-99 accusative singular. Now via counted helpers.
// Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1738, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31738-family-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const needing = helpers.familiesNeedingCountAr as ((n: number) => string) | undefined;
const at = helpers.familiesAtCountAr as ((n: number) => string) | undefined;
const families = helpers.familiesCountAr as ((n: number) => string) | undefined;

ok('families needing forms', !!needing
  && needing(1) === '1 أسرة احتاجت' && needing(2) === '2 أسرتان احتاجتا'
  && needing(3) === '3 أسر احتاجت' && needing(11) === '11 أسرة احتاجت',
  needing ? [1, 2, 3, 11].map(needing).join(' / ') : 'helper missing');
ok('families at forms', !!at
  && at(1) === '1 أسرة' && at(2) === '2 أسرتين'
  && at(3) === '3 أسر' && at(11) === '11 أسرة',
  at ? [1, 2, 3, 11].map(at).join(' / ') : 'helper missing');
ok('families forms', !!families
  && families(2) === '2 أسرتان' && families(3) === '3 أسر'
  && families(11) === '11 أسرة',
  families ? [2, 3, 11].map(families).join(' / ') : 'helper missing');
for (const line of [
  needing ? `${needing(3)} خبزًا ولم تجده` : '',
  at ? `عند ${at(3)}` : '',
  families ? `ورحيل مسجل ${families(3)} في آخر سجل` : '',
]) ok(`line under 12 words: ${line}`, !!line && words(line) < 12, line);

const biz = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('business signal counted', biz.includes('familiesNeedingCountAr(unmet)')
  && !biz.includes('${unmet} أسرة'));
const needs = readFileSync('src/game/needs.ts', 'utf8');
ok('pantry counted', needs.includes('عند ${familiesAtCountAr(pantryHouseholds)}')
  && !needs.includes('عند ${pantryHouseholds} أسرة'));
const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('defection departures counted',
  hud.includes('ورحيل مسجل ${familiesCountAr(recordedDepartures)}')
  && !hud.includes('${recordedDepartures} أسرة'));

let state = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
