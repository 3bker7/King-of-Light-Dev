// V3.738: Instinct on V3.737 — the same bank telegram showed
// «تجاوزت 3 أضعاف» as its text while below it read «انتهت
// الحاجة — لم تعد تتجاوز 3 أضعاف» + «تمت المعالجة» (ratio
// 2.30). A resolved fax is history: its text must be framed as
// the past telegram it is, never presented as a current claim
// contradicting the live advisor line under it.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { adviseFax, faxDisplayTextAr } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.738', parseFloat(GAME_VERSION.slice(1)) >= 3.738, GAME_VERSION);

const fresh = createFreshGameState(21);
const fax = {
  id: 'fax-bankwarn-6', month: 6, office: 'bank' as const,
  textAr: 'تحذير: ثروة بنك الشعب (5006) تجاوزت 3 أضعاف خزنتك\n— بنك الشعب يتفوّق عليك',
  status: 'unread' as const,
};
const stateAt = (gold: number) => ({
  ...fresh, gold,
  peoplesBank: { ...fresh.peoplesBank, gold: 5006, silver: 0, portfolio: {} },
  cubes: fresh.cubes.map((c) => ({ ...c, owner: 'player' as const })),
});

// Ratio 2.30: resolved, and the telegram text reads as past.
{
  const advice = adviseFax(fax, stateAt(2173) as never);
  ok('ratio 2.30 resolved', advice.resolved === true);
  const shown = faxDisplayTextAr(fax, advice);
  ok('resolved text framed as past telegram',
    shown.startsWith('برقية سابقة:'), shown);
  ok('original text preserved after framing',
    shown.includes('تجاوزت 3 أضعاف'), shown);
  ok('no contradiction: past frame + ended need',
    shown.startsWith('برقية سابقة:') &&
    advice.recommendationAr.includes('انتهت الحاجة'));
}
// Still over 3x: unresolved, text stands as the current warning.
{
  const advice = adviseFax(fax, stateAt(1000) as never);
  ok('5x unresolved', advice.resolved === false);
  ok('unresolved text unframed', faxDisplayTextAr(fax, advice) === fax.textAr);
}

// Source wiring: the overlay renders the framed text.
const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok('overlay uses faxDisplayTextAr', overlay.includes('faxDisplayTextAr(fax, advice)'));
ok('overlay no longer renders raw fax text alone',
  !overlay.includes('{fax.textAr}'));

console.log(fails === 0 ? 'v3738 resolved fax past framing: OK' : `v3738: ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
