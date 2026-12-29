// V3.872 — labor office header glued seekers, vacant seats and
// the repair route into one visual line. Instinct read it live on
// V3.864: «باحثون 2 · مقاعد شاغرة 0 — مفيش مقعد فاضي: ابنِ منشأة
// أو وافق على استثمار المواطنين» = 15 words, past احمد's under-12
// law (2026-12-17). Each fact now sits on its own block line.
// No labor logic or numbers changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// The live line Instinct read, counted the same way.
const live = 'باحثون 2 · مقاعد شاغرة 0 — مفيش مقعد فاضي: ابنِ منشأة أو وافق على استثمار المواطنين';
check(words(live) === 15, 'live glued line was 15 words', String(words(live)));

const panel = readFileSync(
  new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url),
  'utf8');
const at = panel.indexOf('seekersCountAr(activeCvs.length)');
check(at >= 0, 'labor header present');
const head = at >= 0 ? panel.slice(at - 200, at + 600) : '';
check(!head.includes('· مقاعد شاغرة'),
  'seekers and vacant seats no longer glued');
check(head.includes('className="block">{countedVerbAr(activeCvs.length,'),
  'seekers header noun agrees');
check(head.includes(': {seekersCountAr(activeCvs.length)}</span>'),
  'seekers on own block line');
check(head.includes('className="block">{countedVerbAr(workerCounts.vacant,'),
  'vacant-seats header noun agrees');
check(head.includes(': {vacantSeatsCountAr(workerCounts.vacant)}</span>'),
  'vacant seats on own block line');
check(head.includes('className="block">مفيش مقعد فاضي:</span>'),
  'no-vacant-seat fact on own block line');
check(head.includes(
  'className="block">ابنِ منشأة أو وافق على استثمار المواطنين.</span>'),
  'repair route on own block line');
check(words('ابنِ منشأة أو وافق على استثمار المواطنين.') < 12,
  'repair route under 12 words');
check(head.includes('activeCvs.length > 0 && workerCounts.vacant === 0'),
  'repair route condition unchanged');

check(Number(GAME_VERSION.replace('V3.','')) >= 872, 'version at least V3.872', GAME_VERSION);

console.log(`\n==== V3.872 LABOR HEADER SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
