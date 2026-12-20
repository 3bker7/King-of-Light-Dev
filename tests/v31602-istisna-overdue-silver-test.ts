// V3.1602 — overdue istisna installments settle in fractional gold
// (a deferred 18.75), but istisnaOverdue floored them to whole gold.
// The satisfaction face therefore named only «18 ذهب», and every
// satisfaction path deducted for 18 instead of the real 18.75.
import { readFileSync } from 'node:fs';
import {
  createConstructionIstisna,
  istisnaOverdue,
} from '../src/game/construction';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { arrearsSatisfactionPenalty } from '../src/game/people';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1602, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31602-istisna-overdue-silver-test.ts'"));

const active = {
  ...createConstructionIstisna(),
  status: 'active' as const,
  deferredDue: 18.75,
};
ok('active overdue keeps silver', istisnaOverdue(active) === 18.75,
  String(istisnaOverdue(active)));
ok('frozen overdue keeps half silver',
  istisnaOverdue({ ...active, status: 'frozen', deferredDue: 0.505 }) === 0.505,
  String(istisnaOverdue({ ...active, status: 'frozen', deferredDue: 0.505 })));
ok('settled overdue is zero',
  istisnaOverdue({ ...active, status: 'settled' }) === 0);
ok('negative overdue is zero',
  istisnaOverdue({ ...active, deferredDue: -18.75 }) === 0);
ok('forged overdue is zero',
  istisnaOverdue({ ...active, deferredDue: Number.NaN }) === 0);
ok('exact pool deducts more than floored pool',
  arrearsSatisfactionPenalty(istisnaOverdue(active), 10) >
    arrearsSatisfactionPenalty(18, 10),
  `${arrearsSatisfactionPenalty(istisnaOverdue(active), 10)} vs ` +
    `${arrearsSatisfactionPenalty(18, 10)}`);

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('satisfaction face names gold/silver',
  hud.includes('ومتأخرات استصناع مجمعة: ${formatGoldAmountAr(istisnaArrears)}.'));
ok('satisfaction face not raw whole gold',
  !hud.includes('ومتأخرات استصناع مجمعة: ${istisnaArrears} ذهب.'));

const line = `ومتأخرات استصناع مجمعة: ${formatGoldAmountAr(18.75)}.`;
ok('line names gold/silver', line.includes('18 ذهب و75 فضة'), line);
ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);
ok('line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31602 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
