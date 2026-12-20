// V3.1673 — chain-store counts printed bare with no unit:
// stored goods and inbound goods in the building inspector ended
// in naked numbers, while stewardship stock beside them names
// «وحدة». Name the unit on both. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { chainStoreLinesAr } from '../src/game/chains';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ChainResourceKey } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1673, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31673-chain-store-count-units-test.ts'"));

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
ok('stored wheat names units', lines.includes('قمح: 40 وحدة'), lines.join(' | '));
ok('stored bread names units', lines.includes('خبز: 7 وحدات'), lines.join(' | '));
ok('stored meals name units',
  lines.includes('وجبات جاهزة: 9 وحدات'), lines.join(' | '));
ok('inbound wheat names units',
  lines.includes('قمح في الطريق: 10 وحدات'), lines.join(' | '));
ok('inbound bread names units',
  lines.includes('خبز في الطريق: 6 وحدات'), lines.join(' | '));
ok('empty store still declared',
  chainStoreLinesAr(labels, {}, {})[0] === 'المخزن فارغ');
ok('every line under 12 words',
  lines.every((l) => words(l) < 12), lines.join(' | '));

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31673-chain-store-count-units: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
