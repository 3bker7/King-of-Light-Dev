// V3.2559 — classify identity reset: A->B kept A's
// accountKind visible during B classification, A's
// classifyStuck=true transferred to B instantly, and
// justSignedInRef was not uid-bound so B arriving from
// outside could classify by A's through-screen logic.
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

ok('version V3.2559', Number(GAME_VERSION.replace('V3.', '')) >= 2559, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32559-classify-identity-reset-test.ts'"));
ok('just-signed-in bound to uid',
  src.includes('justSignedInUidRef') &&
  !src.includes('justSignedInRef'));
ok('redirect records its uid',
  src.includes('justSignedInUidRef.current = u.uid'));
ok('classify resets kind before async',
  src.includes("setAccountKind('unknown');\n    let cancelled"));
ok('stuck resets on identity key',
  /if \(!classifyKey\) \{\s+setClassifyStuck\(false\);/.test(src) &&
  src.includes('setClassifyStuck(false);\n    const t ='));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
