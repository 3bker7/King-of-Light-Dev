// V3.2040 — advisor labor fax headers printed fixed plural
// «السير الذاتية النشطة: 1 سيرة» / «إعلانات القطاع الخاص
// الشاغرة: 2 إعلانان» / «11 إعلانًا», and the palace labor
// section label «السير الذاتية النشطة» beside its count, while
// counted headers agree via countedVerbAr (V3.2013–V3.2039).
// Display only; no labor, CV, ad or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { adsCountAr, countedVerbAr, resumesCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2040, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32040-advisor-labor-headers-agreement-test.ts'"));

const cvHeader = (n: number) =>
  `${countedVerbAr(n, 'السيرة الذاتية النشطة', 'السيرتان الذاتيتان النشطتان', 'السير الذاتية النشطة')}: ${resumesCountAr(n)}`;
const adHeader = (n: number) =>
  `${countedVerbAr(n, 'إعلان القطاع الخاص الشاغر', 'إعلانا القطاع الخاص الشاغران', 'إعلانات القطاع الخاص الشاغرة')}: ${adsCountAr(n)}`;
ok('header forms 0/1/2/3/11',
  cvHeader(0) === 'السير الذاتية النشطة: 0 سيرة'
  && cvHeader(1) === 'السيرة الذاتية النشطة: 1 سيرة'
  && cvHeader(2) === 'السيرتان الذاتيتان النشطتان: 2 سيرتان'
  && cvHeader(3) === 'السير الذاتية النشطة: 3 سير'
  && cvHeader(11) === 'السيرة الذاتية النشطة: 11 سيرةً'
  && adHeader(0) === 'إعلانات القطاع الخاص الشاغرة: 0 إعلان'
  && adHeader(1) === 'إعلان القطاع الخاص الشاغر: 1 إعلان'
  && adHeader(2) === 'إعلانا القطاع الخاص الشاغران: 2 إعلانان'
  && adHeader(3) === 'إعلانات القطاع الخاص الشاغرة: 3 إعلانات'
  && adHeader(11) === 'إعلان القطاع الخاص الشاغر: 11 إعلانًا',
  [0, 1, 2, 3, 11].map((n) => `${cvHeader(n)} | ${adHeader(n)}`).join(' // '));

const fax = (id: string, office: string) =>
  ({ id, month: 1, office, textAr: 'برقية', status: 'unread' }) as never;

// n real CV-filed citizens and n unfilled private ads, so both
// counts are the game's true counts, never forged records.
const dataFor = (n: number) => {
  const s = createFreshGameState();
  const workers: any[] = Array.from({ length: n }, (_, i) => ({
    ...s.citizens[0], id: 9200 + i, familyId: 99200 + i, spouseId: null,
    parentIds: [], jobCubeId: null, jobThemeId: null,
    cvFiled: true, cvFiledMonth: 0, housingRequestMonth: null,
  }));
  const ads: any[] = Array.from({ length: n }, (_, i) => ({
    id: `ad${i}`, filledBy: null,
  }));
  const s2: GameState = {
    ...s, citizens: [...s.citizens, ...workers], privateAds: ads,
  };
  return adviseFax(fax('fx-labor', 'labor'), s2).dataAr;
};

for (const n of [0, 1, 2, 3, 11]) {
  const dataAr = dataFor(n);
  ok(`labor fax headers agree at ${n}`,
    dataAr === `${cvHeader(n)}\n${adHeader(n)}`, dataAr);
  ok(`labor fax lines under 12 words at ${n}`,
    dataAr.split('\n').every((l) => words(l) < 12), dataAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source counts both fax headers',
  src.includes(
    "countedVerbAr(cvs.length, 'السيرة الذاتية النشطة', 'السيرتان الذاتيتان النشطتان', 'السير الذاتية النشطة')")
  && src.includes(
    "countedVerbAr(unfilledAds, 'إعلان القطاع الخاص الشاغر', 'إعلانا القطاع الخاص الشاغران', 'إعلانات القطاع الخاص الشاغرة')"));
ok('no fixed plural fax headers left',
  !src.includes('`السير الذاتية النشطة: ${resumesCountAr(cvs.length)}')
  && !src.includes('إعلانات القطاع الخاص الشاغرة: ${adsCountAr(unfilledAds)}'));

const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('palace labor label counted',
  palace.includes(
    "countedVerbAr(activeCvs.length, 'السيرة الذاتية النشطة', 'السيرتان الذاتيتان النشطتان', 'السير الذاتية النشطة')"));
ok('no fixed plural palace label left',
  !/>\s*السير الذاتية النشطة\s*</.test(palace));

let sim: any = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32040 OK ${pass}/${pass}` : `v32040 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
