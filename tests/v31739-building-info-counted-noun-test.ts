// V3.1739 — building info cards printed fixed counted forms:
// theater «2 عمال», house/hotel «5 إقامة», smith/workshop
// «2 أداة», restaurant «2 وجبة», cafe «2 مشروب», while 2 takes
// the dual and 3-10 the plural. Now via counted helpers.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1739, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31739-building-info-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const tools = helpers.toolsCountAr as ((n: number) => string) | undefined;
const meals = helpers.mealsCountAr as ((n: number) => string) | undefined;
const drinks = helpers.drinksCountAr as ((n: number) => string) | undefined;
const stays = helpers.staysCountAr as
  ((n: number, kind: 'دائمة' | 'مؤقتة') => string) | undefined;

ok('tools forms', !!tools
  && tools(1) === '1 أداة' && tools(2) === '2 أداتان'
  && tools(3) === '3 أدوات' && tools(11) === '11 أداة',
  tools ? [1, 2, 3, 11].map(tools).join(' / ') : 'helper missing');
ok('meals forms', !!meals
  && meals(1) === '1 وجبة' && meals(2) === '2 وجبتان'
  && meals(3) === '3 وجبات' && meals(11) === '11 وجبة',
  meals ? [1, 2, 3, 11].map(meals).join(' / ') : 'helper missing');
ok('drinks forms', !!drinks
  && drinks(1) === '1 مشروب' && drinks(2) === '2 مشروبان'
  && drinks(3) === '3 مشروبات' && drinks(11) === '11 مشروبًا',
  drinks ? [1, 2, 3, 11].map(drinks).join(' / ') : 'helper missing');
ok('stays forms', !!stays
  && stays(1, 'دائمة') === '1 إقامة دائمة'
  && stays(2, 'دائمة') === '2 إقامتان دائمتان'
  && stays(5, 'دائمة') === '5 إقامات دائمة'
  && stays(5, 'مؤقتة') === '5 إقامات مؤقتة'
  && stays(11, 'مؤقتة') === '11 إقامة مؤقتة',
  stays ? [1, 2, 5, 11].map((n) => stays(n, 'دائمة')).join(' / ')
    : 'helper missing');

const diff = (id: Parameters<typeof getBuildingInfo>[0]) =>
  getBuildingInfo(id)?.difference ?? '';
const effects = (id: Parameters<typeof getBuildingInfo>[0]) =>
  (getBuildingInfo(id)?.kingdomEffects ?? []).join('\n');

ok('theater workers dual', diff('theater').includes('المسرح 2 عاملان.')
  && !diff('theater').includes('2 عمال'), diff('theater'));
ok('shop worker singular', diff('shop').includes('1 عامل.')
  && diff('grand_market').includes('3 عمال.'), diff('shop'));
ok('house stays plural', diff('house').includes('البيت يؤوي 5 إقامات دائمة.')
  && diff('house').includes('الفندق يؤوي 5 إقامات مؤقتة'),
  diff('house'));
ok('tools dual', diff('blacksmith').includes('2 أداتان')
  && diff('workshop').includes('2 أداتان')
  && diff('carpenter').includes('1 أداة'), diff('blacksmith'));
ok('meal and drink dual', diff('restaurant').includes('2 وجبتان')
  && diff('restaurant').includes('2 مشروبان'), diff('restaurant'));
ok('clinic counted', effects('clinic').includes('تعالج 12 مريضًا')
  && effects('clinic').includes('دواء 24 وحدة'), effects('clinic'));
for (const line of [
  ...diff('theater').split('\n'),
  ...diff('house').split('\n'),
  ...diff('restaurant').split('\n'),
]) ok(`line under 12 words: ${line}`, words(line) < 12, line);

const src = readFileSync('src/game/buildingInfo.ts', 'utf8');
ok('source counted', src.includes('workersCountAr(THEMES.theater.workers)')
  && src.includes('staysCountAr(HOUSE_CAPACITY')
  && src.includes('toolsCountAr(b.outputAmount')
  && src.includes('mealsCountAr(THEMES.restaurant.outputAmount')
  && !src.includes('${THEMES.theater.workers} عمال')
  && !src.includes('${HOUSE_CAPACITY} إقامة'));

let state = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
