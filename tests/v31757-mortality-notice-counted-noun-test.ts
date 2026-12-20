// V3.1757 — mortality notice faces printed a fixed counted
// noun for every count: «سُجّلت 2 وفيات», «+1 آخرون»,
// «و2 آخرون في السجل», while 2 takes the dual, 3-10 the
// plural and 11-99 the singular. Now via countedNounAr
// family (V3.1689): deathsCountAr / othersCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import {
  deathsNoticeLinesAr,
  orphanFaxLinesAr,
  formatAwayDeathsLinesAr,
  formatAwayEmigrationsLinesAr,
} from '../src/game/mortality';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1757, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31757-mortality-notice-counted-noun-test.ts'"));

const names = ['سامي المغربي', 'نور الخباز', 'ليلى السيناوي', 'عمر النوبي', 'مريم اليمني'];
for (const [count, expected] of [
  [2, 'سُجّلت 2 وفاتان هذا الشهر:'],
  [3, 'سُجّلت 3 وفيات هذا الشهر:'],
  [11, 'سُجّلت 11 وفاة هذا الشهر:'],
] as const) {
  const lines = deathsNoticeLinesAr(names.slice(0, Math.min(count, 5)), count, 0);
  ok(`deaths ${count} counted`, lines[0] === expected, lines[0]);
  ok(`deaths ${count} under 12 words`, words(lines[0]) < 12, lines[0]);
}
for (const [extra, expected] of [
  [1, '+1 آخر'], [2, '+2 آخران'], [3, '+3 آخرون'], [11, '+11 آخر'],
] as const) {
  const lines = deathsNoticeLinesAr(names, 5 + extra, extra);
  ok(`deaths extra ${extra} counted`, lines.includes(expected), lines.join(' | '));
  const orphan = orphanFaxLinesAr(names, 4, extra);
  ok(`orphan extra ${extra} counted`, orphan.includes(expected), orphan.join(' | '));
}
const mkDeaths = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ name: `مواطن ${i + 1}` })) as never[];
for (const [extra, expected] of [
  [1, 'و1 آخر في السجل'], [2, 'و2 آخران في السجل'], [3, 'و3 آخرون في السجل'],
] as const) {
  const away = formatAwayDeathsLinesAr(mkDeaths(5 + extra));
  ok(`away deaths extra ${extra} counted`, away.includes(expected), away.join(' | '));
  ok(`away deaths extra ${extra} under 12 words`, words(expected) < 12, expected);
}
const mkDeps = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ name: `مواطن ${i + 1}`, reason: 'conditions' })) as never[];
for (const [extra, expected] of [
  [1, 'و1 آخر في السجل'], [2, 'و2 آخران في السجل'],
] as const) {
  const away = formatAwayEmigrationsLinesAr(mkDeps(5 + extra));
  ok(`away emigrations extra ${extra} counted`, away.includes(expected), away.join(' | '));
}

const src = readFileSync('src/game/mortality.ts', 'utf8');
ok('no fixed others noun left', !src.includes('${extra} آخرون'));
ok('no fixed deaths noun left', !src.includes('${count} وفيات'));
ok('mortality uses counted helpers',
  src.includes('deathsCountAr(') && src.includes('othersCountAr('));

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
