// V3.793 — defection reasons obey under-12-words law on screen.
// Up to 4 reasons were joined with '؛ ' into one visual line in the
// citizen card and appended to the advisor warning line, easily
// reaching 25+ words in one line.
import { readFileSync } from 'node:fs';
import { createDefectionBook, defectionAdvisorLines } from '../src/game/defection';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const reasons = [
  'غذاء الأسرة ضعيف (متوسط 30 من ١٠٠)',
  'عاطلون في الأسرة ينتظرون عملًا منذ شهرين أو أكثر',
  'فقر الأسرة (نحو 10 ذهب للفرد)',
  'متأخرات رواتب الملك (50 ذهب) تمسّ عمال الأسرة',
];
const book = createDefectionBook();
book.households[7] = { stage: 4, score: 20, reasonsAr: reasons, readySinceMonth: 3, lastMonth: 5 };
book.pendingShieldReport = true;
book.shieldedMonths = 2;

const lines = defectionAdvisorLines(book, [], true);
check('advisor warning present', lines.length >= 1, JSON.stringify(lines.map((l) => l.textAr)));
for (const [i, line] of lines.entries()) {
  const parts = line.textAr.split('\n');
  check(`advisor line ${i} every visual line under 12 words`,
    parts.every((l) => words(l) < 12),
    parts.map((l) => `${words(l)}:${l}`).join(' | '));
}
const warn = lines[0]?.textAr ?? '';
for (const r of reasons) {
  check(`reason kept on own line: ${r.slice(0, 18)}`,
    warn.split('\n').some((l) => l.includes(r)), warn);
}
check('stage and loyalty kept', warn.includes('جاهزة للانشقاق') && warn.includes('20'), warn);
check('tail kept', warn.includes('تخرج من المملكة'), warn);
check('shield kept', warn.includes('درع الغياب'), warn);

const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
check('citizen card does not join reasons into one line',
  !card.includes("defectionView.reasonsAr.join('؛ ')"));
check('citizen card renders each reason separately',
  card.includes('defectionView.reasonsAr.map('));

check('version is V3.793', GAME_VERSION === 'V3.793', GAME_VERSION);
console.log(`\n==== V3.793 DEFECTION REASONS UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
