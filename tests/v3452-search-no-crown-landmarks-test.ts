// V3.452 — global search offered crown landmarks (palace,
// diamond shop, signal tower — category null, crown-placed at
// genesis, never buildable) as building results with a blank hint,
// and pressing one armed its build tool. Search must only offer
// buildings the build dock itself offers (category !== null); the
// palace stays reachable through the «المملكة والقصر» menu result.
// Same honesty class, two type defects tsc proved: App shadowed
// lastPanel inside its own return handler, and the share-offer
// refusal read reasonAr off the success branch.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { searchEverything } from '../src/game/globalSearch';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// Crown landmarks are exactly the category-null themes.
const landmarks = Object.values(THEMES)
  .filter((d) => d.category === null).map((d) => d.id);
check('crown landmarks exist', landmarks.length >= 3, landmarks.join(','));

// Searching each landmark name never yields a building result for it,
// and no building result anywhere carries a blank hint or null category.
for (const q of ['قصر', 'ماس', 'برج', 'palace', 'diamond', 'signal']) {
  const results = searchEverything(q, 50);
  const bad = results.filter((r) =>
    r.kind === 'building' &&
    (landmarks.includes(r.themeId) || !r.category || !r.hintAr));
  check(`search «${q}» offers no crown landmark building`,
    bad.length === 0, JSON.stringify(bad));
}

// Palace still reachable: the kingdom/palace menu result exists.
const palaceMenu = searchEverything('قصر', 50)
  .some((r) => r.kind === 'menu' && r.menuId === 'kingdom');
check('palace reachable via kingdom menu result', palaceMenu);

// Real buildable buildings still found with category + hint.
const wheat = searchEverything('قمح', 50)
  .find((r) => r.kind === 'building');
check('buildable building still found with hint',
  !!wheat && wheat.kind === 'building' && !!wheat.category && !!wheat.hintAr,
  JSON.stringify(wheat));

// App return handler must not shadow its own state variable.
const app = readFileSync('src/App.tsx', 'utf8');
check('App return handler has no lastPanel shadow',
  !app.includes('const lastPanel = target;'));

// Share-offer refusal reads reasonAr only off the failure branch.
const gs = readFileSync('src/game/gameState.ts', 'utf8');
check('share refusal narrows to failure branch',
  gs.includes('else if (!res.ok) reasonAr = res.reasonAr;'));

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
