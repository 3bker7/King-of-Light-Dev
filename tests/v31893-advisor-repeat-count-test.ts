// V3.1893 — grouped advisor warnings glued a bare multiplier to
// the first word («المخبز×3 واقف») while sibling counted faces
// name the count. Name repeats on their own short line via
// timesCountAr («تكرر 3 مرات»). Display only; no reward or
// frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { sanitizeDailyBriefingsOnHydrate } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1893, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31893-advisor-repeat-count-test.ts'"));

const line = { severity: 'high', textAr: 'المخبز واقف: لا دقيق.', action: { type: 'none' } };
const grouped = (n: number) => sanitizeDailyBriefingsOnHydrate([
  { day: 4, read: false, events: [], missing: Array.from({ length: n }, () => line), guidance: [] },
] as never)[0].missing;

const two = grouped(2);
ok('two repeats collapse', two.length === 1, JSON.stringify(two));
ok('two repeats named', two[0]?.textAr === 'المخبز واقف: لا دقيق.\nتكرر 2 مرتين.', two[0]?.textAr);
const three = grouped(3);
ok('three repeats named', three[0]?.textAr.endsWith('\nتكرر 3 مرات.'), three[0]?.textAr);
const eleven = grouped(11);
ok('eleven repeats named', eleven[0]?.textAr.endsWith('\nتكرر 11 مرة.'), eleven[0]?.textAr);
ok('no bare multiplier remains',
  [two, three, eleven].flat().every((l) => !l.textAr.includes('×')),
  JSON.stringify([two, three, eleven]));
ok('grouped lines under 12 words',
  [two, three, eleven].flat().every((l) =>
    l.textAr.split('\n').every((p) => words(p) < 12)),
  JSON.stringify([two, three, eleven]));

const lone = grouped(1);
ok('lone line unchanged', lone.length === 1 && lone[0].textAr === line.textAr,
  JSON.stringify(lone));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('source has no glued repeat multiplier',
  !advisor.includes('`$1×${g.count}`'), 'glued multiplier remains');
ok('source names repeat count',
  advisor.includes('تكرر ${timesObjectCountAr(g.count)}.'), 'named repeat missing');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31893 OK ${pass}/${pass}` : `v31893 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
