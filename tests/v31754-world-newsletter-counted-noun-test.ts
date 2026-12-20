// V3.1754 — world-newsletter faces printed a fixed counted
// noun for every count: «3 وحدة», «3 مملكة», «3 سفارة»,
// «103 نقطة», «بـ2 نقطة», while 3-10 take the plural, 2 the
// dual (oblique after بـ), and compounds follow last digits.
// Now via countedNounAr family (V3.1689). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  buildLocalFromWorldLines, buildNewsletterLines,
} from '../src/net/worldNewsletter';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const short = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1754, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31754-world-newsletter-counted-noun-test.ts'"));

const kingdoms = (n: number) => Array.from({ length: n }, (_, i) => ({
  uid: `k${i}`, nameAr: 'مملكة النور', updatedAt: i,
})) as never;

for (const [n, vol, kingdom, embassy] of [
  [1, '1 وحدة', '1 مملكة', '1 سفارة'],
  [2, '2 وحدتان', '2 مملكتان', '2 سفارتان'],
  [3, '3 وحدات', '3 ممالك', '3 سفارات'],
  [11, '11 وحدة', '11 مملكة', '11 سفارة'],
] as const) {
  const lines = buildNewsletterLines({
    yesterdayMarketStats: { totalVolume: n } as never,
    kingdoms: kingdoms(n),
    activeEmbassiesCount: n,
  });
  const joined = lines.join('\n');
  ok(`volume ${n} counted`, joined.includes(`بالأمس: ${vol}`), joined);
  ok(`kingdoms ${n} counted`, joined.includes(`العالم: ${kingdom}`), joined);
  ok(`embassies ${n} counted`, joined.includes(`النشطة: ${embassy}`), joined);
  ok(`newsletter ${n} under 12 words`, short(lines), joined);
}

for (const [index, expected] of [
  [2, '2 نقطتان'], [3, '3 نقاط'],
  [11, '11 نقطة'], [103, '103 نقاط'],
] as const) {
  const lines = buildNewsletterLines({
    worldBourse: { prices: {}, previousPrices: {}, inflationIndex: index },
  });
  ok(`inflation ${index} counted`,
    lines.some((l) => l.includes(`الغلاء العالمي اليوم: ${expected}`)),
    lines.join(' | '));
}

for (const [world, local, expected] of [
  [102, 100, 'الغلاء العالمي 102 نقطة (أعلى من غلاء مملكتك بـ2 نقطتين)'],
  [103, 100, 'الغلاء العالمي 103 نقاط (أعلى من غلاء مملكتك بـ3 نقاط)'],
  [98, 100, 'الغلاء العالمي 98 نقطة (أقل من غلاء مملكتك بـ2 نقطتين)'],
] as const) {
  const lines = buildLocalFromWorldLines(
    { prices: {}, previousPrices: {}, inflationIndex: world } as never,
    local);
  ok(`local world ${world} counted`,
    lines.some((l) => l.includes(expected)), lines.join(' | '));
  ok(`local world ${world} under 12 words`, short(lines), lines.join(' | '));
}

// No fixed counted noun left on the newsletter face.
const src = readFileSync('src/net/worldNewsletter.ts', 'utf8');
for (const needle of [
  '${vol} وحدة', '${kingdoms.length} مملكة',
  'activeEmbassiesCount)} سفارة', '} نقطة', '${diff} نقطة',
  '${Math.abs(diff)} نقطة', '${worldInf} نقطة',
]) {
  ok(`no fixed noun ${needle}`, !src.includes(needle));
}
ok('newsletter uses counted helpers',
  src.includes('unitsCountAr(') && src.includes('kingdomsCountAr(') &&
  src.includes('embassiesCountAr(') && src.includes('pointsCountAr(') &&
  src.includes('pointsAfterBaCountAr('));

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
