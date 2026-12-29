// V3.2912 — labor faxes notify once as a counted group; mail keeps each fax.
import { readFileSync } from 'node:fs';
import { buildActionNotifications } from '../src/game/actionNotifications';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2912', Number(GAME_VERSION.replace('V3.', '')) >= 2912, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32912-labor-notification-group-test.ts'"));
const faxes: any[] = [
  { id: 'labor-1', month: 2, office: 'labor', textAr: 'أُغلق مشروع أ', status: 'unread' },
  { id: 'labor-2', month: 2, office: 'labor', textAr: 'أُغلق مشروع ب', status: 'unread' },
  { id: 'housing-1', month: 2, office: 'housing', textAr: 'أسر تنتظر سكنًا', status: 'unread' },
];
const items = buildActionNotifications({
  faxes, embassyAgreements: [], pendingMarketClaimSilver: 0,
  pendingEmbassyPaymentGold: 0, myUid: null,
});
const labor = items.filter((i) => i.titleAr.includes('مكتب العمل'));
ok('one labor notification', labor.length === 1, JSON.stringify(items));
ok('labor count named', labor[0]?.bodyAr.includes('برقيتان') || labor[0]?.bodyAr.includes('2'), labor[0]?.bodyAr);
ok('full fax texts stay in mail only', !labor[0]?.bodyAr.includes('أُغلق مشروع'), labor[0]?.bodyAr);
ok('other office still notified', items.some((i) => i.titleAr.includes('مكتب الإسكان')), JSON.stringify(items));
ok('mail source unchanged', faxes.length === 3);
for (const part of String(labor[0]?.bodyAr ?? '').split('\n')) {
  ok('notification line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
