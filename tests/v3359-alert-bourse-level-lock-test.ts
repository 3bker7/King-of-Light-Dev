// V3.359 — alert bourse routes respect the level-2 lock: at
// level 1 the shortage instant-buy bought around the lock every
// other surface names (panel, advisor gate, material card,
// TRADE_RESOURCE), and «فتح البورصة» silently opened nothing
// because the Inspector bourse panel is level-gated. Locked
// routes now name the reason before any press and render
// disabled; the engine refuses BUY_MATERIALS below level 2 with
// the reason and deducts nothing. No numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { alertRoutes, deriveBuildingAlerts } from '../src/game/buildingAlerts';
import { mainObjectiveLevelFromState } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.359 (${GAME_VERSION})`);

const fresh = createFreshGameState(1_700_000_000_000, 11);
ok(mainObjectiveLevelFromState(fresh) === 1, 'fresh kingdom is level 1');

// Engine: instant buy below level 2 refuses, deducts nothing.
const refused = gameReducer(fresh, { type: 'BUY_MATERIALS', items: { flour: 5 } });
ok(refused.warehouse.flour === fresh.warehouse.flour &&
  refused.gold === fresh.gold &&
  refused.toasts.some((t) => t.message.includes('البورصة تفتح في المستوى 2')),
  'level-1 BUY_MATERIALS refused with reason, nothing deducted',
  { flour: refused.warehouse.flour, gold: refused.gold });

// Engine: at level 2 the same buy works as before.
const level2 = { ...fresh, level: 2 } as GameState;
const bought = gameReducer(level2, { type: 'BUY_MATERIALS', items: { flour: 5 } });
ok(bought.warehouse.flour === fresh.warehouse.flour + 5 && bought.gold < fresh.gold,
  'level-2 BUY_MATERIALS buys as before',
  { flour: bought.warehouse.flour, gold: bought.gold });

// Routes: shortage instant-buy locked at level 1, open at 2/dev.
const cube = fresh.cubes.find((c) => c.owner === 'player')!;
cube.themeId = 'bakery';
cube.shortage = 'no_flour';
const alerts = deriveBuildingAlerts({
  cubes: [cube], citizens: fresh.citizens, landRequests: [],
  gold: fresh.gold, prices: fresh.prices, population: fresh.population,
  totalMonths: 0, warehouse: { ...fresh.warehouse, flour: 0, water: 99 },
});
const shortage = alerts.find((a) => a.kind === 'shortage')!;
const lockedBuy = alertRoutes(shortage, 1).find((r) => r.id === 'bourse')!;
ok(Boolean(lockedBuy.lockedReasonAr) &&
  lockedBuy.labelAr.includes('مقفول') &&
  lockedBuy.hintAr.includes('تفتح في المستوى 2') &&
  lockedBuy.resource === undefined,
  'level-1 shortage buy route locked with reason named', lockedBuy);
const openBuy = alertRoutes(shortage, 2).find((r) => r.id === 'bourse')!;
ok(!openBuy.lockedReasonAr && openBuy.resource === 'flour' && (openBuy.quantity ?? 0) >= 1,
  'level-2 shortage buy route open with resource', openBuy);
const devBuy = alertRoutes(shortage, 1, true).find((r) => r.id === 'bourse')!;
ok(!devBuy.lockedReasonAr && devBuy.resource === 'flour',
  'developer shortage buy route open', devBuy);
// Non-bourse routes stay open at level 1.
ok(alertRoutes(shortage, 1).filter((r) => r.id !== 'bourse')
  .every((r) => !r.lockedReasonAr),
  'build/request/go routes stay open at level 1');

// Routes: «فتح البورصة» locked with reason at level 1 on every
// kind that offers it; open at level 2.
for (const kind of ['degraded', 'project_waiting'] as const) {
  const alert = { ...shortage, kind, missingResource: null, upkeepPayer: 'crown' as const };
  const locked = alertRoutes(alert, 1).find((r) => r.id === 'bourse')!;
  ok(Boolean(locked.lockedReasonAr) && locked.hintAr.includes('مش هيفتحها'),
    `${kind} open-bourse route locked with reason at level 1`, locked);
  const open = alertRoutes(alert, 2).find((r) => r.id === 'bourse')!;
  ok(!open.lockedReasonAr && open.labelAr === 'فتح البورصة',
    `${kind} open-bourse route open at level 2`, open);
}
const noRes = { ...shortage, missingResource: null };
ok(Boolean(alertRoutes(noRes, 1).find((r) => r.id === 'bourse')?.lockedReasonAr),
  'covered-shortage open-bourse route locked at level 1');

// One minute of real ticks: invariant holds.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
ok(sim.population === sim.citizens.length,
  '60 ticks keep population === citizens',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: Inspector passes level/developer and disables locked.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok(inspector.includes('alertRoutes(alert, playerLevelFromState(state), isDeveloper)') &&
  inspector.includes('disabled={Boolean(route.lockedReasonAr)}'),
  'Inspector passes level/developer and disables locked routes');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3359 alert bourse level lock: all ok');
