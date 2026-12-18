// V3.813 — operating conditions obey under-12-words law (احمد
// 2026-12-17): the inspector joined every unmet condition into one
// visible line; a stopped restaurant reached ~28 words.
import { readFileSync } from 'node:fs';
import {
  getBuildingStore,
  getChainOperatingConditions,
  operatingConditionsLinesAr,
  STORE_CAPACITY_PER_GOOD,
} from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const s = createFreshGameState(21);
const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
const store = {
  ...getBuildingStore(s.chains, cube.id, 0),
  meal: STORE_CAPACITY_PER_GOOD,
  bread: 0,
  lamb: 0,
  beef: 0,
};
const conditions = getChainOperatingConditions({
  themeId: 'restaurant',
  store,
  warehouse: { ...s.warehouse, water: 0 },
  staffed: false,
  degraded: true,
  hasBroker: false,
});
const labels = conditions.map((c) => c.labelAr);
check('restaurant really has six unmet conditions', labels.length === 6,
  labels.join(' | '));
const oldLine = `${STRINGS.inspector.operatingConditions}: ${labels.join('، ')}`;
check('old joined line broke the law', words(oldLine) >= 12,
  `${words(oldLine)} words: ${oldLine}`);

const lines = operatingConditionsLinesAr(labels);
check('header is its own line', lines[0] === `${STRINGS.inspector.operatingConditions}:`,
  lines.join(' | '));
check('each condition is its own line', lines.length === labels.length + 1,
  lines.join(' | '));
check('every line under 12 words', lines.every((l) => words(l) < 12),
  lines.join(' | '));
check('all conditions preserved in order',
  labels.every((label, i) => lines[i + 1] === label), lines.join(' | '));
check('maintenance named', lines.some((l) => l.includes('صيانة')));
check('workers named', lines.some((l) => l.includes('عمّال')));
check('full store named', lines.some((l) => l.includes('ممتلئ')));
check('bread named', lines.some((l) => l.includes('خبز')));
check('meat named', lines.some((l) => l.includes('لحم')));
check('water named', lines.some((l) => l.includes('مياه')));

check('empty conditions give no lines',
  operatingConditionsLinesAr([]).length === 0);
check('blank conditions dropped, real kept',
  operatingConditionsLinesAr(['', '  ', 'مياه في مخزن المملكة']).length === 2);

const source = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
check('inspector renders helper lines as blocks',
  source.includes('operatingConditionsLinesAr(operatingConditions)'));
check('old joined conditions line gone',
  !source.includes("operatingConditions.join('، ')"));
check('version is V3.813', GAME_VERSION === 'V3.813', GAME_VERSION);

console.log(`\n==== V3.813 OPERATING CONDITIONS LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
