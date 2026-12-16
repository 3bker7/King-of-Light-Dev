// V3.371 — Instinct on V3.369: remedy «ابنِ طاحونة» opened the
// menu unarmed and Escape did not arm, but the FIRST Escape did
// not close the menu; a second was needed. Cause: BuildingInfoCard
// had its own Escape listener whose onClose restored the build
// category beside App's Escape closing it. One owner now: App.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.371 (${GAME_VERSION})`);

const app = readFileSync('src/App.tsx', 'utf8');
const card = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok(!card.includes("addEventListener('keydown'"),
  'info card has no Escape listener of its own');
ok(app.includes('handleCloseBuildingInfo();'),
  'App Escape owns the info card');
ok(app.includes('const handleCloseBuildingInfo') && app.includes('setInfoReturnCategory(null);'),
  'Escape close clears info card and its restore');
const fixHint = app.slice(app.indexOf('const handleFixHint'));
ok(fixHint.slice(0, 800).includes('setInfoTheme(null)'),
  'remedy route clears info card before opening menu');
// Exactly one keydown listener in the whole UI layer.
import { execSync } from 'node:child_process';
const listeners = execSync(
  "grep -rn \"addEventListener('keydown'\" src/ --include=*.tsx | wc -l",
  { encoding: 'utf8' }).trim();
ok(listeners === '1', `one keydown listener total (${listeners})`);

// One-minute simulation sound.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} sat=${sim.satisfaction}`);
ok(sim.population > 0, 'simulation sound');
console.log(`v3371: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
