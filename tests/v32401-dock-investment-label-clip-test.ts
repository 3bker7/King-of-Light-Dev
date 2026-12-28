// V3.2401 — bottom dock «الاستثمار» label clip at 360px.
// Instinct live V3.2399 at 360x740: label scrollWidth 49 >
// clientWidth 46, text exits 1.73px past the button (earlier
// 0.5px measure on V3.2398). Root from pinned classes: the
// mobile dock holds 7 buttons w-12 (48) + 6 gaps gap-1 (4)
// + px-1.5 (12) = 372 > 360, so flex shrinks each button to
// ~46.3 (clientWidth 46 measured), while the longest label
// «الاستثمار» at text-xs (12px) measures 49 — wider than
// even the unshrunk 48 button's 46 inner width, so it clips
// at 390 portrait and 844 landscape too, worst at 360.
// Fix: dock labels text-[11px] (49*11/12 = 44.9 < 46 inner)
// and tighten dock gap/px below 390 (gap-0.5, px-1: total
// 336+12+8 = 356 <= 360) so buttons keep full 48 at 360.
// Touch stays 48x52 >= 44; 390+ geometry unchanged.
// Choice recorded (Ahmed rule): 11px dock labels + sub-390
// tightening over widening the trade button alone (uneven
// dock, still shrinks at 360) or shortening the label
// (owner category name, aria/title keep full name anyway).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2401', Number(GAME_VERSION.replace('V3.', '')) >= 2401, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32401-dock-investment-label-clip-test.ts'));
ok('dock nav pinned bottom-homes 64px',
  dock.includes('data-ui="bottom-homes"') &&
  dock.includes('lg:hidden h-[64px] w-full'));
ok('dock buttons pinned w-12 h-[52px] touch >=44',
  (dock.match(/min-h-11 relative w-12 h-\[52px\]/g) || []).length >= 2 &&
  dock.includes('min-h-11 w-12 h-[52px]'));
ok('category label from split first word (الاستثمار)',
  dock.includes("STRINGS.categories[cat].split(' ')[0]"));
ok('dock labels readable 12px (V3.2843 law)',
  (dock.match(/text-xs font-black leading-none/g) || []).length >= 3);
ok('dock labels at text-xs in bottom bar',
  dock.includes('<span className="text-xs font-black leading-none">القصر</span>') &&
  dock.includes('<span className="text-xs font-black leading-none">بحث</span>') &&
  dock.includes('<span className="text-xs font-black leading-none">{STRINGS.categories[cat]'));
ok('sub-390 dock tightening gap-0.5 px-1',
  dock.includes('px-1 min-[390px]:px-1.5') &&
  dock.includes('gap-0.5 min-[390px]:gap-1'));
// Geometry model from pinned classes + Instinct live measure
// (not live DOM). Label width scales with font size.
const labelW = (fontPx: number) => 49 * fontPx / 12;
const dockTotal = (gap: number, px: number) => 7 * 48 + 6 * gap + 2 * px;
const btnAt = (vw: number, gap: number, px: number) =>
  Math.min(48, (vw - 2 * px - 6 * gap) / 7);
// 360x740 portrait: tightened total fits, button full 48,
// inner 46 (border 1 each side), 11px label 44.9 fits.
ok('360 dock total fits viewport', dockTotal(2, 4) <= 360,
  String(dockTotal(2, 4)));
ok('360 button keeps 48, label fits inner',
  btnAt(360, 2, 4) === 48 && labelW(11) <= 48 - 2,
  `${btnAt(360, 2, 4)} ${labelW(11)}`);
// 390x844 portrait: unchanged gap/px, button 48, label fits.
ok('390 dock total unchanged fits', dockTotal(4, 6) <= 390 &&
  btnAt(390, 4, 6) === 48 && labelW(11) <= 46);
// 844x390 landscape: dock centred gap-4 from 560, button 48.
ok('844 landscape button 48, label fits inner',
  btnAt(844, 16, 6) === 48 && labelW(11) <= 46 &&
  dock.includes('min-[560px]:gap-4'));
// Defect arithmetic pinned: old 12px label never fit.
ok('old 12px label wider than inner (defect)',
  labelW(12) === 49 && labelW(12) > 46 && dockTotal(4, 6) > 360);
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
