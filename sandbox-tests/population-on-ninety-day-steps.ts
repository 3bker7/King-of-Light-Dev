// The population reading on the game's own offline path, stepped at the path's own cap.
// UNITS, checked against the engine's own definitions in src/game/clock.ts: one tick is 24 game seconds, one game day is
// 3,600 ticks (86,400 game seconds), the offline path simulates at most 90 real hours per call and the game counts one real
// hour as one game day (MAX_OFFLINE_REAL_SECONDS = 90 * 3_600, MAX_OFFLINE_GAME_DAYS = 90). So one step here is 90 game
// days, and four steps are one game year of 360 days.
// Resumable: SAVE=<file> STEP_FROM=<step> STEP_TO=<step>; the log is one line per step with the game month it reaches.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const BASE = 1767225600000;
const STEP_MS = 90 * 3600 * 1000; // 90 real hours = 90 game days, the path's own cap
const seed = Number(process.env.SEED ?? 4242);
const SAVE = process.env.SAVE ?? '';
const FROM = Number(process.env.STEP_FROM ?? 0);
const TO = Number(process.env.STEP_TO ?? 4);
const LOG = process.env.LOG ?? '';

let s: any = createFreshGameState(BASE, seed, createSeededRng(seed));
const at = (col: number, row: number) => s.cubes.find((c: any) => c.col === col && c.row === row);
s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } } as any);
for (const [col, row, themeId] of [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']] as any[]) {
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: at(col, row).id, themeId, now: BASE } as any);
}
s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 } as any);
let savedAt = BASE;
let persisted = serializeGameState(s, savedAt);
if (SAVE && FROM > 0) {
  const raw = JSON.parse(readFileSync(SAVE, 'utf8'));
  persisted = raw.persisted; savedAt = raw.savedAt;
  s = hydrateGameState(simulateOfflineProgress(persisted, savedAt).restored);
}
for (let step = FROM + 1; step <= TO; step++) {
  const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + STEP_MS);
  s = hydrateGameState(restored);
  savedAt += STEP_MS;
  persisted = serializeGameState(s, savedAt);
  const r: any = awayReport ?? {};
  const c = r.populationCauses ?? {};
  const gameMonth = step * 3; // 90 game days = 3 game months of 30 days
  const line = `seed${seed} step=${step} gameMonth=${gameMonth} gameYear=${(gameMonth / 12).toFixed(2)} pop=${s.population} citizens=${s.citizens.length} capped=${String(r.wasCapped)} births=${String(c.births)} arrivals=${String(c.arrivals)} deaths=${String(c.deaths)} emigrated=${String(c.emigrated)} gold=${Number(s.gold).toFixed(0)}`;
  if (LOG) appendFileSync(LOG, line + '\n');
  console.log(line);
  if (SAVE) writeFileSync(SAVE, JSON.stringify({ persisted, savedAt }), 'utf8');
}
