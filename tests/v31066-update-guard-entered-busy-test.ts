// V3.1066 — update guard must never reload mid-play (ChatGPT
// ruling): the busy mirror in App covered placement/modals only,
// so a player who had entered, hid the tab >5 minutes and
// returned while a new build was live got window.location.reload()
// and landed back on the entry screen (entered resets false on
// remount). Fix: `entered` joins the setUpdateGuardBusy
// condition, so while playing every automatic path defers; the
// new build loads on the player's own manual reload/reopen, and
// the entry screen (not entered yet) keeps the stale-tab reload.
// No economy, no Firebase, no new player text.
import { readFileSync } from 'node:fs';
import {
  createUpdateGuard, setUpdateGuardBusy, isUpdateGuardBusy,
  UPDATE_GUARD_HIDDEN_THRESHOLD_MS, GAME_VERSION,
} from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const RUNNING = 'index-AAAA1111.js';
const LIVE_NEW = 'index-BBBB2222.js';

// Mirror of the App busy wiring under test: entered alone must
// make the guard busy; before entry nothing here is busy.
function appBusy(entered: boolean, modalOpen = false): boolean {
  setUpdateGuardBusy(entered || modalOpen);
  return isUpdateGuardBusy();
}

function makeGuard(opts: { flushOk?: boolean } = {}) {
  let reloads = 0;
  let flushes = 0;
  let clock = 1_000_000;
  const state = { flushOk: opts.flushOk ?? true };
  const guard = createUpdateGuard({
    runningStamp: RUNNING,
    fetchLiveStamp: async () => LIVE_NEW,
    reload: () => { reloads++; },
    flushBeforeReload: () => { flushes++; return state.flushOk; },
    isBusy: isUpdateGuardBusy,
    now: () => clock,
  });
  return {
    guard, state,
    reloads: () => reloads,
    flushes: () => flushes,
    advance: (ms: number) => { clock += ms; },
  };
}

// ── App wiring: entered is inside the busy condition + deps ──
const app = readFileSync('src/App.tsx', 'utf8');
const busyAt = app.indexOf('setUpdateGuardBusy(');
const busyBlock = app.slice(busyAt, busyAt + 900);
check('App busy condition includes entered',
  /setUpdateGuardBusy\(\s*entered\s*\|\|/.test(busyBlock),
  busyBlock.slice(0, 200));
check('App busy effect depends on entered',
  /\},\s*\[[\s\S]*?\bentered\b[\s\S]*?\]\);/.test(busyBlock));
check('entered starts false (first entry is the entry screen)',
  app.includes('const [entered, setEntered] = useState(false)'));
check('entered only turns true on explicit entry',
  app.includes('enteredRef.current = true; if (proof) setEnteredProof(proof); setEntered(true);'));

// ── Installer paths stay as ruled: periodic/boot only record,
//    long-hide return is the only automatic reload path, and
//    the reload itself is the browser's own (manual reload /
//    reopen therefore always loads the new build). ──
const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
check('V3.2714: no periodic check; start check reloads only via pendingLongHide',
  !guardSrc.includes('setInterval') &&
  guardSrc.includes('void guard.check(allowReload);') &&
  !guardSrc.includes('guard.check(true)'));
check('long-hide return is the automatic reload path',
  guardSrc.includes('return check(true);') &&
  guardSrc.includes('hiddenFor >= UPDATE_GUARD_HIDDEN_THRESHOLD_MS'));
check('reload is plain window.location.reload (manual path intact)',
  guardSrc.includes('reload: () => window.location.reload()'));

// ── Behaviour: entered + new stamp + hide > 5m → no reload ──
{
  check('entered alone makes guard busy', appBusy(true) === true);
  const h = makeGuard();
  h.guard.onHidden();
  h.advance(UPDATE_GUARD_HIDDEN_THRESHOLD_MS + 60_000);
  const r1 = await h.guard.onVisible();
  check('entered: long-hide return defers, zero reloads',
    r1 === 'deferred' && h.reloads() === 0,
    `r=${r1} reloads=${h.reloads()}`);
  check('entered: update remembered as pending',
    h.guard.hasPendingUpdate() === true);
  // Repeat the whole cycle: still never reloads while playing,
  // and the save flush is not even attempted under the player.
  h.guard.onHidden();
  h.advance(2 * 3600_000);
  const r2 = await h.guard.onVisible();
  check('entered: second long hide still defers',
    r2 === 'deferred' && h.reloads() === 0 && h.flushes() === 0,
    `r=${r2} reloads=${h.reloads()} flushes=${h.flushes()}`);
  const r3 = await h.guard.check();
  check('entered: periodic check records only',
    r3 === 'deferred' && h.reloads() === 0);
}

// ── Behaviour: entered + failed save → still no reload ──
{
  appBusy(true);
  const h = makeGuard({ flushOk: false });
  h.guard.onHidden();
  h.advance(UPDATE_GUARD_HIDDEN_THRESHOLD_MS + 1);
  const r = await h.guard.onVisible();
  check('entered + save would fail: no reload',
    r === 'deferred' && h.reloads() === 0,
    `r=${r} reloads=${h.reloads()}`);
}

// ── Behaviour: not entered (entry screen) keeps stale-tab
//    reload exactly once; failed flush blocks it until saved ──
{
  check('not entered, no modal: guard not busy',
    appBusy(false) === false);
  const h = makeGuard({ flushOk: false });
  h.guard.onHidden();
  h.advance(UPDATE_GUARD_HIDDEN_THRESHOLD_MS + 1);
  const r1 = await h.guard.onVisible();
  check('entry screen + failed save: reload blocked',
    r1 === 'deferred' && h.reloads() === 0 && h.flushes() === 1,
    `r=${r1} reloads=${h.reloads()} flushes=${h.flushes()}`);
  h.state.flushOk = true;
  h.guard.onHidden();
  h.advance(UPDATE_GUARD_HIDDEN_THRESHOLD_MS + 1);
  const r2 = await h.guard.onVisible();
  check('entry screen + saved: reload fires once (new build)',
    r2 === 'reloaded' && h.reloads() === 1 &&
    h.guard.hasPendingUpdate() === false,
    `r=${r2} reloads=${h.reloads()}`);
}
setUpdateGuardBusy(false);

// One-minute simulation (احمد law) — game logic untouched.
const T = Date.UTC(2026, 11, 19, 8);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} citizens=${sim.citizens.length}`);

check('boot stamp at least V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
