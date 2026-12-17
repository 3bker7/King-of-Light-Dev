// V3.512 — personal satisfaction top compression widened:
// mood +20 and +30 must not read identical (Instinct: +9/+16
// both 96). Display only; no economy numbers touched.
import { createFreshGameState } from '../src/game/gameState';
import { citizenSatisfactionView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.512', parseFloat(GAME_VERSION.slice(1)) >= 3.512, GAME_VERSION);
const s: any = createFreshGameState(99);
const c = { ...s.citizens[0], homeCubeId: 1, hotelCubeId: null, opinionOfKing: 0 };
const d = (mood: number, opinion = 0) =>
  citizenSatisfactionView({ ...c, opinionOfKing: opinion }, s, mood).feelingDelta;
ok('mood 9 vs 16 differ >=3', d(16) - d(9) >= 3, `${d(9)}/${d(16)}`);
ok('mood 20 vs 30 differ', d(30) > d(20), `${d(20)}/${d(30)}`);
ok('mood -20 vs -30 differ', d(-30) < d(-20), `${d(-20)}/${d(-30)}`);
ok('cap 20', d(100, 100) === 20, String(d(100, 100)));
ok('floor -20', d(-100, -100) === -20, String(d(-100, -100)));
console.log(fails ? `${fails} FAIL` : 'v3512 ok');
process.exit(fails ? 1 : 0);
