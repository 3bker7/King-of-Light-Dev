// V3.577: explainFoodShortage blamed a degraded stopped producer on
// missing workers (staffing now excludes degraded, V3.576) or on low
// production, never naming the maintenance stop — and a degraded
// producer listed before a standing one hid the standing producer.
// Same class as V3.552-V3.576: a stopped building serves no one and
// the player-facing cause must name the real root.
import { GAME_VERSION } from '../src/game/updateGuard';
import { explainFoodShortage } from '../src/game/foodChannel';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.577', parseFloat(GAME_VERSION.slice(1)) >= 3.577, GAME_VERSION);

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

// Only a degraded farm: cause names the maintenance stop, not workers.
{
  const farm = cube({ id: 10, themeId: 'farm' as ThemeId, degraded: true });
  const cause = explainFoodShortage({
    good: 'crops', cubes: [farm], warehouse: emptyWarehouse,
    chains: s.chains, posList: [], staffedSlots: new Set(),
  });
  ok('degraded farm named maintenance stop',
    cause.sentenceAr.includes('صيانة'), cause.sentenceAr);
  ok('degraded farm not blamed on workers',
    !cause.sentenceAr.includes('عمال'), cause.sentenceAr);
  ok('root is farm', cause.rootThemeId === 'farm', String(cause.rootThemeId));
}

// Degraded farm first, standing unstaffed farm second: the standing
// one is the producer read, so the cause is its missing crew.
{
  const stopped = cube({ id: 10, themeId: 'farm' as ThemeId, degraded: true });
  const standing = cube({ id: 11, themeId: 'farm' as ThemeId });
  const cause = explainFoodShortage({
    good: 'crops', cubes: [stopped, standing], warehouse: emptyWarehouse,
    chains: s.chains, posList: [], staffedSlots: new Set(),
  });
  ok('standing farm read past degraded one',
    cause.sentenceAr.includes('عمال') && !cause.sentenceAr.includes('صيانة'),
    cause.sentenceAr);
}

// Control: standing staffed farm, empty warehouse — low production.
{
  const farm = cube({ id: 10, themeId: 'farm' as ThemeId });
  const cause = explainFoodShortage({
    good: 'crops', cubes: [farm], warehouse: emptyWarehouse,
    chains: s.chains, posList: [],
    staffedSlots: new Set([makeSlotKey(10, 0)]),
  });
  ok('control low production', cause.sentenceAr.includes('لم يُنتج'),
    cause.sentenceAr);
}

console.log(fails ? `${fails} FAIL` : 'v3577 ok');
if (fails) process.exit(1);
