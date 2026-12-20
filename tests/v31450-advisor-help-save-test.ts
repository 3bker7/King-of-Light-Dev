// V3.1450 — the paid advisor survives a reload. advisorHelp
// lived only in memory: serializeGameState never wrote it and
// hydrate never restored it, so after every reload the help
// the player already paid 5 gold for this month was off, and
// turning it back on charged the same month's salary again.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer, hydrateGameState } =
  await import('../src/game/gameState');
const { serializeGameState } = await import('../src/game/save');
const { stampSaveIntegrity } = await import('../src/game/saveIntegrity');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1450, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31450-advisor-help-save-test.ts'"));

const s: any = { ...createFreshGameState(1_700_000_000_000, 4242), totalMonths: 3 }; // V3.1452: first month free
const paid: any = gameReducer(s,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('salary paid once by press', paid.gold === s.gold - 5,
  `${s.gold} -> ${paid.gold}`);
ok('help on in memory', paid.advisorHelp?.enabled === true &&
  paid.advisorHelp?.paidMonth === paid.totalMonths);

const save: any = serializeGameState(paid, 1_700_000_000_000);
ok('help written into the save',
  save.advisorHelp?.enabled === true &&
  save.advisorHelp?.paidMonth === paid.totalMonths,
  JSON.stringify(save.advisorHelp));

const back: any = hydrateGameState(save);
ok('help restored after reload', back.advisorHelp?.enabled === true &&
  back.advisorHelp?.paidMonth === paid.totalMonths,
  JSON.stringify(back.advisorHelp));
const again: any = gameReducer(back,
  { type: 'SET_ADVISOR_HELP', enabled: true } as any);
ok('no second salary same month after reload', again.gold === back.gold,
  `${back.gold} -> ${again.gold}`);

// Stopped help stays stopped across a reload too.
const stopped: any = gameReducer(paid,
  { type: 'SET_ADVISOR_HELP', enabled: false } as any);
const backStopped: any = hydrateGameState(
  serializeGameState(stopped, 1_700_000_000_000));
ok('stopped help restored stopped',
  backStopped.advisorHelp?.enabled === false,
  JSON.stringify(backStopped.advisorHelp));

// A forged save cannot invent free future months or junk shapes.
const forged: any = hydrateGameState(stampSaveIntegrity({ ...save,
  advisorHelp: { enabled: true, paidMonth: 99999 } }));
ok('forged future paid month clamped to now',
  forged.advisorHelp?.paidMonth <= forged.totalMonths,
  JSON.stringify(forged.advisorHelp));
const junk: any = hydrateGameState(stampSaveIntegrity({ ...save,
  advisorHelp: { enabled: 'yes', paidMonth: 'x' } }));
ok('junk help shape dropped',
  !junk.advisorHelp || junk.advisorHelp.enabled !== true,
  JSON.stringify(junk.advisorHelp));

// An untouched save carries no help field (legacy identical).
const plain: any = serializeGameState(s, 1_700_000_000_000);
ok('untouched save carries no help field', !('advisorHelp' in plain));

let sim: any = back;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
