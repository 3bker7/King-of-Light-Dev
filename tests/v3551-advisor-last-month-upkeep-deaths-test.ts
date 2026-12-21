// V3.551 — advisor upkeep-shortfall and disease-death lines read
// lastMonthStats (written at month close) yet spoke in the present,
// presenting last month's shortfall/deaths as current all month.
// Same class as V3.543/V3.545/V3.547. Lines must name الشهر الماضي.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.551', parseFloat(GAME_VERSION.slice(1)) >= 3.551, GAME_VERSION);

const src = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
ok('upkeep line names last month', /صيانة الشهر الماضي ناقصة/.test(src));
ok('upkeep line drops present claim', !/textAr: `صيانة ناقصة:/.test(src));
ok('disease-death line names last month', /مات بالمرض الشهر الماضي/.test(src));
ok('disease-death line drops present claim', !/textAr: `وفيات مرض \$\{/.test(src));

const s = createFreshGameState();
s.lastMonthStats = { ...s.lastMonthStats, upkeepDue: 10, upkeepPaid: 4, diseaseDeaths: 2 };
const lines = advisorBriefing(s).lines.map((l) => l.textAr);
const upkeep = lines.find((t) => t.includes('صيانة') && t.includes('دُفع'));
ok('upkeep line present', !!upkeep, JSON.stringify(lines));
ok('upkeep line names last month', !!upkeep && upkeep.includes('الشهر الماضي'), upkeep);
const deaths = lines.find((t) => t.includes('مات بالمرض'));
ok('deaths line present', !!deaths, JSON.stringify(lines));
ok('deaths line names last month', !!deaths && deaths.includes('الشهر الماضي'), deaths);
console.log(fails ? `${fails} FAIL` : 'v3551 ok');
process.exit(fails ? 1 : 0);
