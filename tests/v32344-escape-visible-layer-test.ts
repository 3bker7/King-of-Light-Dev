import { readFileSync } from 'node:fs';
import { topBarEscapeLayer } from '../src/components/topBarEscape';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const base = { proStubOpen: false, devMenuOpen: false,
  speedMenuOpen: false, fpsMenuOpen: false,
  clockTipOpen: false, sideMenuOpen: false };
ok('version at least V3.2344', Number(GAME_VERSION.replace('V3.', '')) >= 2344);
ok('guard in curated list', run.includes('v32344-escape-visible-layer-test.ts'));
// Instinct: trade sheet needed two Escapes — first ate an
// invisible clock tip left open inside the closed side menu.
ok('invisible clock tip does not eat Escape',
  topBarEscapeLayer({ ...base, clockTipOpen: true,
    sideVisible: false }) === null);
ok('invisible speed menu does not eat Escape',
  topBarEscapeLayer({ ...base, speedMenuOpen: true,
    sideVisible: false }) === null);
ok('visible clock tip still closes first',
  topBarEscapeLayer({ ...base, clockTipOpen: true,
    sideMenuOpen: true, sideVisible: true }) === 'clock');
ok('desktop always-visible side controls still count',
  topBarEscapeLayer({ ...base, speedMenuOpen: true,
    sideVisible: true }) === 'speed');
ok('folded header menus do not eat Escape',
  topBarEscapeLayer({ ...base, fpsMenuOpen: true,
    headerFolded: true }) === null);
ok('pro modal still topmost even folded',
  topBarEscapeLayer({ ...base, proStubOpen: true,
    headerFolded: true }) === 'pro');
ok('TopBar reports real visibility to helper',
  top.includes('sideVisible: sideMenuOpen || wideSide') &&
  top.includes('headerFolded,'));
console.log(`v32344 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
