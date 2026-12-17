// V3.632: production pace read raw job records seated at a slot —
// a child/minor holder, or a record whose theme no longer matches
// the slot, bent the building's pace (living standard, illness,
// skill) though registered seats are adult and theme-matched
// (workerCounts law, V3.611). The Inspector crew-skill line read
// the same raw records.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { combinedPaceFactorForWorkers } from '../src/game/health';
import { skillFactorForWorkers } from '../src/game/skills';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.632', parseFloat(GAME_VERSION.slice(1)) >= 3.632, GAME_VERSION);

const s = createFreshGameState(3);
const TM = 36;
function worker(opts: { age?: number; theme?: 'farm' | 'quarry' } = {}) {
  return {
    ...s.citizens[0],
    birthMonth: TM - (opts.age ?? 30),
    jobCubeId: 0, jobSlot: 0 as const,
    jobThemeId: opts.theme ?? ('farm' as const), employerId: null,
    needHistory7: [0],
    skills: { farm: 25 },
    illness: null,
  };
}
const pace = (w: ReturnType<typeof worker>) =>
  combinedPaceFactorForWorkers([w as never], TM, 'farm');

ok('child record bends no pace', pace(worker({ age: 10 })) === 1, `pace=${pace(worker({ age: 10 }))}`);
ok('teen record bends no pace', pace(worker({ age: 16 })) === 1, `pace=${pace(worker({ age: 16 }))}`);
ok('wrong-theme record bends no pace', pace(worker({ theme: 'quarry' })) === 1, `pace=${pace(worker({ theme: 'quarry' }))}`);
ok('adult farm worker still bends pace', pace(worker()) !== 1, `pace=${pace(worker())}`);
ok('wrong-theme skill counts nothing',
  skillFactorForWorkers([worker({ theme: 'quarry' }) as never], 'farm') === 1);
ok('adult farm skill still counts',
  skillFactorForWorkers([worker() as never], 'farm') > 1);

console.log(fails ? `${fails} FAIL` : 'v3632 ok');
process.exit(fails ? 1 : 0);
