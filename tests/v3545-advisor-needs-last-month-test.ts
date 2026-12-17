// V3.545 — human-need and tool-service advisor lines read
// lastMonthStats (written at month close) yet spoke in the present
// tense, presenting last month's counts as current. Same class as
// V3.543 theft/illness wording. Lines must name الشهر الماضي.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advisorBriefing } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.545', parseFloat(GAME_VERSION.slice(1)) >= 3.545, GAME_VERSION);

const src = readFileSync(new URL('../src/game/advisor.ts', import.meta.url), 'utf8');
ok('unmet-need line names last month', /أسرة بلا احتياجها الشهر الماضي/.test(src));
ok('group-buy line names last month', /شراء تعاوني الشهر الماضي/.test(src));
ok('observed line names last month', /طلبات الشهر الماضي/.test(src));
ok('wheel line names last month', /طلب متخصص مضمون الشهر الماضي/.test(src));
ok('tool-repair line names last month', /صيانة عدّة ناقصة الشهر الماضي/.test(src));
ok('tool-consumables line names last month', /عدّة ناقصة الشهر الماضي/.test(src));

const s = createFreshGameState();
s.lastMonthStats = { ...s.lastMonthStats, toolRepairsUnmet: 4, humanNeedGroupBuys: 3 };
const lines = advisorBriefing(s).lines.map((l) => l.textAr);
const repair = lines.find((t) => t.includes('صيانة عدّة'));
ok('repair line present', !!repair, JSON.stringify(lines));
ok('repair line names last month', !!repair && repair.includes('الشهر الماضي'), repair);
const group = lines.find((t) => t.includes('شراء تعاوني'));
ok('group line names last month', !!group && group.includes('الشهر الماضي'), group);
console.log(fails ? `${fails} FAIL` : 'v3545 ok');
process.exit(fails ? 1 : 0);
