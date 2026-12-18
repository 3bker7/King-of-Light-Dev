// V3.821 — eternal-register class journey. Up to 12 transitions
// (CLASS_HISTORY_CAP) were joined with ' ← ' into one visible line;
// six two-word labels already pass احمد's 2026-12-17 under-12 law.
import { classJourneyLinesAr, CLASS_LABELS_AR } from '../src/game/classes';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { ClassTransition } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const history: ClassTransition[] = [
  { month: 1, classId: 'unemployed' },
  { month: 3, classId: 'working' },
  { month: 5, classId: 'middle' },
  { month: 7, classId: 'working' },
  { month: 9, classId: 'middle' },
  { month: 11, classId: 'rich' },
  { month: 13, classId: 'investor' },
];
const lines = classJourneyLinesAr(history);
check('title own line', lines[0] === 'رحلته بين الطبقات:', lines.join('|'));
check('each transition own line', lines.length === history.length + 1, lines.join('|'));
check('order and labels preserved',
  history.every((t, i) => lines[i + 1].includes(CLASS_LABELS_AR[t.classId])), lines.join('|'));
check('every line under 12 words', lines.every((l) => words(l) < 12), lines.join('|'));
check('no joined journey line', lines.every((l) => (l.match(/←/g) ?? []).length <= 1), lines.join('|'));

// Empty history invents nothing.
check('empty history no lines', classJourneyLinesAr([]).length === 0);

// Single transition stays honest and short.
const one = classJourneyLinesAr([{ month: 2, classId: 'working' }]);
check('single transition two lines', one.length === 2 && one[1].includes('الطبقة العاملة'), one.join('|'));

check('version V3.821', GAME_VERSION === 'V3.821', GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
