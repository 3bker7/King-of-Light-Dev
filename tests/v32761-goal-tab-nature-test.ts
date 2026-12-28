// V3.2761 — goal tab matches goal nature (dev only).
// Instinct daily sim 2026-12-28 «أهداف وجوائز» on V3.2758:
// monthly tab counter said 3, player saw 2 cards; a card
// labelled «شهري — يتصفّر آخر الشهر» sat inside «تحدي» tab.
// Code truth: monthly held cumulative invest-500, challenge
// held monthly collect-month50 + trade-250-month — tab name
// fought card nature. Fix: monthly-nature cards live in
// monthly tab, cumulative invest-500 lives in challenge.
// Claim ids/rewards/reset unchanged; claim stays manual
// «استلم الجائزة», grant never treasury. Public V0.08
// untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import { createOpenGoalsState, openGoalCards } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2761',
  Number(GAME_VERSION.replace('V3.', '')) >= 2761, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32761-goal-tab-nature-test.ts'"));

const cards = openGoalCards(createOpenGoalsState(), 10, Date.now(), 0);
const byId = (id: string) => cards.find((c) => c.id.startsWith(id));
const monthly = cards.filter((c) => c.period === 'monthly');
const challenge = cards.filter((c) => c.period === 'challenge');

ok('monthly-nature cards live in monthly tab',
  byId('collect-month50')?.period === 'monthly' &&
  byId('trade-250-month')?.period === 'monthly',
  `${byId('collect-month50')?.period}/${byId('trade-250-month')?.period}`);
ok('cumulative invest-500 lives in challenge tab',
  byId('invest-500')?.period === 'challenge',
  byId('invest-500')?.period);
ok('every monthly card nature says monthly',
  monthly.every((c) => c.natureAr.startsWith('شهري')),
  monthly.map((c) => `${c.id}:${c.natureAr}`).join(' | '));
ok('no challenge card nature says monthly',
  challenge.every((c) => !c.natureAr.startsWith('شهري')),
  challenge.map((c) => `${c.id}:${c.natureAr}`).join(' | '));
ok('monthly counter source equals monthly cards shown',
  monthly.length === 4, String(monthly.length));
ok('challenge counter source equals challenge cards shown',
  challenge.length === 3, String(challenge.length));
ok('no card lost or duplicated in the move',
  new Set(cards.map((c) => c.id)).size === cards.length &&
  !!byId('collect-month35') && !!byId('employ') &&
  !!byId('invest-2000') && !!byId('alliance'));
ok('rewards unchanged by tab move',
  byId('collect-month50')?.rewards.length === 3 &&
  byId('trade-250-month')?.rewards[0]?.amount === 3 &&
  byId('invest-500')?.rewards[0]?.amount === 2);
ok('alliance nature plain, under 12 words',
  byId('alliance')?.natureAr === 'اجتماعي منتظر توثيق — لا يُحسب بعد' &&
  (byId('alliance')?.natureAr.split(/\s+/).length ?? 99) < 12,
  byId('alliance')?.natureAr);
ok('cumulative nature plain, never resets',
  byId('invest-500')?.natureAr === 'تراكمي — لا يتصفّر، مرة واحدة بس' &&
  byId('invest-2000')?.natureAr === 'تراكمي — لا يتصفّر، مرة واحدة بس');
ok('nothing ready or claimed by the move itself',
  cards.every((c) => !c.ready && c.claimIds.length === 0));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
