// V3.1934 — the orphan-household fax title printed the raw
// household id («أسرة يتيمة (#4):») on the player's face, while
// the sibling deaths fax names people with no raw id. The title
// now reads «أسرة يتيمة:» and old saves still rebuild clean.
// Display only; no orphan, death, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { orphanFaxLinesAr, orphanFaxTextAr } from '../src/game/mortality';
import { sanitizeOfficeFaxesOnHydrate } from '../src/game/advisor';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1934, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31934-orphan-fax-no-raw-id-test.ts'"));

const names = ['محمود الخطيب', 'سامي المغربي', 'نور الخباز'];
const lines = orphanFaxLinesAr(names, 4, 2);
ok('orphan title names no raw id',
  lines[0] === 'أسرة يتيمة:', JSON.stringify(lines));
ok('no raw id anywhere in fax',
  !lines.some((l) => /\(#\d+\)/.test(l)), JSON.stringify(lines));
ok('names and remainder still own lines',
  names.every((n) => lines.includes(n)) && lines.includes('+2 آخران'),
  JSON.stringify(lines));
ok('every orphan fax line under 12 words',
  lines.every((l) => words(l) < 12), JSON.stringify(lines));

const text = orphanFaxTextAr([...names, 'عمر النوبي', 'سلمى الراعي', 'فارس الخطيب'], 9);
ok('orphan text title clean, remainder counted',
  text.split('\n')[0] === 'أسرة يتيمة:' && text.includes('+1 آخر')
    && !/\(#\d+\)/.test(text),
  text);

// Old saves: the stored joined fax with its raw id rebuilds clean.
const old = sanitizeOfficeFaxesOnHydrate([{
  id: 'fax-orphan-9-4', month: 9, office: 'registry', status: 'unread',
  textAr: `أسرة يتيمة (#4): ${names.join('، ')} +1 آخرون بحاجة لاهتمام\nالملك — الأطفال باقون في مسكنهم.`,
} as never])[0].textAr;
ok('old joined orphan fax rebuilds without raw id',
  old.split('\n')[0] === 'أسرة يتيمة:' && !/\(#\d+\)/.test(old)
    && names.every((n) => old.split('\n').includes(n)),
  old);

const src = readFileSync('src/game/mortality.ts', 'utf8');
ok('no raw-id title template left in source',
  !src.includes('أسرة يتيمة (#${householdId})'),
  'raw id template left');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31934 OK ${pass}/${pass}` : `v31934 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
