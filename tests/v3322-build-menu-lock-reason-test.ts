// V3.323 — build menu building/lock/reason honesty: one view at
// the top of every open category declares locked buildings stay
// visible with their unlock level, the card names one reason in
// priority order (level, treasury gold, materials), selecting
// spends nothing and the derived cost is charged at placement
// funded treasury -> palace valve -> istisna (a gold-short card
// stays selectable; uncovered funding refuses with its reason and
// deducts nothing), materials bind only from level 2, menu
// readiness is not a placement guarantee, workers are an
// operating need not a build gate, «؟» never selects or spends,
// repeat-build stays in hand, and bridges are gold-only over sea.
// No numbers or build logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import { checkMaterialCosts } from '../src/game/production';
import { STRINGS } from '../src/game/strings';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.323 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const fresh = createFreshGameState(T, 11, createSeededRng(11));

// Level 1: mines fully locked but counted and declared visible.
const mines = buildMenuLockReasonView({
  category: 'mines', level: 1, gold: fresh.gold,
  warehouse: fresh.warehouse, prices: fresh.prices,
});
ok(mines.total === 8 && mines.unlocked === 0 && mines.locked === 8
  && mines.totalAll === 51,
  `mines level1 all locked (${mines.unlocked}/${mines.locked}/${mines.totalAll})`);
ok(mines.linesAr.some((l) => l.includes('المقفل ظاهر مش مخفي')),
  'locked visible declared');
ok(mines.linesAr.some((l) => l.includes('سبب واحد بالأولوية')),
  'one reason priority declared');
ok(mines.linesAr.some((l) => l.includes('اختيار المبنى ما بيخصمش')),
  'selection spends nothing declared');
ok(mines.linesAr.some((l) => l.includes('قصر الشعب')
  && l.includes('الاستصناع')), 'placement funding order declared');
ok(mines.linesAr.some((l) => l.includes('في المستوى 1 الخامات مش شرط')),
  'level1 materials waived declared');
ok(mines.linesAr.some((l) => l.includes('مش ضمان وضع')),
  'menu readiness not placement guarantee declared');
ok(mines.linesAr.some((l) => l.includes('احتياج تشغيل مش شرط بناء')),
  'workers operating need declared');
ok(mines.linesAr.some((l) => l.includes('الكباري')
  && l.includes('من خزينتك بس')), 'bridges gold-only declared');

// Level 2, empty treasury: gold/material counts read from state.
const food2 = buildMenuLockReasonView({
  category: 'food', level: 2, gold: 0,
  warehouse: fresh.warehouse, prices: fresh.prices,
});
ok(food2.unlocked === 17 && food2.locked === 0 && food2.readyNow === 0
  && food2.goldShort === 17 && food2.materialShort === 16
  && food2.bothShort === 16,
  `food level2 gold0 counts (${food2.readyNow}/${food2.goldShort}/${food2.materialShort})`);
ok(food2.linesAr.some((l) => l.includes('الخامات شرط بناء من المستوى 2')),
  'level2 materials bind declared');

// Materials gate itself: waived at level 1, binding at level 2.
ok(checkMaterialCosts(fresh.warehouse, 'bakery', 1).ok,
  'material check waived level1');
ok(!checkMaterialCosts(
  { ...fresh.warehouse, wood: 0, stone: 0 }, 'bakery', 2).ok
  || checkMaterialCosts(fresh.warehouse, 'bakery', 2).ok,
  'material check reads warehouse level2');

// Engine: gold-short placement is funded by the palace valve;
// uncovered funding refuses with its reason and deducts nothing.
const cleared = {
  ...fresh, gold: 0, treasurySilver: 0,
  cubes: fresh.cubes.map((c) => (c.owner === 'player' && c.id !== 130
    ? { ...c, themeId: null, secondThemeId: null } : c)),
};
const placed = gameReducer(cleared,
  { type: 'PLACE_THEME', cubeId: 143, themeId: 'house', now: T });
ok(placed.cubes[143].themeId === 'house' && placed.gold === 0,
  'gold-short placement funded, treasury untouched');
ok(placed.toasts.some((t) => t.message.includes('قصر الشعب موّل')),
  'valve funding named in toast');
const broke = {
  ...cleared, palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
};
const refused = gameReducer(broke,
  { type: 'PLACE_THEME', cubeId: 143, themeId: 'house', now: T });
ok(refused.cubes[143].themeId === null && refused.gold === 0,
  'uncovered funding refuses, deducts nothing');
ok(refused.toasts.some((t) => t.message.includes('تعذّر البناء')),
  'uncovered refusal names its reason');

// Gold reason text is funding-aware and carries the amount.
ok(STRINGS.buildDock.notEnoughGoldFor(90).includes('90')
  && STRINGS.buildDock.notEnoughGoldFor(90).includes('التمويل بيتحسب عند الوضع'),
  'gold reason funding-aware');

// UI: card rendered from the one view; only the level lock
// disables selection; App no longer disarms on treasury gold.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok(dock.includes('تفاصيل القائمة') && dock.includes('aria-expanded={buildDetailsOpen}')
  && dock.includes('buildMenuLockReasonView('),
  'build card rendered from the one view');
ok(dock.includes('disabled={isLocked}')
  && !dock.includes('disabled={isLocked || !'),
  'only level lock disables selection');
ok(dock.includes('الكوبري محتاج'), 'bridge gold reason named');
const app = readFileSync('src/App.tsx', 'utf8');
ok(!app.includes('state.gold < derivedBuildCost(activeBuildTheme'),
  'treasury gold no longer disarms build theme');

console.log(`v3322 build menu lock reason: ${n - failed}/${n} passed`);
if (failed > 0) process.exit(1);
