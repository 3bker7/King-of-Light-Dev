// V3.387 — bridge / land-request / border attempts never silent.
// Proven by execution before the fix: bridge refusal on land was
// deduped away on repeat (toast count unchanged), bridge tap with
// no cube was silent, stale land-request approve/reject were
// silent, same-state border tap was silent. Fix: named refusals,
// kind 'action-refusal' never deduped. Refusals change/charge
// nothing; real border toggle still applies. No economy change.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.387', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';
const owned = fresh.cubes.find((c: any) =>
  c.owner === 'player' && !c.themeId && !c.secondThemeId);

// V3.397 owner law: bridge builds on dry land too; repeating on
// the same cell refuses by name (already built), never silent.
const b1 = act(fresh, { type: 'BUILD_BRIDGE', cubeId: owned.id, kind: 'wooden' });
check('bridge on dry land builds', (b1.bridges ?? []).length === (fresh.bridges ?? []).length + 1
  && b1.toasts.some((t: any) => t.message.includes('اتبنى')), lastMsg(b1));
check('bridge on land charges its cost once', b1.gold === fresh.gold - 50);
const b2 = act(b1, { type: 'BUILD_BRIDGE', cubeId: owned.id, kind: 'wooden' });
check('bridge repeat on same cell answers again',
  b2.toasts.some((t: any) => t.kind === 'action-refusal'
    && t.message.includes('مبني هنا أصلًا')),
  JSON.stringify(b2.toasts.map((t: any) => t.message)));
check('bridge repeat charges nothing', b2.gold === b1.gold);
// Bridge tap with no cube refuses by name.
const b3 = act(fresh, { type: 'BUILD_BRIDGE', cubeId: 99999, kind: 'wooden' });
check('bridge no cube refuses by name', lastMsg(b3).includes('ما وقعتش على قطعة أرض'), lastMsg(b3));
check('bridge no cube charges nothing', b3.gold === fresh.gold);

// Stale land request approve/reject refuse by name, repeat too.
const l1 = act(fresh, { type: 'RESOLVE_LAND_REQUEST', requestId: 'nope', approve: true, now: T });
check('land stale approve refuses by name', lastMsg(l1).includes('مش قائم دلوقتي'), lastMsg(l1));
check('land stale changes nothing', l1.gold === fresh.gold && l1.landRequests.length === fresh.landRequests.length);
const l2 = act(l1, { type: 'RESOLVE_LAND_REQUEST', requestId: 'nope', approve: false, now: T });
check('land stale reject answers again',
  l2.toasts.length === l1.toasts.length + 1
  && l2.toasts[l2.toasts.length - 1].kind === 'action-refusal',
  JSON.stringify(l2.toasts.map((t: any) => t.message)));

// Same-state border tap refuses by name; real toggle still applies.
const s1 = act(fresh, { type: 'SET_BORDER_OPEN', open: fresh.borderOpen });
check('border same-state refuses by name', lastMsg(s1).includes('أصلًا'), lastMsg(s1));
check('border same-state unchanged', s1.borderOpen === fresh.borderOpen);
const s2 = act(s1, { type: 'SET_BORDER_OPEN', open: fresh.borderOpen });
check('border repeat answers again',
  s2.toasts.length === s1.toasts.length + 1
  && s2.toasts[s2.toasts.length - 1].kind === 'action-refusal');
const toggled = act(fresh, { type: 'SET_BORDER_OPEN', open: !fresh.borderOpen });
check('border toggle still applies', toggled.borderOpen === !fresh.borderOpen);
check('border toggle announced', lastMsg(toggled).includes('حدود المملكة'), lastMsg(toggled));

// One-minute simulation clean after refusals.
let sim = toggled;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
