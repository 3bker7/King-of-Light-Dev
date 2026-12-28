// V3.511 — illness jewel must show for a visibly sick citizen
// (Instinct V3.502: 13 stage-1 ill, jewel never seen).
// Root causes: incubation <= hid zero-incubation diseases for
// their whole first month; amber jewel camouflaged on sand.
import { readFileSync } from 'fs';
import { getIllnessWorldBehaviour, isIncubating } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.511', Number(GAME_VERSION.replace('V3.', '')) >= 511, GAME_VERSION);

const sick = (diseaseId: string, contractedMonth: number, stage = 1) =>
  ({ illness: { diseaseId, contractedMonth, stage, monthsSick: 0, treatedMonths: 0 } }) as never;

ok('cold shows same month', getIllnessWorldBehaviour(sick('common_cold', 10), 10).stage === 1);
ok('flu carrier jewel contraction month (V3.549)', getIllnessWorldBehaviour(sick('flu', 10), 10).stage === 1);
ok('flu shows after 1 month', getIllnessWorldBehaviour(sick('flu', 10), 11).stage === 1);
ok('isIncubating cold false', !isIncubating({ diseaseId: 'common_cold', contractedMonth: 10 } as never, 10));

const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8')
  + readFileSync('src/world3d/jewelSprite.ts', 'utf8'); // V3.607 sprite
ok('ill1 colour not sand amber', !src.includes('color: 0xd9a441'));
ok('jewel frustumCulled off', src.includes('sprite.frustumCulled = false')); // V3.607
ok('jewel scale >=1.6', src.includes('makeJewelSprite(') && src.includes('1.6')); // V3.607 sprite scale
console.log(fails ? `${fails} FAIL` : 'v3511 ok');
process.exit(fails ? 1 : 0);
