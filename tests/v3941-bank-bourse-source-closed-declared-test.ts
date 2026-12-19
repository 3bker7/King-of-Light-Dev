// V3.941 — bank + world-bourse claims verified by execution:
// qard hasan source is People's Palace and istisna is People's
// Bank construction finance, both declared on the face; shared
// bourse client writes are closed and the world price shown is the
// last saved one. Face defect: SharedWorldOverlay called the world
// bourse «نشطة» and promised joining it, implying live world
// trading while writes are closed and trades move no world price.
import { readFileSync } from 'node:fs';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import { createFreshGameState } from '../src/game/gameState';
import {
  SHARED_BOURSE_CLIENT_WRITES_CLOSED,
  SHARED_BOURSE_CLOSED_AR,
} from '../src/net/auditSecurity';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Bank: real view declares palace loan + bank istisna sources.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const bankText = bankRequestSourceRepaymentView(fresh).linesAr.join('\n');
check('bank face declares loan from palace not bank',
  bankText.includes('القرض من القصر، مش البنك'));
check('bank face declares not bank not minted',
  bankText.includes('مش بنك الشعب ومش ذهب من العدم'));
const bankOverlay = readFileSync('src/components/BankOverlay.tsx', 'utf8');
check('bank overlay declares istisna from peoples bank',
  bankOverlay.includes('استصناع البناء من بنك الشعب'));
check('no face promises a bank qard hasan',
  !bankOverlay.includes('قرض حسن من بنك الشعب') &&
  !bankText.includes('قرض حسن من بنك الشعب'));

// Bourse: writes closed by execution constant; view declares it.
check('shared bourse client writes closed',
  SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
const worldText = boursePriceDealSourceView(fresh, true).linesAr.join('\n');
check('world bourse face declares last saved price',
  worldText.includes('المعروض: آخر سعر عالم محفوظ.'));
check('world bourse face declares no world volume or move',
  worldText.includes('مش بتسجل حجمًا عالميًا.') &&
  worldText.includes('ومش بتحرك سعر العالم.'));
check('closed declaration segments under 12 words',
  SHARED_BOURSE_CLOSED_AR.split('\n').every((s) => words(s) < 12));

// Face defect: shared-world overlay must not promise live trading.
const shared = readFileSync('src/components/SharedWorldOverlay.tsx', 'utf8');
check('shared overlay never calls world bourse active',
  !shared.includes('بورصة العالم نشطة'));
check('shared overlay declares last saved world price',
  shared.includes('بورصة العالم: آخر سعر محفوظ'));
check('shared overlay never promises joining live world bourse',
  !shared.includes('وتنضم إلى بورصة العالم المشتركة.'));
check('shared overlay join line declares saved-price limit',
  shared.includes('وبورصة العالم آخر سعر محفوظ بس.'));

check('version bumped', Number(GAME_VERSION.split('.')[1]) >= 941, GAME_VERSION);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v3941 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
