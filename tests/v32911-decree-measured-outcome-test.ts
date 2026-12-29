// V3.2911 — every decree gets a measured month-end outcome, plainly.
import { readFileSync } from 'node:fs';
import { logDecree, measureDecreeActuals } from '../src/game/decrees';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2911', Number(GAME_VERSION.replace('V3.', '')) >= 2911, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32911-decree-measured-outcome-test.ts'"));
let decrees = logDecree([], {
  month: 2, kind: 'advisor_action', labelAr: 'ابنِ مزرعة',
  projectedAr: 'الأكل يكفي يومين', projectedValue: null,
});
decrees = logDecree(decrees, {
  month: 2, kind: 'land_reject', labelAr: 'رفض طلب شراء أرض',
  projectedAr: 'الاحتفاظ بالأرض', projectedValue: null,
});
const measured = measureDecreeActuals(decrees, 2, {
  foodRevenue: 0, leisureRevenue: 0, businessTax: 18, importSink: 0,
  leisureSink: 0, unmetFood: 7, taxWithheld: 0, grantsPaid: 0,
  projectsClosed: 1,
} as never, 73);
ok('both decisions measured', measured.every((d) => d.actualAr !== null && d.actualValue === 73), JSON.stringify(measured));
ok('satisfaction outcome named', measured.every((d) => d.actualAr?.includes('رضا الشعب 73 من 100')), JSON.stringify(measured));
ok('food and closed projects named', measured.every((d) => d.actualAr?.includes('أكل ناقص') && d.actualAr?.includes('مشاريع مقفولة')), JSON.stringify(measured));
ok('no technical scale phrase', measured.every((d) => !d.actualAr?.includes('ميزان المملكة')), JSON.stringify(measured));
for (const d of measured) {
  for (const part of String(d.actualAr).split('\n')) {
    ok('actual line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
