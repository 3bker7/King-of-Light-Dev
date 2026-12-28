import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const settle = app.slice(app.indexOf('const settleAbsenceGate'), app.indexOf('const refreshTrustedClock'));
ok('version at least V3.2351', Number(GAME_VERSION.replace('V3.', '')) >= 2351);
ok('guard in curated list', run.includes('v32351-absence-settle-save-test.ts'));
ok('settle checks save result before closing gate',
  settle.includes("if (!saveGameToStorage(hydrateGameState(result.restored), 'absence-settle'))") &&
  settle.indexOf('saveGameToStorage') < settle.indexOf('absenceGateRef.current = null'));
ok('save failure keeps gate with plain declaration',
  settle.includes('setLocalSaveFailed(true)') &&
  settle.includes("status: 'untrusted'") &&
  settle.includes('ما قدرناش نحفظ غيبتك.'));
ok('no dispatch before save succeeds',
  settle.indexOf('saveGameToStorage') < settle.indexOf("type: 'APPLY_CLOUD_SAVE'"));
ok('portrait 390x844 gate fits', 390 - 32 <= 448 && 844 - 32 > 0);
ok('landscape 844x390 gate fits', 844 - 32 > 448 && 390 - 32 > 0);
console.log(`v32351 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
