// V3.1974 — the profession-unemployment detector printed its
// queue count bare («بطالة: طابور «bakery» 6، مقاعد «farm»
// شاغرة.») with no counted noun, while sibling counted faces
// name theirs through countedNounAr (V3.1689) and seekersCountAr
// already exists. Now the queue names its seekers («6 باحثين»,
// «11 باحثًا»). Display only; no detector threshold or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMizanDetectors } from '../src/game/mizanDetectors';
import { seekersCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1974, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31974-mizan-queue-seekers-count-test.ts'"));

const snap = (waiting: number): MizanMonthSnapshot => ({
  totalMonths: 10, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
  silverRatioPct: null, arrearsSilver: 0, entities: [],
  waitingByTheme: { bakery: waiting }, vacantThemes: ['farm'],
});
const queueLine = (waiting: number): string =>
  runMizanDetectors([snap(waiting), snap(waiting)])
    .find((r) => r.id === 'profession_unemployment')?.detailAr ?? '';

ok('queue of five names seekers',
  queueLine(5) === 'بطالة: طابور «bakery» 5 باحثين، مقاعد «farm» شاغرة.',
  queueLine(5));
ok('queue of six names seekers',
  queueLine(6) === 'بطالة: طابور «bakery» 6 باحثين، مقاعد «farm» شاغرة.',
  queueLine(6));
ok('queue of eleven names seekers',
  queueLine(11) === 'بطالة: طابور «bakery» 11 باحثًا، مقاعد «farm» شاغرة.',
  queueLine(11));
ok('helper forms 1/2/3/11',
  seekersCountAr(1) === '1 باحث' && seekersCountAr(2) === '2 باحثان'
  && seekersCountAr(3) === '3 باحثين' && seekersCountAr(11) === '11 باحثًا');
ok('line under 12 words',
  [5, 6, 11].every((n) =>
    queueLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/mizanDetectors.ts', 'utf8');
ok('source uses seekers helper',
  src.includes('طابور «${longBoth[0][0]}» ${seekersCountAr(longBoth[0][1])}'));
ok('no bare queue count left',
  !src.includes('طابور «${longBoth[0][0]}» ${longBoth[0][1]}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31974 OK ${pass}/${pass}` : `v31974 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
