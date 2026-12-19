// V3.1302 — loading tips read theme names only: a degraded
// (stopped) shop/clinic still earned «سوقك يعمل»/«عيادتك تعالج
// فعلًا», and a neutral cube counted as the player's. Tips now
// read working vs stopped, player-owned only.
import { readFileSync } from 'node:fs';
import {
  applicableLoadingTips, readKingdomSnapshot,
} from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1302, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31302-loading-tips-stopped-buildings-test.ts'"));

const snapOf = (cubes: unknown[]) => readKingdomSnapshot({
  getItem: (k: string) => k === 'noor-alshaab-save-v1'
    ? JSON.stringify({ cubes, population: 10, satisfaction: 60, gold: 500 })
    : null,
} as any);
const tipIds = (cubes: unknown[]) =>
  applicableLoadingTips(snapOf(cubes) as any).map((t) => t.id);

const stoppedShop = snapOf([{ owner: 'player', themeId: 'shop', degraded: true }]) as any;
ok('stopped shop is not a working shop', stoppedShop.hasShop === false, JSON.stringify(stoppedShop));
ok('stopped shop named stopped', stoppedShop.stoppedShop === true);
ok('no working-shop tip for stopped shop',
  !tipIds([{ owner: 'player', themeId: 'shop', degraded: true }]).includes('life-shop'));
ok('reopen tip instead of build tip for stopped shop',
  tipIds([{ owner: 'player', themeId: 'shop', degraded: true }]).includes('reopen-shop') &&
  !tipIds([{ owner: 'player', themeId: 'shop', degraded: true }]).includes('build-shop'));
ok('stopped clinic earns reopen tip, not treating tip',
  tipIds([{ owner: 'player', themeId: 'clinic', degraded: true }]).includes('reopen-clinic') &&
  !tipIds([{ owner: 'player', themeId: 'clinic', degraded: true }]).includes('life-clinic'));
ok('stopped farm earns reopen tip, not build tip',
  tipIds([{ owner: 'player', themeId: 'farm', degraded: true }]).includes('reopen-farm') &&
  !tipIds([{ owner: 'player', themeId: 'farm', degraded: true }]).includes('build-farm'));
ok('neutral shop is not the player shop',
  (snapOf([{ owner: 'neutral', themeId: 'shop' }]) as any).hasShop === false);
ok('working shop still counts',
  (snapOf([{ owner: 'player', themeId: 'shop' }]) as any).hasShop === true &&
  tipIds([{ owner: 'player', themeId: 'shop' }]).includes('life-shop'));
ok('working plus stopped shop: working wins',
  !tipIds([
    { owner: 'player', themeId: 'shop' },
    { owner: 'player', themeId: 'shop', degraded: true },
  ]).includes('reopen-shop'));

const src = readFileSync('src/components/bootMilestone.ts', 'utf8');
ok('reopen lines under 12 words',
  ['محلك واقف صيانة — افتحه وشوف المطلوب.',
   'عيادتك واقفة صيانة — افتحها وشوف المطلوب.',
   'مزرعتك واقفة صيانة — افتحها وشوف المطلوب.']
    .every((s) => src.includes(s) && s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31302 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
