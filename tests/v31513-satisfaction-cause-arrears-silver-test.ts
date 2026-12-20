// V3.1513 — the advisor satisfaction-cause line built a partial
// state for satisfactionReasons without the arrears silver
// remainder, so silver-only wage arrears never named themselves
// as the cause and mixed arrears scored by whole gold only,
// while the satisfaction panel (V3.1502) and the penalty itself
// (V3.1511) read the exact pool. Monthly and daily callers both
// already carry arrearsSilver; it must reach the cause line.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionCauseLine } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1513, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31513-satisfaction-cause-arrears-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const cause = (over: any = {}) => satisfactionCauseLine({
  satisfaction: 70,
  needs: { food: 100, water: 100, housing: 100, entertainment: 100 },
  cubes: s.cubes, citizens: [], totalMonths: 24,
  arrears: 0, population: 1, level: 3,
  ...over,
} as never);

// 99 silver on one citizen deducts 8 points (0.99 x 8, rounded),
// so the arrears row scores 92 and is the weakest component.
const silverOnly: any = cause({ arrearsSilver: 99 });
ok('silver-only arrears named as satisfaction cause',
  !!silverOnly && silverOnly.textAr.includes('أجور متأخرة 92/100'),
  silverOnly?.textAr);

// Mixed arrears score by the exact pool: 2.99 gold on one citizen
// deducts 24 points, scoring 76 — not 84 from whole gold.
const mixed: any = cause({ arrears: 2, arrearsSilver: 99 });
ok('mixed arrears scored by exact pool',
  !!mixed && mixed.textAr.includes('أجور متأخرة 76/100'),
  mixed?.textAr);

// Forged remainder clamps under one gold, still standing.
const forged: any = cause({ arrearsSilver: 5000 });
ok('forged silver clamped, cause still named',
  !!forged && forged.textAr.includes('أجور متأخرة 92/100'),
  forged?.textAr);

// No arrears at all: whole components invent no cause.
ok('no arrears stays silent', cause() === null);

// Both briefings feed the remainder they already carry.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('monthly and daily pass arrearsSilver to cause line',
  (advisor.match(/arrearsSilver: input\.arrearsSilver,/g) ?? []).length >= 2);

for (const line of [silverOnly, mixed, forged]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('cause line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31513 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
