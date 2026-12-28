// V3.2407 — possessions + advisor-camp intro cards landscape clip.
// Both cards live inside an overflow-y-auto panel body, unlike the
// diamond card in the store hero (V3.2405/V3.2406).
// Possessions (PalaceOfficesOverlay, shared IntroCardBlock):
// panel cap max-lg:max-h-[calc(100dvh-152px)] = 238 at 844x390,
// overflow-hidden. Hero m-2 8 + py-3 24 + 44 = bottom 76; tabs
// pt-2.5 10 + min-h-11 44 + pb-2 8 + border 1 = 63; body starts
// 139 (visible height 99), p-3.5 14, header row 44, card top =
// 139+14+44+6 = 203 rel panel. V3.2406 landscape cap dvh-236 =
// 154 box [203,357]: only 35px inside the panel, 119px clipped;
// card content >=278 (pad 24 + title 16 + gaps 18 + >=9 lines
// at text-xs 12/1.625=19.5 + فهمت 44). فهمت needs body scroll
// 119 AND card-internal scroll 124 — auto-open first visit shows
// a 35px sliver.
// Advisor camp (AdvisorOverlay separate copy, no cap at all):
// hero bottom 76 (py-2), tabs 6+44+6+1 = 57, body starts 133
// (visible 105). Card ~180 (24+16+18+2+2 lines x19.5+44) >
// 105 body viewport even with the ؟ at the very top (card top
// 50 rel body, bottom 230, فهمت 125 below the clip); the whole
// card can never be seen at once in landscape.
// Portrait fits: possessions bottom 203+278=481 <= cap 692
// (390x844) and <= 588 (360x740); advisor body 559/455 tall.
// Fix landscape-only bottom sheet for the two in-body cards:
// fixed + bottom-3 + end-3 + top-auto (!important beats the
// absolute/top/end base classes), max-h calc(100dvh-24px) = 366
// at 390 + overflow-y-auto + overscroll-contain. Whole card
// (278 / 180 <= 366) and فهمت visible on open, no scroll.
// Diamond card keeps the V3.2406 cap (default prop), portrait
// and >=lg untouched. No transformed/filter ancestor exists
// (game-panel/wrappers plain), so fixed is viewport-relative.
// Choice recorded (Ahmed rule): landscape sheet over per-anchor
// cap (possessions room = 238-203-8 = 27px, absurd), upward
// card (advisor anchor depth varies, clips at body top), or
// raising panel cap (152 HUD reserve systematic).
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

const SHEET = 'max-lg:landscape:!fixed max-lg:landscape:!top-auto ' +
  'max-lg:landscape:!bottom-3 max-lg:landscape:!end-3 ' +
  'max-lg:landscape:max-h-[calc(100dvh-24px)] ' +
  'max-lg:landscape:overflow-y-auto max-lg:landscape:overscroll-contain';

ok('version at least V3.2407', Number(GAME_VERSION.replace('V3.', '')) >= 2407, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32407-intro-cards-landscape-sheet-test.ts'));
ok('palace panel cap + overflow-hidden pinned',
  palace.includes('max-h-[82dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden'));
ok('advisor panel cap + overflow-hidden pinned',
  advisor.includes('h-[86dvh] max-lg:h-[calc(100dvh-152px)] flex flex-col overflow-hidden'));
ok('diamond V3.2405/V3.2406 kept as default',
  designs.includes('cardEndClass="end-[-50px]"') &&
  palace.includes("cardLandscapeClass = 'max-lg:landscape:max-h-[calc(100dvh-236px)] max-lg:landscape:overflow-y-auto max-lg:landscape:overscroll-contain'") &&
  !designs.includes('landscape:!fixed'));
ok('possessions passes landscape sheet',
  palace.includes(`cardLandscapeClass="${SHEET}"`));
ok('advisor camp card carries landscape sheet',
  advisor.includes(SHEET));
ok('sheet is landscape-only, no portrait sheet',
  !palace.includes('portrait:!fixed') && !advisor.includes('portrait:!fixed'));
ok('card anchor/width/popover kept both copies',
  palace.includes('absolute top-[calc(100%+6px)] ${cardEndClass} z-20 w-[min(320px,80vw)]') &&
  advisor.includes('absolute top-[calc(100%+6px)] end-0 z-20 w-[min(320px,80vw)]'));
ok('فهمت touch min-h-11 kept both copies',
  (palace.match(/min-h-11 px-3 py-1.5/g) || []).length >= 1 &&
  advisor.includes('min-h-11 px-3 py-1.5'));
ok('no new aria-label or -used latch in slice files',
  !palace.includes('-used') && !advisor.includes('-used'));

// Geometry model (pinned classes).
const panelCap = (dvh: number) => dvh - 152;
const possTop = 139 + 14 + 44 + 6; // 203 rel panel
const possContent = 278; // >= 24+16+18+9*19.5+44 = 277.5
const possBoxBefore = Math.min(possContent, 390 - 236); // 154
const advBodyH = panelCap(390) - 133; // 105
const advCard = 180; // 24+16+18+4*19.5+44
const sheetCap = 390 - 24; // 366
const hasSheet = palace.includes(SHEET) && advisor.includes(SHEET);
console.log(`model 844x390 possessions panel ${panelCap(390)} card [${possTop},${possTop + possBoxBefore}]` +
  ` visible ${panelCap(390) - possTop} clip ${possTop + possBoxBefore - panelCap(390)}` +
  ` -> sheet cap ${sheetCap} content ${possContent}`);
console.log(`model 844x390 advisor body ${advBodyH} card ${advCard} فهمت below clip ${50 + advCard - advBodyH}` +
  ` -> sheet cap ${sheetCap}`);
console.log(`model 390x844 possessions bottom ${possTop + possContent} <= cap ${panelCap(844)};` +
  ` 360x740 bottom ${possTop + possContent} <= cap ${panelCap(740)}`);
ok('844x390 possessions before: 35 visible, 119 clipped',
  possTop === 203 && panelCap(390) - possTop === 35 &&
  possTop + possBoxBefore - panelCap(390) === 119);
ok('844x390 advisor before: card taller than body, فهمت below clip',
  advBodyH === 105 && advCard > advBodyH && 50 + advCard - advBodyH === 125);
ok('844x390 after: whole card + فهمت inside sheet, no scroll',
  hasSheet && sheetCap === 366 && possContent <= sheetCap &&
  advCard <= sheetCap);
ok('390x844 portrait unchanged, possessions fits panel cap',
  possTop + possContent <= panelCap(844));
ok('360x740 portrait unchanged, possessions fits panel cap',
  possTop + possContent <= panelCap(740));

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
