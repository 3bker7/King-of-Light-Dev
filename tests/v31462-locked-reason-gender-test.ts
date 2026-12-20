// V3.1462 — the locked-building reason always used the masculine
// «يفتح», so a level-1 king pressing a clinic/school remedy read
// «عيادة يفتح في المستوى 2» — wrong Arabic on the player's face,
// while every other surface already says «العيادة تفتح»
// (V3.1457-61). The verb now agrees with the building name, and
// the locked remedy suffix in RemedyText is gender-neutral.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adviceAvailability } from '../src/game/adviceAvailability';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1462, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31462-locked-reason-gender-test.ts'"));

const reason = (themeId: string) =>
  adviceAvailability({ type: 'arm_theme', themeId } as never, 1).lockedReasonAr ?? '';

for (const fem of ['clinic', 'school', 'tannery', 'forest']) {
  const r = reason(fem);
  ok(`${fem} locked reason uses feminine verb`,
    r.includes('تفتح في المستوى 2') && !r.includes(' يفتح'),
    r);
}
for (const masc of ['mosque', 'theater', 'clothing_shop']) {
  const r = reason(masc);
  ok(`${masc} locked reason keeps masculine verb`,
    r.includes('يفتح في المستوى 2'),
    r);
}
ok('locked reason under 12 words',
  reason('clinic').split(/\s+/).length < 12, reason('clinic'));
ok('level 2 clinic available',
  adviceAvailability({ type: 'arm_theme', themeId: 'clinic' } as never, 2).available);

const remedyText = readFileSync('src/components/RemedyText.tsx', 'utf8');
ok('locked remedy suffix gender-neutral',
  remedyText.includes('(الفتح في المستوى') &&
  !remedyText.includes('(يفتح في المستوى'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31462 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
