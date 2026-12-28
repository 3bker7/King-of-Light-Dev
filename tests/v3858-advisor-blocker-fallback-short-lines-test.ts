// V3.858 — advisor daily-brief fallback for chain buildings with
// no BLOCKER_SENTENCES entry (glass furnace and the newer chains):
// conditions were joined with '، ' into one visual line reaching
// 12 words and never naming the building (احمد law 2026-12-17:
// full details under 12 words). Fallback now names the building,
// then each condition on its own short line.
import { readFileSync } from 'node:fs';
import {
  getBuildingStore,
  getChainOperatingConditions,
} from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const s = createFreshGameState(21);
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
const conditions = getChainOperatingConditions({
  themeId: 'glass_furnace',
  store: getBuildingStore(s.chains, cube.id, 0),
  warehouse: { ...s.warehouse, stone: 0, wood: 0 },
  staffed: false,
  degraded: false,
  hasBroker: false,
});
const labels = conditions.map((c) => c.labelAr);
check('glass furnace really has three unmet conditions', labels.length === 3,
  labels.join(' | '));
const oldLine = labels.join('، ');
check('old joined fallback reached 12 words', words(oldLine) >= 12,
  `${words(oldLine)} words: ${oldLine}`);
check('old fallback never named the building', !oldLine.includes('فرن الزجاج'),
  oldLine);
check('each condition alone is under 12 words',
  labels.every((l) => words(l) < 12), labels.join(' | '));

const advisor = readFileSync(
  new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
check('joined conditions fallback gone',
  !advisor.includes("status.conditionsAr.join('، ')"));
check('fallback names building then one condition per line',
  advisor.includes(
    "[`${themeName(themeId)} واقفة:`, ...status.conditionsAr].join('\\n')"));
check('version is V3.858', Number(GAME_VERSION.replace('V3.','')) >= 2792, GAME_VERSION);

console.log(`\n==== V3.858 ADVISOR BLOCKER FALLBACK SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
