import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveIngobiaElection } from '../src/game/ingobiaLore';
import { deriveDailyBond } from '../src/game/dailyBond';
import { sanitizeCubesOnHydrate } from '../src/game/production';
import { isPrivateFrontierCube } from '../src/game/privateLand';
let pass=0,fail=0; const check=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(c?'ok -':'FAIL -',n,d)};
const s=createFreshGameState(1767225600000,11,createSeededRng(11));
const e=deriveIngobiaElection(s);
check('lore 18 years sons 3 years people choose', e.loreAr.join(' ').includes('18 سنة') && e.loreAr.join(' ').includes('3 سنين'));
check('lore infertility noble revolts continuing', e.loreAr.join(' ').includes('العقم') && e.loreAr.join(' ').includes('مستمرة'));
check('candidates from real adults activity', e.candidates.length>0 && e.candidates.every(c=>c.activity>=0));
check('votes bounded by adults no self winner invented', e.candidates.reduce((a,c)=>a+c.votes,0)<=s.citizens.length);
check('daily bond carries lore election', deriveDailyBond(s).electionAr.length>0);

// Private-project death causes (V3.102): corner frontier plot must
// survive hydrate; a forged disconnected private plot must not.
{
  const cubes = s.cubes.map(c=>({...c, owner:'neutral' as const, themeId:null, secondThemeId:null, privateOwnerId:null, naturalFeature:undefined, isVillage:false}));
  const palace = cubes[5*12+5]; palace.owner='player'; palace.themeId='palace';
  const corner = cubes[4*12+4];
  check('corner plot is private frontier', isPrivateFrontierCube(cubes, corner));
  corner.owner='player'; corner.privateOwnerId=s.citizens[0].id; corner.themeId='wheat_farm';
  const far = cubes[0]; far.owner='player'; far.privateOwnerId=s.citizens[0].id; far.themeId='mill';
  const clean = sanitizeCubesOnHydrate(cubes, 1767225600000);
  check('corner private project survives hydrate', clean[corner.id].privateOwnerId===s.citizens[0].id && clean[corner.id].themeId==='wheat_farm');
  check('disconnected forged private plot stripped', clean[far.id].privateOwnerId==null && clean[far.id].owner==='neutral');
}
console.log(`v3102-ingobia-election: ${pass}/${pass+fail}`); if(fail)process.exit(1);
