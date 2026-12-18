// V3.835 — describeKingdomPath printed the raw English resource key
// («التخصص الأقوى wheat (60).») on the player's face in the advisor.
// Resource names must read in Arabic from STRINGS.resources, never the
// raw key (احمد law: no technical/English wording on the player's face;
// every detail line under 12 words, 2026-12-17).
import { describeKingdomPath, createKingdomPathState } from '../src/game/pathMemory';
import { STRINGS } from '../src/game/strings';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

const base = createKingdomPathState();
const text = describeKingdomPath({
  ...base,
  month: 3,
  specialization: { wheat: 60, fish: 20 },
});
const lines = text.split('\n');
check('strongest specialization named in Arabic',
  text.includes(`التخصص الأقوى ${STRINGS.resources.wheat}`), text);
check('no raw English resource key on the face',
  !/\bwheat\b|\bfish\b/.test(text), text);
check('every path line is short',
  lines.every((l) => words(l) < 12), lines.join(' | '));

const noSpec = describeKingdomPath({ ...base, month: 3, specialization: {} });
check('no specialization, no invented line',
  !noSpec.includes('التخصص الأقوى'), noSpec);

console.log(`\nv3835: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
