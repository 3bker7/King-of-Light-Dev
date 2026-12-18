// V3.767 — world-map hint obeys the under-12-words law
// (owner 2026-12-17: details in full must not reach 12 words).
// The empty-selection hint in WorldMapOverlay read 14 words:
// «اضغط على أي مملكة لعرض بطاقتها الدبلوماسية واقتراح سفارة أو
// تصفح عروضها في السوق.» The short text must still name the three
// real actions the selected-kingdom card offers: its card, an
// embassy proposal, and its market offers.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const overlay = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');

check('version is V3.767', GAME_VERSION === 'V3.767', GAME_VERSION);
check('long hint literal is gone',
  !overlay.includes('اضغط على أي مملكة لعرض بطاقتها الدبلوماسية'));

const hint = 'اضغط مملكة: بطاقتها، سفارة، أو عروضها بالسوق.';
check('short hint under 12 words', words(hint) < 12,
  `${words(hint)} words: ${hint}`);
check('short hint is what the overlay renders', overlay.includes(hint));
check('hint still names card, embassy and market offers',
  hint.includes('بطاقتها') && hint.includes('سفارة') &&
  hint.includes('عروضها') && hint.includes('السوق'), hint);
check('embassy and market actions still wired (control)',
  overlay.includes('onProposeEmbassy(selectedKingdom.uid)') &&
  overlay.includes('onOpenSellerMarket(selectedKingdom.uid)'));

console.log(`\n==== V3.767 WORLD MAP HINT UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
