// V3.1704 — build-menu face printed one fixed counted form
// for every building count («جاهز 3 مبنى», «ناقص ذهب لـ3
// مبنى») and the unlocked/locked counts bare («المفتوح 3 ·
// المقفل بالمستوى 2»), while Arabic 3-10 takes the plural,
// 2 the dual, 1 the singular and 11-99 the accusative
// singular via the V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import {
  buildingsCountAr, buildingsObjectCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1704, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31704-build-menu-counted-noun-test.ts'"));

// New helper forms the build-menu face now prints.
ok('building forms',
  buildingsCountAr(0) === '0 مبنى' && buildingsCountAr(1) === '1 مبنى' &&
  buildingsCountAr(2) === '2 مبنيان' && buildingsCountAr(3) === '3 مبانٍ' &&
  buildingsCountAr(10) === '10 مبانٍ' && buildingsCountAr(11) === '11 مبنى' &&
  buildingsCountAr(103) === '103 مبانٍ',
  buildingsCountAr(3));

// Behavioural: real category counts print their true form.
let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = buildMenuLockReasonView({
  category: 'food', level: 2, gold: 0,
  warehouse: s.warehouse, prices: s.prices,
});
const joined = view.linesAr.join('\n');
ok('section count named form',
  joined.includes(`القسم: ${buildingsCountAr(view.total)} من ${buildingsObjectCountAr(view.totalAll)}.`),
  view.linesAr[0]);
ok('unlocked/locked named form',
  joined.includes(
    `المفتوح ${buildingsCountAr(view.unlocked)} · المقفل بالمستوى ${buildingsCountAr(view.locked)}.`),
  view.linesAr[1]);
ok('ready count named form',
  joined.includes(`جاهز ${buildingsCountAr(view.readyNow)}.`),
  view.linesAr.join(' | '));
ok('shortage counts named form',
  joined.includes(
    `ناقص ذهب لـ${buildingsObjectCountAr(view.goldShort)} · خامات لـ${buildingsObjectCountAr(view.materialShort)}.`),
  view.linesAr.join(' | '));
// Level 1 locks part of the category: small counts must
// print plural/dual forms, not the fixed singular.
const view1 = buildMenuLockReasonView({
  category: 'food', level: 1, gold: 0,
  warehouse: s.warehouse, prices: s.prices,
});
ok('level1 unlocked/locked named form',
  view1.linesAr.join('\n').includes(
    `المفتوح ${buildingsCountAr(view1.unlocked)} · المقفل بالمستوى ${buildingsCountAr(view1.locked)}.`),
  view1.linesAr[1]);
ok('level1 shortage named form',
  view1.linesAr.join('\n').includes(
    `ناقص ذهب لـ${buildingsObjectCountAr(view1.goldShort)} · خامات لـ${buildingsObjectCountAr(view1.materialShort)}.`),
  view1.linesAr.join(' | '));
ok('no fixed-form building count',
  !/لـ(3|4|5|6|7|8|9|10) مبنى[ .·]/.test(joined) &&
  !/جاهز (3|4|5|6|7|8|9|10) مبنى\./.test(joined),
  joined);
ok('every line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Source scan: no raw fixed building-count form left on the face.
const src = readFileSync('src/game/buildMenu.ts', 'utf8');
ok('no raw building count in source',
  !/\$\{[^}]+\} مبنى/.test(src), 'raw مبنى count remains');

for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
