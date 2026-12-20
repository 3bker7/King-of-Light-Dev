// V3.1712 — away-report panel printed one fixed counted form
// for every estate/grave/injury/patient/newborn/marriage/
// family/deal/event count («3 تركة», «3 قبر جديد»,
// «5 إصابة جديدة», «4 مريض», «3 مولود», «3 زواج»,
// «3 أسرة سكنت», «3 صفقة», «3 حدثاً مجمعاً»), while Arabic
// 3-10 takes the plural, 2 the dual, 1 the singular and
// 11-99 the accusative singular via the V3.1689 countedNounAr
// helper. Display only.
import { readFileSync } from 'node:fs';
import {
  dealsCountAr,
  deceasedCountAr,
  estatesCountAr,
  eventKindsCountAr,
  familiesHousedCountAr,
  groupedEventsCountAr,
  marriagesCountAr,
  newGravesCountAr,
  newInjuriesCountAr,
  otherEventsCountAr,
  patientsCountAr,
  plainNewbornsCountAr,
  recoveredVerbAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1712, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31712-away-report-counted-noun-test.ts'"));

ok('estates 3 plural', estatesCountAr(3) === '3 تركات', estatesCountAr(3));
ok('estates 2 dual', estatesCountAr(2) === '2 تركتان', estatesCountAr(2));
ok('estates 11 accusative', estatesCountAr(11) === '11 تركة', estatesCountAr(11));
ok('graves 3 plural', newGravesCountAr(3) === '3 قبور جديدة', newGravesCountAr(3));
ok('graves 1 singular', newGravesCountAr(1) === '1 قبر جديد', newGravesCountAr(1));
ok('unburied 3 plural', deceasedCountAr(3) === '3 متوفون', deceasedCountAr(3));
ok('injuries 5 plural', newInjuriesCountAr(5) === '5 إصابات جديدة', newInjuriesCountAr(5));
ok('injuries 2 dual', newInjuriesCountAr(2) === '2 إصابتان جديدتان', newInjuriesCountAr(2));
ok('patients 4 plural', patientsCountAr(4) === '4 مرضى', patientsCountAr(4));
ok('patients 11 accusative', patientsCountAr(11) === '11 مريضًا', patientsCountAr(11));
ok('recovered 1 verb', recoveredVerbAr(1) === 'تعافى', recoveredVerbAr(1));
ok('recovered 2 verb', recoveredVerbAr(2) === 'تعافيا', recoveredVerbAr(2));
ok('recovered 3 verb', recoveredVerbAr(3) === 'تعافوا', recoveredVerbAr(3));
ok('newborns 3 plural', plainNewbornsCountAr(3) === '3 مواليد', plainNewbornsCountAr(3));
ok('marriages 3 plural', marriagesCountAr(3) === '3 زيجات', marriagesCountAr(3));
ok('marriages 2 dual', marriagesCountAr(2) === '2 زواجان', marriagesCountAr(2));
ok('families housed 3 plural',
  familiesHousedCountAr(3) === '3 أسر سكنت', familiesHousedCountAr(3));
ok('families housed 2 dual',
  familiesHousedCountAr(2) === '2 أسرتان سكنتا', familiesHousedCountAr(2));
ok('deals 3 plural', dealsCountAr(3) === '3 صفقات', dealsCountAr(3));
ok('events 3 plural',
  groupedEventsCountAr(3) === '3 أحداث مجمعة', groupedEventsCountAr(3));
ok('events 11 accusative',
  groupedEventsCountAr(11) === '11 حدثًا مجمعًا', groupedEventsCountAr(11));
ok('kinds 3 plural', eventKindsCountAr(3) === '3 أنواع', eventKindsCountAr(3));
ok('kinds 2 oblique dual', eventKindsCountAr(2) === '2 نوعين', eventKindsCountAr(2));
ok('kinds 11 accusative', eventKindsCountAr(11) === '11 نوعًا', eventKindsCountAr(11));
ok('other events 3 plural',
  otherEventsCountAr(3) === '3 أحداث أخرى', otherEventsCountAr(3));
ok('other events 11 accusative',
  otherEventsCountAr(11) === '11 حدثًا آخر', otherEventsCountAr(11));

const lines = [
  `سُوّيت ${estatesCountAr(3)} أثناء غيابك`,
  `الصحة أثناء غيابك: ${newInjuriesCountAr(5)}`,
  `عالجت العيادات ${patientsCountAr(4)}`,
  `أثناء غيابك: ${plainNewbornsCountAr(3)}، ${marriagesCountAr(3)}، ${familiesHousedCountAr(3)}`,
  `صفقات بنك الشعب أثناء غيابك: ${dealsCountAr(3)}`,
  `${groupedEventsCountAr(3)} في ${eventKindsCountAr(3)}`,
];
ok('every line under 12 words',
  lines.every((l) => words(l) < 12),
  lines.filter((l) => words(l) >= 12).join(' | '));

// Source scan: no raw fixed-form count remains in the panel.
const src = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('no raw counted form in AwayReport.tsx',
  !/\} (تركة|قبر جديد|إصابة جديدة|مريض|مولود|زواج|أسرة سكنت|صفقة|حدثاً مجمعاً|أنواع|أحداث أخرى)(?![ء-ي])/.test(src),
  'raw form remains');
ok('panel uses counted helpers',
  src.includes('estatesCountAr') && src.includes('newInjuriesCountAr') &&
  src.includes('patientsCountAr') && src.includes('groupedEventsCountAr'));

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
