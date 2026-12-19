// V3.453 — Instinct V3.450/V3.451: «ارجع» press dead (search and
// palace alike: panel never opened, button stayed), first Escape
// missed armed tool and palace panel. Root class in the press path:
// return activated on pointer-DOWN, which unmounts the button
// mid-press (panel opens, button hides) so the trailing click lands
// on whatever is beneath (inspector sheet / canvas) and can undo
// the opening; a slow press (>700ms) also defeated the dedupe and
// ran the handler twice. The button is fixed-position — no layout
// shift to dodge — so it activates on click like every other
// button, and sits above advice/toast layers (z-95 tie lost by DOM
// order). Escape: a missed keydown (busy main thread / focus) left
// the first press dead; keyup now acts as fallback, deduped against
// a handled keydown so one press still closes exactly one layer.
// The advice notice (a status, not a modal) no longer eats the
// Escape meant for the palace/selection layer.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const app = readFileSync('src/App.tsx', 'utf8');

// Return button: click-only activation, no pointer-down, no dedupe.
const btnStart = app.indexOf('data-return-button="true"');
const btnBlock = app.slice(Math.max(0, btnStart - 400), btnStart + 400);
check('return button exists', btnStart >= 0);
check('return button activates on click directly',
  btnBlock.includes('onClick={handleSideReturn}'));
check('return button has no pointer-down activation',
  !btnBlock.includes('onPointerDown'));
check('return press dedupe machinery removed',
  !app.includes('handleReturnPointerDown') &&
  !app.includes('returnPointerAtRef'));
check('return button above advice/toast layers',
  btnBlock.includes('z-[130]'));

// Escape: keyup fallback deduped against handled keydown.
check('Escape keyup fallback registered',
  app.includes("window.addEventListener('keyup', onKeyUp, true)"));
check('Escape keyup deduped against handled keydown',
  app.includes('escapeHandledAtRef'));

// Advice notice must not eat Escape before palace/selection
// layer (V3.1065: it sits near the bottom of the one order).
const escOrder = readFileSync('src/game/lastPanel.ts', 'utf8');
const orderAt = (k: string) => escOrder.indexOf(`'${k}'`,
  escOrder.indexOf('ESCAPE_LAYER_ORDER'));
check('advice layer below selection layer in Escape order',
  orderAt('advice-notice') < orderAt('selection') &&
  orderAt('advice-notice') >= 0,
  `advice=${orderAt('advice-notice')} selection=${orderAt('selection')}`);

// Armed tool (z-80 banner) still above search/panels.
check('armed tool still first Escape layer',
  orderAt('armed-tool') > orderAt('full-panel:search'));

// One-minute simulation clean.
const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
