// V3.846 — «مجلس حي» in the advisor daily bond joined the decree
// label, its projection and its actual result into one visual line
// (a real advisor recommendation reaches ~25 words), against احمد's
// 2026-12-17 law: details in full must not reach 12 words. Each fact
// is now its own short visual line.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { deriveDailyBond } from '../src/game/dailyBond';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const visualLines = (lines: string[]) => lines.flatMap((e) => e.split('\n'));
const allShort = (lines: string[]) => visualLines(lines).every((l) => words(l) < 12);

const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
s.decrees = [
  {
    id: 'd1', month: 6, kind: 'advisor_action',
    labelAr: 'توصية المستشار — ابدأ من هنا: افتح شغلًا جديدًا',
    projectedAr: 'فيه 2 عاطل عن الشغل — محل جديد يفتح مكان عمل',
    projectedValue: null, actualValue: null, actualAr: null,
  },
  {
    id: 'd2', month: 6, kind: 'loan',
    labelAr: 'قرض حسن من قصر الشعب',
    projectedAr: 'سيولة +500 ذهب، يُردّ أصله فقط 500 ذهب على\n12 أشهر بلا أي زيادة',
    projectedValue: null, actualValue: null,
    actualAr: 'ثقة قصر الشعب +10 وتحرير الأراضي المرهونة',
  },
] as never;

const bond = deriveDailyBond(s);
const lines = visualLines(bond.councilAr);
check('council lines each under 12 words', allShort(bond.councilAr), lines.join(' | '));
check('council title is its own line',
  lines.some((l) => l.trim() === 'مجلس حي — قرار شهر 6:'), lines.join(' | '));
check('decree label preserved in full',
  lines.join(' ').includes('توصية المستشار — ابدأ من هنا: افتح شغلًا جديدًا'),
  lines.join(' | '));
check('projection heading is its own line',
  lines.some((l) => l.trim() === 'المتوقع:'), lines.join(' | '));
check('projection preserved in full',
  lines.join(' ').includes('فيه 2 عاطل عن الشغل — محل جديد يفتح مكان عمل'),
  lines.join(' | '));
check('actual heading is its own line',
  lines.some((l) => l.trim() === 'الفعلي:'), lines.join(' | '));
check('unmeasured actual declared, never invented',
  lines.some((l) => l.trim() === 'لسه ما حصلش'), lines.join(' | '));
check('measured actual preserved in full',
  lines.join(' ').includes('ثقة قصر الشعب +10 وتحرير الأراضي المرهونة'),
  lines.join(' | '));
check('no joined council sentence remains',
  !lines.some((l) => l.includes('؛ المتوقع') || l.includes('؛ الفعلي')),
  lines.join(' | '));

// Empty council: honest short lines, no invented votes.
s.decrees = [];
const empty = deriveDailyBond(s);
check('empty council lines each under 12 words', allShort(empty.councilAr),
  empty.councilAr.join(' | '));

// Advisor keys must not collide on repeated heading lines.
const overlay = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const bondBlock = overlay.slice(overlay.indexOf('أخبار الناس اليوم'), overlay.indexOf('أخبار الناس اليوم') + 700);
check('advisor daily-bond keys are index-based', bondBlock.includes('key={`${line}-${i}`}'),
  bondBlock.slice(0, 400));

console.log(`v3846-council-short-lines: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
