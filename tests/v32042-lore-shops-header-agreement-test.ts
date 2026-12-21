// V3.2042 — chapter-3 lore shops header printed fixed plural
// «محلات مملكتك: 1 محل» / «محلان» / «11 محلًا», and the adjacent
// private line fixed feminine «الخاصة منها: 1 محل» / «محلان»,
// while counted headers agree via countedVerbAr (V3.2013–V3.2041).
// Display only; no shop, story or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, shopsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveLoreChapters } from '../src/game/ingobiaLore';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2042, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32042-lore-shops-header-agreement-test.ts'"));

const header = (n: number) =>
  `${countedVerbAr(n, 'محل مملكتك', 'محلا مملكتك', 'محلات مملكتك')}: ${shopsCountAr(n)}`;
// Two axes: adjective by private count (11 keeps feminine
// «الخاصة», non-human plural), pronoun by total count.
const priv = (total: number, n: number) =>
  `${n === 1 ? 'الخاص' : n === 2 ? 'الخاصان' : 'الخاصة'} ${total === 1 ? 'منه' : total === 2 ? 'منهما' : 'منها'}: ${shopsCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  header(0) === 'محلات مملكتك: 0 محل'
  && header(1) === 'محل مملكتك: 1 محل'
  && header(2) === 'محلا مملكتك: محلان'
  && header(3) === 'محلات مملكتك: 3 محلات'
  && header(11) === 'محل مملكتك: 11 محلًا',
  [0, 1, 2, 3, 11].map(header).join(' // '));
ok('private forms two-axis',
  priv(0, 0) === 'الخاصة منها: 0 محل'
  && priv(1, 1) === 'الخاص منه: 1 محل'
  && priv(2, 1) === 'الخاص منهما: 1 محل'
  && priv(2, 2) === 'الخاصان منهما: محلان'
  && priv(3, 3) === 'الخاصة منها: 3 محلات'
  && priv(11, 11) === 'الخاصة منها: 11 محلًا'
  && priv(11, 1) === 'الخاص منها: 1 محل');

const base = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
const pg = { level: 3, chosen: null, deferred: false, history: [], completed: 0 };
const pageText = (shops: number, p: number): string => {
  const cubes = base.cubes.map((c, i) => i < shops
    ? { ...c, themeId: 'shop' as never, secondThemeId: null,
        privateOwnerId: i < p ? 7 : undefined }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: undefined });
  const ch = deriveLoreChapters({ ...base, cubes, personalGoal: pg } as never);
  return ch[2].pages[2].textAr;
};

for (const [shops, p] of [[0, 0], [1, 1], [2, 1], [2, 2], [3, 3], [11, 11]] as const) {
  const text = pageText(shops, p);
  ok(`lore shops header agrees at ${shops}`,
    text.includes(`${header(shops)}،\n${priv(shops, p)}.`), text);
  ok(`lore shops lines under 12 words at ${shops}`,
    text.split('\n').every((l) => words(l) < 12), text);
}

const src = readFileSync('src/game/ingobiaLore.ts', 'utf8');
ok('source counts shops header',
  src.includes(
    "countedVerbAr(shops.length, 'محل مملكتك', 'محلا مملكتك', 'محلات مملكتك')"));
ok('source counts private label two-axis',
  src.includes("privateShops===1?'الخاص':privateShops===2?'الخاصان':'الخاصة'")
  && src.includes("shops.length===1?'منه':shops.length===2?'منهما':'منها'"));
ok('no fixed plural shops header left',
  !src.includes('محلات مملكتك: ${shopsCountAr(shops.length)}')
  && !src.includes('الخاصة منها: ${shopsCountAr(privateShops)}'));

let sim: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32042 OK ${pass}/${pass}` : `v32042 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
