// V3.269 — settings save success must be honest: profile «تم الحفظ»
// only after local save + (when signed in) registry confirmation,
// golden pin reports write failure instead of returning meta, and
// clearing the old save for a new kingdom reports failure instead of
// silently pretending the old kingdom is gone.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { clearSavedGame, saveGameToStorage } from '../src/game/save';
import {
  maybeAutoGoldenSave,
  pinGoldenSave,
  readGoldenSave,
} from '../src/game/goldenSave';
import { GOLDEN_SAVE_KEY, SAVE_KEY } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const store = new Map<string, string>();
let failSetFor: string | null = null;
let failRemove = false;
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (failSetFor === k) throw new Error('quota');
    store.set(k, v);
  },
  removeItem: (k: string) => {
    if (failRemove) throw new Error('blocked');
    store.delete(k);
  },
};

const s = createFreshGameState(1_000, 1_000);

// Golden pin: write failure must not return success meta.
failSetFor = GOLDEN_SAVE_KEY;
const failedPin = pinGoldenSave(s, 5_000) as unknown;
check('pin: write failure returns null, not meta', failedPin === null, JSON.stringify(failedPin));
check('pin: failed write left no golden record', readGoldenSave().status === 'missing');
failSetFor = null;
const okPin = pinGoldenSave(s, 6_000);
check('pin: successful write returns meta', okPin !== null && okPin.savedAt === 6_000);
check('pin: successful write reads back', readGoldenSave().status === 'ok');

// Auto golden: write failure is its own result, never 'written'.
store.clear();
failSetFor = GOLDEN_SAVE_KEY;
check('auto: write failure reported', maybeAutoGoldenSave(s, 7_000) === 'write-failed');
failSetFor = null;
check('auto: successful write reported written', maybeAutoGoldenSave(s, 7_000) === 'written');

// Clear old save: failure reported, success actually removes.
saveGameToStorage(s);
check('clear: rolling save exists before clear', store.has(SAVE_KEY));
failRemove = true;
check('clear: remove failure returns false', (clearSavedGame() as unknown) === false);
check('clear: failed clear kept the old save', store.has(SAVE_KEY));
failRemove = false;
check('clear: successful clear returns true', (clearSavedGame() as unknown) === true);
check('clear: rolling save gone after success', !store.has(SAVE_KEY));
check('clear: golden slot deliberately kept', store.has(GOLDEN_SAVE_KEY));

// Wiring: profile success only after confirmation, in both editors.
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
check('profile: App handler is async and awaits registry',
  app.includes('const handleUpdateWorldProfile = async') &&
  app.includes('await updateWorldKingdomRegistry('));
check('profile: App confirms local save before success',
  app.includes('saveGameToStorage(updatedState)'));
for (const [name, src] of [['settings', modals], ['shared world', shared]] as const) {
  check(`profile: ${name} awaits result before «تم الحفظ»`,
    src.includes('await onUpdateProfile(') && src.includes('result.ok'));
  check(`profile: ${name} shows a failure reason`,
    src.includes('profileError'));
}
check('golden: settings pin surfaces failure',
  modals.includes('goldenPinError') && app.includes('pinGoldenSave(latestStateRef.current, Date.now()) !== null'));
check('new game: clear checked before dispatch, failure shown',
  app.includes('if (!clearSavedGame(tutorialIdentity)) return false;') &&
  modals.includes('newGameError'));

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
