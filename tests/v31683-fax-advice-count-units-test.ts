// V3.1683 — advisor fax data lines printed bare counts
// («أراضي بنك الشعب: 0», «تعثر 1/3», «وفيات السجل الأبدي: 2»,
// «السير الذاتية النشطة: 1 · إعلانات القطاع الخاص الشاغرة: 1»)
// while neighbouring fax lines name «أسرة» / «شهر» / gold. Name
// the unit on every fax data line. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { adviseFax } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1683, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31683-fax-advice-count-units-test.ts'"));

const fax = (id: string, office: string) =>
  ({ id, month: 1, office, textAr: 'برقية', status: 'unread' }) as never;
const lines: string[] = [];

// Bank seize, none left.
{
  const s = createFreshGameState();
  const a = adviseFax(fax('fax-seize-0', 'bank'), s);
  lines.push(a.dataAr);
  ok('seize none names plots', a.dataAr.includes('الأراضي لدى بنك الشعب: 0 قطعة'), a.dataAr);
}
// Bank seize, one held.
{
  const s = createFreshGameState();
  const bankCube = { ...s.cubes.find((c) => c.owner === 'neutral')!, owner: 'bank' as const };
  const s2: GameState = { ...s, cubes: s.cubes.map((c) => (c.id === bankCube.id ? bankCube : c)) };
  const a = adviseFax(fax('fax-seize-1', 'bank'), s2);
  lines.push(a.dataAr);
  ok('seize held names plots', a.dataAr.includes('الأرض لدى بنك الشعب: 1 قطعة'), a.dataAr);
}
// Missed qard hasan installment.
{
  const s = createFreshGameState();
  const loan: any = {
    id: 'l1', principal: 100, repayable: 120, termMonths: 6, startMonth: 0,
    monthsElapsed: 1, collateralCubeIds: [], missedCount: 1, deferredDue: 0,
    paidSoFar: 20, status: 'active',
  };
  const s2: GameState = { ...s, bankLoans: [loan] };
  const a = adviseFax(fax('fax-bank-1', 'bank'), s2);
  lines.push(a.dataAr);
  ok('missed names times', a.dataAr.includes('تعثر 1 مرة من 3 مرات'), a.dataAr);
}
// Registry orphan + deaths.
{
  const s = createFreshGameState();
  const s2: GameState = {
    ...s,
    eternalRecord: [{}, {}] as never,
  };
  const orphan = adviseFax(fax('fax-orphan-1', 'registry'), s2);
  lines.push(orphan.dataAr);
  ok('orphan total names deceased',
    orphan.dataAr.includes('إجمالي السجل الأبدي: 2 متوفيان'), orphan.dataAr);
  const deaths = adviseFax(fax('fax-death-1', 'registry'), s2);
  lines.push(deaths.dataAr);
  ok('deaths name deceased',
    deaths.dataAr.includes('وفيات السجل الأبدي: 2 متوفيان'), deaths.dataAr);
}
// Labor CVs + vacant ads.
{
  const s = createFreshGameState();
  const worker: any = {
    ...s.citizens[0], id: 9002, familyId: 99002, spouseId: null,
    parentIds: [], jobCubeId: null, jobThemeId: null,
    cvFiled: true, cvFiledMonth: 0, housingRequestMonth: null,
  };
  const ad: any = { id: 'ad1', filledBy: null };
  const s2: GameState = { ...s, citizens: [...s.citizens, worker], privateAds: [ad] };
  const a = adviseFax(fax('fx-l', 'labor'), s2);
  lines.push(a.dataAr);
  ok('cvs name resumes', a.dataAr.includes('السير الذاتية النشطة: 1 سيرة'), a.dataAr);
  ok('ads name postings',
    a.dataAr.includes('إعلانات القطاع الخاص الشاغرة: 1 إعلان'), a.dataAr);
}

ok('fax data lines under 12 words',
  lines.every((l) => l.split('\n').every((x) => words(x) < 12)),
  lines.join(' | '));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31683 OK ${pass}/${pass}` : `v31683 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
