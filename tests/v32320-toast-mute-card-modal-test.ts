// V3.2320 — toast mute completed: cards + modals.
// Urgent live check (Instinct V3.2318): the element
// covering goals/menu/advisor ~100% was the away
// report panel itself ([12,164.3,366x515.5], text
// «بينما كنت غائباً» = AwayReport, modal by design),
// not the toast — the V3.2318 anchor+mute is present
// in the served bundle (CSS scene-top+52 rule, App JS
// class). But the audit found the remaining burial
// family: toast z-[95] portrait top scene-top+52 is
// NOT muted while (a) citizen/building/kingdom card
// open — Inspector z-30 bottom-70 max-h-62dvh, top
// >=251 full; toast 210..274 no-pill covers 23px of
// card head, 244..308 with pill buries head+close
// (263..307) almost fully, verdict never expires;
// hasOverlayCard prop was computed, passed, and never
// read (dead). (b) away/level/advisor modals open —
// toast sits over the modal it must not bury.
// Fix: toastMuted gains hasOverlayCard (definition
// moved above toastMuted, TDZ), awayReport, level2/3,
// advisorOverlayOpen; dead prop removed from Toasts.
// Mute = hide portrait only, never dismiss, ambient
// timer pauses, verdict returns undismissed (V3.2318
// law). No z change, no pointer-events change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2320', Number(GAME_VERSION.replace('V3.', '')) >= 2320, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32320-toast-mute-card-modal-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('mute gains card + away + levels + advisor',
  app.includes('objectivesOpen || provincesOpen || topBarLayer !== null ||') &&
  app.includes('hasOverlayCard || Boolean(awayReport) ||') &&
  app.includes('showLevel2Modal || showLevel3Modal || advisorOverlayOpen'));
ok('hasOverlayCard defined before toastMuted (no TDZ)',
  app.indexOf('const hasOverlayCard') > -1 &&
  app.indexOf('const hasOverlayCard') < app.indexOf('const toastMuted'));
ok('card truth matches Inspector empty return',
  app.includes('citizenInfo || selectedCube || kingdomCardOpen'));
ok('dead prop no longer passed', !app.includes('hasOverlayCard={hasOverlayCard}'));
ok('ambient dismiss still pauses while muted',
  app.includes('if (oldestToastId === null || toastMuted) return;'));
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok('dead prop removed from Toasts',
  !toasts.includes('hasOverlayCard'));
ok('anchor + all-orientation hide kept (V3.2762)',
  toasts.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  toasts.includes("${muted ? 'hidden' : ''}"));
ok('one aria-label kept, no new label',
  (toasts.match(/aria-label/g) ?? []).length === 1);
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('card geometry source z-30 bottom-70 62dvh',
  inspector.includes('bottom-[70px]') &&
  inspector.includes('max-h-[62dvh]') &&
  inspector.includes('z-30'));
// 390x844 identity model (proven classes, not live DOM):
// card full top = 844-70-523 = 251, head close 263..307.
// Toast no-pill 210..274 covers head 23px; with pill
// 244..308 buries close 263..307. Muted => intersection
// with card/modal exactly 0 while open, returns on close.
ok('390x844 toast buries card head/close unmuted',
  844 - 70 - Math.round(0.62 * 844) === 251 &&
  210 + 64 > 251 && 244 < 263 && 244 + 64 > 307);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32320 ok ${pass}/${pass}`);
if (fail) process.exit(1);
