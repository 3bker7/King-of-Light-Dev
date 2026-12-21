// V3.2021 — the Inspector people header printed a fixed plural
// «العمال المعيّنون» before every appointed count («العمال
// المعيّنون 1 عامل», «العمال المعيّنون 2 عاملان»), while the
// counted headers beside it agree through countedVerbAr
// (V3.2013–V3.2015). Now the header agrees too («العامل
// المعيّن 1 عامل», «العاملان المعيّنان 2 عاملان», plural kept
// at 0/3, singular at 11). Display only; no worker rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { countedVerbAr, workersCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2021, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32021-inspector-appointed-workers-agreement-test.ts'"));

const header = (working: number, needed: number) =>
  `${countedVerbAr(working, 'العامل المعيّن', 'العاملان المعيّنان', 'العمال المعيّنون')} ${workersCountAr(working)} / المطلوب ${workersCountAr(needed)}`;

ok('zero keeps plural header',
  header(0, 5) === 'العمال المعيّنون 0 عامل / المطلوب 5 عمال', header(0, 5));
ok('one takes singular header',
  header(1, 5) === 'العامل المعيّن 1 عامل / المطلوب 5 عمال', header(1, 5));
ok('two takes dual header',
  header(2, 5) === 'العاملان المعيّنان 2 عاملان / المطلوب 5 عمال', header(2, 5));
ok('three keeps plural header',
  header(3, 5) === 'العمال المعيّنون 3 عمال / المطلوب 5 عمال', header(3, 5));
ok('eleven takes singular header',
  header(11, 12) === 'العامل المعيّن 11 عاملًا / المطلوب 12 عاملًا', header(11, 12));
ok('lines under 12 words',
  [header(0, 5), header(1, 5), header(2, 5), header(11, 12)]
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('source uses agreeing appointed header',
  src.includes("countedVerbAr(counts.working, 'العامل المعيّن', 'العاملان المعيّنان', 'العمال المعيّنون')"));
ok('no fixed plural appointed header left',
  !src.includes('`العمال المعيّنون ${workersCountAr(counts.working)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32021 OK ${pass}/${pass}` : `v32021 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
