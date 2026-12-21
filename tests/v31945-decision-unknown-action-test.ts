// V3.1945 — an unknown recorded decision action (old/future save:
// hydrate keeps any non-empty action string) printed its raw English
// key as the citizen-card decision title, and an unknown outcome
// printed a bare number, while unknown factor keys already read
// «عامل مسجل» (V3.804). Unknowns now read plain Arabic; known
// actions/outcomes keep their real wording. Display only.
import { readFileSync } from 'node:fs';
import { latestDecisionEvidence } from '../src/game/decisionEvidence';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1945, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31945-decision-unknown-action-test.ts'"));

const src = readFileSync('src/game/decisionEvidence.ts', 'utf8');
ok('no raw action fallback left', !src.includes('?? record.action'));
ok('no bare outcome left', !src.includes('النتيجة المسجلة: ${record.outcome}'));

const unknown = latestDecisionEvidence([{
  citizenId: 7, month: 6, action: 'some_future_action',
  factors: [{ key: 'mood', weight: 3 }], outcome: 7,
}], 7);
ok('unknown action declared in Arabic',
  unknown?.actionAr === 'قرار مسجل', unknown?.actionAr);
ok('unknown action never shown raw',
  !!unknown && !/[A-Za-z]/.test(unknown.actionAr), unknown?.actionAr);
ok('unknown outcome declared, no bare number',
  unknown?.outcomeAr === 'النتيجة غير معروفة', unknown?.outcomeAr);

const known = latestDecisionEvidence([{
  citizenId: 7, month: 6, action: 'leisure_visit',
  factors: [{ key: 'need', weight: 40 }], outcome: 1,
}], 7);
ok('known action keeps real wording',
  known?.actionAr === 'زار مكان ترفيه', known?.actionAr);
ok('known outcome keeps real wording',
  known?.outcomeAr === 'تمّ القرار', known?.outcomeAr);

for (const line of [unknown?.actionAr ?? '', unknown?.outcomeAr ?? '']) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31945 OK ${pass}/${pass}` : `v31945 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
