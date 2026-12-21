// V3.1748 — strings faces printed a fixed counted noun for
// every count: «عن 3 يوم», «وُلد 3 من المواليد», «3 نسمة»,
// «3 خطوة», «شراء 3 وحدة», «التغطية: 3 يوم», while 3-10
// takes the plural, 2 the dual (oblique after عن/من), and a
// fraction stays singular («0.6 يوم»). Now via countedNounAr
// helpers (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1748, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31748-strings-counted-noun-test.ts'"));

const e = STRINGS.entry;
ok('away days plural', e.awayDays(3).includes('عن 3 أيام'), e.awayDays(3));
ok('away days dual oblique', e.awayDays(2).includes('عن يومين'), e.awayDays(2));
ok('away days many', e.awayDays(11).includes('عن 11 يوم'), e.awayDays(11));
ok('away births plural', e.awayBirths(3).includes('3 مواليد جدد'), e.awayBirths(3));
ok('away births dual', e.awayBirths(2).includes('2 مولودان جديدان'), e.awayBirths(2));
ok('away marriages plural', e.awayMarriages(3).includes('3 زيجات'), e.awayMarriages(3));
ok('away marriages dual', e.awayMarriages(2).includes('2 زواجان'), e.awayMarriages(2));
ok('pop grew plural', e.awayPopGrew(3).includes('3 نسمات'), e.awayPopGrew(3));
ok('pop shrank dual', e.awayPopShrank(2).includes('2 نسمتين'), e.awayPopShrank(2));
ok('population plural', e.populationLine(5).includes('5 نسمات'), e.populationLine(5));
ok('population many', e.populationLine(11).includes('11 نسمة'), e.populationLine(11));

const dist = STRINGS.inspector.distancePriceNote(3);
ok('distance steps plural', dist.includes('3 خطوات'), dist);
ok('distance steps dual',
  STRINGS.inspector.distancePriceNote(2).includes('2 خطوتان'),
  STRINGS.inspector.distancePriceNote(2));
const prog = STRINGS.inspector.villageProgress(1, 2);
ok('village progress dual oblique', prog.includes('1 يوم من يومين'), prog);

const vol = STRINGS.bourse.volumeLine(3, 2);
ok('volume units', vol.includes('شراء 3 وحدات') && vol.includes('بيع 2 وحدتين'), vol);
ok('cover days plural',
  STRINGS.marketStory.coverLabel(3).includes('3 أيام'),
  STRINGS.marketStory.coverLabel(3));
ok('cover days fraction singular',
  STRINGS.marketStory.coverLabel(0.6).includes('0.6 يوم'),
  STRINGS.marketStory.coverLabel(0.6));
const scarce = STRINGS.marketStory.scarcity('bread' as never, 3);
ok('scarcity days plural', scarce.includes('يكفي 3 أيام بس'), scarce);

for (const line of [e.awayDays(3), e.awayBirths(3), dist, vol, scarce]) {
  ok('line under 12 words', words(line) < 12, line);
}

const src = readFileSync('src/game/strings.ts', 'utf8');
const needles = [
  '${days} يوم', '${n} من المواليد', '${n} من الزيجات',
  '${n} نسمة', '${dist} خطوة', '${required} يوم',
  '${bought} وحدة', '${sold} وحدة', '${days} يوم',
  '${coverDays} يوم',
];
ok('strings face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('strings face uses helpers',
  ['sinceDaysCountAr(', 'newbornsCountAr(', 'soulsCountAr(',
   'stepsCountAr(', 'unitsObjectCountAr(', 'daysOrFractionCountAr(',
  ].every((n) => src.includes(n)));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
