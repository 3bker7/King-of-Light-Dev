// V3.411 owner + Instinct: «ابنِ بيتًا» opened a built plot/demolish
// instead of activating the house tool; Escape did not close land.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0;const ok=(c:boolean,n:string,d='')=>{c?pass++:(fail++,console.log('FAIL',n,d));};
ok(/^V3\.\d+$/.test(GAME_VERSION),'version stamp present',GAME_VERSION);
const app=readFileSync('src/App.tsx','utf8');
const fix=app.slice(app.indexOf('const handleFixHint'),app.indexOf('const handleBuildProducer'));
ok(fix.includes('setActiveBuildTheme(canArm ? producerTheme : null)'),'tip arms tool when buildable');
ok(fix.includes('setOpenBuildCategory(canArm ? null : def.category)'),'armed tip closes menu, next press places');
const house=app.slice(app.indexOf('const handleBuildHouseFromFax'),app.indexOf('const handleOpenAdvisor'));
ok(house.includes("setActiveBuildTheme(canArm ? 'house' : null)"),'house tip arms house tool');
ok(house.includes("!c.themeId && !c.secondThemeId"),'house tip focuses empty land, never built plot');
ok(!house.includes("c.themeId === 'house' && !c.secondThemeId"),'no built-house focus predicate');
const esc=app.slice(app.indexOf("if (e.key !== 'Escape') return;"));
ok(esc.indexOf('landBuildOffer') < esc.indexOf('selectedCubeId !== null || kingdomCardOpen'),'Escape closes land panel before selection behind it');
const T=Date.UTC(2026,11,16,12);let sim:any=createFreshGameState(T,11,createSeededRng(11));
for(let i=0;i<60;i++)sim=gameReducer(sim,{type:'TICK',now:T+i*1000} as never);
ok(Number.isFinite(sim.gold)&&sim.citizens.length>0,'one-minute simulation clean');
console.log(`v3411 ${pass}/${pass+fail}`);if(fail)process.exit(1);
