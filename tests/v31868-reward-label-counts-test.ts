// V3.1868 — rewardLabelAr printed bare counts: referral diamonds
// («2 ماس») while the diamonds kind names them (V3.1761), resource
// amounts («2 قمح») while sibling faces name units (V3.1802), and
// skin/PRO durations («لمدة 2 يوم»). Display only.
import { readFileSync } from 'node:fs';
import { rewardLabelAr } from '../src/game/adminConsole';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1868, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31868-reward-label-counts-test.ts'"));

const referral = (diamonds: number) =>
  rewardLabelAr({ kind: 'referral', diamonds, goldPerCitizen: 3 });
ok('referral one diamond named', referral(1).startsWith('1 ماسة +'), referral(1));
ok('referral two diamonds dual', referral(2).startsWith('2 ماستان +'), referral(2));
ok('referral three diamonds few', referral(3).startsWith('3 ماسات +'), referral(3));
ok('referral eleven diamonds many', referral(11).startsWith('11 ماسةً +'), referral(11));

const resources = (n: number) =>
  rewardLabelAr({ kind: 'resources', resources: { wheat: n } as never });
ok('resource one unit named', resources(1) === '1 وحدة قمح', resources(1));
ok('resource two units dual', resources(2) === '2 وحدتان قمح', resources(2));
ok('resource three units few', resources(3) === '3 وحدات قمح', resources(3));
ok('resource eleven units many', resources(11) === '11 وحدة قمح', resources(11));

const skin = (skinDays: number) => rewardLabelAr({ kind: 'skin', skinDays });
ok('skin one day named', skin(1) === 'مظهر لمدة 1 يوم', skin(1));
ok('skin two days oblique dual', skin(2) === 'مظهر لمدة يومين', skin(2));
ok('skin three days few', skin(3) === 'مظهر لمدة 3 أيام', skin(3));
ok('skin eleven days many', skin(11) === 'مظهر لمدة 11 يوم', skin(11));

const pro = (proDays: number) => rewardLabelAr({ kind: 'pro', proDays });
ok('pro two days oblique dual', pro(2) === 'PRO لمدة يومين', pro(2));
ok('pro three days few', pro(3) === 'PRO لمدة 3 أيام', pro(3));
ok('pro eleven days many', pro(11) === 'PRO لمدة 11 يوم', pro(11));
ok('labels under 12 words',
  [referral(2), resources(2), skin(2), pro(2)].every((s) => words(s) < 12));

const src = readFileSync('src/game/adminConsole.ts', 'utf8');
ok('no bare referral diamonds', !src.includes('${reward.diamonds ?? 0} ماس'));
ok('no bare resource amount', !src.includes('`${v} ${RESOURCE_LABEL_AR[k] ?? k}`'));
ok('no bare skin days', !src.includes('${reward.skinDays} يوم'));
ok('no bare pro days', !src.includes('${reward.proDays} يوم'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
