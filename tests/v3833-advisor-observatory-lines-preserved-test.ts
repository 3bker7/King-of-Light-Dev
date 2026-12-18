// V3.833 — Advisor «حال المملكة اليوم» rendered observatory
// measurement, extraction-gate, policy-chain and active-detector
// texts without whitespace-pre-line. Their producers build short
// visual lines joined with '\n', but the browser swallowed the
// breaks and the player read one long visual line. Against احمد's
// 2026-12-17 law: details in full must not reach 12 words.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { observatorySnapshot } from '../src/game/integrationAudit';
import type { MizanMonthSnapshot } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);
const joinedBreaksLaw = (text: string) =>
  words(text.replace(/\n/g, ' ')) >= 12;

const snap = (over: Partial<MizanMonthSnapshot> = {}): MizanMonthSnapshot => ({
  totalMonths: 7,
  basketIndex: 100,
  foodBasketIndex: 100,
  assetIndex: 100,
  silverRatioPct: null,
  valueDwellMonths: null,
  arrearsSilver: 250,
  entities: [
    { id: 'treasury', recorded: 1000, available: 500 },
    { id: 'palace', recorded: 800, available: 400 },
    { id: 'bank', recorded: 600, available: 300 },
  ] as MizanMonthSnapshot['entities'],
  waitingByTheme: {},
  vacantThemes: [],
  ...over,
});

const state = createFreshGameState(7) as any;
state.taxPolicy = { mode: 'take', percent: 10 };
state.arrears = 25;
state.mizanSnapshots = [snap(), snap()];
const view = observatorySnapshot(state);

check('measurement lines are short visual lines',
  view.measurement.linesAr.every(allShort),
  view.measurement.linesAr.join(' | '));
check('measurement has breaks that matter',
  view.measurement.linesAr.some((l) => l.includes('\n') && joinedBreaksLaw(l)),
  view.measurement.linesAr.join(' | '));
check('extraction gate blocked in this state', view.extraction.blocked,
  view.extraction.reasonAr);
check('extraction lines are short visual lines',
  allShort(view.extraction.reasonAr), view.extraction.reasonAr);
check('extraction joined text would break the law',
  joinedBreaksLaw(view.extraction.reasonAr), view.extraction.reasonAr);
check('policy lines are short visual lines',
  allShort(view.policy.lineAr), view.policy.lineAr);
check('policy joined text would break the law',
  joinedBreaksLaw(view.policy.lineAr), view.policy.lineAr);
check('active detector present', view.activeDetectorsAr.length > 0,
  String(view.activeDetectorsAr.length));
check('detector lines are short visual lines',
  view.activeDetectorsAr.every(allShort),
  view.activeDetectorsAr.join(' | '));
check('detector joined text would break the law',
  view.activeDetectorsAr.some(joinedBreaksLaw),
  view.activeDetectorsAr.join(' | '));

// Render: advisor panel must preserve those breaks on the player's face.
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
check('measurement preserves breaks',
  /observatory\.measurement\.linesAr\.map\(\(line\) => \(\s*<div key=\{line\} className="[^"]*whitespace-pre-line[^"]*">\{line\}<\/div>/.test(advisor));
check('extraction preserves breaks',
  /whitespace-pre-line[^>]*>\s*\{observatory\.extraction\.reasonAr\}/.test(advisor));
check('policy preserves breaks',
  /whitespace-pre-line[^>]*>\{observatory\.policy\.lineAr\}/.test(advisor));
check('detectors preserve breaks',
  /observatory\.activeDetectorsAr\.map\(\(line\) => \(\s*<div key=\{line\} className="[^"]*whitespace-pre-line[^"]*">\{line\}<\/div>/.test(advisor));

console.log(`\nv3833: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
