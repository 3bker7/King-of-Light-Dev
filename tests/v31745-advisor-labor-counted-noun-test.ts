// V3.1745 — advisor labor face printed a fixed counted
// noun for every count: «3 سيرة», «3 إعلانًا», daily
// «3 سيرة ذاتية تنتظر», while 3-10 takes the plural,
// 2 the dual and 11-99 accusative singular. Now via
// resumesCountAr/adsCountAr (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import * as countNoun from '../src/game/countNounAr';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1745, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31745-advisor-labor-counted-noun-test.ts'"));

const resumesCountAr = (countNoun as any).resumesCountAr as
  ((n: number) => string) | undefined;
ok('resumes helper exists', typeof resumesCountAr === 'function');
if (resumesCountAr) {
  ok('resume forms',
    resumesCountAr(1) === '1 سيرة' && resumesCountAr(2) === '2 سيرتان'
    && resumesCountAr(3) === '3 سير' && resumesCountAr(11) === '11 سيرةً',
    [1, 2, 3, 11].map(resumesCountAr).join(' / '));
}
const resumesWaitingCountAr = (countNoun as any).resumesWaitingCountAr as
  ((n: number) => string) | undefined;
ok('resumes waiting helper exists', typeof resumesWaitingCountAr === 'function');
if (resumesWaitingCountAr) {
  ok('resume waiting forms',
    resumesWaitingCountAr(1) === '1 سيرة ذاتية تنتظر'
    && resumesWaitingCountAr(2) === '2 سيرتان ذاتيتان تنتظران'
    && resumesWaitingCountAr(3) === '3 سير ذاتية تنتظر'
    && resumesWaitingCountAr(11) === '11 سيرةً ذاتية تنتظر',
    [1, 2, 3, 11].map(resumesWaitingCountAr).join(' / '));
}
ok('ad forms',
  countNoun.adsCountAr(1) === '1 إعلان'
  && countNoun.adsCountAr(2) === '2 إعلانان'
  && countNoun.adsCountAr(3) === '3 إعلانات'
  && countNoun.adsCountAr(11) === '11 إعلانًا');

// Behavioral: labor fax with 3 CVs + 3 vacant ads.
const fax = (id: string, office: string) =>
  ({ id, month: 1, office, textAr: 'برقية', status: 'unread' }) as never;
{
  const s = createFreshGameState();
  const workers: any[] = [0, 1, 2].map((i) => ({
    ...s.citizens[0], id: 9100 + i, familyId: 99100 + i, spouseId: null,
    parentIds: [], jobCubeId: null, jobThemeId: null,
    cvFiled: true, cvFiledMonth: 0, housingRequestMonth: null,
  }));
  const ads: any[] = [0, 1, 2].map((i) => ({ id: `ad${i}`, filledBy: null }));
  const s2: GameState = {
    ...s, citizens: [...s.citizens, ...workers], privateAds: ads,
  };
  const a = adviseFax(fax('fx-l3', 'labor'), s2);
  ok('fax cvs plural', a.dataAr.includes('السير الذاتية النشطة: 3 سير\n'), a.dataAr);
  ok('fax ads plural',
    a.dataAr.includes('إعلانات القطاع الخاص الشاغرة: 3 إعلانات'), a.dataAr);
  ok('fax lines under 12 words',
    a.dataAr.split('\n').every((l) => words(l) < 12), a.dataAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
const needles = [
  '${cvs.length} سيرة', '${unfilledAds} إعلانًا',
];
ok('advisor labor face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('advisor labor face uses helpers',
  ['resumesCountAr(cvs.length)', 'adsCountAr(unfilledAds)',
    'resumesWaitingCountAr(cvs.length)']
    .every((n) => src.includes(n)));

for (const line of [
  'السير الذاتية النشطة: 3 سير',
  'إعلانات القطاع الخاص الشاغرة: 3 إعلانات',
  '3 سير ذاتية تنتظر عملاً — راجع مكتب العمل',
]) {
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

let state = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
