// V3.543 — theftsCaught/newIllnessCases live in lastMonthStats
// (written at month close in monthlyProcessor), yet the advisor
// lines claimed "هذا الشهر" (this month), presenting last month's
// counts as current. The unmet-food line already says الشهر الماضي.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.543', parseFloat(GAME_VERSION.slice(1)) >= 3.543, GAME_VERSION);

const src = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
ok('no last-month stat claims this month', !/theftsCaught\} سرقة هذا الشهر|newIllnessCases\} إصابة جديدة هذا الشهر/.test(src));
ok('theft line names last month', /theftsCaught\} سرقة الشهر الماضي/.test(src));

const s = createFreshGameState();
s.lastMonthStats = { ...s.lastMonthStats, newIllnessCases: 7, diseaseDeaths: 0 };
const line = advisorBriefing(s).lines.find((l) => l.textAr.includes('إصابة جديدة'));
ok('illness line present', !!line, JSON.stringify(advisorBriefing(s).lines.map((l) => l.textAr)));
ok('illness line names last month', !!line && line.textAr.includes('الشهر الماضي') && !line.textAr.includes('هذا الشهر'), line?.textAr);
console.log(fails ? `${fails} FAIL` : 'v3543 ok');
process.exit(fails ? 1 : 0);
