// V3.2785 — search finds individual goals (dev only).
// Instinct confirmed defect: searching the exact face name
// «دخول المملكة اليوم» returned zero results — search knew
// the goals tabs but not one goal card. General law: the
// current goal cards (today's selected daily set plus the
// weekly/monthly/challenge cards actually shown) are search
// results by their exact face name; press opens that goal's
// tab. Goals not shown today are never promised.
import { readFileSync } from 'node:fs';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { createOpenGoalsState, openGoalCards } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (l: string) =>
  l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version at least V3.2785',
  Number(GAME_VERSION.replace('V3.', '')) >= 2785, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32785-search-individual-goals-test.ts'"));

const now = Date.UTC(2026, 11, 28, 12);
const cards = openGoalCards(createOpenGoalsState(), 10, now, 0);
const goals = cards.map((c) => ({
  id: c.id, labelAr: c.labelAr, period: c.period,
}));
const find = (q: string) =>
  searchEverything(q, 12, { goals } as never);

const login = find('دخول المملكة اليوم');
ok('exact daily goal found', login.some((r: any) =>
  r.kind === 'goal' && r.labelAr === 'دخول المملكة اليوم' &&
  r.period === 'daily'), JSON.stringify(login));
for (const period of ['weekly', 'monthly', 'challenge'] as const) {
  const card = cards.find((c) => c.period === period)!;
  const hits = find(card.labelAr);
  ok(`exact ${period} goal found`, hits.some((r: any) =>
    r.kind === 'goal' && r.goalId === card.id &&
    r.period === period), JSON.stringify(hits));
}

// Every shown card is findable by its exact face name, and
// no goal outside the shown set is promised.
let missing = 0;
for (const card of cards) {
  if (!find(card.labelAr).some((r: any) =>
    r.kind === 'goal' && r.goalId === card.id)) missing++;
}
ok('every shown goal findable by exact name', missing === 0,
  `missing=${missing}/${cards.length}`);
ok('unshown goal not promised',
  !find('هدف غير موجود أبدًا').some((r: any) => r.kind === 'goal'));

// Stable unique row identity even when several goals match.
const many = searchEverything('اجمع', 12, { goals } as never)
  .filter((r: any) => r.kind === 'goal');
ok('goal row keys unique',
  new Set(many.map((r) => searchResultKey(r as never))).size ===
    many.length && many.length > 1,
  JSON.stringify(many.map((r) => searchResultKey(r as never))));
ok('goal hints under 12 words',
  many.every((r) => words(r.hintAr) < 12));

// Wiring: App feeds the real current cards, BuildDock press
// opens the goal period tab through the existing door.
const app = readFileSync('src/App.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('App passes current goal cards to search',
  app.includes('searchGoals={') && app.includes('openGoalCards('));
ok('BuildDock feeds goals into searchEverything',
  dock.includes('searchGoals') &&
  /searchEverything\(searchQuery, 12, \{[^}]*goals: searchGoals/.test(dock));
ok('goal press opens its period tab',
  dock.includes("r.kind === 'goal'") &&
  dock.includes('onSearchMenu?.(`goals-${r.period}`)'));
ok('search result touch at least 44',
  dock.includes('min-h-11 w-full text-right rounded-xl'));

// 60 ticks bounded; one-minute simulation runs separately.
let sim: any = createFreshGameState(now);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
