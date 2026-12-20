// V3.1693 — top-bar badge names printed the 11-99 counted form for
// every count: «بانتظارك 3 تنبيهًا», «بانتظارك 3 إشعارًا», while
// Arabic 3-10 takes the plural («3 تنبيهات», «3 إشعارات») via the
// V3.1689 countedNounAr helper. 1, 2 and 11+ keep their forms.
// Display only.
import { readFileSync } from 'node:fs';
import {
  alertsCountAr,
  noticesCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1693, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31693-badge-counted-noun-test.ts'"));

const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('no fixed counted form left',
  !/\}\s*(تنبيهًا|إشعارًا)(?![\p{L}])/u.test(topBar));
ok('menu badge uses helper', topBar.includes('alertsCountAr(sideMenuBadge)'));
ok('advisor badge uses helper', topBar.includes('alertsCountAr(advisorBadge)'));
ok('notifications badge uses helper',
  topBar.includes('noticesCountAr(notificationsUnread)'));

ok('alerts 1 singular', alertsCountAr(1) === '1 تنبيه', alertsCountAr(1));
ok('alerts 2 dual', alertsCountAr(2) === '2 تنبيهان', alertsCountAr(2));
ok('alerts 3 plural', alertsCountAr(3) === '3 تنبيهات', alertsCountAr(3));
ok('alerts 10 plural', alertsCountAr(10) === '10 تنبيهات', alertsCountAr(10));
ok('alerts 11 accusative', alertsCountAr(11) === '11 تنبيهًا', alertsCountAr(11));
ok('alerts 100 singular', alertsCountAr(100) === '100 تنبيه', alertsCountAr(100));
ok('alerts 103 plural', alertsCountAr(103) === '103 تنبيهات', alertsCountAr(103));
ok('notices 1 singular', noticesCountAr(1) === '1 إشعار', noticesCountAr(1));
ok('notices 2 dual', noticesCountAr(2) === '2 إشعاران', noticesCountAr(2));
ok('notices 5 plural', noticesCountAr(5) === '5 إشعارات', noticesCountAr(5));
ok('notices 11 accusative', noticesCountAr(11) === '11 إشعارًا', noticesCountAr(11));

const faces = [
  `بانتظارك ${alertsCountAr(3)}`,
  `إشعارات — بانتظارك ${noticesCountAr(5)}`,
];
ok('lines under 12 words', faces.every((l) => words(l) < 12), faces.join(' | '));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31693-badge-counted-noun: ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
