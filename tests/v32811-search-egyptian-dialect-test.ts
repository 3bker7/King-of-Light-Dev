// V3.2811 — Egyptian everyday words returned zero search
// results though the places exist (عيش/دهب/فلوس/هدوم/ميه).
import { readFileSync } from 'node:fs';
import { searchEverything } from '../src/game/globalSearch';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2811',
  Number(GAME_VERSION.replace('V3.', '')) >= 2811, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32811-search-egyptian-dialect-test.ts'"));
const has = (q: string, label: string) =>
  searchEverything(q).some(r => r.labelAr === label);
ok('عيش finds bakery', has('عيش', 'مخبز'));
ok('ميه finds well', has('ميه', 'بئر ماء'));
ok('دهب finds gold ledger', has('دهب', 'سجل ذهب الخزينة'));
ok('فلوس finds bank', has('فلوس', 'البنك'));
ok('هدوم finds clothing shop', has('هدوم', 'محل ملابس'));
ok('لبس finds clothing factory', has('لبس', 'مصنع ملابس'));
ok('خضار finds vegetable farm', has('خضار', 'مزرعة خضروات'));
ok('لحمه finds pasture', has('لحمه', 'مرعى'));
ok('جواهر finds jeweler', has('جواهر', 'صائغ مجوهرات'));
ok('حطب finds forest', has('حطب', 'غابة أخشاب'));
ok('سرقه finds police', has('سرقه', 'الشرطة'));
ok('عيال finds families', has('عيال', 'الأسر'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
