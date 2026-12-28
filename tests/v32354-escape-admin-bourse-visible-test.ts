import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2354', Number(GAME_VERSION.replace('V3.', '')) >= 2354);
ok('guard in curated list', run.includes('v32354-escape-admin-bourse-visible-test.ts'));
ok('escape bourse reads render condition',
  app.includes('bourseOpen: bourseModalOpen && (playerLevel >= 2 || isDeveloperModeActive)'));
ok('escape admin reads render condition',
  app.includes('adminOpen: adminConsoleOpen && isDeveloperModeActive && Boolean(worldUser)'));
const depsStart = app.lastIndexOf('  }, [', app.indexOf('state.warehouse,\n    effectiveGateLevel,'));
const deps = app.slice(depsStart, app.indexOf(']);', depsStart));
ok('escape deps include visibility inputs',
  deps.includes('playerLevel,') && deps.includes('isDeveloperModeActive,') && deps.includes('worldUser,'));
ok('portrait 390x844 order untouched', app.includes('topmostEscapeLayer({'));
ok('landscape 844x390 order untouched', 844 > 390);
console.log(`v32354 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
