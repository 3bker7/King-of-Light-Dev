// V3.1640 — wage gold left bare on two player faces: the offices
// wage table printed «الأجر {wage} بدل {table}» with no currency
// while both numbers are gold (flooredWage / minimumWageGold), and
// the clothing reserve line printed «ومنه {reserve} أجور عليه»
// while its sibling lines name «ذهب» for the same reserve. Name
// gold on both. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1640, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31640-wage-currency-test.ts'"));

// Behavioral: a citizen owing wages on his own filled private ad
// sees the reserve line naming gold, like its sibling lines.
const base = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const citizen = base.citizens[0];
ok('fresh citizen exists', !!citizen);
const state = {
  ...base,
  privateAds: [{
    id: 1, ownerId: citizen.id, themeId: 'farm', cubeId: 0, slot: 0,
    wage: 7, filledBy: 999, unpaidWage: 3,
  }],
} as unknown as GameState;
const view = citizenClothingPurchaseWearView(state, { citizenId: citizen.id });
ok('wage reserve computed', view.citizenWageReserveGold === 10,
  String(view.citizenWageReserveGold));
const reserveLine = view.linesAr.find((l) => l.includes('أجور عليه')) ?? '';
ok('reserve line present', reserveLine.length > 0, view.linesAr.join(' | '));
ok('reserve line names gold', reserveLine.includes('10 ذهب أجور عليه'),
  reserveLine);

// Offices wage table names gold on wage and table wage.
const palaceSrc = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('offices wage names gold', palaceSrc.includes('الأجر {wage} ذهب'));
ok('offices table wage names gold',
  palaceSrc.includes('بدل ${Math.max(line.tableWage, state.minimumWageGold)} ذهب'));

for (const line of view.linesAr)
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
