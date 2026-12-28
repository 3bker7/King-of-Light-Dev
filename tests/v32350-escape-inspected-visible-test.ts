import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('version at least V3.2350', Number(GAME_VERSION.replace('V3.', '')) >= 2350);
ok('guard in curated list', run.includes('v32350-escape-inspected-visible-test.ts'));
ok('escape inspected reads visible expansion only',
  app.includes('inspectedThemeOpen: inspectedShortTheme !== null &&') &&
  app.includes('THEMES[inspectedShortTheme].category === openBuildCategory') &&
  app.includes('!checkMaterialCosts(state.warehouse, inspectedShortTheme, effectiveGateLevel).ok'));
ok('search build route clears stale inspected',
  app.includes("else if (menuId === 'build-trade') handleToggleCategory('trade');") &&
  app.includes('setInspectedShortTheme(null);'));
ok('escape order untouched', app.includes('topmostEscapeLayer({'));
console.log(`v32350 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
