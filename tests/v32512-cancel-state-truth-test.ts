// V3.2512 — team audit residuals on V3.2511 cancel:
// payWithCoins leaked across cancel (next arming
// silently inherited coin payment), theme card had
// no aria-pressed so "not selected" was unprovable,
// and the landing pulse shared the selected style.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const app = read('src/App.tsx');
const dock = read('src/components/BuildDock.tsx');
ok('version at least V3.2512',
  Number(GAME_VERSION.replace('V3.', '')) >= 2512, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32512-cancel-state-truth-test.ts'));
const cancel = app.slice(app.indexOf('const cancelPlacement'),
  app.indexOf('const handleToggleObjectives'));
ok('cancel clears payWithCoins',
  cancel.includes('setPayWithCoins(false);'));
ok('cancel clears both tools + pending + inspected',
  cancel.includes('setActiveBuildTheme(null);') &&
  cancel.includes('setActiveBridgeKind(null);') &&
  cancel.includes('setPendingLandBuild(null);') &&
  cancel.includes('setInspectedShortTheme(null);'));
ok('theme card aria-pressed proves selection',
  dock.includes('aria-pressed={isSelected}'));
ok('pulse style distinct from selected',
  dock.includes('border-dashed') &&
  !dock.includes("bg-[#F5E0AC] border-[#C9962E] ring-2 ring-[#C9962E] animate-pulse"));
ok('pulse expiry kept',
  app.includes('setTimeout(() => setPulsingTheme(null), 2400)') &&
  app.includes('setTimeout(() => setPulsingBridgeKind(null), 2400)'));
let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
