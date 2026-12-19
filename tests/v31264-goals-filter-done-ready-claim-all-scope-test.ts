// V3.1264 — goals filter truth (ChatGPT ruling + Instinct live
// V3.1262): «اللي خلص» counted claimed only, so 6 ready daily goals
// showed done=0 while the claim-all button said 11. Done must be
// ready||claimed («مكتمل»), ready stays ready&&!claimed, pending
// stays !ready&&!claimed. The 11 was not a duplicate count: since
// V3.1260 claim-all gathers every period + level objectives + the
// personal goal, while the filter only sees the open tab — so the
// button label must declare that wider scope. No payout, amount,
// manual-press or auto-claim change; tab «مستلم» stays claimed-only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as og from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
const search = readFileSync('src/game/globalSearch.ts', 'utf8');
const match = (og as any).goalCardMatchesFilter as
  ((c: { ready: boolean; claimed: boolean }, f: string) => boolean) | undefined;
const claimIdsOf = (og as any).readyClaimIdsFromCards as
  ((cards: unknown[]) => string[]) | undefined;
const claimAllCount = (og as any).claimAllReadyCount as
  ((cards: unknown[], objectives: number, personal: boolean) => number) | undefined;

ok('filter renamed مكتمل', face.includes("labelAr: 'مكتمل'"));
ok('old misleading filter label gone', !face.includes("labelAr: 'اللي خلص'"));
ok('button declares all-goals scope', face.includes('استلم كل الجاهز في كل الأهداف'));
ok('search label matches button', search.includes("labelAr: 'استلم كل الجاهز في كل الأهداف'"));
ok('filter uses shared predicate', /goalCardMatchesFilter\(c, goalFilter\)/.test(face));
ok('claim-all count uses shared counter', /claimAllReadyCount\(goalCards, readyObjectiveIds\.length/.test(face));
ok('tab مستلم stays claimed-only', /const tabDone = tabCards\.filter\(\(c\) => c\.claimed\)\.length/.test(face));
ok('no auto claim effect', !/useEffect\([^)]*onClaimGoalReward/.test(face));
ok('manual claim button stays', face.includes("'استلم الجائزة'") || face.includes('استلم الجائزة'));
// V3.1263 head was pushed with AdvisorOverlay JSX broken (details
// closed after the daily tab), freezing live at V3.1262; the fold
// must close inside the briefing tab, before the daily tab opens.
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const advisorBody = advisor.slice(advisor.indexOf("{/* Body */}"));
ok('advisor fold closes before daily tab',
  advisorBody.indexOf('</details>') > 0
  && advisorBody.indexOf('</details>')
    < advisorBody.indexOf("{activeTab === 'daily' && ("));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1264, GAME_VERSION);

// Classification truth table.
ok('predicate exists', typeof match === 'function');
if (match) {
  ok('ready in مكتمل', match({ ready: true, claimed: false }, 'done'));
  ok('ready in محتاج استلام', match({ ready: true, claimed: false }, 'ready'));
  ok('ready not in اللي لسه', !match({ ready: true, claimed: false }, 'pending'));
  ok('claimed in مكتمل only', match({ ready: false, claimed: true }, 'done')
    && !match({ ready: false, claimed: true }, 'ready')
    && !match({ ready: false, claimed: true }, 'pending'));
  ok('unfinished in اللي لسه only', match({ ready: false, claimed: false }, 'pending')
    && !match({ ready: false, claimed: false }, 'done')
    && !match({ ready: false, claimed: false }, 'ready'));
  ok('all shows everything', match({ ready: true, claimed: false }, 'all')
    && match({ ready: false, claimed: true }, 'all')
    && match({ ready: false, claimed: false }, 'all'));
}

// Real cards: 1 ready daily + 1 claimed daily + 1 ready weekly.
// Daily tab ready filter = 1, but claim-all scope = 2 goal claims
// + 1 level objective + 1 personal = 4 (the Instinct 6-vs-11 shape).
const now = Date.now();
const keys = og.openGoalPeriodKeys(now);
const goals = {
  ...og.createOpenGoalsState(),
  dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey,
  accountCreatedMs: now - 86400000,
  ready: [`login:${keys.dayKey}`, `collect-week:${keys.weekKey}`],
  claimed: [`play60:${keys.dayKey}`],
};
const cards = og.openGoalCards(goals, 0, now, 0);
const daily = cards.filter((c) => c.period === 'daily');
const inFilter = (list: typeof cards, f: string) =>
  match ? list.filter((c) => match(c, f)) : [];
ok('daily مكتمل = ready+claimed', inFilter(daily, 'done').length === 2,
  `done=${inFilter(daily, 'done').length}`);
ok('daily محتاج استلام = ready only', inFilter(daily, 'ready').length === 1);
ok('daily اللي لسه excludes both', inFilter(daily, 'pending').length === daily.length - 2);
ok('opening filter claims nothing', goals.ready.length === 2 && goals.claimed.length === 1);
ok('claim ids deduped across periods', !!claimIdsOf
  && claimIdsOf(cards).length === 2
  && new Set(claimIdsOf(cards)).size === 2,
  claimIdsOf ? claimIdsOf(cards).join(',') : 'missing');
ok('claim-all count = goals+objective+personal', !!claimAllCount
  && claimAllCount(cards, 1, true) === 4,
  claimAllCount ? String(claimAllCount(cards, 1, true)) : 'missing');
// One press pays exactly the counted goal claims, once each.
let pressState: any = goals; let paid = 0;
for (const id of claimIdsOf ? claimIdsOf(cards) : []) {
  const r = og.claimOpenGoalReward(pressState, id, now);
  pressState = r.goals; if (r.status === 'paid') paid++;
}
ok('press pays every counted goal claim', paid === 2, `paid=${paid}`);
ok('second press pays nothing again', (claimIdsOf ? claimIdsOf(cards) : [])
  .every((id) => og.claimOpenGoalReward(pressState, id, now).status !== 'paid'));

// 60-tick simulation: ticks + filter reads never auto-claim.
let sim: any = createFreshGameState(7);
const claimedBefore = sim.openGoals?.claimed?.length ?? 0;
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
const simCards = og.openGoalCards(sim.openGoals, 0, Date.now(), 0);
if (match) for (const f of ['all', 'done', 'pending', 'ready']) simCards.filter((c) => match(c, f));
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
ok('60 ticks + filter: no auto claim',
  (sim.openGoals?.claimed?.length ?? 0) === claimedBefore,
  `claimed ${claimedBefore}->${sim.openGoals?.claimed?.length}`);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31264 ok ${pass}/${pass}`);
if (fail) process.exit(1);
