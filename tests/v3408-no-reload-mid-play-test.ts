// V3.409 — Instinct 30-minute session 2026-12-16 (20 min actual
// play, fun 5/10): the page reloaded itself to the entry screen
// at 8:30:55, 8:44, 8:54:22 and 8:57:29 on V3.405/406. Two proven
// causes: (1) the update guard's 60s periodic check reloaded
// mid-play on every deploy; (2) the V3.405 boot timeout raced the
// WHOLE boot, and phased init legitimately takes >8s on a slow
// device (entry measured 17-32s), false-firing the auto-retry.
// Fix: periodic checks only record a pending update, reload waits
// for return from a long hide; boot timeout races only the import.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createUpdateGuard } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.409', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

async function main() {
  let reloads = 0;
  let clock = 1_000_000;
  const guard = createUpdateGuard({
    runningStamp: 'index-AAAA1111.js',
    fetchLiveStamp: async () => 'index-BBBB2222.js',
    reload: () => { reloads++; },
    isBusy: () => false,
    now: () => clock,
  });
  // Deploy lands mid-play: periodic ticks must never reload.
  for (let i = 0; i < 5; i++) await guard.check();
  check('periodic checks mid-play: zero reloads', reloads === 0,
    `reloads=${reloads}`);
  check('pending update recorded', guard.hasPendingUpdate() === true);
  // Short hide: same session untouched.
  guard.onHidden();
  clock += 60_000;
  await guard.onVisible();
  check('short hide return: zero reloads', reloads === 0);
  // Long absence: stale-tab reload exactly once.
  guard.onHidden();
  clock += 2 * 3600_000;
  await guard.onVisible();
  check('long hide return: exactly one reload', reloads === 1,
    `reloads=${reloads}`);
  await guard.check();
  check('no second reload', reloads === 1);

  // Boot timeout races only the import, never phased init.
  const main = readFileSync('src/main.tsx', 'utf8');
  check('whole-boot race removed',
    !main.includes('Promise.race([bootInner(), bootTimeout()])'));
  check('import race kept (owner hang cure intact)',
    main.includes("Promise.all([import('./App.tsx'), import('./game/initializeGame')])"));

  const T = Date.UTC(2026, 11, 16, 12);
  let sim: any = createFreshGameState(T, 11, createSeededRng(11));
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
  check('one-minute simulation population sane', sim.population >= 5,
    `pop=${sim.population}`);
  console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

  console.log(`\n${pass}/${pass + fail} checks passed`);
  if (fail > 0) process.exit(1);
}

void main();
