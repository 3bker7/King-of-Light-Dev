// V3.1463 — the smart loading tip catalog promises «never
// inapplicable», but its bourse tips fired for a level-1
// kingdom although the bourse opens at level 2
// (adviceAvailability open_bourse) — «راقب البورصة واشترِ وقت
// الرخص» promised a locked place on the loading face, AUD-11
// law (V3.1457-62): name the opening level instead. Level 2
// keeps the bourse tips.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adviceAvailability } from '../src/game/adviceAvailability';
import {
  readKingdomSnapshot, applicableLoadingTips,
} from '../src/components/bootMilestone';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1463, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31463-loading-tip-locked-bourse-test.ts'"));

ok('bourse really locked at level 1',
  !adviceAvailability({ type: 'open_bourse' } as never, 1).available);
ok('bourse open at level 2',
  adviceAvailability({ type: 'open_bourse' } as never, 2).available);

const storageOf = (save: unknown) => ({
  getItem: (k: string) => k === 'noor-alshaab-save-v1'
    ? JSON.stringify(save) : null,
});
const poorSave = {
  cubes: [], population: 10, satisfaction: 60, gold: 50,
  hungerFlag: false,
};

const lvl1 = readKingdomSnapshot(storageOf({ ...poorSave, level: 1 }));
const tips1 = applicableLoadingTips(lvl1);
ok('level 1 gets no watch-the-bourse promise',
  !tips1.some((t) => t.id === 'economy-poor'),
  tips1.map((t) => t.id).join(','));
ok('level 1 gets no bourse-prices promise',
  !tips1.some((t) => t.id === 'economy-bourse'),
  tips1.map((t) => t.id).join(','));
const locked = tips1.find((t) => t.id === 'bourse-locked');
ok('level 1 poor tip names bourse opening level',
  !!locked && locked.text.includes('البورصة تفتح في المستوى 2'),
  locked?.text ?? 'missing');
ok('locked tip under 12 words',
  !!locked && locked.text.split(/\s+/).length < 12, locked?.text ?? '');

const fresh = readKingdomSnapshot(storageOf(null));
ok('new kingdom gets no bourse-prices promise',
  !applicableLoadingTips(fresh).some((t) => t.id === 'economy-bourse'));

const lvl2 = readKingdomSnapshot(storageOf({ ...poorSave, level: 2 }));
const tips2 = applicableLoadingTips(lvl2);
ok('level 2 keeps watch-the-bourse tip',
  tips2.some((t) => t.id === 'economy-poor'));
ok('level 2 keeps bourse-prices tip',
  tips2.some((t) => t.id === 'economy-bourse'));
ok('level 2 gets no locked tip',
  !tips2.some((t) => t.id === 'bourse-locked'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31463 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
