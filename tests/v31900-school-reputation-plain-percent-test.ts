// V3.1900 — school kingdom-effect line printed a raw decimal
// multiplier («يسرّع نمو السمعة ×1.5 وهي شغالة بمعلم.») while its
// sibling effect lines in the same function name the gain plainly
// as a percent (grand market +pct%, trade office pct%).
// Display only; no reputation or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { SCHOOL_REPUTATION_MULTIPLIER } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1900, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31900-school-reputation-plain-percent-test.ts'"));

// Behavioural: the real school card effect lines.
const info = getBuildingInfo('school');
ok('school card exists', !!info);
const lines = info?.kingdomEffects ?? [];
const repLine = lines.find((l) => l.includes('السمعة')) ?? '';
const gainPct = Math.round((SCHOOL_REPUTATION_MULTIPLIER - 1) * 100);
ok('reputation gain named as percent',
  repLine.includes(`+${gainPct}%`), repLine);
ok('no raw decimal multiplier', !/×\d/.test(repLine), repLine);
ok('teacher condition kept', repLine.includes('بمعلم'), repLine);
for (const line of lines) {
  ok(`line under 12 words: ${line.slice(0, 24)}`, words(line) < 12, line);
}

// Source: no raw multiplier interpolation left in building info.
const src = readFileSync('src/game/buildingInfo.ts', 'utf8');
ok('no raw school multiplier in source',
  !src.includes('×${SCHOOL_REPUTATION_MULTIPLIER}'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31900 OK ${pass}/${pass}` : `v31900 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
