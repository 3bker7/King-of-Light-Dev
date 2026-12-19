// V3.1286 — v31000 failed 1/13: guest settings pin demanded the
// pre-shortening technical wording 'لا نسخة سحابية لجهاز آخر'.
// Current face is honest and shorter: 'لا نسخة في حسابك لجهاز آخر.'
// Same stale-pin family as V3.1273 (v3938). Re-pin v31000, no
// face/logic change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1286, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31286-guest-save-pin-test.ts'"));
const v31000 = readFileSync('tests/v31000-guest-entry-ledger-title-face-promise-test.ts', 'utf8');
ok('v31000 pins current guest line, not technical old one',
  v31000.includes('لا نسخة في حسابك لجهاز آخر') &&
  !v31000.includes('لا نسخة سحابية لجهاز آخر'));

const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const text = guest.linesAr.join('\n');
ok('guest face honest complete', text.includes('دخلت بلا حساب') &&
  text.includes('الحفظ على هذا الجهاز فقط') &&
  text.includes('لا نسخة في حسابك لجهاز آخر'), text);
ok('no technical cloud word', !text.includes('سحابية'));
ok('every line under 12 words',
  guest.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31286 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
