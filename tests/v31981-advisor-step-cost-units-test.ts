// V3.1981 — the advisor first-step cost line printed bare
// material amounts and raw English keys («ناقصك 2 خشب و1 brick
// و1 glass» for a house), while sibling shortage faces name
// the unit after «ناقصك/ينقص» («ينقص 2 وحدتين», V3.1928) and
// brick/glass are «طوب»/«زجاج» everywhere else. Now the missing
// list uses unitsObjectCountAr and RES_AR covers every
// materialCosts key (wood/stone/iron/brick/glass), split so
// each line stays under 12 words. Display only; no cost,
// material bill or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { deriveFirstStep } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1981, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31981-advisor-step-cost-units-test.ts'"));

const s: any = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
s.citizens = s.citizens.map((c: any) => ({ ...c, homeCubeId: null, householdId: null }));
const step = deriveFirstStep(s, 1);
ok('housing arm step', step.id === 'housing'
  && step.action.type === 'arm_theme', JSON.stringify(step.action));
ok('missing materials named with units',
  step.costAr === 'التكلفة 25 ذهب —\nناقصك 2 وحدتين خشب و1 وحدة طوب و1 وحدة زجاج.',
  step.costAr);
ok('no raw English material key',
  !/brick|glass/.test(step.costAr ?? ''), step.costAr);
ok('each line under 12 words',
  (step.costAr ?? '').split('\n').every((l) =>
    l.split(/\s+/).filter(Boolean).length < 12), step.costAr);

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses units helper for missing list',
  src.includes('${unitsObjectCountAr(amt ?? 0)} ${RES_AR[res] ?? res}'));
ok('RES_AR covers brick and glass',
  src.includes("brick: 'طوب'") && src.includes("glass: 'زجاج'"));
ok('no bare amount left in missing list',
  !src.includes('.map(([res, amt]) => `${amt} ${RES_AR[res] ?? res}`)'));

const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok('cost line breaks render in overlay and pill',
  overlay.includes('className="text-[#F2CA6B] font-bold whitespace-pre-line">{step.costAr}')
  && app.includes('className="text-[#F2CA6B] text-xs font-bold whitespace-pre-line">{step.costAr}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31981 OK ${pass}/${pass}` : `v31981 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
