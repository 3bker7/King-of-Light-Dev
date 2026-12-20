// V3.936 — build menu cost is the engine cost and refusals name
// their cause; central storage cap 3000/good, built warehouse
// does not raise it. Material refusal was generic although the
// missing list is computed; the material face never named the
// 3000 cap.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { derivedBuildCost } from '../src/game/pricing';
import { THEMES, getStorageCapacityPerGood, STORAGE_BASE_PER_GOOD } from '../src/game/constants';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (l: string) => l.split(/\s+/).filter(Boolean).length;

const fresh = createFreshGameState(1_700_000_000_000);

// Displayed cost = engine cost: one function both sides, and the
// success toast deducts exactly that number.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const engine = readFileSync('src/game/gameState.ts', 'utf8');
check('dock displays derivedBuildCost', dock.includes('derivedBuildCost(id, prices)'));
check('engine charges derivedBuildCost',
  engine.includes('derivedBuildCost(action.themeId, state.prices)'));
check('every theme cost finite positive or zero',
  (Object.keys(THEMES) as ThemeId[]).every((id) => {
    const c = derivedBuildCost(id, fresh.prices);
    return Number.isFinite(c) && c >= 0;
  }));

const rich: GameState = {
  ...fresh, gold: 100000,
  objectives: fresh.objectives.map((o) =>
    o.id === 'build_farm' || o.id === 'build_sea' ? { ...o, completed: true } : o),
  cubes: fresh.cubes.map((c) =>
    c.owner === 'player' ? { ...c, themeId: null, secondThemeId: null } : c),
};
let placed: GameState | null = null;
for (const cube of rich.cubes) {
  if (cube.owner !== 'player' || cube.themeId) continue;
  const after = gameReducer(rich, { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  if (after.cubes[cube.id].themeId === 'house' ||
      after.cubes[cube.id].secondThemeId === 'house') { placed = after; break; }
}
check('house placed somewhere owned', placed !== null);
const houseCost = derivedBuildCost('house', fresh.prices);
check('success toast deducts displayed cost',
  !!placed && placed.toasts.some((t) => t.message.includes(`اتخصم ${houseCost} ذهب`)),
  placed?.toasts.map((t) => t.message).join(' | '));

// Material refusal names each missing material with have/needed.
const level2: GameState = {
  ...fresh, level: 3, gold: 100000,
  warehouse: { ...fresh.warehouse, wood: 0, stone: 0 },
};
const cube = level2.cubes.find((c) => c.owner === 'player')!;
for (const type of ['PLACE_THEME', 'PLACE_THEME_WITH_LAND'] as const) {
  const refused = gameReducer(level2, { type, cubeId: cube.id, themeId: 'mill' });
  const msg = refused.toasts.map((t) => t.message).join('\n');
  check(`${type} material refusal names wood`, msg.includes('خشب'), msg);
  check(`${type} material refusal names stone`, msg.includes('حجر'), msg);
  check(`${type} refusal segments under 12 words`,
    msg.split('\n').every((l) => words(l) < 12), msg);
  check(`${type} refusal deducts nothing`,
    refused.gold === level2.gold && refused.warehouse.wood === 0);
}

// Central cap execution + face declaration.
check('central cap is 3000 per good', STORAGE_BASE_PER_GOOD === 3000);
const withWarehouse = fresh.cubes.map((c, i) =>
  i === 0 ? { ...c, owner: 'player' as const, themeId: 'warehouse_bldg' as ThemeId } : c);
check('built warehouse does not raise central cap',
  getStorageCapacityPerGood(withWarehouse) === 3000 &&
  getStorageCapacityPerGood(fresh.cubes) === 3000);

const view = materialRequirementsView({
  themeId: 'mill', level: 2, warehouse: level2.warehouse,
  gold: 1000, prices: fresh.prices, cubes: fresh.cubes,
});
const lines = view.linesAr.join('\n');
check('material face declares 3000 cap per material',
  lines.includes('سعة المركزي 3000 وحدة لكل خامة'), lines.slice(0, 400));
check('material face declares built warehouse does not raise it',
  lines.includes('المخزن المبني ما بيرفعهاش'));
check('material face lines under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

check('version at least V3.936', Number(GAME_VERSION.split('.')[1]) >= 936, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3936 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
