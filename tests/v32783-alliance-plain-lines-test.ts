// V3.2783 — alliance goal lines plain on player face
// (dev only): Instinct goals sim defect 5 — technical
// «لا يُحسب من السفارات الثنائية بعد» / «مفيش سجل تحالف
// جماعي مؤكد» still in openGoalLines after card nature was
// plained V3.2780. Lines now plain, same honest meaning:
// embassies alone are not a collective alliance, and the
// collective alliance is not available yet. Neighbour pins
// v31268/v3302/v3931 healed to the current plain face.
// No logic/economy change. Public untouched.
import { readFileSync } from 'node:fs';
import { createOpenGoalsState, openGoalLines, openGoalCards } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (l: string) =>
  l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version at least V3.2783',
  Number(GAME_VERSION.replace('V3.', '')) >= 2783, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32783-alliance-plain-lines-test.ts'"));

const g = createOpenGoalsState();
const lines = openGoalLines(g, 10);
ok('plain embassy line', lines.includes('السفارات لوحدها مش تحالف جماعي.'),
  lines.join(' | '));
ok('plain availability line', lines.includes('التحالف الجماعي لسه مش متاح.'));
ok('no technical alliance wording left',
  !lines.some((l) => l.includes('لا يُحسب من السفارات') ||
    l.includes('مفيش سجل تحالف')));
ok('alliance lines under 12 words',
  lines.filter((l) => l.includes('تحالف') || l.includes('سفارات'))
    .every((l) => words(l) < 12));
const card = openGoalCards(g, 10, Date.UTC(2026, 11, 28, 12))
  .find((c) => c.id === 'alliance');
ok('card plain nature/status kept',
  card?.natureAr === 'تحالف جماعي لسه مش متاح' &&
  card?.statusAr === 'لسه مفيش تحالف جماعي مؤكد.',
  JSON.stringify(card && [card.natureAr, card.statusAr]));

// 60 ticks: lines stable, never technical.
let bad = 0;
for (let i = 0; i < 60; i++) {
  const l = openGoalLines(g, i % 30);
  if (l.some((x) => x.includes('لا يُحسب من السفارات'))) bad++;
}
ok('60 ticks plain alliance lines', bad === 0);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
