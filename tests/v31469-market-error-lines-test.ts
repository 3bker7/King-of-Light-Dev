// V3.1469 — market error messages carry real line breaks
// (each line under 12 words), but the market overlay rendered
// its error box in a plain div, collapsing the breaks into one
// long block on the player's face, against Ahmed's
// under-12-words law. EmbassyOverlay already renders them.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1469, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31469-market-error-lines-test.ts'"));

// Multi-line player-facing market errors exist in the producer.
const market = readFileSync('src/net/worldMarket.ts', 'utf8');
const errorLiterals = [...market.matchAll(/errorAr:\s*(?:`([^`]*)`|'([^']*)')/g)]
  .map((m) => (m[1] ?? m[2] ?? '').replace(/\$\{[^}]*\}/g, '0'));
const multiLine = errorLiterals.filter((t) => t.includes('\\n'));
ok('multi-line market errors exist', multiLine.length >= 3,
  String(multiLine.length));
for (const [i, text] of multiLine.entries()) {
  for (const [j, line] of text.split('\\n').entries()) {
    const words = line.trim().split(/\s+/).filter(Boolean).length;
    ok(`error ${i + 1} line ${j + 1} under 12 words`, words < 12,
      `${words}: ${line}`);
  }
}

// The overlay error box must render those breaks, like embassy.
const overlay = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('market error box renders line breaks',
  /errorMessage && \(\s*<div role="alert" className="[^"]*whitespace-pre-line[^"]*">\s*\{errorMessage\}/.test(overlay));
const embassy = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('embassy error box still renders line breaks',
  /errorMessage && \(\s*<div role="alert" className="[^"]*whitespace-pre-line[^"]*">\s*\{errorMessage\}/.test(embassy));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31469 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
