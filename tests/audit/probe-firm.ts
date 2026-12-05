// Focused conservation probe: GREEDY × 60 months, printing the signed
// silver-value drift EVERY month plus the month's population causes
// and estate settlements, to locate the exact month (and likely the
// exact flow) behind any nonzero drift the م8 battery reports.
const { createFreshGameState, gameReducer, hydrateGameState } = await import('../../repo/src/game/gameState');
const { serializeGameState, simulateOfflineProgress } = await import('../../repo/src/game/save');
type GameState = import('../../repo/src/game/types').GameState;
type ThemeId = import('../../repo/src/game/types').ThemeId;

const MONTH_MS = 30 * 3600 * 1000;
const cfg = {
  id: 'GREEDY', seedNow: 5005, tax: { mode: 'take' as const, percent: 30 },
  buildPriority: ['well', 'farm', 'house', 'clinic', 'school', 'mosque', 'sea', 'warehouse_bldg'] as ThemeId[], landPerMonth: 4,
  buyFoodBelow: 25, sellAbove: 150, materialSpend: true,
  start: { gold: 1500, crops: 20, water: 10, wealthMult: 1, reputation: 50 },
};
function worldGold(s: GameState): number {
  const cit = s.citizens.reduce((a, c) => a + (c.wealth || 0), 0);
  return s.gold + cit + (s.palaceOfPeople?.gold ?? 0) + (s.peoplesBank?.gold ?? 0);
}
function worldSilverValue(s: GameState): number {
  // The inheritance suite's definition: heldEstates is a custody memo
  // inside palace gold (never added); the palace silver purse counts.
  let v = worldGold(s) * 100;
  v += s.citizens.reduce((a, c) => a + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0))), 0);
  v += Math.max(0, Math.floor(s.treasurySilver ?? 0));
  v += Math.min(99, Math.max(0, Math.floor(s.palaceOfPeople?.silver ?? 0)));
  v += Object.values(s.inheritanceTrustsSilver ?? {}).reduce((a, x) => a + Math.max(0, Math.floor(x)), 0);
  return v;
}
function policy(s: GameState): GameState {
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: cfg.tax.mode, percent: cfg.tax.percent });
  if (cfg.materialSpend && s.gold > 200) s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 4, stone: 2 } });
  if (cfg.landPerMonth > 0 && s.gold > 150) {
    const owned = new Set(s.cubes.filter((c) => c.owner === 'player').map((c) => c.id));
    const cand = s.cubes.filter((c) => c.owner !== 'player' && c.owner !== 'bank' && [...owned].some((id) => { const o = s.cubes[id]; return Math.max(Math.abs(o.row - c.row), Math.abs(o.col - c.col)) <= 1; })).slice(0, cfg.landPerMonth).map((c) => c.id);
    if (cand.length) s = gameReducer(s, { type: 'BUY_CUBES_BULK', cubeIds: cand });
  }
  for (const themeId of cfg.buildPriority) {
    const empty = s.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== s.cubes.find((x) => x.themeId === 'palace')?.id);
    if (!empty) break;
    const before = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: empty.id, themeId });
    const after = s.cubes.filter((c) => c.themeId === themeId || c.secondThemeId === themeId).length;
    if (after === before) continue;
  }
  const w = s.warehouse;
  const food = w.fish + w.crops + w.wheat + w.fruit + w.bread + w.lamb + w.beef;
  if (food > cfg.sellAbove && s.warehouse.crops > 10) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'sell', quantity: 10 });
  if (food < cfg.buyFoodBelow && s.gold > 60) s = gameReducer(s, { type: 'TRADE_RESOURCE', resource: 'crops', side: 'buy', quantity: 10 });
  return s;
}

let s: GameState = {
  ...createFreshGameState(cfg.seedNow),
  gold: cfg.start.gold, reputation: cfg.start.reputation,
  warehouse: { ...createFreshGameState(cfg.seedNow).warehouse, crops: cfg.start.crops, water: cfg.start.water },
};
s = { ...s, citizens: s.citizens.map((c) => ({ ...c, wealth: Math.round(c.wealth * cfg.start.wealthMult) })) };
s = { ...s, cubes: s.cubes.map((c) => (c.row <= 2 && c.col <= 3 ? { ...c, owner: 'player' as const } : c)) };
s = { ...s, citizenWealth: s.citizens.reduce((a, c) => a + c.wealth, 0) };
const startSilver = worldSilverValue(s);
let now = 1_700_000_000_000;
let prev = 0;
const purse = (c: { wealth: number; wageSilver?: number }) => Math.floor(c.wealth) * 100 + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0)));
for (let m = 1; m <= 60; m++) {
  s = policy(s);
  const before = s;
  const beforeById = new Map(before.citizens.map((c) => [c.id, c]));
  const persisted = serializeGameState(s, now);
  const { restored, awayReport } = simulateOfflineProgress(persisted, now + MONTH_MS);
  s = hydrateGameState(restored);
  now += MONTH_MS;
  const drift = worldSilverValue(s) - startSilver;
  const pc = awayReport?.populationCauses;
  if (drift !== prev) {
    const afterIds = new Set(s.citizens.map((c) => c.id));
    const departed = before.citizens.filter((c) => !afterIds.has(c.id)).map((c) => ({ id: c.id, purse: purse(c), wealth: c.wealth, frac: c.wageSilver ?? 0 }));
    const custody = (st: GameState) => (st.palaceOfPeople?.heldEstates ?? 0) * 100 + (st.palaceOfPeople?.silver ?? 0);
    console.log(`month ${m}: drift ${prev} -> ${drift} (Δ ${drift - prev}) causes=${JSON.stringify(pc)}`);
    console.log(`  departed=${JSON.stringify(departed)}`);
    console.log(`  treasurySilver ${before.treasurySilver ?? 0} -> ${s.treasurySilver ?? 0}; treasuryGold ${before.gold} -> ${s.gold}`);
    console.log(`  palaceCustodySilver ${custody(before)} -> ${custody(s)}; palaceGold ${before.palaceOfPeople?.gold} -> ${s.palaceOfPeople?.gold}`);
    console.log(`  bankGold ${before.peoplesBank?.gold} -> ${s.peoplesBank?.gold}; trusts ${JSON.stringify(before.inheritanceTrustsSilver)} -> ${JSON.stringify(s.inheritanceTrustsSilver)}`);
    console.log(`  estates settled=${s.lastMonthStats?.estatesSettled ?? '?'} toHeirs=${s.lastMonthStats?.inheritanceToHeirs ?? '?'} toPalace=${s.lastMonthStats?.inheritanceToPalace ?? '?'}`);
    void beforeById;
  }
  prev = drift;
}
console.log(`FINAL drift=${prev} silver (start ${startSilver})`);
