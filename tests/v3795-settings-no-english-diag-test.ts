// V3.795 — no English technical diagnostic line on the player's
// Settings face (Instinct-named pending defect). Diagnostics stay
// internal and in the perf export; player sees plain Arabic only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { formatRenderDiagnostics } from '../src/world3d/renderDiagnostics';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};

const perf = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
check('no diag line rendered', !perf.includes('diagLine'));
check('no diagnostics import on player face',
  !perf.includes('formatRenderDiagnostics') && !perf.includes('getRenderDiagnostics'));
check('no raw diag tokens in settings source',
  !/diag b=|meshes=|frustum=|obr=/.test(perf));
check('plain Arabic performance face kept',
  perf.includes('سرعة اللعبة') && perf.includes('إطارات معروضة فعليًا'));
check('perf export button kept', perf.includes('exportPerfJson'));
check('diagnostics formatter still works internally',
  formatRenderDiagnostics(null).includes('—'));
check('version is V3.795', GAME_VERSION === 'V3.795', GAME_VERSION);
console.log(`\n==== V3.795 SETTINGS NO ENGLISH DIAG: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
