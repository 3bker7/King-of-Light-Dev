// V3.2523 — land Escape return + tutorial flags edge law.
// Search -> land card -> Escape revived «ارجع: البحث»
// orphan (same V3.1055 law as citizen V3.2522).
// Tutorial restart cleared openedFlags but the latch
// effect is level-triggered: any panel already open
// (objectives/provinces/visit/satisfaction...) instantly
// re-latched its flag, so its step returned done with
// no beat/glow/guide. Flags now latch only on a real
// closed->open edge; already-open stays unlatched
// until closed and reopened by the player.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { edgeOpenedFlags } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2523',
  Number(GAME_VERSION.replace('V3.', '')) >= 2523, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32523-land-escape-tutorial-flags-test.ts'"));

// Behavioural: restart with objectives already open.
let prev = new Set<string>(['objectives-opened']);
let opened: string[] = [];
let r = edgeOpenedFlags(prev,
  [[true, 'objectives-opened'], [false, 'provinces-opened']],
  opened);
ok('already-open panel does not re-latch after restart',
  r.fresh.length === 0, JSON.stringify(r.fresh));
prev = r.on;
r = edgeOpenedFlags(prev,
  [[false, 'objectives-opened'], [false, 'provinces-opened']],
  opened);
ok('closing latches nothing', r.fresh.length === 0);
prev = r.on;
r = edgeOpenedFlags(prev,
  [[true, 'objectives-opened'], [true, 'provinces-opened']],
  opened);
ok('real reopen edges latch both',
  r.fresh.join(',') === 'objectives-opened,provinces-opened',
  JSON.stringify(r.fresh));
opened = [...opened, ...r.fresh]; prev = r.on;
r = edgeOpenedFlags(prev,
  [[false, 'objectives-opened'], [true, 'provinces-opened']],
  opened);
prev = r.on;
r = edgeOpenedFlags(prev,
  [[true, 'objectives-opened'], [true, 'provinces-opened']],
  opened);
ok('already-latched flag never duplicates',
  r.fresh.length === 0, JSON.stringify(r.fresh));
// Dynamic flag name switch while open = new real choice.
r = edgeOpenedFlags(new Set(['theme-chosen:well']),
  [[true, 'theme-chosen:bakery']], ['theme-chosen:well']);
ok('switching chosen theme latches new flag',
  r.fresh.join(',') === 'theme-chosen:bakery',
  JSON.stringify(r.fresh));

const app = read('src/App.tsx');
for (const kind of ['land-offer', 'selection']) {
  const i = app.indexOf(`case '${kind}':`);
  const block = i === -1 ? '' : app.slice(i, i + 420);
  ok(`${kind} Escape cancels return destination, no marker`,
    block.includes('setLastPanel(null)') &&
    block.includes('setSelectedCubeId(null)') &&
    !block.includes('markEscapePanelClose'), block);
}
ok('latch effect uses edge law with prev ref',
  app.includes('edgeOpenedFlags(openedPrevRef.current') &&
  app.includes('openedPrevRef.current = r.on'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
