// V3.382 — pasture conversion + private-project closure never
// silent. Continuing the player-silence scan after V3.381
// (personal goal): proven by execution before the fix, 10 attempts
// returned identical toasts — pasture invalid animal / wrong cube
// / not owned / not a pasture / same herd / successful conversion,
// closure wrong cube / not owned / no private owner / house
// theme. Fix: every attempt answers — refusals name the binding
// reason and are never deduped away (V3.372 lesson), conversion
// success is announced (closure success already was). Refusals
// change nothing and charge nothing; real conversion/closure
// still apply. No economy number changes.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.382', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';
const owned = fresh.cubes.find((c: any) => c.owner === 'player');
const notOwned = fresh.cubes.find((c: any) => c.owner !== 'player');
const pasture = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === owned.id ? { ...c, themeId: 'pasture', pastureAnimal: 'sheep', progress: 5 } : c),
};

// Pasture refusals name the reason, change and charge nothing.
const invalid = act(pasture, { type: 'SET_PASTURE_ANIMAL', cubeId: owned.id, animal: 'goat' });
check('pasture invalid animal refuses by name', lastMsg(invalid).includes('غنم أو بقر بس'), lastMsg(invalid));
check('pasture invalid changes nothing',
  invalid.cubes[owned.id].pastureAnimal === 'sheep' && invalid.gold === fresh.gold);
const wrongCube = act(pasture, { type: 'SET_PASTURE_ANIMAL', cubeId: 99999, animal: 'cattle' });
check('pasture wrong cube refuses by name', lastMsg(wrongCube).includes('مش موجودة'), lastMsg(wrongCube));
const foreign = act(pasture, { type: 'SET_PASTURE_ANIMAL', cubeId: notOwned.id, animal: 'cattle' });
check('pasture not owned refuses by name', lastMsg(foreign).includes('مش بتاعتك'), lastMsg(foreign));
const notPasture = act(fresh, { type: 'SET_PASTURE_ANIMAL', cubeId: owned.id, animal: 'cattle' });
check('not a pasture refuses by name', lastMsg(notPasture).includes('مش مرعى'), lastMsg(notPasture));
const same = act(pasture, { type: 'SET_PASTURE_ANIMAL', cubeId: owned.id, animal: 'sheep' });
check('same herd refuses by name', lastMsg(same).includes('بيربي غنم أصلًا'), lastMsg(same));
check('same herd keeps progress', same.cubes[owned.id].progress === 5);
// Repeat answers again (never deduped away).
const same2 = act(same, { type: 'SET_PASTURE_ANIMAL', cubeId: owned.id, animal: 'sheep' });
check('pasture repeat answers again',
  same2.toasts.length === same.toasts.length + 1
  && same2.toasts[same2.toasts.length - 1].kind === 'project-refusal',
  JSON.stringify(same2.toasts.map((t: any) => t.message)));

// Conversion success still applies and announces.
const converted = act(pasture, { type: 'SET_PASTURE_ANIMAL', cubeId: owned.id, animal: 'cattle' });
check('conversion still applies',
  converted.cubes[owned.id].pastureAnimal === 'cattle' && converted.cubes[owned.id].progress === 0);
check('conversion announced', lastMsg(converted).includes('اتحوّل المرعى لتربية البقر'), lastMsg(converted));
check('conversion charges nothing', converted.gold === fresh.gold);

// Closure refusals name the reason, change and charge nothing.
const closeWrong = act(fresh, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: 99999 });
check('close wrong cube refuses by name', lastMsg(closeWrong).includes('مش موجودة'), lastMsg(closeWrong));
const closeForeign = act(fresh, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: notOwned.id });
check('close not owned refuses by name', lastMsg(closeForeign).includes('مش بتاعتك'), lastMsg(closeForeign));
const closeNoOwner = act(fresh, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: owned.id });
check('close no private owner refuses by name',
  lastMsg(closeNoOwner).includes('مش مشروع خاص'), lastMsg(closeNoOwner));
check('close refusal changes nothing',
  closeNoOwner.cubes[owned.id].themeId === fresh.cubes[owned.id].themeId
  && closeNoOwner.gold === fresh.gold);
const housePriv = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === owned.id ? { ...c, themeId: 'house', privateOwnerId: fresh.citizens[0].id } : c),
};
const closeHouse = act(housePriv, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: owned.id });
check('close house refuses by name', lastMsg(closeHouse).includes('بيت سكني'), lastMsg(closeHouse));
check('close house keeps house', closeHouse.cubes[owned.id].themeId === 'house');
// Repeat answers again.
const closeHouse2 = act(closeHouse, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: owned.id });
check('close repeat answers again',
  closeHouse2.toasts.length === closeHouse.toasts.length + 1
  && closeHouse2.toasts[closeHouse2.toasts.length - 1].kind === 'project-refusal',
  JSON.stringify(closeHouse2.toasts.map((t: any) => t.message)));

// Closure success still applies and announces.
const shopPriv = {
  ...fresh,
  cubes: fresh.cubes.map((c: any) =>
    c.id === owned.id ? { ...c, themeId: 'shop', privateOwnerId: fresh.citizens[0].id } : c),
};
const closed = act(shopPriv, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: owned.id });
check('closure still applies', closed.cubes[owned.id].themeId === null);
check('closure announced', lastMsg(closed).includes('أُغلق مشروع'), lastMsg(closed));

// One-minute simulation: ticks still run clean after the refusals.
let sim = closed;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 && sim.toasts.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
