// V3.1461 — the smart loading tip catalog promises «never
// inapplicable», but its build-clinic tip fired for a level-1
// kingdom with no clinic, although the clinic unlocks at
// level 2 (THEMES.clinic.unlockLevel) — an impossible promise
// on the loading face, AUD-11 law (V3.1457-60): name the
// opening level instead. Level 2 keeps the build tip; the
// snapshot reads the effective level (kingdom or goal-XP,
// whichever is higher) from the save.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { THEMES } from '../src/game/constants';
import {
  readKingdomSnapshot, applicableLoadingTips,
} from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1461, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31461-loading-tip-locked-clinic-test.ts'"));

ok('clinic really unlocks at level 2', THEMES.clinic.unlockLevel === 2);

const storageOf = (save: unknown) => ({
  getItem: (k: string) => k === 'noor-alshaab-save-v1'
    ? JSON.stringify(save) : null,
});
const baseSave = {
  cubes: [], population: 10, satisfaction: 60, gold: 500,
  hungerFlag: false,
};

const lvl1 = readKingdomSnapshot(storageOf({ ...baseSave, level: 1 }));
ok('snapshot reads level 1', (lvl1 as any).level === 1, JSON.stringify(lvl1));
const tips1 = applicableLoadingTips(lvl1);
ok('level 1 gets no build-clinic promise',
  !tips1.some((t) => t.id === 'build-clinic'),
  tips1.map((t) => t.id).join(','));
const locked = tips1.find((t) => t.id === 'clinic-locked');
ok('level 1 clinic tip names opening level',
  !!locked && locked.text.includes('المستوى 2'), locked?.text ?? 'missing');
ok('locked tip under 12 words',
  !!locked && locked.text.split(/\s+/).length < 12, locked?.text ?? '');

const lvl2 = readKingdomSnapshot(storageOf({ ...baseSave, level: 2 }));
ok('level 2 keeps build-clinic tip',
  applicableLoadingTips(lvl2).some((t) => t.id === 'build-clinic'));
ok('level 2 gets no locked tip',
  !applicableLoadingTips(lvl2).some((t) => t.id === 'clinic-locked'));

// Effective level: goal-XP ahead of kingdom level opens it too.
const xp2 = readKingdomSnapshot(storageOf({
  ...baseSave, level: 1, personalGoal: { level: 2 },
}));
ok('xp level 2 counts as effective level', (xp2 as any).level === 2);
ok('xp level 2 keeps build-clinic tip',
  applicableLoadingTips(xp2).some((t) => t.id === 'build-clinic'));

// Forged/absent level never invents an opening.
const forged = readKingdomSnapshot(storageOf({ ...baseSave, level: 'x' }));
ok('forged level reads as 1', (forged as any).level === 1);
ok('forged level gets no build-clinic promise',
  !applicableLoadingTips(forged).some((t) => t.id === 'build-clinic'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31461 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
