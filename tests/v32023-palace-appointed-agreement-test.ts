// V3.2023 — the palace labor roster printed a fixed plural
// «معيّنون فعليًا» before every appointed count («معيّنون
// فعليًا: 1 عامل», «معيّنون فعليًا: 2 عاملان»), while the
// counted headers beside it agree through countedVerbAr
// (V3.2013–V3.2021). Now the label agrees too («معيّن فعليًا:
// 1 عامل», «معيّنان فعليًا: 2 عاملان», plural kept at 0/3,
// singular at 11). Display only; no worker rule or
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2023, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32023-palace-appointed-agreement-test.ts'"));

const label = (working: number) =>
  `${countedVerbAr(working, 'معيّن فعليًا', 'معيّنان فعليًا', 'معيّنون فعليًا')}: ${workersCountAr(working)}`;

ok('zero keeps plural label',
  label(0) === 'معيّنون فعليًا: 0 عامل', label(0));
ok('one takes singular label',
  label(1) === 'معيّن فعليًا: 1 عامل', label(1));
ok('two takes dual label',
  label(2) === 'معيّنان فعليًا: 2 عاملان', label(2));
ok('three keeps plural label',
  label(3) === 'معيّنون فعليًا: 3 عمال', label(3));
ok('eleven takes singular label',
  label(11) === 'معيّن فعليًا: 11 عاملًا', label(11));
ok('lines under 12 words',
  [label(0), label(1), label(2), label(11)]
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('source uses agreeing appointed label',
  src.includes("countedVerbAr(workerCounts.working, 'معيّن فعليًا', 'معيّنان فعليًا', 'معيّنون فعليًا')"));
ok('no fixed plural appointed label left',
  !src.includes('معيّنون فعليًا: {workersCountAr(workerCounts.working)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32023 OK ${pass}/${pass}` : `v32023 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
