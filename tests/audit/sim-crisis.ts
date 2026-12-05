// Crisis probes — Workstream 1 audit. Uses a mature serialized state (/tmp/sim-mature.json).
import { hydrateGameState } from '../../repo/src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../../repo/src/game/save';
import { readFileSync } from 'node:fs';
import type { GameState } from '../../repo/src/game/types';

const MONTH_MS = 30 * 3600 * 1000;
const saved = JSON.parse(readFileSync('/tmp/sim-mature.json', 'utf8'));
const base: GameState = hydrateGameState(saved);
const wg = (s: GameState) => Math.round(s.gold + s.citizens.reduce((a, c) => a + c.wealth, 0) + (s.palaceOfPeople?.gold ?? 0) + (s.peoplesBank?.gold ?? 0));
const food = (s: GameState) => { const w = s.warehouse; return w.fish + w.crops + w.wheat + w.fruit + w.meat + w.bread; };
console.log('BASE', JSON.stringify({ pop: base.population, gold: Math.round(base.gold), worldGold: wg(base), sat: base.satisfaction, food: food(base), totalMonths: base.totalMonths }));

// (a) 90-day offline return: one simulateOfflineProgress call at +90 days (== MAX_OFFLINE cap)
{
  const t0 = 1_700_000_000_000;
  const persisted = serializeGameState(base, t0);
  const { restored, awayReport } = simulateOfflineProgress(persisted, t0 + 90 * 3600 * 1000);
  const after = hydrateGameState(restored);
  console.log('OFFLINE90', JSON.stringify({ awayReport, popBefore: base.population, popAfter: after.population, popDelta: after.population - base.population, goldBefore: Math.round(base.gold), goldAfter: Math.round(after.gold), worldGoldBefore: wg(base), worldGoldAfter: wg(after), satBefore: base.satisfaction, satAfter: after.satisfaction, foodBefore: food(base), foodAfter: food(after), totalMonthsBefore: base.totalMonths, totalMonthsAfter: after.totalMonths }));
}

// (b) famine: strip all food production themes + empty food stocks, then 6 monthly offline steps
{
  let s: GameState = {
    ...base,
    cubes: base.cubes.map((c) => {
      const strip = (t: string | null | undefined) => (t && ['farm', 'wheat_farm', 'sea', 'orchard', 'pasture', 'bakery', 'mill'].includes(t) ? null : t);
      return { ...c, themeId: strip(c.themeId) as never, secondThemeId: strip(c.secondThemeId) as never };
    }),
    warehouse: { ...base.warehouse, fish: 0, crops: 0, wheat: 0, fruit: 0, meat: 0, bread: 0, flour: 0 },
    citizens: base.citizens.map((c) => ({ ...c, jobCubeId: null, jobThemeId: null })),
  };
  let now = 1_700_000_000_000;
  const tot = { births: 0, arrivals: 0, deaths: 0, emigrated: 0 };
  const monthly: unknown[] = [];
  for (let m = 1; m <= 6; m++) {
    const persisted = serializeGameState(s, now);
    const { restored, awayReport } = simulateOfflineProgress(persisted, now + MONTH_MS);
    s = hydrateGameState(restored); now += MONTH_MS;
    if (awayReport?.populationCauses) { const pc = awayReport.populationCauses; tot.births += pc.births; tot.arrivals += pc.arrivals; tot.deaths += pc.deaths; tot.emigrated += pc.emigrated; }
    monthly.push({ m, pop: s.population, sat: s.satisfaction, gold: Math.round(s.gold), food: food(s), causes: awayReport?.populationCauses ?? null });
  }
  console.log('FAMINE', JSON.stringify({ popBefore: base.population, popAfter: s.population, satBefore: base.satisfaction, satAfter: s.satisfaction, totals: tot, monthly }));
}
