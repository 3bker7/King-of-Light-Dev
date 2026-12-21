// V3.1685 — advisor definition-card counts printed bare
// («الظاهر 2», «المحذوف لانتهاء سببه: 1», «البرقيات 4 ·
// جديدة 1») with no unit named, while neighbouring lines name
// «سطر» and «يوم». Name every count's unit. Display only.
import { readFileSync } from 'node:fs';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, OfficeFax } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1685, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31685-advisor-card-count-units-test.ts'"));

const fresh = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
const fax = (id: string, status: OfficeFax['status']): OfficeFax => ({
  id, office: 'housing', month: 0, textAr: 'برقية', status,
} as OfficeFax);
const state = {
  ...fresh,
  arrears: 0,
  advisorBriefing: {
    month: fresh.totalMonths,
    topAction: { type: 'arm_theme', themeId: 'house' },
    lines: [
      { severity: 'critical', textAr: 'متأخرات رواتب 5 ذهب — تخفض رضا الشعب', action: { type: 'none' } },
      { severity: 'medium', textAr: 'راجع البورصة لبيع الفائض', action: { type: 'open_bourse' } },
      { severity: 'high', textAr: 'ابنِ بيتًا للأسرة المنتظرة', action: { type: 'arm_theme', themeId: 'house' } },
    ],
  },
  advisorDailyBriefings: [
    { day: 1, read: false, events: [], missing: [], guidance: [] },
    { day: 2, read: true, events: [], missing: [], guidance: [] },
  ],
  officeFaxes: [fax('a', 'unread'), fax('b', 'acted'), fax('c', 'dismissed'), fax('d', 'read')],
} as unknown as GameState;

const view = advisorDiagnosisRouteFixView(state);
const text = view.linesAr.join('\n');
ok('shown lines name unit', text.includes('المحفوظة 3 أسطر · الظاهران 2 سطران.'), text);
ok('dropped lines name unit', text.includes('المحذوف لانتهاء سببه: 1 سطر.'), text);
ok('unread daily names unit', text.includes('لسه ما اتفتحش: 1 تقرير.'), text);
ok('route buttons name unit', text.includes('سطر بزر طريق: 1 سطر.'), text);
ok('locked routes name unit', text.includes('طريقها مقفول بمستواك: 1 طريق.'), text);
ok('faxes name unit', text.includes('البرقيات 4 برقيات · جديدة 1 برقية.'), text);
ok('fax fates name unit', text.includes('فتحت طريقها 1 برقية · مغلقة 1 برقية.'), text);
ok('every line under 12 words',
  view.linesAr.every((l) => l.split('\n').every((s) => words(s) < 12)), text);

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31685 OK ${pass}/${pass}` : `v31685 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
