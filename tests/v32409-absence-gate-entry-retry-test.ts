// V3.2409 — absence gate modal repeats and eats clicks (Instinct
// live V3.2406, guest mode: «غيبتك لسه ما اتحسبتش» 4 times).
// Root in source, two click-eating paths, one gate:
//  (1) The modal rendered whenever status==='untrusted' at
//      z-[120] fixed inset-0, above the entry screen z-[100] —
//      the guest «اللعب كضيف» press itself was eaten before the
//      king ever entered. AwayReport already waits behind entry
//      (V3.2378); the gate modal did not.
//  (2) «حاول تاني» set status 'checking', which unmounted the
//      modal for the whole sample fetch (up to ~13s bounded),
//      exposing a frozen game whose clicks dispatch actions the
//      later settlement overwrites; on failure the modal popped
//      back over whatever the player was pressing. The retry
//      button even carried disabled:opacity-50 with no disabled
//      prop — the checking state was meant to stay visible.
// Matrix (resolveAbsenceWindow, pinned below): guest/signed-in
// share the same clock law — offline with anchor = pending,
// clock-backward (anchor ahead of server) = pending, no anchor
// offline = pending / online = anchor-now grants nothing,
// forfeited-pending-anchor = not pending, trusted = settles,
// disconnected under 60s = not pending. In every pending cell
// tick/save/cloud stay frozen (anchor cannot be overwritten —
// clock-manipulation protection), so a quick defer/dismiss that
// unfreezes play would break the law and is NOT shipped: after
// entry the forced choice (retry / forfeit) stays, Escape stays
// non-dismissing. Fix is presentation only: modal waits for
// entry like the away report, and once shown untrusted it stays
// up through a retry (shownUntrusted latch, retry disabled with
// «بنحاول…», forfeit exit stays open) — one continuous choice,
// no flicker, no eaten entry/game clicks.
// Choice recorded (Ahmed rule): entered-only + stay-up retry
// over session-once chip / defer button (unfreezes or lets
// actions be silently overwritten by APPLY_CLOUD_SAVE) and over
// auto-forfeit (silently loses the absence). Menu panel opening
// mid-content (y -230) stays next: root not yet reproduced.
// Geometry pinned classes, not live DOM: outer p-4, card
// max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto; 390x844
// card <=358 wide, 844x390 card <=358 tall scrolls inside;
// buttons min-h-11 (>=44 touch) both orientations.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { resolveAbsenceWindow } from '../src/game/absenceClock';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string) => app.split(s).length - 1;

