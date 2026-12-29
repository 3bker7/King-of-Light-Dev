// V3.2522 — citizen-card Escape cancels return strip.
// Instinct V3.2520: search -> citizen card -> Escape
// left «ارجع: البحث» standing with panels=0. Search
// closing to open the card registers the return
// destination lawfully (V3.403 replacement), hidden
// while the card is open; Escape must cancel that
// destination (V3.1055 law) instead of reviving it.
// No escape marker: the tracker has no citizen
// dependency, so a marker would linger unconsumed and
// poison the next ordinary close (team audit HOLD).
// Ordinary X close keeps the return (V3.403).
// Tutorial open-flags held for a separate slice with
// a behavioural guard (parent ruling).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import {
  panelJustClosed, resolveReturnTarget, sideReturnVisible,
} from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const base = {
  objectivesOpen: false, provincesOpen: false,
  openBuildCategory: null,
} as const;

ok('version at least V3.2522',
  Number(GAME_VERSION.replace('V3.', '')) >= 2522, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32522-citizen-escape-return-test.ts'"));

const dest = panelJustClosed(
  { ...base, searchOpen: true, searchQuery: 'قمح' },
  { ...base, searchOpen: false });
ok('search replacement registers return destination',
  dest?.kind === 'search' &&
  (dest as { query?: string }).query === 'قمح',
  JSON.stringify(dest));
ok('strip hidden while citizen card open',
  !sideReturnVisible(dest, { ...base, citizenOpen: true }));
ok('strip revives after card closes (orphan condition)',
  sideReturnVisible(dest, { ...base, citizenOpen: false }));
ok('Escape law cancels destination',
  resolveReturnTarget(
    { ...base, searchOpen: true },
    { ...base, searchOpen: false }, true, dest) === null);
ok('ordinary close keeps destination',
  resolveReturnTarget(
    { ...base, searchOpen: false },
    { ...base, searchOpen: false }, false, dest) === dest);

const app = read('src/App.tsx');
const esc = app.indexOf("case 'citizen-card':");
const escBlock = esc === -1 ? '' : app.slice(esc, esc + 420);
ok('citizen Escape cancels destination, no marker',
  escBlock.includes('setLastPanel(null)') &&
  escBlock.includes('clearCitizenSelection()') &&
  !escBlock.includes('markEscapePanelClose') &&
  !escBlock.includes('escapePanelCloseRef'),
  escBlock);
const clear = app.indexOf('const clearCitizenSelection');
const clearBlock = clear === -1 ? '' :
  app.slice(clear, clear + 300);
ok('shared clear keeps ordinary return (V3.403)',
  clearBlock.length > 0 &&
  !clearBlock.includes('setLastPanel(null)'),
  clearBlock);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
