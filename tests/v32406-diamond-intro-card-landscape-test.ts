// V3.2406 — diamond-box intro card landscape vertical clip.
// Same IntroCardBlock card as V3.2405 (portrait horizontal clip
// fixed). At 844x390 the store panel is capped
// max-lg:max-h-[calc(100dvh-152px)] = 238px, overflow-hidden.
// Card top relative to panel: hero m-2 8 + button centred in
// 80px hero (26) + button 44 + gap 6 = 76. Card height from
// pinned classes: p-3 24 + title ~17 + 3 gaps 18 + benefit
// 4 lines + help 5 lines at inherited 16px/1.625 = 234 +
// فهمت min-h-11 44 = ~337. Card bottom rel panel 76+337=413
// vs panel 238: 175px clipped, فهمت (bottom 44) entirely
// below the clip — first-visit auto-open cannot be dismissed
// or read to the end in landscape. Portrait 390x844: panel
// cap 692, bottom 413 fits. 360x740: cap 588 fits.
// Fix: landscape-only cap + internal scroll on the shared
// PalaceOfficesOverlay IntroCardBlock card:
// max-lg:landscape:max-h-[calc(100dvh-236px)] (= panel cap
// dvh-152 minus card top 76 minus 8 margin; 154 at 390)
// + overflow-y-auto + overscroll-contain. Card box bottom
// rel panel 76+154=230 <= 238-8, فهمت reachable by scrolling
// inside the card, header/X stay visible. Portrait and
// >=lg desktop untouched (no cap class applies).
// Choice recorded (Ahmed rule): internal scroll cap over
// raising the panel cap (152px HUD reserve is systematic
// across overlays), moving card top over the hero (covers
// X/? while open), compacting text (9 fixed lines still
// >162px available), or فهمت-first reorder (text end still
// unreadable). Possessions anchor sits deeper in its panel
// and the advisor copy is a separate component: both keep
// their prior behaviour, recorded as next candidates, not
// claimed fixed here.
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

ok('version at least V3.2406', Number(GAME_VERSION.replace('V3.', '')) >= 2406, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32406-diamond-intro-card-landscape-test.ts'));
ok('store panel cap + overflow-hidden pinned',
  designs.includes('max-h-[86dvh] max-lg:max-h-[calc(100dvh-152px)] flex flex-col overflow-hidden'));
ok('V3.2405 horizontal fix kept',
  designs.includes('cardEndClass="end-[-50px]"') &&
  palace.includes("cardEndClass = 'end-0'"));
ok('card landscape cap + scroll classes present',
  palace.includes('max-lg:landscape:max-h-[calc(100dvh-236px)]') &&
  palace.includes('max-lg:landscape:overflow-y-auto') &&
  palace.includes('max-lg:landscape:overscroll-contain'));
ok('cap is landscape-only, no portrait cap on card',
  !palace.includes('portrait:max-h-[calc(100dvh-236px)]') &&
  (palace.match(/100dvh-236px/g) || []).length === 1);
ok('card anchor/width/popover kept',
  palace.includes('absolute top-[calc(100%+6px)] ${cardEndClass} z-20 w-[min(320px,80vw)]'));
ok('فهمت touch min-h-11 kept', palace.includes('min-h-11 px-3 py-1.5'));
ok('advisor copy untouched', !advisor.includes('100dvh-236px'));
ok('no new aria-label or -used latch in slice files',
  !palace.includes('-used') && !designs.includes('v32406'));

// Geometry model (pinned classes).
const cardTopRel = 76; // hero m-2 8 + centred button offset 18 + 44 + 6
const cardH = 337; // 24 pad + 17 title + 18 gaps + 234 lines + 44 button
const panelCap = (dvh: number) => dvh - 152;
const hasCap = palace.includes('max-lg:landscape:max-h-[calc(100dvh-236px)]') &&
  palace.includes('max-lg:landscape:overflow-y-auto');
const landBoxH = hasCap ? Math.min(cardH, 390 - 236) : cardH;
console.log(`model 844x390 panel ${panelCap(390)} card [${cardTopRel},${cardTopRel + cardH}]` +
  ` clip ${cardTopRel + cardH - panelCap(390)} -> box [${cardTopRel},${cardTopRel + landBoxH}]` +
  ` scroll ${cardH - landBoxH}`);
console.log(`model 390x844 panel ${panelCap(844)} card bottom ${cardTopRel + cardH} clip 0`);
console.log(`model 360x740 panel ${panelCap(740)} card bottom ${cardTopRel + cardH} clip 0`);
ok('844x390 before: 175 clipped, فهمت below clip',
  panelCap(390) === 238 && cardTopRel + cardH - panelCap(390) === 175 &&
  cardTopRel + cardH - 44 > panelCap(390));
ok('844x390 after: box inside panel with 8 margin, scroll reaches فهمت',
  hasCap && landBoxH === 154 && cardTopRel + landBoxH === 230 &&
  cardTopRel + landBoxH <= panelCap(390) - 8 && cardH - landBoxH === 183);
ok('390x844 portrait unchanged, card fits panel cap',
  cardTopRel + cardH <= panelCap(844));
ok('360x740 portrait unchanged, card fits panel cap',
  cardTopRel + cardH <= panelCap(740));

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
