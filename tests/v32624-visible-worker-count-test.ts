// V3.2624 — seated workers are claimed at their real
// seat count before townsfolk fill the 36-body cap
// (within workerCap; claim order across workplaces is
// a separate recorded gap). The staffed
// pass capped each workplace at two bodies and the sea
// at one, although THEMES seats two fishers and three
// workers at coal/iron/copper/gold mines, workshop,
// grand_market and hotel. The extra real worker only
// appeared after every non-worker had been claimed, so
// his workplace looked short-handed while townsfolk
// filled the street. Owner law 2026-12-23: workers
// inside or right beside their workplace, real people
// with real logic. The count now follows the theme's
// real seats; bodies still bind only to registered
// working citizens at that cube/theme, and the global
// cap plus child reserve still bound the total.
import { readFileSync } from 'node:fs';
import { THEMES } from '../src/game/constants';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2624', num(GAME_VERSION) >= 2624,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32624-visible-worker-count-test.ts'"));

const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('staffed pass reads visibleWorkerCount',
  src.includes(
    'visibleWorkerCount(entry.themeId, def.workers)'));
ok('no sea-one or two-body workplace cap remains',
  !src.includes("entry.themeId === 'sea' ? 1") &&
  !src.includes('Math.min(2, Math.max(1, def.workers))'));
ok('body still binds to a real seated citizen',
  src.includes('this.workingIds.has(c.id)') &&
  src.includes('c.jobCubeId === ws.spot.cubeId') &&
  src.includes('c.jobThemeId === ws.spot.themeId'));
ok('global cap and child reserve still bound workers',
  src.includes('Math.min(\n      MAX_VISIBLE_AGENTS') &&
  src.includes('visibleChildReserve(targetCount, availableChildCount)') &&
  src.includes('desiredSpecs.length >= workerCap'));

const mod: any = await import('../src/world3d/peopleAgents');
const count = mod.visibleWorkerCount as
  ((theme: string, workers: number) => number) | undefined;
ok('visibleWorkerCount exported', typeof count === 'function');
const visible = (theme: string) =>
  count?.(theme, THEMES[theme as keyof typeof THEMES].workers);

// The proven short-handed workplaces.
ok('sea shows both seated fishers', visible('sea') === 2,
  String(visible('sea')));
for (const theme of ['coal_mine', 'iron_mine', 'copper_mine',
  'gold_mine', 'workshop', 'grand_market', 'hotel']) {
  ok(`${theme} shows all three seated workers`,
    visible(theme) === 3, String(visible(theme)));
}
// Neighbours keep their real seat count, never invented.
for (const theme of ['palace', 'farm', 'bakery', 'mill',
  'shop', 'blacksmith', 'apiary', 'jeweler']) {
  ok(`${theme} visible count equals its seats`,
    visible(theme) ===
      THEMES[theme as keyof typeof THEMES].workers,
    String(visible(theme)));
}
for (const [theme, def] of Object.entries(THEMES)) {
  if (def.workers > 0) {
    ok(`${theme} every seat can stand at work`,
      count?.(theme, def.workers) === def.workers,
      String(count?.(theme, def.workers)));
  }
}
ok('zero seats invent no body', count?.('house', 0) === 0);
ok('negative seats invent no body', count?.('house', -2) === 0);
ok('non-finite seats invent no body',
  count?.('house', Number.NaN) === 0);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
