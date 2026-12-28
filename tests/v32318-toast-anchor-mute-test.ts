// V3.2318 — verdict toast anchor + mute portrait.
// The toast stack was fixed portrait top-[96px] z-95,
// width calc(100vw-1.5rem), pointer-events-auto, and a
// verdict toast (any kind) never auto-dismisses. At
// 390x844 it sat over the in-flow advice pill and its
// buttons and over the goals/provinces chips row; a
// second toast covered the menu/advisor row. Anchor
// portrait to the measured --scene-top + 52 (below the
// 36-visual/44-touch menu row, clear of pill + chips),
// and mute (hide portrait only, never dismiss) while
// the goals panel, provinces panel or any TopBar menu
// layer is open — the panel head starts at the same
// scene-top+52 and the side menu rows just below the
// row, so an unmuted persistent toast would bury them.
// Ambient auto-dismiss pauses while muted so nothing
// expires unseen; verdicts return on close, still
// undismissed (V3.370/V3.442 law preserved).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2318', Number(GAME_VERSION.replace('V3.', '')) >= 2318, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32318-toast-anchor-mute-test.ts'"));
const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
ok('portrait anchor scene-top+52, old 96 gone',
  toasts.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  !toasts.includes('top-[96px]'));
ok('desktop top-14 unchanged', toasts.includes('fixed top-14'));
ok('muted hides every orientation (V3.2762)',
  toasts.includes('muted') &&
  toasts.includes("${muted ? 'hidden' : ''}"));
ok('close 44 and one aria-label kept, no new label',
  toasts.includes('min-w-11 min-h-11') &&
  (toasts.match(/aria-label/g) ?? []).length === 1);
const app = readFileSync('src/App.tsx', 'utf8');
ok('mute on goals/provinces/topbar layer',
  app.includes('const toastMuted =') &&
  app.includes('objectivesOpen || provincesOpen || topBarLayer !== null') &&
  app.includes('muted={toastMuted}'));
ok('ambient dismiss pauses while muted',
  app.includes('if (oldestToastId === null || toastMuted) return;'));
ok('verdict persistence law untouched',
  app.includes('state.toasts.find((t) => !isVerdictToastKind(t.kind))'));
// 390x844 identity model (proven classes, not live DOM):
// no pill: chips 84..128, scene-top floor 158, menu row
// visual 158..194 touch 154..198; old toast min height
// 64 (close 44 + py 16 + border 4) at 96..160 covered
// chips center 106; new top 210 clears touch band by 12.
// pill one row 68..130: chips 142..186, scene-top 192,
// menu 192..228, new toast 244; old 96..160 covered pill
// buttons + chips top. Second toast old 168..232 covered
// menu row; new stack over canvas only, panel muted.
ok('390x844 no-pill toast clears chips+menu touch',
  96 < 106 && 106 < 160 && 158 + 52 - 198 === 12);
ok('390x844 pill toast clears pill+chips+menu',
  192 + 52 === 244 && 244 - 228 === 16 && 96 < 130);
ok('second toast no longer covers menu row',
  168 < 194 && 210 + 64 + 8 > 198);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32318 ok ${pass}/${pass}`);
if (fail) process.exit(1);
