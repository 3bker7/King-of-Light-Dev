// Does the game's own path hold a population? The gate's own construction, run month by month through the game's
// offline path, population read every year. If this holds and my certification harness empties, the harness is the fault.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { readFileSync, writeFileSync } from 'node:fs';
import { createSeededRng } from '../src/game/rng';
import { ageYears } from '../src/game/citizens';

const BASE = 1767225600000, STEP_MS = 30 * 3600 * 1000;
const seed = Number(process.env.SEED ?? 4242);
const months = Number(process.env.MONTHS ?? 60);
let s: any = createFreshGameState(BASE, seed, createSeededRng(seed));
const at = (col: number, row: number) => s.cubes.find((c: any) => c.col === col && c.row === row);
s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } } as any);
for (const [col, row, themeId] of [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']] as any[]) {
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: at(col, row).id, themeId, now: BASE } as any);
}
s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 } as any);
let savedAt = BASE;
let persisted = serializeGameState(s, savedAt);
// RESUMABLE: the game's own path costs about nine seconds a month, so a twenty-year reading cannot fit in one run.
// With SAVE=path and FROM=month this probe picks the kingdom up where the last run left it.
const SAVE = process.env.SAVE ?? '';
const FROM = Number(process.env.FROM ?? 0);
if (SAVE && FROM > 0) {
  const raw = JSON.parse(readFileSync(SAVE, 'utf8'));
  persisted = raw.persisted; savedAt = raw.savedAt;
  const { restored } = simulateOfflineProgress(persisted, savedAt);
  s = hydrateGameState(restored);
}
let births = 0, arrivals = 0, deaths = 0, emigrated = 0;
for (let m = FROM + 1; m <= months; m++) {
  const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + STEP_MS);
  s = hydrateGameState(restored);
  savedAt += STEP_MS;
  persisted = serializeGameState(s, savedAt);
  const r: any = awayReport ?? {};
  births += Number(r.births ?? 0); arrivals += Number(r.arrivals ?? 0);
  deaths += Number(r.deaths ?? 0); emigrated += Number(r.emigrated ?? 0);
  if (m % 12 === 0) {
    const adults = s.citizens.filter((c: any) => ageYears(c, s) >= 18).length;
    console.log(`YEAR ${m / 12} seed${seed} population=${s.population} citizens=${s.citizens.length} adults=${adults} births=${births} arrivals=${arrivals} deaths=${deaths} emigrated=${emigrated} treasury=${Number(s.gold).toFixed(0)}`);
  }
}
if (SAVE) writeFileSync(SAVE, JSON.stringify({ persisted, savedAt }), 'utf8');
