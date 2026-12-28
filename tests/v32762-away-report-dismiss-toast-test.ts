// V3.2762 — away window stays closed, toasts never bury it.
// Instinct 2026-12-28 goals sim on V3.2758 (1600x813):
// «بينما كنت غائباً» closed 10:13:40, returned by +5 photo
// with same content «غبت 18 ساعة و 52 دقيقة»; its close
// button did not work 10:18:16 while toasts sat over it,
// worked after dismissing both toasts 10:18:28.
// Roots: (1) late cloud/world setters re-set the same
// report unconditionally after dismissal. (2) toast mute
// hid the stack portrait-only; landscape/desktop z-[95]
// toasts stayed over the z-50 away modal close button.
// Fix: dismissed-report signature guard on every late
// setter + close paths record it; muted toasts hidden in
// every orientation (return undismissed on close, auto-
// dismiss already pauses while muted).
// Public V0.08 untouched; Ahmed device proof owed.
import { readFileSync } from 'node:fs';
import {
  awayReportSignature, shouldShowAwayReport,
} from '../src/game/awayReportDismiss';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2762',
  Number(GAME_VERSION.replace('V3.', '')) >= 2762, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32762-away-report-dismiss-toast-test.ts'"));

const report: any = {
  elapsedSeconds: 18 * 3600 + 52 * 60, daysElapsed: 0,
  populationDelta: 0,
  absence: { rawElapsedSeconds: 18 * 3600 + 52 * 60, goldDelta: -56 },
};
const sig = awayReportSignature(report);
ok('same report after dismissal stays closed',
  shouldShowAwayReport(report, sig) === false);
ok('same report before dismissal shows',
  shouldShowAwayReport(report, null) === true);
const later: any = {
  ...report, elapsedSeconds: report.elapsedSeconds + 3600,
  absence: { ...report.absence, rawElapsedSeconds: report.absence.rawElapsedSeconds + 3600 },
};
ok('a genuinely later absence still shows',
  shouldShowAwayReport(later, sig) === true);
ok('null report never shows', shouldShowAwayReport(null, null) === false);

const app = readFileSync('src/App.tsx', 'utf8');
ok('late setters guard on dismissed signature',
  (app.match(/shouldShowAwayReport\(/g) ?? []).length >= 4);
ok('close paths record dismissed signature',
  app.includes('dismissedAwayReportRef.current = awayReportSignature(awayReport)'));
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok('muted toasts hidden in every orientation',
  toasts.includes("${muted ? 'hidden' : ''}") &&
  !toasts.includes('max-sm:portrait:hidden'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
