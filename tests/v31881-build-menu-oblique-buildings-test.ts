// V3.1881 — build-menu shortage counts after «لـ» printed the
// nominative dual («ناقص ذهب لـ2 مبنيان») and the section
// numerator was bare («القسم: 17 من 51 مبنى»), while sibling
// counted faces use the oblique dual after a preposition and
// name both sides. Now via new buildingsObjectCountAr and
// buildingsCountAr. Display only.
import { readFileSync } from 'node:fs';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import * as countNounAr from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

const h = countNounAr as Record<string, unknown>;
const buildingsObjectCountAr = h.buildingsObjectCountAr as
  ((n: number) => string) | undefined;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1881, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31881-build-menu-oblique-buildings-test.ts'"));

for (const [n, want] of [
  [1, '1 مبنى'], [2, '2 مبنيين'], [3, '3 مبانٍ'], [11, '11 مبنى'],
] as Array<[number, string]>) {
  ok(`buildings oblique ${want}`,
    buildingsObjectCountAr?.(n) === want,
    String(buildingsObjectCountAr?.(n)));
  ok(`line under 12 words ${want}`,
    words(`ناقص ذهب لـ${want}.`) < 12, want);
}

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const view = buildMenuLockReasonView({
  category: 'food', level: 1, gold: 40,
  warehouse: state.warehouse, prices: state.prices,
});
ok('reachable gold shortage is two', view.goldShort === 2,
  String(view.goldShort));
ok('section numerator named',
  view.linesAr[0] === 'القسم: 17 مبنى من 51 مبنى.',
  view.linesAr[0]);
ok('shortage oblique dual',
  view.linesAr.includes('ناقص ذهب لـ2 مبنيين · خامات لـ0 مبنى.'),
  view.linesAr.join(' | '));
ok('no nominative dual after laam',
  !view.linesAr.join('\n').includes('لـ2 مبنيان'),
  view.linesAr.join(' | '));
ok('every line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  view.linesAr.filter((l) => words(l) >= 12).join(' | '));

const src = readFileSync('src/game/buildMenu.ts', 'utf8');
ok('no bare section numerator',
  !src.includes('القسم: ${ids.length} من'));
ok('oblique shortage source',
  src.includes('لـ${buildingsObjectCountAr(goldShort)}') &&
  src.includes('لـ${buildingsObjectCountAr(materialShort)}'));

for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
