// V3.418 owner+Instinct: lamp every 6 lands, night reads night
// at 04:18, «1/2 عمال» grammar.
import { computeStreetLampPlacements } from '../src/world3d/streetLamps';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const T=Date.UTC(2026,11,16,12);const st:any=createFreshGameState(T,11,createSeededRng(11));
const owned=st.cubes.filter((c:any)=>c.owner==='player'&&!c.isRocky&&c.themeId!=='sea').length;
ok(computeStreetLampPlacements(st.cubes).length===Math.floor(owned/6),'lamp every 6 lands',`${owned}`);
const night=evaluateSkyState(4*3600+18*60),noon=evaluateSkyState(12*3600),dawn=evaluateSkyState(5*3600+25*60),dusk=evaluateSkyState(18*3600+15*60);
ok(night.darkness===1&&night.lampGlow===1&&night.sunIntensity>=0.25&&night.sunIntensity<=0.38,'04:18 full night readable, lamps lit (V3.1058+V3.1252 darker-night band, healed V3.2757)');
ok(noon.darkness===0&&noon.lampGlow===0,'noon day, lamps off');
ok(dawn.darkness>0.5&&dawn.darkness<1,'05:25 sunrise transition');
ok(dusk.darkness>0&&dusk.darkness<1,'18:15 sunset transition');
ok(STRINGS.buildDock.workersNeeded(1)==='عامل واحد'&&STRINGS.buildDock.workersNeeded(2)==='عاملان','worker grammar');
let sim=st;for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold),'one-minute simulation clean');
console.log(`v3418 ${pass}/${pass+fail}`);if(fail)process.exit(1);
