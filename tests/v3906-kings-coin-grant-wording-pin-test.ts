// V3.906 — claim check: King's Coin face wording must declare the
// goal-grant exception beside any reserve/backing claim. It does:
// funding view lines name goal coins as a game grant at claim time
// with no treasury deduction, before the reserve line. Pin it so
// the exception can never silently drop from the face.
import { createFreshGameState } from '../src/game/gameState';
import { kingsCoinFundingView } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};

const s = createFreshGameState(42);
const view = kingsCoinFundingView({ ...s.kingsCoin, unlocked: true });
const text = view.linesAr.join('\n');
check('goal grant declared', text.includes('عملات جوائز الأهداف منحة من اللعبة وقت الاستلام'));
check('no treasury deduction declared', text.includes('من غير خصم من الخزينة'));
check('reserve line present after exception',
  text.indexOf('منحة من اللعبة') < text.indexOf('الاحتياطي ذهب يغطي'));
check('every line under 12 words',
  view.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  view.linesAr.filter((l) => l.split(/\s+/).length >= 12).join(' | '));
check('version bumped', Number(GAME_VERSION.slice(3)) >= 906, GAME_VERSION);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3906 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
