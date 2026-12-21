// V3.1852 — Ingobia election face printed voters, nobles, unhappy
// adults and votes as bare ratios / wrong counted forms
// («11 ناخبًا بالغًا» for every count, «2/11», «أصوات 2»).
// Counted forms now name every side. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveIngobiaElection } from '../src/game/ingobiaLore';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1852, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31852-election-count-test.ts'"));

function electionWith(adults: number, nobles: number, unhappy: number) {
  const base: any = createFreshGameState(1_700_000_000_000, 4242);
  const proto = base.citizens[0];
  const citizens = Array.from({ length: adults }, (_, i) => ({
    ...proto,
    id: i + 1,
    name: `مواطن${i + 1}`,
    birthMonth: base.totalMonths - 30 * 12,
    wealthClass: i < nobles ? 'rich' : 'middle',
    opinionOfKing: i < unhappy ? -30 : 0,
    affinities: [],
    skills: {},
  }));
  return deriveIngobiaElection({ ...base, citizens, cubes: [] });
}

// 2 adults, both noble, both unhappy: dual forms everywhere.
const two = electionWith(2, 2, 2);
const twoText = two.electionAr.join('\n');
ok('voters dual', twoText.includes('انتخابات إنجوبيا: 2 ناخبان بالغان.'), twoText);
ok('nobles dual', twoText.includes('ثورة النبلاء: 2 نبيلان/مالكان.'), twoText);
ok('unhappy dual ratio named',
  twoText.includes('رأيهم بالملك أقل من -20: 2 بالغان من 2 بالغين.'), twoText);
ok('candidate votes counted', /· 1 صوت\n/.test(twoText+'\n'), twoText);
ok('winner votes named both sides',
  twoText.includes('أصواته 1 صوت من 2 صوتان.'), twoText);

// 11 adults, 3 nobles, 3 unhappy: few/many forms.
const eleven = electionWith(11, 3, 3);
const elevenText = eleven.electionAr.join('\n');
ok('voters many', elevenText.includes('انتخابات إنجوبيا: 11 ناخبًا بالغًا.'), elevenText);
ok('nobles few', elevenText.includes('ثورة النبلاء: 3 نبلاء/ملاك.'), elevenText);
ok('unhappy few of many named',
  elevenText.includes('رأيهم بالملك أقل من -20: 3 بالغين من 11 بالغًا.'), elevenText);
ok('winner votes few of many named',
  elevenText.includes('أصواته 10 أصوات من 11 صوتًا.'), elevenText);
ok('no bare ratio', !/\d+\/\d+/.test(elevenText.replace('نبلاء/ملاك', '')), elevenText);

for (const line of [...two.electionAr, ...eleven.electionAr]) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part.slice(0, 24)}`, words(part) < 12, part);
  }
}

const src = readFileSync('src/game/ingobiaLore.ts', 'utf8');
ok('no bare unhappy ratio', !src.includes('${unhappy}/${adults.length}'));
ok('no bare winner ratio', !src.includes('${winner.votes}/${adults.length}'));
ok('no fixed voter form', !src.includes('${adults.length} ناخبًا بالغًا'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
