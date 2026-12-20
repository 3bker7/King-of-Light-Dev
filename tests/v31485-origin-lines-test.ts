// V3.1485 — the unknown-origin line on the citizen card carries
// a real line break (each side under 12 words), but the card
// rendered origin lines in a plain div, collapsing the break
// into one 13-word block on the player's face, against احمد's
// law that full details never reach 12 words. The origin lines
// now render their breaks; no new text, origin never invented.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { citizenOriginView } from '../src/game/citizenOrigin';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1485, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31485-origin-lines-test.ts'"));

// Unknown origin stays «من الإمبراطورية», never invented, and
// its explanation line has a real break with short sides whose
// collapsed total reaches 12+ words.
const view = citizenOriginView({} as never);
ok('unknown origin declared empire', view.linesAr[0] === 'من الإمبراطورية',
  view.linesAr.join(' | '));
const line = view.linesAr[1] ?? '';
ok('origin line has real break', line.includes('\n'), line);
ok('origin line sides under 12 words',
  line.split('\n').every((l) => words(l) < 12), line);
ok('origin line collapsed reaches 12 words', words(line) >= 12,
  `${words(line)}: ${line}`);

// The card must preserve the breaks when rendering origin lines.
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
const site = card.match(
  /\{originView\.linesAr\.map\(\(line\) => \(\s*<div key=\{line\} className="([^"]*)">/);
ok('origin render site found', !!site);
ok('origin lines keep breaks',
  !!site && site[1].includes('whitespace-pre-line'), site?.[1] ?? 'none');

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
