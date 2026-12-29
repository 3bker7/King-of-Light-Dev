// V3.2908 — an empty daily report is one honest card, pager bounds are named.
import { readFileSync } from 'node:fs';
import { deriveDailyBriefingFromRecords } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2908', Number(GAME_VERSION.replace('V3.', '')) >= 2908, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32908-advisor-daily-empty-report-test.ts'"));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const derived = deriveDailyBriefingFromRecords({ day: 4, ledger: [], marketStory: [] });
ok('record-less day truly empty', derived.events.length === 0 && derived.missing.length === 0 && derived.guidance.length === 0);
ok('all-empty state computed from shown lines', adv.includes('const dailyAllEmpty ='));
ok('one quiet-day card', adv.includes('يوم هادئ: لا أحداث ولا نقص ظاهر.'));
ok('quiet card under 12 words', 'يوم هادئ: لا أحداث ولا نقص ظاهر.'.split(/\s+/).length < 12);
ok('latest bound named, not dead next button', adv.includes('أحدث يوم') && !adv.includes('disabled={effectiveDailyDay >= latestDailyDay}'));
ok('earliest bound named, not dead previous button', adv.includes('أقدم يوم') && !adv.includes('disabled={effectiveDailyDay <= earliestDailyDay}'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
