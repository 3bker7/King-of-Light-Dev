// V3.1281 — v31008 housing-fax pin was pre-shortening wording.
// Current advisor face is honest and shorter: queue + oldest wait
// + «بلا معاد مضمون» beside it, recommendation to build houses.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { adviseFax } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1281, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31281-housing-fax-face-pin-test.ts'"));
const old = readFileSync(
  'tests/v31008-registry-housing-skill-thirst-shield-face-promise-test.ts', 'utf8');
ok('v31008 pin updated to current wording',
  old.includes("advice.dataAr.includes('بلا معاد مضمون')"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const fresh: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
const applicant: any = {
  ...fresh.citizens[0], id: 9001, familyId: 99001, spouseId: null,
  parentIds: [], jobCubeId: null, jobThemeId: null, housingRequestMonth: 0,
};
const advice = adviseFax(
  { id: 'fx-h', month: 1, office: 'housing', textAr: 'طابور إسكان', status: 'unread' } as any,
  { ...fresh, citizens: [...fresh.citizens, applicant] });
ok('housing fax declares no guaranteed date beside queue',
  !advice.resolved && advice.dataAr.includes('طابور إسكان')
  && advice.dataAr.includes('بلا معاد مضمون'),
  `${advice.dataAr} | ${advice.recommendationAr}`);
ok('housing fax recommends building houses',
  advice.recommendationAr.includes('بيوت'), advice.recommendationAr);
const words = (s: string) => s.split(/[·،|]/)
  .every((seg) => seg.trim().split(/\s+/).filter(Boolean).length < 12);
ok('housing fax segments under 12 words',
  words(advice.dataAr) && words(advice.recommendationAr));

let sim: any = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);

console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
