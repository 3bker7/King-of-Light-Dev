// V3.345 — two honesty defects proven by execution (2026-12-16,
// ChatGPT review + reproduction):
// 1. Every graphics tier promised shadows ("الظلال أخف — لكنها
//    موجودة" / "بأعلى وضوح"), but WorldEngine disables the shadow
//    map entirely when the device renders in software instead of a
//    graphics card (software GL: shadowMap.enabled = !isSoftwareGl).
//    Fix: every tier line now names that exception in plain words.
// 2. restoreGoldenSave returned 'restored' even when writing the
//    restored payload to the rolling save FAILED — the restore
//    applied in-session, toasted success, and a reload would
//    silently undo it. Fix: the write must land first; a failed
//    write returns 'write-failed', hands back no payload, and the
//    settings modal names the failure to the player. The current
//    kingdom is untouched.
// No numbers or gameplay logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { graphicsQualityView } from '../src/game/qualityGovernor';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { pinGoldenSave, restoreGoldenSave } from '../src/game/goldenSave';
import { SAVE_KEY } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
check('version stamped V3.345', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// ---------- (1) Shadow exception named at every tier ----------
for (const [mode, tier] of [['high', 0], ['auto', 1], ['low', 2]] as const) {
  const text = graphicsQualityView(mode, tier).linesAr.join(' ');
  check(`tier ${tier}: software-rendering shadow exception declared`,
    text.includes('بيرسم بالبرمجيات بدل كارت الشاشة') &&
      text.includes('الظلال بتتوقف خالص'));
}
check('low: shadows-lighter promise kept beside the exception',
  graphicsQualityView('low', 2).linesAr.join(' ')
    .includes('الظلال أخف — لكنها موجودة'));
{
  const engine = readFileSync(
    new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
  check('engine really disables shadows on software GL (the declared case)',
    engine.includes('this.renderer.shadowMap.enabled = !this.isSoftwareGl'));
  const settings = settingsSoundGraphicsSaveView({
    muted: false, qualityMode: 'low', qualityTier: 2, signedIn: false,
    localSaveFailed: false, cloudSyncStatus: 'local-only',
    goldenMeta: { kind: 'manual', gameDay: 45, totalMonths: 1, savedAt: 1 },
    goldenTampered: false,
  }).linesAr.join(' ');
  check('settings face carries the shadow exception',
    settings.includes('الظلال بتتوقف خالص'));
  check('settings face declares restore applies only after a successful write',
    settings.includes('ما بتتطبقش إلا لو اتكتبت على الجهاز بنجاح'));
}

// ---------- (2) Golden restore: failed write is never "restored" ----------
const store = new Map<string, string>();
let failSaveKey = false;
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (failSaveKey && k === SAVE_KEY) throw new Error('quota');
    store.set(k, v);
  },
  removeItem: (k: string) => void store.delete(k),
};
const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
check('pin lands', pinGoldenSave(fresh, 1_700_000_001_000) !== null);
store.set(SAVE_KEY, 'OLD-ROLLING-SAVE');

failSaveKey = true;
const refused = restoreGoldenSave(1_700_000_002_000);
check('failed write: restore refused as write-failed, not restored',
  refused.status === 'write-failed', refused.status);
check('failed write: no payload handed back to apply',
  !('save' in refused));
check('failed write: rolling save untouched (current kingdom intact)',
  store.get(SAVE_KEY) === 'OLD-ROLLING-SAVE');

failSaveKey = false;
const restored = restoreGoldenSave(1_700_000_003_000);
check('successful write: restore still works normally',
  restored.status === 'restored');
check('successful write: rolling save now holds the restored payload',
  store.get(SAVE_KEY) !== 'OLD-ROLLING-SAVE' &&
    (store.get(SAVE_KEY) ?? '').includes('"day"'));
if (restored.status === 'restored') {
  check('successful write: payload day matches the pin',
    restored.save.day === fresh.day, `${restored.save.day} vs ${fresh.day}`);
}

// ---------- (3) Wiring: failure named to the player ----------
{
  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('wiring: App returns the restore status to the modal',
    app.includes('return res.status;'));
  check('wiring: success toast only on the restored branch',
    app.indexOf("if (res.status === 'restored')") <
      app.indexOf('goldenRestoreDone'));
  const modals = readFileSync(
    new URL('../src/components/Modals.tsx', import.meta.url), 'utf8');
  check('wiring: modal names the write failure to the player',
    modals.includes("status === 'write-failed'") &&
      modals.includes('goldenRestoreWriteFailed'));
  check('failure text says nothing was applied and progress is intact',
    STRINGS.modals.goldenRestoreWriteFailed.includes('ما اتطبقتش') &&
      STRINGS.modals.goldenRestoreWriteFailed.includes('ما اتمسحش تقدمك'));
}

// ---------- (4) One-minute simulation still healthy ----------
{
  let s = fresh;
  for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' });
  check('simulation: population equals registered citizens',
    s.population === s.citizens.length,
    `${s.population} vs ${s.citizens.length}`);
  console.log(
    `simulation 60 ticks: population ${s.population}, citizens ${s.citizens.length}, ` +
    `satisfaction ${s.satisfaction}, gold ${s.gold}`);
}

console.log(`\nv3345-shadow-exception-golden-restore-write: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
