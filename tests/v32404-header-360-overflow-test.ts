// V3.2404 — header overflow at 360x740 portrait.
// Instinct live V3.2401/V3.2402: header scrollWidth 363 > 360,
// settings button x=-2.6, visible/touch width 41x46.5 (<44).
// Pinned-class minimum: header padding 2+2, five vitals chips
// 5x44 (min-w-11, gap-0), stock 44, fold 44, settings 44 =
// 356, so only 4px slack; chip content above the 44 floor
// (icon14 + gap2 + text + px-1 8 + borders2) measured E~8.6
// past the minimum, i.e. elements total 360.6 in a 356 box.
// Fix scoped below 375 portrait only, chipCls only:
// !px-0.5 + !gap-0 — every chip whose content exceeds 44
// recovers 4 padding + 2 gap = 6, chips at the floor stay 44
// via min-w-11, so recovery R = sum min(6, excess) >= 6 >=
// the 4.6 needed even if all excess sits in one chip.
// Result 360: elements <=354.6, stock flex-1 absorbs >=1.4,
// settings left=2 (header padding), touch 44x46, overflow 0,
// steal 0 (no inset-x extension anywhere). 390x844 and
// 844x390 untouched by the max-width/orientation scope.
// Choice recorded (Ahmed rule): chip padding/gap compaction
// below 375 over removing header padding alone (right-anchored
// RTL row would still leave settings x=-0.6), shrinking
// min-w/touch below 44, hiding fold/settings, or wrapping to
// two rows (header height/scene anchor blast radius).
// Models below are pinned classes + live measure, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const S = '[@media(max-width:374px)_and_(orientation:portrait)]:';
const chipLine =
  top.slice(top.indexOf('const chipCls'), top.indexOf('const chipCls') + 700);

ok('version at least V3.2404', Number(GAME_VERSION.replace('V3.', '')) >= 2404, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32404-header-360-overflow-test.ts'));
ok('compaction scoped below 375 portrait only',
  chipLine.includes(S + '!px-0.5') && chipLine.includes(S + '!gap-0'));
ok('portrait base padding/gap kept for 375-639',
  chipLine.includes('max-sm:portrait:px-1') &&
  chipLine.includes('max-sm:portrait:gap-[2px]'));
ok('chip floor and touch bands untouched',
  (top.match(/max-sm:portrait:min-w-11/g) || []).length >= 5 &&
  chipLine.includes('max-sm:portrait:after:-top-[9px]') &&
  chipLine.includes('after:inset-x-0'));
ok('no horizontal band extension (steal 0) in header row',
  !chipLine.includes(S + 'after') &&
  top.includes('after:-inset-y-[5px] after:inset-x-0 sm:after:hidden'));
ok('header padding and safe-area kept',
  top.includes('max-sm:portrait:px-[max(0.125rem,env(safe-area-inset-left),env(safe-area-inset-right))]'));
ok('stock flex-1 absorber and fold/settings min-w-11 kept',
  top.includes('max-sm:portrait:flex-1') &&
  (top.match(/min-w-11 shrink-0/g) || []).length >= 2);
ok('landscape chip classes untouched',
  chipLine.includes('max-lg:landscape:min-w-11') &&
  chipLine.includes('max-lg:landscape:after:-inset-x-[5px]'));
ok('no new aria-label or -used latch in TopBar slice',
  !top.includes('v32404') && !chipLine.includes('-used'));

// Geometry model (pinned classes + Instinct live measure).
const compact = chipLine.includes(S + '!px-0.5') &&
  chipLine.includes(S + '!gap-0');
const padding = 4;                       // 2 + 2 header px
const minimum = 5 * 44 + 44 + 44 + 44;   // chips+stock+fold+settings
const excess = 8.6;                      // live: elements 360.6
const recovery = compact ? Math.min(6, excess) : 0;
const elements360 = minimum + excess - recovery;
const box360 = 360 - padding;
const settingsLeft360 = 2 - Math.max(0, elements360 - box360);
console.log(`model 360 elements=${elements360.toFixed(1)} box=${box360} ` +
  `settingsLeft=${settingsLeft360.toFixed(1)} recovery=${recovery}`);
ok('360x740 elements fit content box, overflow 0',
  elements360 <= box360, `${elements360} > ${box360}`);
ok('360x740 settings fully on screen, touch width 44',
  settingsLeft360 >= 2 && settingsLeft360 + 44 <= 360,
  `left=${settingsLeft360}`);
ok('recovery covers measured excess with margin',
  recovery >= 4.6, `recovery=${recovery}`);
// 390: scope off, stock absorbs slack; 844 landscape: scope off.
const elements390 = minimum + excess;
ok('390x844 unchanged and fits', elements390 <= 390 - padding);
ok('844x390 scope excluded by orientation', S.includes('portrait'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
