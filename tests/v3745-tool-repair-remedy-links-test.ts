// V3.745 — advisor tool-repair line remedy links.
// The live sentence names the crafts in the accusative («زوّد الحدادين
// والنجارين», advisor.ts) while briefingLineRemedies only knew the
// nominative («الحدادون/النجارون»), so neither craft rendered as a
// tappable link even when the line's action arms the blacksmith.
import { readFileSync } from 'node:fs';
import { briefingLineRemedies, splitTextByRemedies } from '../src/game/remedies';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { BriefLine } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('version is V3.745', GAME_VERSION === 'V3.745', GAME_VERSION);

const line: BriefLine = {
  severity: 'medium',
  textAr: 'صيانة عدّة ناقصة الشهر الماضي 2 — زوّد الحدادين والنجارين.',
  action: { type: 'arm_theme', themeId: 'blacksmith' },
};
const rem = briefingLineRemedies(line);
check(
  'accusative الحدادين links blacksmith',
  rem.some((r) => r.labelAr === 'الحدادين' && r.action.type === 'arm_theme' && (r.action as any).themeId === 'blacksmith'),
  JSON.stringify(rem)
);
check(
  'accusative النجارين links carpenter',
  rem.some((r) => r.labelAr === 'النجارين' && r.action.type === 'arm_theme' && (r.action as any).themeId === 'carpenter'),
  JSON.stringify(rem)
);
const linked = splitTextByRemedies(line.textAr, rem).filter((s) => s.remedy);
check(
  'both crafts render as in-text links, text preserved',
  linked.length === 2 &&
    linked[0].text === 'الحدادين' &&
    linked[1].text === 'النجارين' &&
    splitTextByRemedies(line.textAr, rem).map((s) => s.text).join('') === line.textAr,
  JSON.stringify(linked)
);

// Control: nominative forms still link (older sentences).
const nom: BriefLine = {
  severity: 'medium',
  textAr: 'الحدادون والنجارون متوقفون.',
  action: { type: 'arm_theme', themeId: 'blacksmith' },
};
const nomRem = briefingLineRemedies(nom);
check(
  'control: nominative الحدادون/النجارون still link',
  nomRem.some((r) => r.labelAr === 'الحدادون') && nomRem.some((r) => r.labelAr === 'النجارون'),
  JSON.stringify(nomRem)
);

// Control: a line naming neither craft gets no craft link.
const plain: BriefLine = {
  severity: 'medium',
  textAr: 'صيانة عدّة ناقصة الشهر الماضي 2.',
  action: { type: 'arm_theme', themeId: 'blacksmith' },
};
check(
  'control: unnamed crafts stay plain text',
  !briefingLineRemedies(plain).some((r) => /الحداد|النجار/.test(r.labelAr)),
  JSON.stringify(briefingLineRemedies(plain))
);

const src = readFileSync(new URL('../src/game/remedies.ts', import.meta.url), 'utf8');
check('source knows accusative craft labels', src.includes("'الحدادين'") && src.includes("'النجارين'"));

console.log(`\n==== V3.745 TOOL-REPAIR REMEDY LINKS: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
