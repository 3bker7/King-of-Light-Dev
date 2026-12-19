// V3.454 — Instinct V3.452: «إغلاق» inside palace offices closed
// BOTH the offices and the palace, dropping the player on the map.
// Root: opening offices closes the scene card (V3.437, offices are
// the only layer), but closing offices only cleared the office tab
// — nothing reopened the palace the player came from. Law: offices
// opened from the palace return to the palace on close (X or
// Escape); offices opened without the palace (advisor / side
// return) close to the scene as before.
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

// Return-to-palace marker exists and is set from the palace state
// when offices open from the palace card.
check('office return-to-palace marker exists',
  app.includes('officeReturnToPalaceRef'));
const openIdx = app.indexOf('onOpenOffice={(tab) => {');
const openBlock = app.slice(openIdx, openIdx + 600);
check('opening offices from palace records return',
  openIdx >= 0 &&
  openBlock.includes('officeReturnToPalaceRef.current = palacePanelOpen'));

// One close path for offices: clears tab, reopens palace only when
// the marker says the player came from it, and consumes the marker.
const closeIdx = app.indexOf('const closeOffices = () => {');
const closeBlock = app.slice(closeIdx, closeIdx + 500);
check('closeOffices helper exists', closeIdx >= 0);
check('closeOffices clears office tab',
  closeBlock.includes('setOpenOfficeTab(null)'));
check('closeOffices reopens palace when marker set',
  closeBlock.includes('if (officeReturnToPalaceRef.current)') &&
  closeBlock.includes('handleToggleKingdom()'));
check('closeOffices consumes marker (no stale reopen)',
  closeBlock.includes('officeReturnToPalaceRef.current = false'));

// Both close surfaces use the helper: overlay X and Escape layer.
check('offices overlay X uses closeOffices',
  app.includes('onClose={closeOffices}'));
// V3.1062: offices Escape-close lives in the one visible
// full-panel branch and still steps back via closeOffices.
const escIdx = app.indexOf('else if (visibleFullPanel() !== null) {');
const escBlock = app.slice(escIdx, escIdx + 500);
check('Escape offices layer uses closeOffices',
  escIdx >= 0 && escBlock.includes("if (kind === 'office') closeOffices();"));

// Non-palace entries must not resurrect the palace: side-return
// reopening offices clears the marker.
const sideIdx = app.indexOf("else if (target.kind === 'office')");
const sideBlock = app.slice(sideIdx, sideIdx + 300);
check('side-return office entry clears marker',
  sideIdx >= 0 &&
  sideBlock.includes('officeReturnToPalaceRef.current = false'));

// Leaving offices to another destination (designs store) clears it.
const overlayIdx = app.indexOf('<PalaceOfficesOverlay');
const designsIdx = app.indexOf('onOpenDesignsStore={() => {', overlayIdx);
const designsBlock = app.slice(designsIdx, designsIdx + 300);
check('offices -> designs store clears marker',
  designsIdx >= 0 &&
  designsBlock.includes('officeReturnToPalaceRef.current = false'));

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
