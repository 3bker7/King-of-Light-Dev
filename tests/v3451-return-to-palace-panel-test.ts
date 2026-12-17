// V3.451 — the palace panel (لوحة القصر, opened by the crown or by
// pressing the palace building) is a large panel, but it was never
// registered in last-panel return tracking: closing it (X or Escape)
// showed no «ارجع» button, unlike every other large panel tracked
// since V3.427/V3.435/V3.450. The effective open state is the
// kingdom summary card OR the selected palace cube; the return must
// reopen the palace through the same crown path, and the button must
// hide while the palace panel is open again.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  lastPanelLabelAr,
  panelJustClosed,
  sideReturnVisible,
} from '../src/game/lastPanel';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const base = {
  objectivesOpen: false,
  provincesOpen: false,
  openBuildCategory: null,
} as const;

// Closing the palace panel registers a return to it.
const closed = panelJustClosed(
  { ...base, palaceOpen: true },
  { ...base, palaceOpen: false },
);
check('closing palace registers return', closed?.kind === 'palace',
  JSON.stringify(closed));
check('return label names the palace',
  closed !== null && lastPanelLabelAr(closed).includes('القصر'),
  closed ? lastPanelLabelAr(closed) : 'null');

// Opening registers nothing; staying open registers nothing.
check('opening palace registers nothing',
  panelJustClosed(
    { ...base, palaceOpen: false },
    { ...base, palaceOpen: true },
  ) === null);
check('palace staying open registers nothing',
  panelJustClosed(
    { ...base, palaceOpen: true },
    { ...base, palaceOpen: true },
  ) === null);

// Button visible only while the palace panel is closed.
check('return visible after palace closed',
  closed !== null && sideReturnVisible(closed, { ...base, palaceOpen: false }));
check('return hidden while palace open again',
  closed !== null && !sideReturnVisible(closed, { ...base, palaceOpen: true }));

// App wiring: effective palace state tracked, visibility, handler.
const app = readFileSync('src/App.tsx', 'utf8');
check('App derives effective palace panel state',
  app.includes('const palacePanelOpen =') &&
  app.includes("themeId === 'palace'"));
check('App tracks palace panel in return effect',
  app.includes('palaceOpen: palacePanelOpen') &&
  app.includes('palacePanelOpen]);'));
check('App passes palace state to return visibility',
  app.includes('palaceOpen: palacePanelOpen,'));
check('return handler reopens palace via crown path',
  app.includes("else if (lastPanel.kind === 'palace') handleToggleKingdom();"));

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
