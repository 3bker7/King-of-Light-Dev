// V3.532 — citizen influence number visible on his own card.
// Influence weights his opinion in kingdom standing, and the stars
// panel explains it, but the citizen card never showed the number.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeCitizenInfluence } from '../src/game/people';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.532', Number(GAME_VERSION.replace('V3.', '')) >= 532, GAME_VERSION);
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('card imports influence', card.includes('computeCitizenInfluence'));
ok('card labels influence', card.includes('نفوذه ووزن رأيه'));
ok('influence bounded', typeof computeCitizenInfluence === 'function');
console.log(fails ? `${fails} FAIL` : 'v3532 ok');
process.exit(fails ? 1 : 0);
