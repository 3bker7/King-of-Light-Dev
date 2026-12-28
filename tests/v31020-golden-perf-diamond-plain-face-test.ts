// V3.1020 — Instinct-confirmed face defects: golden save,
// performance numbers, diamond store. Technical words and
// assembled blocks of 12+ words sat on the player's face:
// diamond store lines ran to ~35 words with «موثوق/تلقائيًا/
// آلية/مسجّل»; golden description assembled ~24 words in one
// paragraph without line breaks; perf counters showed bare
// unexplained numbers («إطارات معروضة فعليًا»).
// Fix is wording only: plain short lines under 12 words,
// meaning and function unchanged. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { diamondBalanceView } from '../src/game/diamondBalance';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const TECH = ['موثوق', 'تلقائي', 'آلية', 'مسجّل', 'مسجل', 'لقطة', 'تخزين'];
const plain = (s: string) => !TECH.some((t) => s.includes(t));

// Diamond store execution: balance recorded, never spendable,
// packages free now; every displayed line short and plain.
const dv = diamondBalanceView(5);
check('diamonds unspendable, packages free now',
  dv.spendable === false && dv.packagesFreeNow === true
  && dv.balance === 5);
check('diamond lines each under 12 words',
  dv.linesAr.every((l) => words(l) < 12),
  dv.linesAr.filter((l) => words(l) >= 12).join(' | '));
check('diamond lines plain, no technical words',
  dv.linesAr.every(plain),
  dv.linesAr.filter((l) => !plain(l)).join(' | '));
check('diamond face still declares no spending now',
  dv.linesAr.some((l) => l.includes('مفيش صرف دلوقتي')));
check('diamond face still declares free packages, zero deduction',
  dv.linesAr.some((l) => l.includes('مجانية'))
  && dv.linesAr.some((l) => l.includes('صفر خصم')));

// Golden save face: description short in full, plain words.
const m: any = (STRINGS as any).modals;
check('golden description under 12 words in full',
  words(m.goldenDesc) < 12, `${words(m.goldenDesc)} words`);
check('golden texts plain, no technical words',
  [m.goldenDesc, m.goldenTampered, m.goldenRestoreConfirmPrompt,
   m.goldenRestoreWriteFailed, m.newGameConfirmPrompt,
   m.goldenKindAuto].every(plain));
check('golden restore prompt under 12 words in full',
  words(m.goldenRestoreConfirmPrompt) < 12,
  `${words(m.goldenRestoreConfirmPrompt)} words`);
const gv = settingsSoundGraphicsSaveView({
  muted: false, signedIn: true, localSaveFailed: false,
  cloudSyncStatus: 'synced' as any,
  goldenMeta: { kind: 'auto', gameDay: 40, savedAt: 0 } as any,
  goldenTampered: false,
});
const goldenLines = gv.linesAr.filter((l) => l.includes('الذهبي')
  || l.includes('الاستعادة') || l.includes('لعبة جديدة'));
check('settings golden lines plain, no technical words',
  goldenLines.length > 0 && goldenLines.every(plain),
  goldenLines.filter((l) => !plain(l)).join(' | '));
check('settings golden lines each under 12 words',
  goldenLines.every((l) => words(l) < 12));

// Perf numbers face: plain labels for the counters.
const perf = readFileSync('src/components/perf.tsx', 'utf8');
check('perf face has no bare technical frame label',
  !perf.includes('إطارات معروضة فعليًا'));
check('perf counters named in plain words',
  perf.includes('سلاسة الحركة') && perf.includes('مرات التقطيع')
  && perf.includes('مرات البطء'));
check('perf face no unavailable-in-browser technical line',
  !perf.includes('غير متاحة في هذا المتصفح'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
check('golden pin error plain, no storage word',
  !modals.includes('التخزين ممتلئ'));

check('version stamp is V3.1020', Number(GAME_VERSION.replace('V3.','')) >= 1020,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
