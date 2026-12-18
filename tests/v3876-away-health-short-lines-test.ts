// V3.876 — away-report health line glued new cases, recovered,
// clinic-treated, deaths and still-sick into one visual line
// (~20 words), past احمد's under-12 law (2026-12-17: details in
// full must not reach 12 words). Each fact now sits on its own
// block line. No health logic or amounts changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const glued =
  'الصحة أثناء غيابك: 5 إصابة جديدة · 3 تعافوا · عالجت العيادات 4 مريض · توفي 1 بمرض · ما زال 6 مرضى الآن';
check(words(glued) >= 12, 'glued away-health line reached 12+ words',
  String(words(glued)));
for (const line of [
  'الصحة أثناء غيابك:', '5 إصابة جديدة', '3 تعافوا',
  'عالجت العيادات 4 مريض', 'توفي 1 بمرض', 'ما زال 6 مرضى الآن',
]) check(words(line) < 12, `line under 12 words: ${line}`);

const panel = readFileSync(
  new URL('../src/components/AwayReport.tsx', import.meta.url), 'utf8');
check(!panel.includes('إصابة جديدة ·'), 'new cases no longer glued onward');
for (const frag of [
  '<span className="block">الصحة أثناء غيابك:</span>',
  '<span className="block">{report.health.newCases} إصابة جديدة</span>',
  '<span className="block">{report.health.recovered} تعافوا</span>',
  '<span className="block">عالجت العيادات {report.health.treated} مريض</span>',
  '<span className="block">توفي {report.health.deaths} بمرض</span>',
  '<span className="block">ما زال {report.health.sickNow} مرضى الآن</span>',
]) check(panel.includes(frag), `own block line: ${frag.slice(0, 48)}`);

// Instinct 08:23 EET V3.864: guest sidebar had no embassies entry —
// the TopBar button was gated on isOnlineWorld while the market
// entry stays always visible (V3.290) and the embassy overlay
// itself already explains sign-in to guests. Entry must show.
const topBar = readFileSync(
  new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
check(!topBar.includes('{isOnlineWorld && onOpenEmbassies && ('),
  'embassies entry not hidden from guests');
check(topBar.includes('{onOpenEmbassies && ('),
  'embassies entry always visible like market');
const embassy = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
check(embassy.includes('لإدارة السفارات والتحالفات'),
  'overlay explains sign-in to guests');

check(GAME_VERSION === 'V3.876', 'version is V3.876', GAME_VERSION);

console.log(`\n==== V3.876 AWAY HEALTH SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
