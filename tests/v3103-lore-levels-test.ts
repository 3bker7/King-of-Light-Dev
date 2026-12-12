import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveLoreChapters } from '../src/game/ingobiaLore';
import { getPrivatePlotCap, getOwnedCubeCount } from '../src/game/privateLand';
let pass=0,fail=0; const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(c?'ok -':'FAIL -',n,d)};
const base=createFreshGameState(1767225600000,11,createSeededRng(11));
const at=(level:number)=>deriveLoreChapters({...base,personalGoal:{level,chosen:null,deferred:false,history:[],completed:0}});
const l1=at(1),l2=at(2),l3=at(3);
check('ch1 part1 open new account 7 pages', !l1[0].locked && l1[0].pages.length===7 && l1[0].titleAr.includes('حساب جديد'));
check('part2 locked at level1 no text leak', l1[1].locked && l1[1].pages.length===0 && l1[1].lockAr.includes('المستوى 2'));
check('ch3 monopoly locked at level2', l2[2].locked && l2[2].pages.length===0);
check('part2 open level2 7 pages', !l2[1].locked && l2[1].pages.length===7);
check('ch3 open level3 monopoly canon', !l3[2].locked && l3[2].pages.length===7
  && l3[2].pages.map(p=>p.textAr).join(' ').includes('احتكروا')
  && l3[2].pages.map(p=>p.textAr).join(' ').includes('بكل ثروتهم'));
check('every page image+caption no AI logo prompt', l3.every(ch=>ch.pages.every(p=>p.image&&p.captionAr&&p.imagePromptAr.includes('بلا علامة AI'))));
check('private cap never majority, above old 3-plot equilibrium', getPrivatePlotCap(base.cubes)===Math.floor(getOwnedCubeCount(base.cubes)/2) && getPrivatePlotCap(base.cubes)>2, `cap ${getPrivatePlotCap(base.cubes)} owned ${getOwnedCubeCount(base.cubes)}`);
console.log(`v3103-lore-levels: ${pass}/${pass+fail}`); if(fail)process.exit(1);
