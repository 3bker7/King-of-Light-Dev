// V3.1698 — advisor definition-card counts printed the 11-99
// counted form for every count («المحفوظ 3 سطر», «البرقيات 4
// برقية», «1 تقريرًا», «1 سطرًا»), while Arabic 3-10 takes the
// plural («3 أسطر», «4 برقيات»), 2 the dual and 1 the singular
// via the V3.1689 countedNounAr helper. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1698, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31698-advisor-card-counted-noun-test.ts'"));

const fresh = createFreshGameState(1700000000000, 1700000000000, undefined, true, undefined, true);
const fax = (id: string, status: OfficeFax['status']): OfficeFax => ({
  id, office: 'housing', month: 0, textAr: 'برقية', status,
} as OfficeFax);
const briefing = {
  month: fresh.totalMonths,
  topAction: { type: 'arm_theme', themeId: 'house' },
  lines: [
    { severity: 'critical', textAr: 'متأخرات رواتب 5 ذهب — تخفض رضا الشعب', action: { type: 'none' } },
    { severity: 'medium', textAr: 'راجع البورصة لبيع الفائض', action: { type: 'open_bourse' } },
    { severity: 'high', textAr: 'ابنِ بيتًا للأسرة المنتظرة', action: { type: 'arm_theme', themeId: 'house' } },
  ],
};

// Fixture A: 3 stored / 2 shown / 1 dropped, 2 daily days,
// 1 unread report, 1 route button, 1 locked route, 4 faxes.
const stateA = {
  ...fresh,
  arrears: 0,
  advisorBriefing: briefing,
  advisorDailyBriefings: [
    { day: 1, read: false, events: [], missing: [], guidance: [] },
    { day: 2, read: true, events: [], missing: [], guidance: [] },
  ],
  officeFaxes: [fax('a', 'unread'), fax('b', 'acted'), fax('c', 'dismissed'), fax('d', 'read')],
} as unknown as GameState;
const viewA = advisorDiagnosisRouteFixView(stateA);
const textA = viewA.linesAr.join('\n');
ok('stored/shown 3-10 plural + dual',
  textA.includes('المحفوظة 3 أسطر · الظاهران 2 سطران.'), textA);
ok('dropped singular', textA.includes('المحذوف لانتهاء سببه: 1 سطر.'), textA);
ok('daily days dual', textA.includes('تقرير اليوم المحفوظ: 2 يومان.'), textA);
ok('unread report singular', textA.includes('لسه ما اتفتحش: 1 تقرير.'), textA);
ok('route buttons singular', textA.includes('سطر بزر طريق: 1 سطر.'), textA);
ok('locked routes singular', textA.includes('طريقها مقفول بمستواك: 1 طريق.'), textA);
ok('faxes 3-10 plural', textA.includes('البرقيات 4 برقيات · جديدة 1 برقية.'), textA);
ok('fax fates singular', textA.includes('فتحت طريقها 1 برقية · مغلقة 1 برقية.'), textA);

// Fixture B: 5 daily days / 3 unread, 6 faxes (3 acted, 2 dismissed).
const stateB = {
  ...fresh,
  arrears: 0,
  advisorBriefing: briefing,
  advisorDailyBriefings: [1, 2, 3, 4, 5].map((day) => ({
    day, read: day > 3, events: [], missing: [], guidance: [],
  })),
  officeFaxes: [
    fax('a', 'unread'), fax('b', 'acted'), fax('c', 'acted'),
    fax('d', 'acted'), fax('e', 'dismissed'), fax('f', 'dismissed'),
  ],
} as unknown as GameState;
const viewB = advisorDiagnosisRouteFixView(stateB);
const textB = viewB.linesAr.join('\n');
ok('daily days 3-10 plural', textB.includes('تقرير اليوم المحفوظ: 5 أيام.'), textB);
ok('unread reports 3-10 plural', textB.includes('لسه ما اتفتحش: 3 تقارير.'), textB);
ok('faxes total 3-10 plural', textB.includes('البرقيات 6 برقيات · جديدة 1 برقية.'), textB);
ok('fax fates plural + dual',
  textB.includes('فتحت طريقها 3 برقيات · مغلقتان 2 برقيتان.'), textB);
ok('every line under 12 words',
  [...viewA.linesAr, ...viewB.linesAr]
    .every((l) => l.split('\n').every((s) => words(s) < 12)), textA + '\n' + textB);

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31698 OK ${pass}/${pass}` : `v31698 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
