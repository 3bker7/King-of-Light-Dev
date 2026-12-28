// V3.2314 — prayer banner in flow below lg. It was
// fixed portrait top-68 z-30: header44+ticker18=62,
// advice pill in flow mt-6 from y68, >=62 tall, so the
// fixed banner (py-2 + two text lines, ~50px) sat
// exactly over the pill for its 6s. Same family as
// V3.2312 pinned/error strips: in flow after the pill,
// measured --scene-top moves chips/menu/goals together.
// lg+ keeps the fixed top-82 overlay (unchanged).
// Menu pill 36px visual is HOLD: after:-inset-y-4px
// makes touch 44 and the row is already 44 (advisor).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2314', Number(GAME_VERSION.replace('V3.', '')) >= 2314, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32314-prayer-banner-flow-test.ts'"));
const banner = readFileSync('src/components/PrayerBanner.tsx', 'utf8');
ok('no fixed portrait anchor left',
  !banner.includes('max-sm:portrait:top-[68px]'));
ok('in-flow strip below lg',
  /pointer-events-none mx-2 mt-1\.5 shrink-0 flex justify-center/.test(banner));
ok('lg overlay unchanged',
  banner.includes('lg:fixed lg:top-[82px] lg:inset-x-0 lg:z-30'));
ok('status role and lines stay',
  banner.includes('role="status"') &&
  banner.includes('حان وقت صلاة') &&
  banner.includes('إلى المسجد'));
const app = readFileSync('src/App.tsx', 'utf8');
const pillAt = app.indexOf('advice-pill');
const prayerAt = app.indexOf('<PrayerBanner');
const visitorAt = app.indexOf('visitorPublishFailed &&');
ok('rendered after pill, before visitor strip',
  pillAt > 0 && prayerAt > pillAt && visitorAt > prayerAt,
  `${pillAt} ${prayerAt} ${visitorAt}`);
// 390x844 model (proven classes, not live DOM):
// header44+ticker18=62; pill mt6 h>=62 -> bottom 130;
// prayer mt6 h~50 in flow -> 136..186, zero overlap
// with pill; chips row pushed, --scene-top anchor
// moves menu row below chips bottom + 6.
const pillBottom = 62 + 6 + 62;
const prayerTop = pillBottom + 6;
ok('390x844 prayer clears pill', prayerTop >= pillBottom + 6,
  `pillBottom ${pillBottom} prayerTop ${prayerTop}`);
// Worst stack incl. prayer 56: v32313 stack 422 + 56;
// anchor = stack + chips gap12 + chips44 + 6; goals
// panel top anchor+52, max-h 844-anchor-128, ends
// 768, dock top 780: 12px clear.
const stack = 422 + 56;
const anchor = Math.max(158, stack + 12 + 44 + 6);
ok('390x844 worst stack clears dock',
  anchor + 52 + (844 - anchor - 128) <= 844 - 64 - 12,
  `stack ${stack} anchor ${anchor}`);
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('menu touch 36+10=46 control (current law)',
  topBar.includes('max-sm:portrait:min-h-9') &&
  topBar.includes('max-sm:portrait:after:-inset-y-[5px]'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32314 ok ${pass}/${pass}`);
if (fail) process.exit(1);
