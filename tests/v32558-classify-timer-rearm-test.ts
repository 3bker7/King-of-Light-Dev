// V3.2558 — classify timers rearm on user object:
// classification effect and classifyStuck escape timer
// depended on the user OBJECT; a same-uid auth callback
// builds a fresh object, cancelling classification and
// restarting the stuck cap. Identity is uid (+kind for
// the stuck timer) only; account switch still rearms.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const src = read('src/components/EntryExperience.tsx');
const gate: any = await import(
  '../src/components/entryCloudGate');

ok('version V3.2558', Number(GAME_VERSION.replace('V3.', '')) >= 2558, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32558-classify-timer-rearm-test.ts'"));
ok('classify key helper exists',
  typeof gate.classifyTimerKey === 'function');
if (typeof gate.classifyTimerKey === 'function') {
  const k = gate.classifyTimerKey;
  ok('same uid unknown same key',
    k('a', 'unknown') === k('a', 'unknown') && k('a', 'unknown'));
  ok('account switch new key',
    k('a', 'unknown') !== k('b', 'unknown'));
  ok('classified no stuck timer',
    k('a', 'new') === null && k('a', 'returning') === null);
  ok('guest no stuck timer', k(null, 'unknown') === null);
}
ok('stuck effect keyed by identity',
  src.includes('classifyTimerKey(user?.uid ?? null, accountKind)') &&
  src.includes('}, [classifyKey]);'));
ok('classify effect keyed by uid only',
  src.includes('  }, [user?.uid]);'));
ok('stuck effect not keyed by user object',
  !src.includes('  }, [user, accountKind]);'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
