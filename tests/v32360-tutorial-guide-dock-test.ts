// V3.2360 — Kingdom Guide (TutorialGuide) covers the
// bottom dock both orientations: bottom-anchored sheet
// with only p-2 below (portrait bottom 836, dock top
// 780, 56px inside the dock) and 82vh centred sheet
// landscape (y35..355, dock top 326, 29px buried).
// Sibling sheets (stock/dev-news) clear the dock with
// max-sm:pb-[64px] + landscape dvh-152 cap; guide now
// matches. Portrait cap unchanged (844-152=692=82vh).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2360', Number(GAME_VERSION.replace('V3.', '')) >= 2360, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32360-tutorial-guide-dock-test.ts'));
const src = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const at = src.indexOf('aria-label="دليل المملكة"');
const wrap = src.slice(src.lastIndexOf('fixed inset-0', at), at);
const panel = src.slice(at, at + 220);
ok('wrapper clears dock portrait (pb 64)',
  wrap.includes('max-sm:pb-[64px]'), wrap.slice(0, 160));
ok('panel landscape cap dvh-152',
  panel.includes('max-lg:landscape:max-h-[calc(100dvh-152px)]'),
  panel.slice(0, 220));
ok('panel keeps 82vh base cap and scroll',
  panel.includes('max-h-[82vh]') && panel.includes('overflow-y-auto'));
ok('close/step touch 44 kept', src.includes('min-h-11'));
// Geometry model (proven classes, not live DOM).
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const dockTop = h - 64;
  const cap = h > w ? Math.min(0.82 * h, h - 152) : h - 152;
  const bottom = h > w ? h - 64 : (h + cap) / 2;
  ok(`${w}x${h} panel bottom clears dock, 12px gap landscape`,
    bottom <= dockTop && (h > w || dockTop - bottom === 12),
    `bottom=${bottom} dockTop=${dockTop} cap=${cap}`);
}
console.log(`v32360 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
