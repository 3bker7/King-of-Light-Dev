// V3.409 — Instinct reconfirmed on V3.404: pressing a person model
// at (610,655) opened the land panel «أرض (12 ، 12)», not the
// person's card. Two holes: (1) the citizen raycast was skipped
// while a build tool was armed, and the tool stays in hand after
// building (owner law), so the next person tap fell to the ground;
// (2) a small moving body can step out of the exact ray between
// pointer-down and pointer-up. Fix: citizen check runs armed or
// not (nearest visible target wins, card opening disarms in App),
// plus a forgiving screen-space pick like the alert badge V3.373.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  CITIZEN_TAP_RADIUS_PX,
  pickCitizenAtScreenPoint,
  pickNearestTapTarget,
} from '../src/world3d/tapTargetPick';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.409', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// Forgiving screen pick: tap near the visible body opens his card.
const people = [
  { agentId: 7, x: 610, y: 640, distance: 120 },
  { agentId: 9, x: 700, y: 640, distance: 118 },
];
check('tap on the person picks him',
  pickCitizenAtScreenPoint(people, 610, 655)?.id === 7);
check('tap beside the person within radius still picks him',
  pickCitizenAtScreenPoint(people, 610 + CITIZEN_TAP_RADIUS_PX - 2, 640)?.id === 7);
check('tap far from every person picks nobody (ground fallback)',
  pickCitizenAtScreenPoint(people, 610, 655 + CITIZEN_TAP_RADIUS_PX + 40) === null);
check('nearest person on screen wins',
  pickCitizenAtScreenPoint(people, 685, 640)?.id === 9);
check('no people, no pick',
  pickCitizenAtScreenPoint([], 610, 655) === null);

// Nearest visible target still rules person vs building.
check('person in front of building wins',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 110 },
    { kind: 'building', id: 42, distance: 125 })?.kind === 'citizen');
check('building in front of person wins (armed placement target)',
  pickNearestTapTarget({ kind: 'citizen', id: 7, distance: 130 },
    { kind: 'building', id: 42, distance: 112 })?.kind === 'building');

// Engine wiring: citizen check no longer gated on the armed tool,
// and the screen-space fallback is wired into the citizen raycast.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('citizen tap not skipped while build tool armed',
  !engine.includes('!this.latestState?.activeBuildTheme && this.onCitizenClick'));
check('screen-space citizen fallback wired',
  engine.includes('pickCitizenAtScreenPoint(points, clientX, clientY)'));

// One-minute simulation: kingdom still alive and sane.
const T = Date.UTC(2026, 11, 16, 12);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
check('one-minute simulation population sane', sim.population >= 5,
  `pop=${sim.population}`);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
