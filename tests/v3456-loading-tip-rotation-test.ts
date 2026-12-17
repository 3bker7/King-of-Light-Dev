// V3.456 — owner loading law: rotating tips. The entry tip was
// frozen for the whole load (one per opening), so a long entry
// (~18s measured by Instinct) stared at one static line. Law: the
// first tip stays, then while loading continues the tip rotates
// every LOADING_TIP_ROTATE_MS to a different applicable tip, never
// repeating one already shown this opening until the pool is used.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';
const boot = await import('../src/components/bootMilestone');
const rotate = (boot as Record<string, unknown>).rotateLoadingTip as
  ((k: unknown, shown: string[], r: number) => { id: string } | null) | undefined;
const rotateMs = (boot as Record<string, unknown>).LOADING_TIP_ROTATE_MS as number | undefined;

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('rotate helper exists', typeof rotate === 'function');
check('rotate interval is 6s', rotateMs === 6000, String(rotateMs));

const snap = { hasSave: true, hasShop: true, hasClinic: true, hasFarm: true, hasSea: true, population: 20, satisfaction: 80, gold: 500, hunger: false };
if (typeof rotate === 'function') {
  const shown: string[] = [];
  let distinct = true;
  for (let i = 0; i < 8; i++) {
    const tip = rotate(snap, shown, (i * 0.37) % 1);
    if (!tip || shown.includes(tip.id)) distinct = false;
    if (tip) shown.push(tip.id);
  }
  check('eight rotations never repeat a shown tip', distinct, shown.join(','));
  const only = rotate({ ...snap, hasSave: false, hasShop: false, hasClinic: false, hasFarm: false, hasSea: false, population: 0, satisfaction: 0, gold: 0 }, shown, 0.5);
  check('rotation still returns an applicable tip', !!only);
}

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('entry rotates tip on interval while loading',
  entry.includes('rotateLoadingTip') && entry.includes('LOADING_TIP_ROTATE_MS') &&
  entry.includes('setInterval'));
check('rotation stops once entry is ready',
  /if \(loaded\) return;/.test(entry) || entry.includes('!loaded'));

// Instinct V3.454: Escape inside the offices closed everything to
// the map instead of one step like «إغلاق». Root: the same press
// acted twice — auto-repeat keydowns, and the keyup fallback after
// a >500ms hold — closing the palace that closeOffices reopened.
// Law: one physical press closes exactly one layer.
const app = readFileSync('src/App.tsx', 'utf8');
check('escape auto-repeat keydowns are ignored',
  app.includes('if (e.repeat) return;'));
check('escape keyup fallback only when keydown was missed',
  app.includes('escapeKeyDownRef') &&
  /onKeyUp[\s\S]{0,400}escapeKeyDownRef\.current/.test(app));
check('escape offices branch uses same close as the button',
  app.includes('} else if (openOfficeTab !== null) {\n        closeOffices();'));

const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
