// V3.2357 — Escape visibility honesty, citizen/selection:
// the handler read raw selection ids, but Inspector renders
// only citizenInfo / the found cube. A citizen click can
// set the id with info null (sync effect clears it after),
// and a stale cube id finds nothing — both ate the first
// Escape invisibly. Escape now reads the render truth.
// landOffer stays recorded HOLD: shadowed by armed-tool
// above it in the order, no current player effect.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2357', Number(GAME_VERSION.replace('V3.', '')) >= 2357, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32357-escape-citizen-selection-visible-test.ts'));

const app = readFileSync('src/App.tsx', 'utf8');
// Derived visibility booleans beside hasOverlayCard (TDZ-safe,
// before the Escape effect).
ok('citizen visibility derived from citizenInfo',
  app.includes('const citizenCardVisible = citizenInfo !== null;'));
ok('selection visibility derived from found cube',
  app.includes('const selectionCardVisible = selectedCube !== null;'));
// Escape layer map reads render truth, not raw ids.
const escStart = app.indexOf('citizenOpen:');
const esc = app.slice(escStart, app.indexOf('adviceNoticeOpen', escStart));
ok('escape citizenOpen reads visible card',
  esc.includes('citizenOpen: citizenCardVisible'));
ok('escape selectionOpen reads visible card',
  esc.includes('selectionOpen: selectionCardVisible && !palacePanelOpen'));
ok('escape no raw citizen ids',
  !esc.includes('selectedCitizenId') &&
  !esc.includes('selectedRegistryCitizenId'));
ok('escape no raw cube id', !esc.includes('selectedCubeId'));
// Effect deps carry the derived booleans.
const depsStart = app.indexOf('worldUser,\n  ]);', escStart);
const deps = app.slice(app.lastIndexOf('  }, [', depsStart), depsStart);
ok('deps include citizenCardVisible', deps.includes('citizenCardVisible'));
ok('deps include selectionCardVisible',
  deps.includes('selectionCardVisible'));
// Render truth unchanged: Inspector still gets citizenInfo.
ok('inspector render prop unchanged',
  app.includes('selectedCitizen={citizenInfo}'));
// landOffer recorded shadowed, untouched this slice.
ok('landOffer reads visible boolean',
  esc.includes('landOfferOpen: landOfferVisible'));

console.log(`v32357 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
