// V3.2405 — diamond-box intro card portrait clip.
// IntroCardBlock card is absolute end-0 (RTL: left edge =
// help-button left edge) w-[min(320px,80vw)]. In the designs
// store the help button is NOT at the panel's left edge: the
// close X (44) + gap-1.5 (6) sit left of it, so the anchor
// left = 12 wrapper p-3 + 2 panel border + 8 hero m-2 +
// 2 hero border + 16 hero px-4 + 44 X + 6 gap = 90.
// Card [90,378] at 360 and [90,402] at 390, panel
// overflow-hidden clips at vw-14 (346 / 376): 32px / 26px
// cut from the Arabic line starts (right side), فهمت too.
// Guard v32326 proved width 312 <= panel 366 but never added
// the 90px anchor offset — that is how the clip shipped.
// Fix scoped to the diamond box only: optional cardEndClass
// prop (default end-0, possessions/advisor untouched), the
// store passes end-[-50px] = X 44 + gap 6, aligning the card
// left with the hero content edge (40). Card [40,328] at 360,
// [40,352] at 390, [170,490] at 844x390: clip 0 everywhere.
// Choice recorded (Ahmed rule): scoped -50px shift over
// narrowing the card (<=256px at 360, taller card, prop
// needed anyway), start-0 (168-200px clip), or a shared
// -50px (possessions anchor 28 -> left -22, new clip).
// Landscape vertical clip of this card is a separate proven
// candidate, not claimed fixed here.
// Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2405', Number(GAME_VERSION.replace('V3.', '')) >= 2405, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32405-diamond-intro-card-clip-test.ts'));
ok('optional cardEndClass prop defaults to end-0',
  palace.includes("cardEndClass = 'end-0'"));
ok('card template uses the prop, width/popover kept',
  palace.includes('absolute top-[calc(100%+6px)] ${cardEndClass} z-20 w-[min(320px,80vw)]'));
ok('diamond box alone passes end-[-50px] literal',
  designs.includes('cardEndClass="end-[-50px]"') &&
  (designs.match(/end-\[-50px\]/g) || []).length === 1);
const poss = palace.slice(palace.indexOf('replayLabel="ما هي ممتلكاتي؟"') - 200,
  palace.indexOf('replayLabel="ما هي ممتلكاتي؟"') + 80);
ok('possessions usage passes no shift (default end-0)',
  poss.includes('POSSESSIONS_INTRO_CARD') && !poss.includes('cardEndClass'));
ok('advisor copy untouched end-0',
  advisor.includes('absolute top-[calc(100%+6px)] end-0 z-20 w-[min(320px,80vw)]') &&
  !advisor.includes('cardEndClass'));
ok('help/close touch 44 kept in store header',
  (designs.match(/w-11 h-11/g) || []).length >= 2 &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label or -used latch in slice files',
  !designs.includes('v32405') && !palace.includes('-used'));

// Geometry model (pinned classes).
const cardW = (vw: number) => Math.min(320, 0.8 * vw);
const clipRight = (vw: number, anchor: number, shift: number) =>
  Math.max(0, anchor - shift + cardW(vw) - (vw - 14));
const shifted = designs.includes('cardEndClass="end-[-50px]"') ? 50 : 0;
console.log(`model 360 clip ${clipRight(360, 90, 0)} -> ${clipRight(360, 90, shifted)}` +
  ` card [${90 - shifted},${90 - shifted + cardW(360)}]`);
console.log(`model 390 clip ${clipRight(390, 90, 0)} -> ${clipRight(390, 90, shifted)}` +
  ` card [${90 - shifted},${90 - shifted + cardW(390)}]`);
ok('360x740 clip 32 before, 0 after, card inside panel',
  clipRight(360, 90, 0) === 32 && clipRight(360, 90, shifted) === 0 &&
  90 - shifted >= 14 && 90 - shifted + cardW(360) <= 346);
ok('390x844 clip 26 before, 0 after, card inside panel',
  clipRight(390, 90, 0) === 26 && clipRight(390, 90, shifted) === 0 &&
  90 - shifted >= 14 && 90 - shifted + cardW(390) <= 376);
ok('844x390 no horizontal clip before or after',
  Math.max(0, 220 + cardW(844) - 700) === 0 &&
  Math.max(0, 220 - shifted + cardW(844) - 700) === 0 &&
  220 - shifted >= 144);
ok('possessions default anchor 28 fits 360 and 390 unshifted',
  clipRight(360, 28, 0) === 0 && clipRight(390, 28, 0) === 0);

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
