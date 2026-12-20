// V3.1721 — people advice printed one fixed counted form for
// every unemployed/sick/deceased/child/bachelor count («فيه 3
// عاطل», «فيه 3 مريض», «فيه 3 طفل»), while the counted noun
// 3-10 takes the plural, 2 the dual and 11-99 the accusative
// singular. Now via countedNounAr («3 عاطلين», «3 مرضى»,
// «3 أطفال»). Display only.
import { readFileSync } from 'node:fs';
import {
  bachelorsCountAr, childrenCountAr, deceasedCountAr,
  patientsCountAr, unemployedCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1721, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31721-people-advice-counted-noun-test.ts'"));

ok('unemployed 1/2/3/11',
  unemployedCountAr(1) === '1 عاطل' && unemployedCountAr(2) === '2 عاطلان'
  && unemployedCountAr(3) === '3 عاطلين' && unemployedCountAr(11) === '11 عاطلًا');
ok('patients 1/2/3/11',
  patientsCountAr(1) === '1 مريض' && patientsCountAr(2) === '2 مريضان'
  && patientsCountAr(3) === '3 مرضى' && patientsCountAr(11) === '11 مريضًا');
ok('deceased 1/2/3/11',
  deceasedCountAr(1) === '1 متوفى' && deceasedCountAr(2) === '2 متوفيان'
  && deceasedCountAr(3) === '3 متوفون' && deceasedCountAr(11) === '11 متوفى');
ok('children 1/2/3/11',
  childrenCountAr(1) === '1 طفل' && childrenCountAr(2) === '2 طفلان'
  && childrenCountAr(3) === '3 أطفال' && childrenCountAr(11) === '11 طفلًا');
ok('bachelors 1/2/3/11',
  bachelorsCountAr(1) === '1 أعزب' && bachelorsCountAr(2) === '2 أعزبان'
  && bachelorsCountAr(3) === '3 عزّاب' && bachelorsCountAr(11) === '11 أعزبًا');

const hud = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('hud advice counted',
  hud.includes('فيه ${unemployedCountAr(unemployed)}')
  && hud.includes('فيه ${patientsCountAr(sick)}')
  && hud.includes('فيه ${deceasedCountAr(unburied)} بلا قبر')
  && hud.includes('فيه ${childrenCountAr(schoolAge)}')
  && hud.includes('فيه ${bachelorsCountAr(marriage.withPossiblePartner)}')
  && hud.includes('فيه ${bachelorsCountAr(marriage.responsibilityBlocked)}'));
ok('no raw counted forms in hud advice',
  !hud.includes('${unemployed} عاطل') && !hud.includes('${sick} مريض')
  && !hud.includes('${unburied} متوفى') && !hud.includes('${schoolAge} طفل')
  && !hud.includes('} أعزب'));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor twins counted',
  advisor.includes('فيه ${unemployedCountAr(unemployed)} عن الشغل')
  && advisor.includes('فيه ${childrenCountAr(children)} بلا مدرسة')
  && !advisor.includes('${unemployed} عاطل')
  && !advisor.includes('${children} طفل'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const dash = populationDashboard(state);
ok('dashboard advice under 12 words', words(dash.adviceAr) < 12, dash.adviceAr);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
