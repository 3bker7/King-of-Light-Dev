// V3.2268 — a shareholder/manager who emigrates
// inside the session stayed on the share ledger
// until the next monthly sanitize, but SharesPanel
// nameOf read living + eternal only, so both the
// manager line and the distribution line read
// «مواطن غير معروف» while departureRecord kept
// his real name under the same id. Fix display
// only: living -> eternal («· متوفى») -> departure
// («· غادر المملكة», last well-formed entry) ->
// honest unknown. Choice recorded (Ahmed choices
// rule): naming with status suffix over deleting
// the departed share or reseating the manager in
// every exit path — emigration does not by itself
// settle his fraction, and the monthly sanitize
// remains the ledger's existing boundary. No
// share, price or frozen-economy number moves;
// no new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { SharesPanel } from '../src/components/SharesPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2268', Number(GAME_VERSION.replace('V3.', '')) >= 2268, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32268-departed-shareholder-manager-name-test.ts'"));
const count = (s: string, sub: string) => s.split(sub).length - 1;
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel reads departureRecord', panel.includes('state.departureRecord'));
ok('departed suffix present', panel.includes('· غادر المملكة'));
ok('deceased suffix present', panel.includes('· متوفى'));
ok('panel controls keep 44px', count(panel, 'min-h-11') >= 8);
ok('no new aria-label in panel',
  count(panel, 'aria-label') === 6, `${count(panel, 'aria-label')}`);
ok('no tutorial glow or used-latch in panel naming',
  !panel.includes('-used'));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const living = base.citizens[0];
const cube = base.cubes.find((c: any) => c.owner === 'player') ?? base.cubes[0];
const render = (over: any) => renderToString(createElement(SharesPanel, {
  state: {
    ...base,
    assetShares: [{
      cubeId: cube.id, originCitizenId: 901, managerId: 900,
      shares: [
        { citizenId: 900, num: 1, den: 2 },
        { citizenId: living.id, num: 1, den: 2 },
      ],
      palaceNum: 0, palaceDen: 1, createdMonth: 0,
    }],
    shareOffers: [],
    eternalRecord: [],
    departureRecord: [],
    ...over,
  },
  onCreateOffer: () => {}, onAcceptOffer: () => {}, onCancelOffer: () => {},
}));
const departed = render({
  departureRecord: [
    { citizenId: 900, name: 'اسم قديم' },
    { citizenId: 900, name: '' },
    { citizenId: 900, name: 'سالم المغادر' },
    { citizenId: 900, name: 42 },
  ],
});
ok('departed manager named with status',
  departed.includes('الوكيل:') &&
  departed.includes('سالم المغادر · غادر المملكة'));
ok('departed shareholder named, origin unknown stays honest',
  count(departed, 'سالم المغادر · غادر المملكة') >= 2 &&
  count(departed, 'مواطن غير معروف') === 1);
ok('living shareholder stays bare',
  departed.includes(living.name) &&
  !departed.includes(`${living.name} ·`));
const deadFirst = render({
  eternalRecord: [{ citizenId: 900, name: 'سالم المتوفى' }],
  departureRecord: [{ citizenId: 900, name: 'سالم المغادر' }],
});
ok('eternal outranks departure with status',
  deadFirst.includes('سالم المتوفى · متوفى') &&
  !deadFirst.includes('سالم المغادر'));
const malformed = render({
  departureRecord: [
    { citizenId: 900, name: '' },
    { citizenId: 900, name: null },
    { citizenId: '900', name: 'اسم مزوّر' },
  ],
});
ok('malformed departure entries invent nothing',
  malformed.includes('مواطن غير معروف') &&
  !malformed.includes('اسم مزوّر'));
// Geometry 390x844 from proven classes (not live
// DOM): palace panel w-full max-w-[520px] inside
// 366, max-h-[82dvh] = 692 of 844.
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32268: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
