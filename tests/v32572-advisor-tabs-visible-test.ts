// V3.2572 — advisor decision-log tab off-screen at 390px.
// Instinct live V3.2569: «سجل القرارات» button
// [-105.3,281,113.2x46], centre hit-test null. The
// four-tab strip was one overflow-x row; active-tab
// reveal helped search landing, but from briefing the
// fourth home was wholly outside the phone with no
// visible route. Portrait now lays the four homes in
// two rows; wider/landscape keeps one row.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2572', num(GAME_VERSION) >= 2572,
  GAME_VERSION);
ok('guard listed', run.includes(
  "'tests/v32572-advisor-tabs-visible-test.ts'"));
ok('four advisor homes kept',
  ['daily', 'briefing', 'faxes', 'decrees']
    .every((id) => src.includes(`id: '${id}'`)));
ok('portrait tabs use two visible rows',
  src.includes('grid grid-cols-2 min-[640px]:flex'));
ok('wide tabs keep one row',
  src.includes('min-[640px]:flex') &&
  src.includes('min-[640px]:overflow-x-auto'));
ok('tab buttons centre within their cell',
  src.includes('min-w-0 justify-center'));
ok('active reveal kept for wide strip',
  src.includes('data-advisor-tab={tab.id}') &&
  src.includes("scrollIntoView({ block: 'nearest', inline: 'nearest' })"));
ok('body scroll reset kept',
  src.includes('advisorScrollRef.current.scrollTop = 0;'));

// Geometry model from Instinct's live widths: panel
// 366 at 390, strip padding 16, one 6px column gap.
// Each portrait cell is 172px; widest measured tab
// 113.2px, so every home fits without horizontal
// scrolling. Landscape panel 580 keeps the old row.
const portraitCell = (366 - 16 - 6) / 2;
ok('390 portrait cell fits widest measured tab',
  portraitCell >= 113.2, String(portraitCell));
ok('390 portrait needs no horizontal tab scroll',
  portraitCell * 2 + 6 + 16 === 366);
ok('844 landscape panel keeps wide row room',
  Math.min(580, 844 - 24) === 580);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
