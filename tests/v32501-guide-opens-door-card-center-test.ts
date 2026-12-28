// V3.2501 — Instinct live V3.2497 regression:
// «وديني هناك» step 1 pressed twice, door never
// opened, text never advanced (V3.2497 reveal-only
// overcorrected V3.2493). Owner law: press the thing
// and it takes me there. Guide opens the DOOR beat
// itself; progress comes from the real opened state.
// It still never chooses a card, uses a control,
// places, claims or spends. Card pulse measured
// +25.5px right of card centre: typed target sat on
// the inner select button beside the «؟» button, so
// the ring centred on the button, not the card.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { tutorialGuideAction, clampGlowRing }
  from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2501', Number(GAME_VERSION.replace('V3.', '')) >= 2501);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32501-guide-opens-door-card-center-test.ts'));

// --- Guide action law per beat ---
const beat = (id: string, kind: string) =>
  ({ id, target: { kind } } as never);
ok('open beat: guide opens door',
  tutorialGuideAction(beat('open', 'panel')) === 'open-door');
ok('choose beat: scroll only, never picks card',
  tutorialGuideAction(beat('choose', 'card')) === 'scroll-only');
ok('use beat: opens place, never uses control',
  tutorialGuideAction(beat('use', 'panel')) === 'open-place');
ok('place beat: flies only',
  tutorialGuideAction(beat('place', 'place')) === 'fly-place');
ok('no beat: none', tutorialGuideAction(null) === 'none');

// --- Overlay wiring ---
const overlay = read('src/components/TutorialOverlay.tsx');
ok('guide clicks door on open-door',
  overlay.includes("action === 'open-door'") &&
  overlay.includes('el.click()'));
ok('expanded door never toggled shut',
  overlay.includes("getAttribute('aria-expanded') === 'true'"));
ok('aria-disabled target never rings/pressed',
  overlay.includes("getAttribute('aria-disabled')"));

// --- Card target on the whole card, centred ring ---
const dock = read('src/components/BuildDock.tsx');
const cardDiv = dock.slice(dock.indexOf('openThemes.map'),
  dock.indexOf('panel:building-info'));
ok('card target published on card row',
  cardDiv.includes('data-tutorial-target={`card:${id}`}') &&
  cardDiv.indexOf('data-tutorial-target') <
    cardDiv.indexOf('<button'));
ok('locked card aria-disabled',
  cardDiv.includes('aria-disabled={isLocked || undefined}'));
// Measured 390x844: card [21,582,348x64] centre 195;
// old inner button ring [63,576,315x77] centre 220.5.
const ring = clampGlowRing(
  { x: 21 - 6, y: 582 - 6, w: 348 + 12, h: 64 + 12 },
  390, 844, null);
ok('whole-card ring centred on card',
  Math.abs(ring.x + ring.w / 2 - 195) <= 4 &&
  Math.abs(ring.y + ring.h / 2 - 614) <= 4);
// Landscape model 844x390: same card centred.
const ringL = clampGlowRing(
  { x: 248 - 6, y: 160 - 6, w: 348 + 12, h: 64 + 12 },
  844, 390, null);
ok('landscape card ring centred',
  Math.abs(ringL.x + ringL.w / 2 - 422) <= 4);

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
