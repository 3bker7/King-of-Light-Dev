// V3.1968 — shopsCountAr printed the numeral before the dual
// («محلات مملكتك: 2 محلان», ingobiaLore chapter 3); Arabic dual
// stands alone («محلات مملكتك: محلان»), as monthsObjectCountAr
// already does («شهرين»). Display only; no shop, story or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { shopsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveLoreChapters } from '../src/game/ingobiaLore';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1968, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31968-shops-dual-no-numeral-test.ts'"));

ok('dual stands alone', shopsCountAr(2) === 'محلان', shopsCountAr(2));
ok('other counts unchanged',
  shopsCountAr(0) === '0 محل' && shopsCountAr(1) === '1 محل'
  && shopsCountAr(3) === '3 محلات' && shopsCountAr(11) === '11 محلًا',
  [0, 1, 3, 11].map(shopsCountAr).join(' | '));

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const pg = { level: 3, chosen: null, deferred: false, history: [], completed: 0 };
const cubes = base.cubes.map((c, i) => i < 2
  ? { ...c, themeId: 'shop' as never, secondThemeId: null,
      privateOwnerId: i < 2 ? 7 : undefined }
  : { ...c, themeId: null, secondThemeId: null, privateOwnerId: undefined });
const ch = deriveLoreChapters({ ...base, cubes, personalGoal: pg } as never);
const text = ch[2].pages[2].textAr;
ok('lore line dual without numeral',
  text.includes('محلا مملكتك: محلان') && text.includes('الخاصان منهما: محلان')
  && !text.includes('2 محلان'), text);
ok('lore lines under 12 words',
  text.split('\n').every((l) => l.split(/\s+/).filter(Boolean).length < 12), text);

const src = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('no numeral-dual shop comment left', !src.includes('«2 محلان»'));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31968 OK ${pass}/${pass}` : `v31968 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
