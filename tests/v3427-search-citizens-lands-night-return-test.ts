// V3.427 Instinct: search found no citizens/lands; return button
// never appeared; 04:18 looked daytime; lamps exist in code.
import { searchEverything } from '../src/game/globalSearch';
import { panelJustClosed, sideReturnVisible, lastPanelLabelAr } from '../src/game/lastPanel';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { computeStreetLampPlacements } from '../src/world3d/streetLamps';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let fail=0; const ok=(c:boolean,n:string,x?:unknown)=>{if(c)console.log('PASS -',n);else{fail++;console.log('FAIL -',n,x);}};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp',GAME_VERSION);
const st:any=createFreshGameState(Date.UTC(2026,11,16,12),11,createSeededRng(11));
const name=st.citizens[0].name;
const r1=searchEverything(name.split(' ')[0],12,{citizens:st.citizens,cubes:st.cubes});
ok(r1.some(r=>r.kind==='citizen'),'citizen found by name',r1.map(r=>r.kind));
const r2=searchEverything('ارض',12,{citizens:st.citizens,cubes:st.cubes});
ok(r2.some(r=>r.kind==='land'),'owned land found',r2.map(r=>r.kind));
const closed=panelJustClosed({objectivesOpen:false,provincesOpen:false,openBuildCategory:null,bankOpen:true},
 {objectivesOpen:false,provincesOpen:false,openBuildCategory:null,bankOpen:false});
ok(closed?.kind==='bank'&&lastPanelLabelAr(closed)==='البنك','bank close remembered',closed);
ok(sideReturnVisible(closed,{objectivesOpen:false,provincesOpen:false,openBuildCategory:null,bankOpen:false}),'return visible after bank close');
const night=evaluateSkyState(4*3600+18*60); const noon=evaluateSkyState(12*3600);
ok(night.darkness===1&&night.lampGlow===1,'04:18 full night + lamps on',night.darkness);
ok(night.hemiIntensity>=0.45&&night.hemiIntensity<=0.7&&night.hemiIntensity<noon.hemiIntensity,'night hemi readable yet darker (V3.1058)',`${night.hemiIntensity}/${noon.hemiIntensity}`);
ok(night.exposure>=0.95&&night.exposure<=1.05&&night.exposure<noon.exposure,'night exposure readable yet darker (V3.1058)',`${night.exposure}/${noon.exposure}`);
const lamps=computeStreetLampPlacements(st.cubes);
ok(lamps.length>=1,'lamp posts exist (every 6 lands)',lamps.length);
// 1-min sim
let s=st; for(let i=0;i<60;i++) s=gameReducer(s,{type:'TICK',seconds:1} as any);
ok(s.citizens.length>0,'1-min sim alive');
if(fail)process.exit(1); console.log('ALL PASS');
