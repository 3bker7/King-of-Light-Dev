// V3.945 — embassy/alliance + clothing claims verified by
// execution: embassy is bilateral only, face declares no
// collective political/military alliance; clothing purchase is
// monthly with no instant button and wear applies to the worn
// item only, declared since V3.927, pinned. Face defect: the
// propose-gate refusal reason in EmbassyOverlay rendered
// without whitespace-pre-line, swallowing its explicit break
// and assembling a 12-word segment (احمد law 2026-12-17:
// details in full under 12 words). No economy numbers changed.
import { readFileSync } from 'node:fs';
import {
  canProposeEmbassyPair,
  embassyAllianceView,
} from '../src/net/worldEmbassies';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

// Embassy: bilateral only; face declares no collective alliance.
const view = embassyAllianceView([], null);
check('face declares no collective alliance',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك'));
check('face declares bilateral does not prove group goal',
  view.doesNotWorkAr.includes('سفارات ثنائية لوحدها مش بتثبت'));
check('works segments under 12 words', segmentsUnder12(view.worksAr),
  view.worksAr);
check('doesNotWork segments under 12 words',
  segmentsUnder12(view.doesNotWorkAr), view.doesNotWorkAr);
check('fee segments under 12 words', segmentsUnder12(view.feeAr),
  view.feeAr);

// Execution: rejection cooldown refusal names its cause, and
// its explicit break keeps each segment under 12 words.
const cooldown = canProposeEmbassyPair(
  { status: 'dissolved', rejectedMonth: 10 } as never, 10);
check('cooldown refusal fires', cooldown.ok === false);
check('cooldown reason segments under 12 words',
  !!cooldown.reasonAr && segmentsUnder12(cooldown.reasonAr),
  cooldown.reasonAr);
check('cooldown reason assembled reaches 12 words',
  !!cooldown.reasonAr && words(cooldown.reasonAr) >= 12,
  cooldown.reasonAr);

// Face defect: overlay must preserve the refusal break.
const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
check('propose refusal preserves line breaks',
  /whitespace-pre-line">\s*\{proposeGate\.reasonAr\}/.test(overlay));

// Clothing: monthly, no instant button, worn-only wear declared.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const clothing = citizenClothingPurchaseWearView(fresh as never);
check('face declares monthly, no instant button',
  clothing.linesAr.includes('الشراء شهريًا، بلا زر فوري'));
check('face declares wear for worn only',
  clothing.linesAr.some((l) => l.includes('شهريًا للابسه بس')));
check('face declares wardrobe does not wear',
  clothing.linesAr.includes('اللي بالخزانة مش بيهتري'));
check('clothing lines under 12 words',
  clothing.linesAr.every((l) => segmentsUnder12(l)),
  clothing.linesAr.filter((l) => !segmentsUnder12(l)).join(' | '));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('no instant clothing buy promise on face',
  !inspector.includes('اشتري ملابس دلوقتي') &&
  !inspector.includes('شراء ملابس فوري'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 945, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3945 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
