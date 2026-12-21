// V3.1914 — satisfaction migration lines printed bare counts
// («بينقص السكان 2 في اليوم», «سعة البيوت 15 والسكان 12»,
// «أماكن الشغل 4 والشغالين فعلًا 3») with no counted noun, while
// sibling faces name citizens/seats/workers. Name them. Display
// only; no migration, floor or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { satisfactionMigrationView } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1914, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31914-satisfaction-migration-counts-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const lines = satisfactionMigrationView(fresh).linesAr;
const joined = lines.join('\n');

ok('daily loss named', joined.includes('بينقص السكان 2 مواطنين في اليوم'), joined);
ok('level floor named', joined.includes('تحت 5 مواطنين في المستوى 1'), joined);
ok('growth step named', /بيزيدوا 2 مواطنين/.test(joined), joined);
ok('house capacity named',
  /سعة البيوت \d+ (مواطن|مواطنان|مواطنين|مواطنًا)/.test(joined), joined);
ok('population named',
  /والسكان \d+ (مواطن|مواطنان|مواطنين|مواطنًا)/.test(joined), joined);
ok('job seats named',
  /أماكن الشغل \d+ (مقعد|مقعدان|مقاعد|مقعدًا)/.test(joined), joined);
ok('working workers named',
  /والشغالين فعلًا \d+ (عامل|عاملان|عمال|عاملًا)/.test(joined), joined);
ok('no bare daily loss', !/بينقص السكان\n?\d+ في اليوم/.test(joined), joined);
ok('no bare capacity/population',
  !/سعة البيوت \d+ والسكان \d+/.test(joined), joined);
ok('no bare seats/workers',
  !/أماكن الشغل \d+ والشغالين فعلًا \d+/.test(joined), joined);

for (const line of lines.filter((l) =>
  l.includes('الهجرة') || l.includes('بينقص') || l.includes('بيزيدوا') ||
  l.includes('سعة البيوت') || l.includes('أماكن الشغل')))
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('loss named via citizensObjectCountAr',
  src.includes('بينقص السكان ${citizensObjectCountAr(dailyLoss)} في اليوم'));
ok('growth named via citizensObjectCountAr',
  src.includes('بيزيدوا ${citizensObjectCountAr(POPULATION_CHANGE_STEP)}'));
ok('seats named via seatsCountAr', src.includes('seatsCountAr(jobSeats)'));
ok('no bare migration templates',
  !src.includes('${dailyLoss} في اليوم') &&
  !src.includes('سعة البيوت ${houseCapacity}') &&
  !src.includes('أماكن الشغل ${jobSeats}'));

let t = fresh;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31914 OK ${pass}/${pass}` : `v31914 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
