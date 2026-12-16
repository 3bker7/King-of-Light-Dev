// V3.410 owner: «الخيمه مش بتنقص نهائي لما ببني بيوت وفنادق» and
// citizens stay unemployed. Housing/job matching now run in the same
// build press; hotel lodging is temporary and empties the camp.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { syncArrivalCamp } from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const richWarehouse = Object.fromEntries(
  Object.keys(fresh.warehouse).map((k) => [k, 9999]));

// One homeless adult in the camp, then build a house: same press houses him.
let citizens = fresh.citizens.map((c: any) => c.id === 7
  ? { ...c, homeCubeId: null, householdId: 99, spouseId: null, housingRequestMonth: 0, inCamp: true }
  : c);
let st: any = { ...fresh, citizens, gold: 99999, level: 2, warehouse: richWarehouse, toasts: [], cubes: fresh.cubes.map((c:any)=>c.id===142?{...c,secondThemeId:null}:c) };
const campBefore = syncArrivalCamp(st.citizens, st.cubes, st.totalMonths, null);
check('camp holds homeless citizen before build', campBefore.camp.residentIds.includes(7),
  JSON.stringify(campBefore.camp));
st = { ...st, camp: campBefore.camp, citizens: campBefore.citizens, objectives: st.objectives.map((o:any)=>({...o,completed:true})) };
const empty = st.cubes.find((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
const afterHouse: any = gameReducer(st, { type: 'PLACE_THEME', cubeId: empty.id, themeId: 'house', now: T } as never);
const c7 = afterHouse.citizens.find((c: any) => c.id === 7);
check('house build houses camp citizen same press', c7.homeCubeId !== null, JSON.stringify(c7.homeCubeId));
check('tent/camp empties same press', !afterHouse.camp.residentIds.includes(7),
  JSON.stringify(afterHouse.camp));
check('toast names the move', afterHouse.toasts.some((t: any) => t.message.includes('سكنت بيت دائم')),
  JSON.stringify(afterHouse.toasts.map((t: any) => t.message)));

// Hotel: no free permanent place (fill houses), homeless family lodges
// temporarily, leaves camp, keeps permanent request.
citizens = fresh.citizens.map((c: any) => c.id === 7
  ? { ...c, homeCubeId: null, householdId: 99, spouseId: null, housingRequestMonth: 0, inCamp: true }
  : { ...c, homeCubeId: 107 });
st = { ...fresh, citizens, gold: 99999, level: 2, warehouse: richWarehouse, toasts: [], cubes: fresh.cubes.map((c:any)=>c.id===107?{...c,themeId:'house',secondThemeId:null}:{...c,themeId:c.themeId==='palace'?'palace':null,secondThemeId:null}) };
const camp2 = syncArrivalCamp(st.citizens, st.cubes, st.totalMonths, null);
st = { ...st, camp: camp2.camp, citizens: camp2.citizens };
const empty2 = st.cubes[143];
const afterHotel: any = gameReducer(st, { type: 'PLACE_THEME', cubeId: empty2.id, themeId: 'hotel', now: T } as never);
const h7 = afterHotel.citizens.find((c: any) => c.id === 7);
check('hotel build lodges camp citizen same press', h7.hotelCubeId === empty2.id, JSON.stringify([h7.hotelCubeId, afterHotel.toasts.map((t:any)=>t.message)]));
check('hotel lodging empties tent', !afterHotel.camp.residentIds.includes(7));
check('permanent request kept while in hotel', h7.housingRequestMonth === 0 && h7.homeCubeId === null);

// Jobs: an unemployed adult is seated in the same press that builds
// his workplace (farm), not at day/month end.
citizens = fresh.citizens.map((c: any) => c.id === 7
  ? { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, cvFiled: true, cvFiledMonth: 0 }
  : c);
st = { ...fresh, citizens, gold: 99999, level: 2, warehouse: richWarehouse, toasts: [], cubes: fresh.cubes.map((c:any)=>c.id===107?{...c,themeId:'house',secondThemeId:'house'}:{...c,themeId:c.themeId==='palace'?'palace':null,secondThemeId:null}) };
const empty3 = st.cubes[143];
const afterFarm: any = gameReducer(st, { type: 'PLACE_THEME', cubeId: empty3.id, themeId: 'farm', now: T } as never);
const j7 = afterFarm.citizens.find((c: any) => c.id === 7);
check('workplace build seats unemployed same press', j7.jobCubeId !== null,
  JSON.stringify([j7.jobCubeId,j7.jobThemeId,afterFarm.toasts.map((t:any)=>t.message)]));

let sim = afterFarm;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never) as any;
check('one-minute simulation clean', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, camp ${sim.camp.residentIds.length}`);
console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
