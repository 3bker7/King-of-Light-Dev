// V3.443 — Instinct V3.441 findings, checked literally:
// 1. Crown dead on V3.441 — that build predates the V3.442 rail
//    z-[60] raise; handler itself selects the real palace cube.
//    Asserted here so the wiring cannot silently regress; live
//    retest on >= V3.442 still owed by Instinct.
// 2. «ارجع: البحث» emptied field/results — picking a result and
//    Escape both cleared the query. Now only the explicit X clears.
// 3. Bridge build/demolish work, but demolition toast unseen at
//    0/+3/+7s (third confirmation): the reducer always emitted it,
//    yet Toasts carried no role="status"/aria-live, so no status
//    watch or screen reader ever heard the verdict. Fixed.
// 4. v3384 flake root-caused in its own file (random founding job
//    inherited by clones); deterministic eligibility there.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok(!dock.includes('searchCloseSignal') &&
   readFileSync('src/App.tsx', 'utf8').includes('setSearchPanelOpen(false);'),
  'Escape close (App-owned search state, V3.446) keeps query for return');
ok(!/onClick=\{\(\) => \{\s*\/\/ V3\.443[^\}]*setSearchQuery\(''\)/.test(dock) &&
   dock.includes('keep the query — «ارجع: البحث»'),
  'picking a result keeps search query for return');
ok(dock.includes("aria-label=\"إغلاق البحث\" onClick={() => { setSearchOpen(false); setSearchQuery(''); }}"),
  'explicit X still clears the query');

const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok(toasts.includes('role="status"') && toasts.includes('aria-live="polite"'),
  'every toast announces via role=status aria-live');

const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('relative z-[60]') && app.includes('onToggleKingdom={handleToggleKingdom}'),
  'crown rail above header layers, handler wired (V3.442, retest owed)');
// Instinct V3.442: crown still dead alone/with menu/with land panel.
// Desktop+mobile twins shared aria-labels; only current layout renders.
ok(dock.includes('{!isNarrow && (') && dock.includes('{isNarrow && (') &&
   app.includes('isNarrow={isNarrow}'),
  'only one crown/search twin renders per layout');
// ChatGPT V3.442: claim funding explanation contradicted grant law.
const openGoals = readFileSync('src/game/openGoals.ts', 'utf8');
ok(!openGoals.includes('تمويل ذهب المواطنين واحتياطي العملات من خزينة المملكة') &&
   openGoals.includes('تمويل الجائزة منحة من اللعبة') && openGoals.includes('من غير خصم من الخزينة'),
  'claim funding explanation matches grant law, no treasury deduction');

// Execution: demolishing a bridge emits the named verdict toast.
const T0 = 1_700_000_000_000;
let sim: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
const sea = sim.cubes.find((c) => c.owner !== 'player') ?? sim.cubes[0];
sim = {
  ...sim,
  bridges: [{ id: 99, kind: 'wooden', row: sea.row, col: sea.col, dir: 'E' }],
} as GameState;
const after = gameReducer(sim, { type: 'DEMOLISH_BRIDGE', cubeId: sea.id } as never);
ok((after.bridges ?? []).length === 0, 'bridge demolished');
ok(after.toasts.some((t) => t.kind === 'action-success' && t.message.includes('اتهد')),
  'demolition verdict toast emitted', after.toasts.map((t) => t.message));

// One-minute live simulation stays healthy.
let run: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) run = gameReducer(run, { type: 'TICK' } as never);
ok(run.citizens.length > 0 && Number.isFinite(run.gold),
  'one-minute simulation healthy', { pop: run.citizens.length, gold: run.gold });

if (failures > 0) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3443 search return + toast status: all ok');
