// V3.373 — Instinct on V3.371: «!» alert marks on the map did not
// open the alert card in 4 attempts; the tap reached the ground or
// building beneath. Two paths stole it: an armed build tool skipped
// the badge check entirely (tap fell to the plot = placement), and
// a citizen in front was raycast before the badge. The badge is a
// floating mark the player aimed at: it is checked first, armed or
// not, with a forgiving tap radius, and opening it disarms the tool
// instead of placing on the plot beneath.
import { readFileSync } from 'node:fs';
import {
  pickAlertBadgeAtScreenPoint,
  ALERT_BADGE_TAP_RADIUS_PX,
} from '../src/world3d/alertBadgePick';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.373 (${GAME_VERSION})`);

// Forgiving tap: near miss within radius still opens the mark.
const points = [
  { cubeId: 10, x: 400, y: 300 },
  { cubeId: 11, x: 430, y: 300 },
];
ok(pickAlertBadgeAtScreenPoint(points, 400, 300) === 10, 'exact tap picks badge');
ok(pickAlertBadgeAtScreenPoint(points, 408, 292) === 10, 'near tap picks badge');
ok(pickAlertBadgeAtScreenPoint(points, 424, 300) === 11, 'nearest badge wins');
ok(pickAlertBadgeAtScreenPoint(points, 400, 300 + ALERT_BADGE_TAP_RADIUS_PX + 5) === null,
  'far tap picks nothing');
ok(pickAlertBadgeAtScreenPoint([], 400, 300) === null, 'no badges, no pick');

// Engine order: badge first, no armed-tool gate around it.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const up = engine.slice(engine.indexOf('private handlePointerUp'));
const badgeAt = up.indexOf('raycastAlertBadgeAtClient');
const citizenAt = up.indexOf('raycastCitizenAtClient');
const cellAt = up.indexOf('raycastCellAtClient(e.clientX');
ok(badgeAt >= 0 && citizenAt > badgeAt, 'badge checked before citizen');
ok(cellAt > badgeAt, 'badge checked before ground cell');
ok(!up.slice(0, badgeAt).includes('!this.latestState?.activeBuildTheme) {\n        const alertCubeId'),
  'no armed-tool gate skips the badge');
ok(up.includes('onAlertBadgeClick'), 'badge tap has its own route');

// App: opening the alert disarms the build tool, never places.
const app = readFileSync('src/App.tsx', 'utf8');
const handlerStart = app.indexOf('const handleAlertBadgeClick');
const handler = app.slice(handlerStart, app.indexOf('const handleCubeClick', handlerStart));
ok(handler.includes('setActiveBuildTheme(null)'),
  'alert tap disarms build tool');
ok(handler.includes('setSelectedCubeId(cubeId)'),
  'alert tap selects the alert cube');
ok(!handler.includes('PLACE_THEME'),
  'alert tap never places');

// One-minute simulation sound.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} sat=${sim.satisfaction}`);
ok(sim.population > 0, 'simulation sound');
console.log(`v3373-badge: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
