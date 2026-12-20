// V3.1782 — visa applicant face printed whole-gold wealth only,
// hiding the citizen's wageSilver purse («الثروة: 5 ذهب» for a
// 5-gold-50-silver purse), and a missing citizen as raw «مواطن #id»
// with invented 0 wealth. Now exact gold+silver, unknown named.
import { readFileSync } from 'node:fs';
import { visaApplicantFaceAr } from '../src/game/visas';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1782, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31782-visa-applicant-exact-wealth-test.ts'"));

const face = (wealth: number, wageSilver?: number) =>
  visaApplicantFaceAr({ name: 'سالم', wealth, wageSilver } as never);

ok('purse silver named', face(5, 50).wealthAr === '5 ذهب و50 فضة', face(5, 50).wealthAr);
ok('half silver named', face(5, 99.5).wealthAr === '5 ذهب و99.5 فضة', face(5, 99.5).wealthAr);
ok('silver only named', face(0, 40).wealthAr === '40 فضة', face(0, 40).wealthAr);
ok('whole gold unchanged', face(7).wealthAr === '7 ذهب', face(7).wealthAr);
ok('name kept', face(5, 50).nameAr === 'سالم', face(5, 50).nameAr);

const unknown = visaApplicantFaceAr(undefined);
ok('unknown citizen named', unknown.nameAr === 'مواطن غير معروف', unknown.nameAr);
ok('unknown wealth not invented', unknown.wealthAr === 'غير معروفة', unknown.wealthAr);

const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('overlay uses exact face',
  overlay.includes('visaApplicantFaceAr(c)')
  && !overlay.includes('مواطن #${app.citizenId}')
  && !overlay.includes('{c?.wealth ?? 0}'));

for (const line of [`الثروة: ${face(5, 50).wealthAr}`, unknown.nameAr])
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
