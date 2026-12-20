// V3.1732 — civil registry and population transition faces printed
// one fixed counted form for every count: «السجل فيه 3 مواطن حي»,
// «3 أسرة، 3 متزوج», «و3 طفل», «3 عاطل», «3 وافد», «3 قيد»,
// while the counted noun 3-10 takes the plural and 2 the dual.
// Now via countedNounAr helpers. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  civilRegistryView,
  populationRegisteredVisibleTransitionView,
} from '../src/game/hudDetails';
import {
  livingCitizensCountAr,
  marriedCountAr,
  registeredFromCountAr,
  retainedRecordsCountAr,
  visaArrivalsCountAr,
} from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1732, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31732-civil-registry-counted-noun-test.ts'"));

ok('living forms',
  livingCitizensCountAr(1) === '1 مواطن حي'
  && livingCitizensCountAr(2) === '2 مواطنان حيان'
  && livingCitizensCountAr(3) === '3 مواطنين أحياء'
  && livingCitizensCountAr(11) === '11 مواطنًا حيًا',
  [1, 2, 3, 11].map(livingCitizensCountAr).join(' | '));
ok('married forms',
  marriedCountAr(2) === '2 متزوجان'
  && marriedCountAr(3) === '3 متزوجون'
  && marriedCountAr(11) === '11 متزوجًا');
ok('registered-from forms',
  registeredFromCountAr(2) === '2 مسجلين'
  && registeredFromCountAr(3) === '3 مسجلين'
  && registeredFromCountAr(11) === '11 مسجلًا');
ok('retained record forms',
  retainedRecordsCountAr(2) === '2 قيدان محفوظان'
  && retainedRecordsCountAr(3) === '3 قيود محفوظة'
  && retainedRecordsCountAr(11) === '11 قيدًا محفوظًا');
ok('visa arrival forms',
  visaArrivalsCountAr(2) === '2 وافدان'
  && visaArrivalsCountAr(3) === '3 وافدين'
  && visaArrivalsCountAr(11) === '11 وافدًا');

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
const three = structuredClone(fresh);
three.citizens = three.citizens.slice(0, 3);
three.population = 3;
three.eternalRecord = [1, 2, 3] as never;
const registry = civilRegistryView(three);
const registryText = registry.linesAr.join('\n');
ok('registry living 3 plural',
  registryText.includes('السجل فيه 3 مواطنين أحياء'), registryText);
ok('registry retained 3 plural',
  registryText.includes('فيه 3 قيود محفوظة دلوقتي'), registryText);
ok('registry no fixed forms',
  !registryText.includes('3 مواطن حي')
  && !registryText.includes('3 قيد محفوظ')
  && !/3 (أسرة|متزوج|طفل|عاطل|وافد)( |،|\n)/.test(registryText),
  registryText);

const transition = populationRegisteredVisibleTransitionView(three);
const transitionText = transition.linesAr.join('\n');
ok('transition living 3 plural',
  transitionText.includes('المسجل: 3 مواطنين أحياء في السجل'), transitionText);
ok('transition retained 3 plural',
  transitionText.includes('دلوقتي 3 قيود في سجل منفصل'), transitionText);

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('no fixed counted forms left in registry faces',
  !hud.includes('${registered} مواطن حي')
  && !hud.includes('${living} مواطن حي')
  && !hud.includes('${deceasedRetained} قيد')
  && !hud.includes('${registered} مسجل.')
  && !hud.includes('${households} أسرة')
  && !hud.includes('${married} متزوج')
  && !hud.includes('${children} طفل')
  && !hud.includes('${employment.unemployed} عاطل')
  && !hud.includes('${originCounts.documented} وافد')
  && !hud.includes('${employment.staleRecords} قيد عمل قديم'));

for (const line of [...registry.linesAr, ...transition.linesAr]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = fresh;
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
