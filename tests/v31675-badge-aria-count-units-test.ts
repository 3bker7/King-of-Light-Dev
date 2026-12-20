// V3.1675 — badge counts in button names printed bare with no unit:
// the folded menu and advisor aria labels ended «بانتظارك 3» and the
// notifications button name never announced its visible badge count
// at all, while neighbouring faces name «تنبيهًا». Name every unit.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1675, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31675-badge-aria-count-units-test.ts'"));

const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('menu badge names alerts',
  topBar.includes('بانتظارك ${alertsCountAr(sideMenuBadge)}'));
ok('advisor badge names alerts',
  topBar.includes('بانتظارك ${alertsCountAr(advisorBadge)}'));
ok('notifications badge announced with unit',
  topBar.includes('بانتظارك ${noticesCountAr(notificationsUnread)}'));
ok('no bare waiting count remains',
  !/بانتظارك \$\{\w+\}`/.test(topBar));

// 60-tick simulation stays sound.
let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31675-badge-aria-count-units: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
