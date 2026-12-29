// V3.818 — advisor justice-stop line. With arrears standing AND one
// owner capturing over half the productive seats, joining both reasons
// into one visible line reached 13 words, breaking احمد's 2026-12-17
// under-12-words law.
import {
  describeJusticeStopAr,
  judgeJusticeStop,
} from '../src/game/kingdomIdentity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

// The exact advisor inputs: arrears + seat capture, the other two
// signals hardcoded off in advisor.ts.
const both = judgeJusticeStop({
  arrearsGold: 12,
  seatCaptureShare: 0.75,
  informationCaptureShare: 0,
  classImpoverished: false,
});
check('both reasons fire', both.stop && both.reasonsAr.length === 2,
  JSON.stringify(both));
const bothText = describeJusticeStopAr(both);
const bothLines = bothText.split('\n');
check('header is its own short line',
  bothLines[0] === 'العدل واقف — صلّح السبب أولًا.', bothText);
check('every reason is its own line',
  both.reasonsAr.every((r) => bothLines.includes(r)), bothText);
check('no joined reasons line remains',
  !bothLines.some((l) => l.includes(both.reasonsAr[0]) &&
    l.includes(both.reasonsAr[1])), bothText);
check('every visual line under 12 words',
  bothLines.every((l) => words(l) < 12), bothText);

// All four signals at once still stay under the law, line by line.
const all = judgeJusticeStop({
  arrearsGold: 1,
  seatCaptureShare: 1,
  informationCaptureShare: 1,
  classImpoverished: true,
});
const allLines = describeJusticeStopAr(all).split('\n');
check('all four reasons preserved, each own line',
  all.reasonsAr.length === 4 &&
    all.reasonsAr.every((r) => allLines.includes(r)) &&
    allLines.every((l) => words(l) < 12),
  allLines.join(' | '));

// No stop means no text — nothing invented.
const none = judgeJusticeStop({
  arrearsGold: 0,
  seatCaptureShare: 0.5,
  informationCaptureShare: 0,
  classImpoverished: false,
});
check('no stop, empty text',
  !none.stop && describeJusticeStopAr(none) === '',
  JSON.stringify(none));

check('version at least V3.818', Number(GAME_VERSION.replace('V3.', '')) >= 818, GAME_VERSION);
console.log(`\n==== V3.818 JUSTICE STOP LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
