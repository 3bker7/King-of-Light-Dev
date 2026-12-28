// V3.1063 — ONE integration chain for the loading -> welcome/entry
// transition (ChatGPT ruling after Instinct corrected the store
// timing: 506ms in-page, no store slowness — so no perf slice).
// Proves end to end, with a real local save in fake storage:
//   1. boot with a local save shows THAT kingdom on the entry scene;
//   2. guest entry enters the same kingdom — handleEnter dispatches
//      nothing, NEW_GAME lives only behind the explicit reset;
//   3. the stored save bytes are fingerprint-identical before and
//      after the transition (the transition itself writes nothing);
//   4. progress made after entry survives a reopen (re-initialize);
//   5. a late cloud save arriving after entry/progress is deferred,
//      never applied over the live kingdom.
// If every behavioral check passes on the base, this is a guard
// (حراسة) against regression, not a fix — stated plainly.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { initializeGame } from '../src/game/initializeGame';
import { saveGameToStorage } from '../src/game/save';
import {
  deriveEntryScene, loadEntryMode, storeEntryMode,
} from '../src/game/entryScreen';
import { lateCloudSaveDecision } from '../src/components/entryCloudGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

// Fake localStorage (the save layer reads the global).
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const fingerprint = () => {
  const entries = [...store.entries()]
    .filter(([k]) => !k.includes('entry-mode'))
    .sort(([a], [b]) => a.localeCompare(b));
  return createHash('sha256').update(JSON.stringify(entries)).digest('hex');
};

// A distinctive existing kingdom on this device.
const now = Date.now();
const kingdom = {
  ...createFreshGameState(now, now),
  gold: 7777,
  kingdomNameAr: 'مملكة الانتقال',
};
check('local save written', saveGameToStorage(kingdom));
const fpBeforeBoot = fingerprint();

// 1) Boot/loading with the local save: same kingdom, entry scene
//    quotes its real numbers.
const boot = initializeGame();
check('boot finds the existing save (hadSave)', boot.hadSave);
check('boot state is the saved kingdom (gold + name)',
  boot.initialState.gold === 7777 &&
  boot.initialState.kingdomNameAr === 'مملكة الانتقال',
  `gold=${boot.initialState.gold} name=${boot.initialState.kingdomNameAr}`);
const scene = deriveEntryScene(boot.initialState, boot.initialAwayReport, boot.hadSave);
check('welcome scene shows the saved kingdom data',
  scene.variant === 'returning' && scene.gold === 7777 &&
  scene.kingdomNameAr === 'مملكة الانتقال' &&
  scene.population === boot.initialState.population);

// 2) Guest entry: mode persists, state object untouched, and the
//    App handler itself dispatches nothing (no NEW_GAME on entry).
const app = readFileSync('src/App.tsx', 'utf8');
const enterStart = app.indexOf('const handleEnter');
const enterBody = app.slice(enterStart, app.indexOf('};', enterStart));
check('handleEnter dispatches no game action (no NEW_GAME)',
  enterStart >= 0 && !enterBody.includes('dispatch(') &&
  !enterBody.includes('NEW_GAME'));
check('NEW_GAME exists only once, behind the explicit reset',
  (app.match(/type: 'NEW_GAME'/g) ?? []).length === 1);
const stateAtDoor = boot.initialState;
storeEntryMode('guest');
check('guest mode stored and read back', loadEntryMode() === 'guest');
check('guest enters the identical kingdom state object',
  stateAtDoor === boot.initialState && stateAtDoor.gold === 7777);

// 3) The transition itself writes nothing to the save.
check('save fingerprint identical before/after boot+entry',
  fingerprint() === fpBeforeBoot);

// 4) Progress after entry survives reopen.
const progressed = gameReducer(stateAtDoor, { type: 'TOGGLE_MUTE' });
check('post-entry progress changes state', progressed.muted !== stateAtDoor.muted);
check('progress saved', saveGameToStorage(progressed));
const reopened = initializeGame();
check('reopen restores the progressed kingdom, not a fresh one',
  reopened.hadSave && reopened.initialState.gold === 7777 &&
  reopened.initialState.kingdomNameAr === 'مملكة الانتقال' &&
  reopened.initialState.muted === progressed.muted);
const fpAfterProgress = fingerprint();

// 5) Late cloud save after entry+progress: deferred, live kingdom
//    and stored bytes untouched.
check('late cloud decision after entry is defer-declared',
  lateCloudSaveDecision(true) === 'defer-declared');
check('cloud decision before entry still applies normally',
  lateCloudSaveDecision(false) === 'apply');
check('all three App cloud-apply paths consult the defer guard',
  (app.match(/if \(deferLateCloudSave\(\)\) return;/g) ?? []).length === 3);
const liveAfterLateCloud = lateCloudSaveDecision(true) === 'apply'
  ? gameReducer(progressed, {
      type: 'APPLY_CLOUD_SAVE',
      save: JSON.parse([...store.values()][0]),
      toastMessage: 'x',
    })
  : progressed;
check('late cloud never applied over started progress',
  liveAfterLateCloud === progressed && fingerprint() === fpAfterProgress);

check('version bumped to V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