ok('version at least V3.2409', Number(GAME_VERSION.replace('V3.', '')) >= 2409, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32409-absence-gate-entry-retry-test.ts'));

// (1) Modal waits behind entry like AwayReport (V3.2378 parity).
ok('modal renders only after entry',
  app.includes('const absenceGateShown = entered && absenceGate &&') &&
  app.includes("(absenceGate.status === 'untrusted' ||") &&
  app.includes('{absenceGateShown && ('));
ok('old unconditional modal render gone',
  !app.includes("{absenceGate && absenceGate.status === 'untrusted' && ("));
ok('entry z-100 under modal z-120 (why guest press was eaten)',
  entry.includes('fixed inset-0 z-[100]') &&
  app.includes('fixed inset-0 z-[120] flex items-center justify-center'));
ok('away report entered-parity kept',
  app.includes('{entered && awayReport && ('));

// (2) Once shown untrusted, retry keeps the modal up, disabled.
ok('shownUntrusted latch on gate type',
  app.includes('shownUntrusted?: boolean;'));
ok('latch set on every untrusted declaration',
  count("status: 'untrusted',") >= 1 &&
  count('shownUntrusted: true,') >= 3,
  `untrusted=${count("status: 'untrusted',")} latch=${count('shownUntrusted: true,')}`);
ok('retry disabled while checking, honest label',
  app.includes("disabled={absenceGate.status === 'checking'}") &&
  app.includes("absenceGate.status === 'checking' ? 'بنحاول…' : 'حاول تاني'"));
ok('forfeit exit stays open during retry',
  app.includes('onClick={handleAbsenceForfeit}') &&
  app.includes('ادخل من غير حساب الغيبة'));
ok('buttons keep 44px touch floor',
  count('min-h-11 rounded-xl') >= 2);

// Freeze law untouched: tick/save/cloud held while gate pends,
// Escape never dismisses the forced choice.
ok('tick frozen while gate pends',
  app.includes('if (absenceGateRef.current) { carryMs = 0; return; }'));
ok('save frozen while gate pends',
  app.includes('const flushSaveNow = (origin: FlushOrigin): boolean => {\n    if (absenceGateRef.current) {'));
ok('cloud frozen while gate pends',
  app.includes('if (!onlineConfigEnabled || !worldUser || absenceGate) return;'));
ok('escape does not dismiss gate layers beneath',
  app.includes('tutorialGuideOpen: tutorialGuideOpen && !absenceGate,'));

// Clock matrix: pending cells grant nothing, settled cells pass.
const T = 1_700_000_000_000;
const sample = (serverNowMs: number) => ({
  serverNowMs, deviceNowMs: serverNowMs,
  performanceNowMs: 0, source: 'test' as const,
});
const offline = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: T,
  deviceNowMs: T + 3_600_000, trustedSample: null,
});
ok('offline with anchor: pending, grants 0',
  offline.trust === 'untrusted-disconnected' && offline.pending &&
  offline.elapsedSeconds === 0);
const back = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: T + 3_600_000,
  deviceNowMs: T + 3_600_000, trustedSample: sample(T),
});
ok('clock-backward anchor ahead of server: pending, grants 0',
  back.trust === 'untrusted-clock-backward' && back.pending &&
  back.elapsedSeconds === 0);
const noAnchorOff = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: null,
  deviceNowMs: T + 3_600_000, trustedSample: null,
});
ok('no anchor offline: pending, grants 0',
  noAnchorOff.trust === 'untrusted-no-anchor' && noAnchorOff.pending &&
  noAnchorOff.elapsedSeconds === 0);
const noAnchorOn = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: null,
  deviceNowMs: T + 3_600_000, trustedSample: sample(T + 3_600_000),
});
ok('no anchor online: not pending, grants 0 (anchor now)',
  noAnchorOn.trust === 'untrusted-no-anchor' && !noAnchorOn.pending &&
  noAnchorOn.elapsedSeconds === 0);
const forfeited = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: T,
  deviceNowMs: T + 3_600_000, trustedSample: null,
  forfeitedPendingAnchor: true,
});
ok('forfeited pending anchor: not pending, never re-traps',
  forfeited.trust === 'forfeited-pending-anchor' && !forfeited.pending);
const trusted = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: T,
  deviceNowMs: T + 3_600_000, trustedSample: sample(T + 3_600_000),
});
ok('trusted pair settles the hour',
  trusted.trusted && !trusted.pending && trusted.elapsedSeconds === 3600);
const brief = resolveAbsenceWindow({
  lastSavedAtMs: T, trustedSavedAtMs: T,
  deviceNowMs: T + 30_000, trustedSample: null,
});
ok('disconnected under 60s: not pending',
  brief.trust === 'untrusted-disconnected' && !brief.pending);

// Geometry model (pinned classes, not live DOM).
const cardW = (vw: number) => Math.min(448, vw - 32);
const cardH = (vh: number) => vh - 32;
console.log(`model 390x844 cardW=${cardW(390)} cardH=${cardH(844)}`);
console.log(`model 844x390 cardW=${cardW(844)} cardH=${cardH(390)}`);
ok('390x844 card inside viewport, scrolls inside',
  cardW(390) === 358 && cardH(844) === 812 &&
  app.includes('max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto'));
ok('844x390 card inside viewport, scrolls inside',
  cardW(844) === 448 && cardH(390) === 358);
ok('no new -used latch on gate face',
  !app.includes('absence-gate-used'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
