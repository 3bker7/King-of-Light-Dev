// V3.1707 — chain-store lines printed one fixed counted form
// for every unit count («خبز: 7 وحدة», «خبز في الطريق:
// 6 وحدة»), while Arabic 3-10 takes the plural, 2 the dual,
// 1 the singular and 11-99 the accusative singular via the
// V3.1689 countedNounAr helper. Display only.
import { readFileSync } from 'node:fs';
import { chainStoreLinesAr } from '../src/game/chains';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ChainResourceKey } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1707, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31707-chain-store-counted-noun-test.ts'"));

const labels: Array<{ key: ChainResourceKey; label: string }> = [
  { key: 'wheat', label: 'قمح' },
  { key: 'bread', label: 'خبز' },
  { key: 'meal', label: 'وجبات جاهزة' },
];
const lines = chainStoreLinesAr(
  labels,
  { wheat: 40, bread: 7, meal: 9 },
  { wheat: 10, bread: 6 },
);
ok('stored 40 keeps accusative singular',
  lines.includes('قمح: 40 وحدة'), lines.join(' | '));
ok('stored 7 takes plural',
  lines.includes('خبز: 7 وحدات'), lines.join(' | '));
ok('stored 9 takes plural',
  lines.includes('وجبات جاهزة: 9 وحدات'), lines.join(' | '));
ok('inbound 10 takes plural',
  lines.includes('قمح في الطريق: 10 وحدات'), lines.join(' | '));
ok('inbound 6 takes plural',
  lines.includes('خبز في الطريق: 6 وحدات'), lines.join(' | '));

const small = chainStoreLinesAr(labels, { wheat: 1, bread: 2 }, { meal: 11 });
ok('stored 1 singular', small.includes('قمح: 1 وحدة'), small.join(' | '));
ok('stored 2 dual', small.includes('خبز: 2 وحدتان'), small.join(' | '));
ok('inbound 11 accusative singular',
  small.includes('وجبات جاهزة في الطريق: 11 وحدة'), small.join(' | '));
ok('empty store still declared',
  chainStoreLinesAr(labels, {}, {})[0] === 'المخزن فارغ');
ok('every line under 12 words',
  [...lines, ...small].every((l) => words(l) < 12),
  [...lines, ...small].join(' | '));

// Source scan: no raw fixed-form unit count remains in the face.
const src = readFileSync('src/game/chains.ts', 'utf8');
const face = src.slice(src.indexOf('export function chainStoreLinesAr'));
ok('no raw unit count in chain-store face',
  !/\} وحدة(?![\u0600-\u06FF])/.test(face.slice(0, face.indexOf('\n}\n'))),
  'raw counted form remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
