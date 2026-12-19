// V3.455 — ChatGPT civil-registry audit (V3.454): a deceased
// citizen's origin and disease detail were frozen into the eternal
// record but never shown there; departures likewise hid their
// recorded origin. Law: recorded facts reach the player's face in
// one short line; unknown origin stays «من الإمبراطورية», never an
// invented country/king/coordinates.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';
const originModule = await import('../src/game/citizenOrigin');
const recordedOriginLineAr = (originModule as Record<string, unknown>)
  .recordedOriginLineAr as ((origin?: unknown) => string) | undefined;

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

check('origin line helper exists', typeof recordedOriginLineAr === 'function');
if (typeof recordedOriginLineAr === 'function') {
  check('born here line',
    recordedOriginLineAr({ kind: 'born_here', birthMonth: 3 }) ===
      'أصله: من مواليد مملكتنا');
  check('documented line names country king coordinates',
    recordedOriginLineAr({
      kind: 'documented', countryNameAr: 'مملكة النيل',
      kingNameAr: 'الملك سامح', wx: 12, wy: -4,
      enteredDay: 9, entryMethod: 'visa',
    }) === 'أصله: مملكة النيل · ملكها الملك سامح · 12، -4');
  check('unknown line is empire, no invention',
    recordedOriginLineAr({ kind: 'empire_unknown' }) ===
      'أصله: من الإمبراطورية');
  check('absent old record line is empire',
    recordedOriginLineAr(undefined) === 'أصله: من الإمبراطورية');
  check('forged documented collapses to empire',
    recordedOriginLineAr({
      kind: 'documented', countryNameAr: 'مملكة مزورة',
      kingNameAr: '', wx: 99999, wy: 0,
    }) === 'أصله: من الإمبراطورية');
}

const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
check('overlay imports origin line helper',
  overlay.includes("recordedOriginLineAr") &&
  overlay.includes("from '../game/citizenOrigin'"));
check('eternal record shows origin line',
  overlay.includes('{recordedOriginLineAr(rec.origin, rec.birthMonth)}'));
check('eternal record shows disease detail when recorded',
  overlay.includes('rec.deathDetailAr') &&
  overlay.includes('· المرض: ${rec.deathDetailAr}'));
check('departure record shows origin line',
  (overlay.match(/recordedOriginLineAr\(rec\.origin, rec\.birthMonth\)/g) ?? []).length >= 2);

// One-minute simulation clean.
const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
