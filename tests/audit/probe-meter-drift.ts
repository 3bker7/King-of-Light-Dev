// PROBE (Programmers' Team, B64 spec D-4): reconciles the gold-break
// diagnosis with the mega-audit's recorded ZERO drift over 5 kingdoms
// x 5,010 days. Replays the audit's own drift-probe configuration
// (GREEDY x 60 months, sim-mega policy, monthly offline steps) and
// reads EVERY month on THREE meters:
//   G = gold counters only (sim-mega's worldGold — the blind meter)
//   S = totalWorldSilver (the corrected meter, spec A)
//   P = probe-drift.ts's worldSilverValue (the audit-era instrument:
//       S + inheritanceTrustsSilver added on top)
// plus the month's deaths and the trusts total, so any movement can
// be attributed, not guessed.
const { createFreshGameState, gameReducer, hydrateGameState } = await import('../../repo/src/game/gameState');
const { serializeGameState, simulateOfflineProgress } = await import('../../repo/src/game/save');
const { totalWorldGold, totalWorldSilver } = await import('../../repo/src/game/goldLedger');
type GameState = import('../../repo/src/game/types').GameState;
type ThemeId = import('../../repo/src/game/types').ThemeId;

const MONTH_MS = 30 * 3600 * 1000;
const MONTHS = Number(process.env.PROBE_MONTHS ?? 60);
const cfg = {
  id: 'GREEDY', seedNow: 1001, tax: { mode: 'take' as const, percent: 50 },
  buildPriority: ['farm', 'sea', 'well', 'house'] as ThemeId[], landPerMonth: 1,
  buyFoodBelow: 5, sellAbove: 40, materialSpend: false,
  start: { gold: 200, crops: 20, water: 10, wealthMult: 0.5, reputation: 50 },
};
function worldGold(s: GameState): number {
  const cit = s.citizens.reduce((a, c) => a + (c.wealth || 0), 0);
  return s.gold + cit + (s.palaceOfPeople?.gold ?? 0) + (s.peoplesBank?.gold ?? 0);
}
function probeDriftValue(s: GameState): number {
  let v = worldGold(s) * 100;
  v += s.citizens.reduce((a, c) => a + Math.min(99, Math.max(0, Math.floor(c.wageSilver ?? 0))), 0);
  v += Math.max(0, Math.floor(s.treasurySilver ?? 0));
  v += Math.min(99, Math.max(0, Math.floor(s.palaceOfPeople?.silver ?? 0)));
  v += Object.values(s.inheritanceTrustsSilver ?? {}).reduce((a, x) => a + Math.max(0, Math.floor(x)), 0);
  return v;
}
function trustsTotal(s: GameState): number {
  return Object.values(s.inheritanceTrustsSilver ?? {}).reduce((a, x) => a + Math.max(0, Math.floor(x)), 0);
}
function policy(s: GameState): GameState {
  s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: cfg.tax.mode, percent: cfg.tax.percent });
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
s = { ...s, citizenWealth: s.citizens.reduce((a, c) => a + c.wealth, 0) };

const G0 = worldGold(s);
const S0 = totalWorldSilver(s);
const P0 = probeDriftValue(s);
console.log(`start: G=${G0} S=${S0} P=${P0} (S-100G=${S0 - 100 * G0}, P-S=${P0 - S0}) estates=${s.estates?.length ?? 0}`);
let now = 1_700_000_000_000;
let prevG = G0;
for (let m = 1; m <= MONTHS; m++) {
  s = policy(s);
  const persisted = serializeGameState(s, now);
  const { restored, awayReport } = simulateOfflineProgress(persisted, now + MONTH_MS);
  s = hydrateGameState(restored);
  now += MONTH_MS;
  const G = worldGold(s);
  const S = totalWorldSilver(s);
  const P = probeDriftValue(s);
  const deaths = awayReport?.populationCauses?.deaths ?? -1;
  const emig = awayReport?.populationCauses?.emigrated ?? -1;
  console.log(`m${m}: G=${G} (dG=${G - prevG}) Sdrift=${S - S0} Pdrift=${P - P0} uncounted=${S - 100 * G} trusts=${trustsTotal(s)} estates=${s.estates?.length ?? 0} deaths=${deaths} emigrated=${emig} pop=${s.population}`);
  prevG = G;
}
console.log(`FINAL: Gdrift=${worldGold(s) - G0} Sdrift=${totalWorldSilver(s) - S0} Pdrift=${probeDriftValue(s) - P0}`);
