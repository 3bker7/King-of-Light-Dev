// V3.1653 — kingdom-path scales bare in the advisor: describeKingdomPath
// prints specialization, market trust, welfare, coercion and tax morale
// as bare numbers («ثقة السوق 50 · الرعاية 35») although every one is
// clamped 0..100, while satisfaction/reputation faces name «من 100».
// Name the scale on each. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { describeKingdomPath, createKingdomPathState } from '../src/game/pathMemory';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1653, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31653-kingdom-path-scale-test.ts'"));

const base = createKingdomPathState();
const text = describeKingdomPath({
  ...base,
  month: 3,
  specialization: { wheat: 60, fish: 20 },
  institutions: { ...base.institutions, marketTrust: 50, welfareCapacity: 35, coercion: 20 },
  taxMorale: 55,
});
ok('specialization names scale', /\(60 من 100\)/.test(text), text);
ok('market trust names scale', text.includes('ثقة السوق 50 من 100'), text);
ok('welfare names scale', text.includes('الرعاية 35 من 100'), text);
ok('coercion names scale', text.includes('الإكراه 20 من 100'), text);
ok('tax morale names scale', text.includes('أخلاق الضريبة 55 من 100'), text);
for (const line of text.split('\n')) {
  if (words(line) >= 12) ok('path line under 12 words', false, line);
}
ok('path lines under 12 words', true);

let t = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
