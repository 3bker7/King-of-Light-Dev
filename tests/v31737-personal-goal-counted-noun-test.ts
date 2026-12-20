// V3.1737 — personal-goal labels/reasons printed fixed counted
// forms: «اجمع مخزون غذاء 10 وحدة», «أسكن 10 مواطنًا»,
// «ابنِ 3 مبنى خدمة», «نوّع مبانيك إلى 2 نوعًا», and the level
// view «عندك دلوقتي N أرض», while 3-10 takes plural, 2 the dual
// (genitive after بـ/إلى), 11-99 accusative singular. Now via
// counted helpers. Display only.
import { readFileSync } from 'node:fs';
import { sanitizePersonalGoalState } from '../src/game/personalGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1737, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31737-personal-goal-counted-noun-test.ts'"));

const helpers = await import('../src/game/countNounAr') as Record<string, unknown>;
const svc = helpers.serviceBuildingsCountAr as ((n: number) => string) | undefined;
const unitsBa = helpers.unitsAfterBaCountAr as ((n: number) => string) | undefined;
const typesIla = helpers.typesAfterIlaCountAr as ((n: number) => string) | undefined;

ok('service building forms', !!svc
  && svc(1) === '1 مبنى خدمة' && svc(2) === '2 مبنيا خدمة'
  && svc(3) === '3 مباني خدمة' && svc(11) === '11 مبنى خدمة',
  svc ? [1, 2, 3, 11].map(svc).join(' / ') : 'helper missing');
ok('units after ba forms', !!unitsBa
  && unitsBa(2) === '2 وحدتين' && unitsBa(3) === '3 وحدات'
  && unitsBa(11) === '11 وحدة',
  unitsBa ? [2, 3, 11].map(unitsBa).join(' / ') : 'helper missing');
ok('types after ila forms', !!typesIla
  && typesIla(2) === '2 نوعين' && typesIla(3) === '3 أنواع'
  && typesIla(11) === '11 نوعًا',
  typesIla ? [2, 3, 11].map(typesIla).join(' / ') : 'helper missing');

const label = (category: string, target: number) =>
  sanitizePersonalGoalState({
    level: 1, deferred: false, history: [], completed: 0,
    chosen: { category, target, current: 0 },
  })?.chosen?.labelAr ?? '';

const cases: Array<[string, number, string]> = [
  ['food', 10, 'اجمع مخزون غذاء 10 وحدات'],
  ['food', 2, 'اجمع مخزون غذاء 2 وحدتان'],
  ['housing', 10, 'أسكن 10 مواطنين'],
  ['work', 2, 'شغّل 2 مواطنان'],
  ['population', 11, 'اجعل سكانك 11 مواطنًا'],
  ['trade', 2, 'تاجر بـ2 وحدتين اليوم'],
  ['trade', 3, 'تاجر بـ3 وحدات اليوم'],
  ['welfare', 3, 'ابنِ 3 مباني خدمة'],
  ['welfare', 2, 'ابنِ 2 مبنيا خدمة'],
  ['buildings', 2, 'نوّع مبانيك إلى 2 نوعين'],
  ['buildings', 3, 'نوّع مبانيك إلى 3 أنواع'],
];
for (const [cat, target, want] of cases) {
  const got = label(cat, target);
  ok(`${cat} label ${target}`, got === want, got);
  ok(`${cat} label ${target} under 12 words`, words(got) < 12, got);
}

const src = readFileSync('src/game/personalGoals.ts', 'utf8');
ok('no fixed label form left',
  !src.includes('${t} وحدة') && !src.includes('${t} مواطنًا')
  && !src.includes('${t} مبنى خدمة') && !src.includes('${t} نوعًا'));
ok('reason uses counted unit', src.includes('unitCountAr(category, current)')
  && src.includes('unitCountAr(category, target)'));
ok('level view counted lands/buildings',
  src.includes('landsCountAr(ownedLands)')
  && src.includes('buildingsCountAr(level2Buildings)'));

let state = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
