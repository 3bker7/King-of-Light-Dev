// V3.664: visible worker binding read raw job records — a minor
// 14-17, the private owner's spouse, a record naming a dead
// employer, or a second-slot private claim was bound as the body
// standing at a staffed workplace (and the townsfolk fallback
// resolved a work spot from the same raw record), though no
// registered seat exists (workerCounts law, V3.611).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { workingCitizenIds } from '../src/game/workerCounts';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.664', parseFloat(GAME_VERSION.slice(1)) >= 3.664, GAME_VERSION);

const src = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
// Staffed-slot binding must read the registered working set.
const bindAt = src.indexOf('const bound = claimCitizen(');
ok('binding exists', bindAt >= 0);
const bindBlock = src.slice(bindAt, bindAt + 400);
ok('binding reads workingIds', bindBlock.includes('this.workingIds.has(c.id)'), bindBlock);
// Townsfolk fallback work spot must read the same set.
const fbAt = src.indexOf('resolvedWorkSpot =');
ok('fallback exists', fbAt >= 0);
const fbBlock = src.slice(Math.max(0, fbAt - 300), fbAt + 200);
ok('fallback reads workingIds', fbBlock.includes('this.workingIds.has(bound.id)'), fbBlock);

// The set itself excludes the fake records, includes real seats.
const state = createFreshGameState();
const TM = 36;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: TM - 30,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: false, cvFiledMonth: null,
    ...patch,
  } as Citizen;
}
function cube(patch: Partial<Cube>): Cube {
  return {
    id: 11, row: 0, col: 0, owner: 'player', themeId: 'bakery',
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const seated = (id: number, patch: Partial<Citizen> = {}) =>
  citizen(id, { jobCubeId: 11, jobSlot: 0, jobThemeId: 'bakery', ...patch });

{
  const crown = cube({});
  ok('minor not working', !workingCitizenIds([crown], [seated(2, { birthMonth: TM - 16 })], TM).has(2));
  ok('crown adult working', workingCitizenIds([crown], [seated(3)], TM).has(3));
  const second = cube({ themeId: null, secondThemeId: 'bakery' });
  ok('second slot working', workingCitizenIds([second], [seated(4, { jobSlot: 1 })], TM).has(4));
}
{
  const priv = cube({ privateOwnerId: 50 });
  const owner = citizen(50, { spouseId: 51 });
  const spouse = seated(51, { spouseId: 50, employerId: 50 });
  const emp = seated(52, { employerId: 50 });
  const ids = workingCitizenIds([priv], [owner, spouse, emp], TM);
  ok('spouse not working', !ids.has(51));
  ok('private employee working', ids.has(52));
  const dead = cube({ privateOwnerId: 99 });
  ok('dead employer not working', !workingCitizenIds([dead], [seated(53, { employerId: 99 })], TM).has(53));
}

console.log(fails ? `${fails} FAIL` : 'v3664 ok');
if (fails) process.exit(1);
