// V3.1482 — the pending old invite-code goal status was one
// 12-word line on the player's face, against احمد's law that full
// details never reach 12 words. It now carries a real line break
// and the goals card renders the breaks.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, openGoalCards } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1482, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31482-invite-code-status-lines-test.ts'"));

const state = { ...createOpenGoalsState(), inviteCodePending: 'ABC123' };
const cards = openGoalCards(state, 0, Date.UTC(2026, 11, 20));
const card = cards.find((c) => c.id === 'invite-code');
ok('pending invite-code card exists', Boolean(card));
const status = card?.statusAr ?? '';
ok('status names the pending code', status.includes('ABC123'), status);
ok('status carries a real line break', status.includes('\n'), status);
ok('each status line under 12 words',
  status.split('\n').every((l) => words(l) < 12),
  status.split('\n').map(words).join(','));
ok('collapsed status would reach 12 words',
  words(status.replace('\n', ' ')) >= 12,
  String(words(status.replace('\n', ' '))));

const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const idx = objectives.indexOf('{c.statusAr}');
const block = idx >= 0 ? objectives.slice(Math.max(0, idx - 200), idx + 40) : '';
ok('goals card renders status lines',
  block.includes('whitespace-pre-line'),
  block.replace(/\s+/g, ' ').slice(0, 200));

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
