// V3.2780 — goals tab count matches visible cards (dev
// only): Instinct daily sim «أهداف وجوائز» found monthly
// tab saying «من 3 أهداف» showing 2 cards — the goal
// filter persisted across tab switches and silently hid
// cards while the tab counter counted all. Switching tab
// (press or search landing) resets filter to «الكل».
// Alliance card nature text was technical; plain now.
// Public untouched, rewards still press-only grants.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { openGoalCards, goalCardMatchesFilter }
  from '../src/game/openGoals';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2780',
  Number(GAME_VERSION.replace('V3.', '')) >= 2780, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32780-goals-tab-filter-reset-test.ts'"));

const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('tab press resets filter',
  /onClick=\{\(\) => \{ setTab\(id\); setGoalFilter\('all'\); \}\}/
    .test(obj));
ok('search landing resets filter',
  /if \(openTabRequest\) \{ setTab\(openTabRequest\.tab\); setGoalFilter\('all'\); \}/
    .test(obj));

// 60 ticks: every tab, filter=all shows exactly tab count.
const state = createFreshGameState();
let mismatch = 0;
for (let i = 0; i < 60; i++) {
  const cards = openGoalCards(state.openGoals, 0, Date.now(), 0);
  for (const period of ['daily', 'weekly', 'monthly',
    'challenge'] as const) {
    const tab = cards.filter((c) => c.period === period);
    const visible = tab.filter(
      (c) => goalCardMatchesFilter(c, 'all'));
    if (visible.length !== tab.length) mismatch++;
  }
}
ok('60 ticks tab count equals visible cards', mismatch === 0,
  String(mismatch));

const cards = openGoalCards(state.openGoals, 0, Date.now(), 0);
const alliance = cards.find((c) => c.id === 'alliance');
ok('alliance nature plain under 12 words',
  !!alliance && alliance.natureAr.split(/\s+/).length < 12
    && !/توثيق|يُحسب|منتظر/.test(alliance.natureAr),
  alliance?.natureAr);
ok('monthly cards all in monthly tab',
  cards.filter((c) => c.natureAr.startsWith('شهري'))
    .every((c) => c.period === 'monthly'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
