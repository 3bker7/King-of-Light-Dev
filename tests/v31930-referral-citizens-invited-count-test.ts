// V3.1930 — the referral settings view printed the citizen
// count bare («مواطنوك 2 — مثالك الآن 6 ذهب») and the invited
// count bare («عدد اللي دعوتهم وسجلوا دخولهم: 2»), while the
// sibling reward lines in the same view name their counted
// nouns via diamondsCountAr. Now both counts go through the
// existing citizensCountAr / playersCountAr helpers from the
// countedNounAr family (V3.1689). Display only; no referral
// reward, cap or economy number changed.
import { readFileSync } from 'node:fs';
import { referralView } from '../src/game/referral';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1930, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31930-referral-citizens-invited-count-test.ts'"));

const citizenLine = (citizens: number) =>
  referralView({ signedIn: false, citizens }).linesAr
    .find((l) => l.startsWith('مواطنوك')) ?? '';
ok('citizens singular named',
  citizenLine(1) === 'مواطنوك: 1 مواطن — مثالك الآن 3 ذهب.',
  citizenLine(1));
ok('citizens dual named',
  citizenLine(2) === 'مواطنوك: 2 مواطنان — مثالك الآن 6 ذهب.',
  citizenLine(2));
ok('citizens few named',
  citizenLine(3) === 'مواطنوك: 3 مواطنين — مثالك الآن 9 ذهب.',
  citizenLine(3));
ok('citizens many named',
  citizenLine(11) === 'مواطنوك: 11 مواطنًا — مثالك الآن 33 ذهب.',
  citizenLine(11));

const invitedLine = (invitedCount: number) =>
  referralView({
    rulesPublished: true, signedIn: true, ownUid: 'u1',
    origin: 'https://x', citizens: 10, invitedCount,
  }).linesAr.find((l) => l.includes('دعوتهم')) ?? '';
ok('invited singular named',
  invitedLine(1) === 'اللي دعوتهم وسجلوا: 1 لاعب.', invitedLine(1));
ok('invited dual named',
  invitedLine(2) === 'اللي دعوتهم وسجلوا: 2 لاعبان.', invitedLine(2));
ok('invited few named',
  invitedLine(3) === 'اللي دعوتهم وسجلوا: 3 لاعبين.', invitedLine(3));
ok('invited many named',
  invitedLine(11) === 'اللي دعوتهم وسجلوا: 11 لاعبًا.', invitedLine(11));

for (const line of referralView({
  rulesPublished: true, signedIn: true, ownUid: 'u1',
  origin: 'https://x', citizens: 11, invitedCount: 11,
}).linesAr)
  ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);

const referral = readFileSync('src/game/referral.ts', 'utf8');
ok('no bare count templates left',
  !referral.includes('مواطنوك ${citizens}')
  && !referral.includes('دخولهم: ${Math.max'));

let t = createFreshGameState();
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31930 OK ${pass}/${pass}` : `v31930 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
