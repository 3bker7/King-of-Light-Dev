// V3.1728 — province panel printed one fixed counted form for
// every count: distance «على بُعد 3 قطعة أرض», grid labels
// «3 أرض» / «3 بيت» / «3 مواطن» / «3 شاغر», while the counted
// noun 3-10 takes the plural and 2 the dual. Now via
// countedNounAr («3 قطع أرض», «3 أراضٍ», «3 بيوت», «3 مواطنين»,
// «3 مقاعد شاغرة»). Display only.
import { readFileSync } from 'node:fs';
import {
  citizensCountAr, housesCountAr, landPlotsCountAr, landsCountAr,
  vacantSeatsCountAr,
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1728, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31728-province-counted-noun-test.ts'"));

ok('land plots 1/2/3/11',
  landPlotsCountAr(1) === '1 قطعة أرض'
  && landPlotsCountAr(2) === '2 قطعتا أرض'
  && landPlotsCountAr(3) === '3 قطع أرض'
  && landPlotsCountAr(11) === '11 قطعة أرض');
ok('lands 2/3/11',
  landsCountAr(2) === '2 أرضان' && landsCountAr(3) === '3 أراضٍ'
  && landsCountAr(11) === '11 أرضًا');
ok('houses 1/2/3/11',
  housesCountAr(1) === '1 بيت' && housesCountAr(2) === '2 بيتان'
  && housesCountAr(3) === '3 بيوت' && housesCountAr(11) === '11 بيتًا');
ok('citizens 2/3/11',
  citizensCountAr(2) === '2 مواطنان' && citizensCountAr(3) === '3 مواطنين'
  && citizensCountAr(11) === '11 مواطنًا');
ok('vacant seats 1/2/3/11',
  vacantSeatsCountAr(1) === '1 مقعد شاغر'
  && vacantSeatsCountAr(2) === '2 مقعدان شاغران'
  && vacantSeatsCountAr(3) === '3 مقاعد شاغرة'
  && vacantSeatsCountAr(11) === '11 مقعدًا شاغرًا');

const src = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('distance uses counted land plots',
  src.includes('landPlotsCountAr(distFromPalace)'));
ok('grid labels counted',
  src.includes('countedNounAr(prov.cubeIds.length, LAND_COUNT_FORMS_AR)')
  && src.includes('countedNounAr(prov.houseCount, HOUSE_COUNT_FORMS_AR)')
  && src.includes('countedNounAr(prov.population, CITIZEN_COUNT_FORMS_AR)')
  && src.includes('vacantSeatsCountAr(prov.vacantSeats)'));
ok('no raw fixed forms in province face',
  !src.includes('} قطعة أرض من القصر`')
  && !src.includes('>أرض</span>')
  && !src.includes('>بيت</span>')
  && !src.includes('>مواطن</span>')
  && !src.includes('} شاغر'));
ok('province lines under 12 words',
  words(`على بُعد ${landPlotsCountAr(3)} من القصر`) < 12
  && words(`موظفون · ${vacantSeatsCountAr(3)}`) < 12);

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7, createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
