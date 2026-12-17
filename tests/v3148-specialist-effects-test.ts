// V3.148: actual specialist founding from unmet human needs +
// distinct food/drink/clothing effects + cooperative group buying.
import { HUMAN_NEEDS, groupBuyPrice, needEffectPoints, compostSeedsFromConsumption } from '../src/game/humanNeeds';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { themeFitsTerrain } from '../src/game/privateLand';
import { applyMonthlyInstitutions } from '../src/game/institutions';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createEmptyChainState } from '../src/game/chains';
import { createZeroLastMonthStats } from '../src/game/spending';
let pass=0,fail=0;const check=(n:string,ok:boolean,d='')=>{ok?pass++:fail++;console.log(`${ok?'ok':'FAIL'} - ${n} ${ok?'':d}`);};

// Distinct effects: honey birth, dates muscles, tea ambition/intelligence,
// wool clothing social/marriage — not one generic comfort.
const byGood=(g:string)=>HUMAN_NEEDS.find(n=>n.good===g)!;
check('honey family_readiness not guaranteed fertility', byGood('honey').effectKind==='family_readiness');
check('dates work_energy', byGood('dates').effectKind==='work_energy');
check('lamb protein_muscles fish substitute', byGood('lamb').effectKind==='protein_muscles'&&byGood('lamb').substitute==='fish');
check('tea alertness_learning', byGood('tea').effectKind==='alertness_learning');
check('wool social_marriage', byGood('wool').effectKind==='social_marriage');
check('11 distinct effect kinds', new Set(HUMAN_NEEDS.map(n=>n.effectKind)).size===11);
check('effect recent capped', needEffectPoints({needComfortMonth:5,needComfortPoints:99,needEffectKind:'protein_muscles'},6,'protein_muscles')===5);
check('effect stale zero', needEffectPoints({needComfortMonth:1,needComfortPoints:5,needEffectKind:'protein_muscles'},6,'protein_muscles')===0);
check('effect wrong kind zero', needEffectPoints({needComfortMonth:5,needComfortPoints:5,needEffectKind:'protein_muscles'},5,'family_readiness')===0);

check('compost 2->0 3->1 7->2 mass loss', compostSeedsFromConsumption(2)===0&&compostSeedsFromConsumption(3)===1&&compostSeedsFromConsumption(7)===2);
// Cooperative group buying: limited anti-inflation bulk price.
check('group price 2 households full', groupBuyPrice(20,2)===20);
check('group price 3 households -10%', groupBuyPrice(20,3)===18);
check('group price floor 1', groupBuyPrice(1,9)===1);

// Rocky terrain: coal mine needs rock, others refuse rock.
check('coal fits rocky', themeFitsTerrain({isRocky:true} as never,'coal_mine'));
check('coal refuses plain', !themeFitsTerrain({isRocky:false} as never,'coal_mine'));
check('tea refuses rocky', !themeFitsTerrain({isRocky:true} as never,'tea_farm'));
check('tea fits plain', themeFitsTerrain({isRocky:false} as never,'tea_farm'));

// Unmet human need is recorded demand: survives off-path deferral
// in a trade-dominant kingdom with depth demand standing.
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const cubes=s.cubes.map((c)=>({...c}));
const empty=cubes.filter((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque');
['shop','hotel','cotton_farm','flax_farm'].forEach((t,i)=>{ if(empty[i]) empty[i].themeId=t as never; });
empty.forEach((c)=>{ c.secondThemeId=null as never; });
const citizens=s.citizens.map((c,i)=>i<8?{...c,jobCubeId:null,cvFiled:true,cvFiledMonth:0}:{...c,jobCubeId:0,cvFiled:false});
const signals=computeBusinessSignals({
  cubes,chains:createEmptyChainState(),warehouse:{...s.warehouse},
  citizens,totalMonths:6,staffedSlots:new Set<string>(),
  prices:s.prices,pathShares:{sustenance:0.15,craft:0.15,trade:0.7},
  lastMonthStats:{...createZeroLastMonthStats(),humanNeedUnmet:{coal:4,tea:2}},
});
console.log('signals',signals.map(x=>x.themeId+':'+x.source+':'+(x.demandHouseholds??0)));
check('unmet coal names coal_mine unmet_demand off-path',
  signals.some(x=>x.themeId==='coal_mine'&&x.source==='unmet_demand'&&x.demandHouseholds===4),
  signals.map(x=>x.themeId+':'+x.source).join(','));
check('unmet tea names tea_farm unmet_demand',
  signals.some(x=>x.themeId==='tea_farm'&&x.source==='unmet_demand'));

// Institutions: dates muscles +1 physical capped, tea education.
// V3.624: the worker needs a real seat in a standing workplace.
const base=s.citizens[0];
const seatCube=cubes.find((c)=>c.owner==='player'&&c.themeId!=='palace'&&c.themeId!=='mosque')!;
seatCube.themeId='quarry' as never; seatCube.secondThemeId=null as never;
seatCube.degraded=false; seatCube.privateOwnerId=undefined as never;
const seat={jobCubeId:seatCube.id,jobSlot:0,jobThemeId:'quarry',employerId:null};
const muscled=applyMonthlyInstitutions(
  [{...base,birthMonth:-30,attrs:{...base.attrs,physical:50},
    needComfortMonth:5,needComfortPoints:4,needEffectKind:'protein_muscles',...seat} as never],
  cubes,6)[0];
check('protein+activity muscles +1 physical', muscled.attrs.physical===51, String(muscled.attrs.physical));
const capped=applyMonthlyInstitutions(
  [{...base,birthMonth:-30,attrs:{...base.attrs,physical:95},
    needComfortMonth:5,needComfortPoints:4,needEffectKind:'protein_muscles',...seat} as never],
  cubes,6)[0];
check('muscles cap 90 no lowering', capped.attrs.physical===95, String(capped.attrs.physical));
const stale=applyMonthlyInstitutions(
  [{...base,birthMonth:-30,attrs:{...base.attrs,physical:50},
    needComfortMonth:1,needComfortPoints:4,needEffectKind:'protein_muscles'} as never],
  cubes,6)[0];
check('stale effect no gain', stale.attrs.physical===50, String(stale.attrs.physical));

console.log(`v3148 ${pass}/${pass+fail}`); if(fail)process.exit(1);
