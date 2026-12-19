// V3.1273 — v3938 failed 1/29: 'settings declare guest has no
// cloud copy'. Root: stale test pin, not a misleading face. The
// guest settings lines today say, by execution: entered without an
// account, save on this device only, and no copy in your account
// for another device ('لا نسخة في حسابك لجهاز آخر.'). The old pin
// demanded the pre-shortening wording with the technical word
// 'سحابية' ('لا نسخة سحابية لجهاز آخر'), which the under-12-words
// face law removed. Fix: re-pin v3938 to the current honest lines
// with the same three-part declaration, no face/logic change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1273, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31273-guest-save-face-pin-test.ts'"));

const v3938 = readFileSync(
  'tests/v3938-entry-settings-limits-declared-test.ts', 'utf8');
ok('v3938 pins the current guest line, not the technical old one',
  v3938.includes('لا نسخة في حسابك لجهاز آخر') &&
  !v3938.includes('لا نسخة سحابية لجهاز آخر'));

// Face by execution: guest declaration is complete and honest.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const text = guest.linesAr.join('\n');
ok('guest face declares no account, device-only, no other-device copy',
  text.includes('دخلت بلا حساب') &&
  text.includes('الحفظ على هذا الجهاز فقط') &&
  text.includes('لا نسخة في حسابك لجهاز آخر'), text);
ok('guest face carries no technical cloud word',
  !text.includes('سحابية') && !text.includes('سحابي'));
ok('every settings line under 12 words',
  guest.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  guest.linesAr.join(' | '));

// Signed-in contrast: the guest lines must not leak to an account
// holder (the declaration is conditional, not boilerplate).
const signed = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: true,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
ok('signed-in face does not claim guest device-only save',
  !signed.linesAr.join('\n').includes('دخلت بلا حساب'));

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31273 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
