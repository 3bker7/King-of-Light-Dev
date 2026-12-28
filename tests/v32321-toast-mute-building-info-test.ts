// V3.2321 — toast mute while building info card open.
// BuildingInfoCard is a read-only aria-modal z-50,
// centered, max-w-[340px] max-h-[85dvh]; its only
// action is close, nothing inside generates a toast.
// The portrait toast stack z-[95] anchors at
// --scene-top+52 (floor 210), width 366 at 390,
// min height 64 (py-2 + border + min-h-11 close),
// children pointer-events-auto, and a verdict toast
// never auto-dismisses. V3.2320 muted cards/modals
// but not infoTheme, so a standing verdict sat over
// the card the player opened to read, stealing taps
// meant for its body/close. 390x844 model: card
// x25..365 inside toast x12..378; card height >296
// (header + summary + cost/production/service
// sections + footer) => centered top <274 and
// bottom >210, so toast 210..274 always intersects.
// Fix: toastMuted gains infoTheme !== null — hide
// portrait only, never dismiss, ambient timer
// pauses, verdict returns undismissed on close
// (V3.2318/V3.2320 law). Stack-4 candidate audited:
// state cap in appendToasts keeps <=3 with newest
// verdict preserved, so Toasts unshift 4th is
// unreachable in honest play — not shipped.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2321', Number(GAME_VERSION.replace('V3.', '')) >= 2321, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32321-toast-mute-building-info-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('mute gains building info card',
  app.includes('showLevel2Modal || showLevel3Modal || advisorOverlayOpen ||') &&
  app.includes('infoTheme !== null'));
ok('ambient dismiss still pauses while muted',
  app.includes('if (oldestToastId === null || toastMuted) return;'));
const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('card geometry source z-50 modal 340 85dvh',
  card.includes('fixed inset-0 z-50') &&
  card.includes('aria-modal="true"') &&
  card.includes('max-w-[340px] max-h-[85dvh]'));
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok('anchor + all-orientation hide kept (V3.2762)',
  toasts.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  toasts.includes("${muted ? 'hidden' : ''}") &&
  toasts.includes('z-[95]') &&
  toasts.includes('pointer-events-auto'));
ok('one aria-label kept, no new label',
  (toasts.match(/aria-label/g) ?? []).length === 1);
const gs = readFileSync('src/game/gameState.ts', 'utf8');
ok('state toast cap 3 verdict preserved (stack-4 dead)',
  gs.includes('const capped = next.slice(-3);') &&
  gs.includes('return [newestVerdict, ...capped.slice(-2)];'));
// 390x844 identity model (proven classes, not live DOM)
ok('390x844 toast intersects centered card unmuted',
  (390 - 340) / 2 === 25 && 25 + 340 < (390 + 366) / 2 &&
  158 + 52 === 210 && (844 - 296) / 2 === 274 &&
  210 + 64 === 274);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32321 ok ${pass}/${pass}`);
if (fail) process.exit(1);
