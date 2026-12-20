// V3.1483 — the close-private-project button label in the
// inspector was one 12-word line on the player's face, against
// احمد's law that full details never reach 12 words. The label is
// now short and keeps the meaning: owner-requested close, goods
// sold and wages paid first.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1483, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31483-close-project-button-words-test.ts'"));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const idx = inspector.indexOf('onClosePrivateProject(selectedCube.id)');
const block = idx >= 0 ? inspector.slice(idx, idx + 600) : '';
const labelMatch = block.match(/>\s*([^<]*[\u0600-\u06FF][^<]*)\s*<\/button>/);
const label = (labelMatch?.[1] ?? '').replace(/\s+/g, ' ').trim();
ok('close-project button label found', label.length > 0, block.slice(0, 200));
ok('label under 12 words', words(label) < 12, `${words(label)}: ${label}`);
ok('label keeps owner request', label.includes('بطلب المالك'), label);
ok('label keeps goods and wages first',
  label.includes('البضاعة') && label.includes('الأجور') && label.includes('أولاً'),
  label);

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
