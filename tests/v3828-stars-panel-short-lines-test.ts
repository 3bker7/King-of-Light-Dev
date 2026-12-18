// V3.828 — the stars panel (HudDetailsPanel StarsBody) showed its
// intro as one 17-word paragraph and rendered each aspect's detailAr
// without whitespace-pre-line, so the \n breaks hudDetails.ts put in
// the culture/trust details were swallowed into one long visual
// line — against احمد's 2026-12-17 law (details in full must not
// reach 12 words). The intro now sits on its own short lines and
// the panel preserves the detail breaks.
import { readFileSync } from 'node:fs';
import { kingdomStars } from '../src/game/hudDetails';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

// 1) Every aspect detail is short per visual line (real engine read).
const fresh = createFreshGameState(99);
const { aspects } = kingdomStars(fresh);
check('five star aspects', aspects.length === 5, String(aspects.length));
for (const a of aspects) {
  check(`aspect ${a.id} detail lines under 12 words`, allShort(a.detailAr),
    a.detailAr.replace(/\n/g, ' | '));
}
// Culture/trust details really carry breaks the panel must preserve.
check('some aspect detail carries line breaks',
  aspects.some((a) => a.detailAr.includes('\n')));

// 2) The panel preserves the breaks instead of swallowing them.
const panel = readFileSync(
  new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8');
const detailRender = panel.slice(panel.indexOf('{a.detailAr}') - 200,
  panel.indexOf('{a.detailAr}'));
check('stars panel preserves detail line breaks',
  detailRender.includes('whitespace-pre-line'), detailRender);

// 3) The intro is no longer one long paragraph: the old 17-word
//    sentence is gone and each intro fact is its own block line.
check('old long stars intro sentence gone',
  !panel.includes('كل مملكة تبدأ من\n        صفر، والنجوم بتتكسب'));
check('stars intro facts are separate block lines',
  panel.includes('كل مملكة تبدأ من صفر.') &&
  panel.includes('النجوم بتتكسب بتأثير حقيقي في كل نواحي الحياة.'));

console.log(fail === 0 ? `v3828 OK ${pass}/${pass}` : `v3828 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
