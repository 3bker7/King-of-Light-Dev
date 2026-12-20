// V3.1649 — bare scale amounts beside named twins: absence
// reputation delta («سمعة المملكة زادت 3» / «السمعة +3.» with no
// unit while gold/silver lines beside them name theirs), defection
// reason («سمعة الملك منخفضة (30)» while hudDetails names the same
// reputation «من 100»), personal-goal satisfaction/reputation
// targets («ارفع رضا الشعب إلى 80» while sibling goals name
// مواطنًا/ذهب/وحدة/مبنى), and King's Coin price row bounds
// («بين 8 و12 ذهب» — the 8 is gold too, twin funding line named
// in V3.1648). Name every amount's unit. Display only.
import { readFileSync } from 'node:fs';
import { awaySummaryView } from '../src/game/absenceView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1649, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31649-scale-units-named-test.ts'"));

const summary = awaySummaryView({
  elapsedSeconds: 3600,
  payrollPaid: 0,
  resourcesProduced: {},
  absence: { reputationDelta: 3, dailyWagePaidSilver: 0 },
} as never);
const repLine = summary.linesAr.find((l) => l.startsWith('سمعة المملكة')) ?? '';
ok('absence reputation delta names points',
  repLine === 'سمعة المملكة زادت 3 نقطة', repLine);
ok('reputation line under 12 words', words(repLine) < 12, repLine);

const absenceSrc = readFileSync('src/game/absenceView.ts', 'utf8');
ok('detail reputation delta names points',
  absenceSrc.includes("السمعة ${absence.reputationDelta >= 0 ? '+' : ''}${absence.reputationDelta} نقطة."));

const defectionSrc = readFileSync('src/game/defection.ts', 'utf8');
ok('defection reputation names scale',
  defectionSrc.includes('سمعة الملك منخفضة (${Math.round(ctx.reputation)} من 100)'));

const goalsSrc = readFileSync('src/game/personalGoals.ts', 'utf8');
ok('satisfaction goal names scale',
  goalsSrc.includes('satisfaction: (t) => `ارفع رضا الشعب إلى ${t} من 100`'));
ok('reputation goal names scale',
  goalsSrc.includes('reputation: (t) => `ارفع سمعة المملكة إلى ${t} من 100`'));

const coinSrc = readFileSync('src/game/kingsCoin.ts', 'utf8');
ok('coin price row bounds name gold',
  coinSrc.includes('(بين 8 ذهب و12 ذهب)'));

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
