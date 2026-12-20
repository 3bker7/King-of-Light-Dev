// V3.1654 — personal-goal units bare: specialization and path
// strength are 0..100 scales (adaptiveTarget caps both at 100) but
// their labels print bare numbers, while satisfaction/reputation
// labels name «من 100»; food/population labels name no unit while
// housing/trade name مواطنًا/وحدة; and every choice reason prints
// «الآن {current}، والهدف {target}» with no unit at all.
// Name the unit on each label and in the reason. Display only.
import { readFileSync } from 'node:fs';
import { personalGoalChoices } from '../src/game/personalGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1654, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31654-personal-goal-units-test.ts'"));

const base = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const byCat = new Map<string, { labelAr: string; reasonAr: string }>();
for (let level = 1; level <= 12; level++) {
  const s = {
    ...base,
    personalGoal: { ...(base.personalGoal as object), level, history: [] },
  } as never;
  for (const c of personalGoalChoices(s)) byCat.set(c.category, c);
}
ok('all 12 categories reachable', byCat.size === 12, `${byCat.size}`);

const label = (cat: string) => byCat.get(cat)?.labelAr ?? '';
ok('food label names unit', /مخزون غذاء \d+ وحدة/.test(label('food')), label('food'));
ok('specialization label names scale',
  /تخصص مورد إلى \d+ من 100/.test(label('specialization')), label('specialization'));
ok('population label names unit', /سكانك \d+ مواطنًا/.test(label('population')), label('population'));
ok('path label names scale',
  /قوة مسار حكمك إلى \d+ من 100/.test(label('path')), label('path'));

for (const [cat, c] of byCat) {
  ok(`${cat} reason names unit`,
    /الآن \d+ \S.*، والهدف \d+ \S/.test(c.reasonAr), c.reasonAr);
  if (words(c.labelAr) >= 12) ok(`${cat} label under 12 words`, false, c.labelAr);
  for (const line of c.reasonAr.split('\n')) {
    if (words(line) >= 12) ok(`${cat} reason line under 12 words`, false, line);
  }
}
ok('labels/reasons under 12 words', true);

let t = base;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
