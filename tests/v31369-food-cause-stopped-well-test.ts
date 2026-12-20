// V3.1369: explainFoodShortage told the player «ابنِ بئرًا» when a
// producer stood idle for lack of water even when a well already
// stood maintenance-stopped — the advisor opens the stopped well
// first (V3.1304) and stored water without a standing well reaches
// nobody (V3.1324), so the cause must name the stopped well.
import { GAME_VERSION } from '../src/game/updateGuard';
import { explainFoodShortage } from '../src/game/foodChannel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { Cube, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (c) pass++; else { fail++; console.log('FAIL', n, d); }
};
ok('version >=V3.1369', parseFloat(GAME_VERSION.slice(1)) >= 3.1369, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}

const s = createFreshGameState();
const emptyWarehouse = { ...s.warehouse, crops: 0 };
const farm = cube({ id: 10, themeId: 'farm' as ThemeId, shortage: 'no_water' } as Partial<Cube>);
const staffed = new Set([makeSlotKey(10, 0)]);

function cause(cubes: Cube[]) {
  return explainFoodShortage({
    good: 'crops', cubes, warehouse: emptyWarehouse,
    chains: s.chains, posList: [], staffedSlots: staffed,
  });
}

// Stopped well in slot 0: name it, never advise building another.
{
  const well = cube({ id: 20, themeId: 'well' as ThemeId, degraded: true });
  const c = cause([farm, well]);
  ok('stopped well named', c.sentenceAr.includes('البئر واقف صيانة'), c.sentenceAr);
  ok('stopped well not build advice', !c.sentenceAr.includes('ابنِ بئر'), c.sentenceAr);
}

// Stopped well in slot 1: same truth.
{
  const well = cube({ id: 21, secondThemeId: 'well' as ThemeId, degraded: true });
  const c = cause([farm, well]);
  ok('slot-1 stopped well named', c.sentenceAr.includes('البئر واقف صيانة'), c.sentenceAr);
  ok('slot-1 stopped well not build advice', !c.sentenceAr.includes('ابنِ بئر'), c.sentenceAr);
}

// No well at all: build advice stays.
{
  const c = cause([farm]);
  ok('no well keeps build advice', c.sentenceAr.includes('ابنِ بئرًا'), c.sentenceAr);
}

// Operating well beside a stopped one: water reaches people, the
// shortage is amount — build advice stays.
{
  const live = cube({ id: 22, themeId: 'well' as ThemeId });
  const stopped = cube({ id: 23, themeId: 'well' as ThemeId, degraded: true });
  const c = cause([farm, live, stopped]);
  ok('operating well keeps build advice', c.sentenceAr.includes('ابنِ بئرًا'), c.sentenceAr);
}

for (const c of [cause([farm, cube({ id: 20, themeId: 'well' as ThemeId, degraded: true })]),
  cause([farm])]) {
  for (const part of c.sentenceAr.split('\n')) {
    ok('line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31369 ok ${pass}/${pass}`);
if (fail) process.exit(1);
