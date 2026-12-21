// V3.826 — the liquidation market-story cause joined every unsold
// good into one visual line with the RAW English resource key
// («بضاعة لم تُبع وبقيت للإنقاذ: 5 wheat، 3 flour، …») on the
// player's face in «أخبار السوق», passing احمد's 2026-12-17 law
// (details in full must not reach 12 words) with several goods.
// Goods now read Arabic (unknown declared, never raw), each good is
// its own short line, old saved causes rebuild on hydrate, and the
// bourse panel preserves the line breaks.
import { readFileSync } from 'node:fs';
import { liquidationUnsoldCauseAr } from '../src/game/insolvency';
import { sanitizeMarketStoryOnHydrate } from '../src/game/marketStory';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

// 1) Many unsold goods: Arabic names, each good its own line.
const cause = liquidationUnsoldCauseAr([
  { resource: 'wheat', amount: 5 },
  { resource: 'flour', amount: 3 },
  { resource: 'meal', amount: 2 },
  { resource: 'drink', amount: 4 },
  { resource: 'goldOre' as never, amount: 7 },
  { resource: 'clothes', amount: 6 },
]) ?? '';
const lines = cause.split('\n');
check('unsold goods named in Arabic, no raw keys',
  cause.includes('القمح') && cause.includes('الدقيق')
  && cause.includes('وجبة') && cause.includes('مشروب')
  && !/wheat|flour|meal|drink|clothes/.test(cause),
  cause);
check('each unsold good is its own line',
  lines.some((l) => l.trim() === '5 وحدات القمح')
  && lines.some((l) => l.trim() === '6 وحدات الملابس'),
  lines.join(' | '));
check('unsold cause lines each under 12 words', allShort(cause), cause);

// 2) Unknown good declared, never the raw key; empty stays silent.
const unknown = liquidationUnsoldCauseAr([
  { resource: 'mystery_good' as never, amount: 9 },
]) ?? '';
check('unknown good declared, raw key hidden',
  unknown.includes('سلعة غير معروفة') && !unknown.includes('mystery_good'),
  unknown);
check('no unsold goods means no cause',
  liquidationUnsoldCauseAr([]) === null);

// 3) Old saved cause (joined, raw keys) rebuilds on hydrate.
const hydrated = sanitizeMarketStoryOnHydrate([{
  day: 10, month: 1, kind: 'liquidated', cubeId: 3, ownerId: 2,
  textAr: 'صُفّي عمل فلان',
  causes: [
    'حصيلة بيع المخزون بسعر السوق: 40 ذهب',
    'بضاعة لم تُبع وبقيت للإنقاذ: 5 wheat، 3 flour، 2 meal، 6 clothes',
  ],
}]);
const rebuilt = hydrated[0]?.causes[1] ?? '';
check('old saved unsold cause rebuilds Arabic short lines',
  rebuilt.includes('5 وحدات القمح') && rebuilt.includes('6 وحدات الملابس')
  && !/wheat|flour|meal|clothes/.test(rebuilt) && allShort(rebuilt),
  rebuilt);
check('other saved causes untouched',
  hydrated[0]?.causes[0] === 'حصيلة بيع المخزون بسعر السوق: 40 ذهب',
  hydrated[0]?.causes.join(' | ') ?? '');

// 4) Bourse market-story causes preserve line breaks visually.
const panel = readFileSync(
  new URL('../src/components/BoursePanel.tsx', import.meta.url), 'utf8');
const causeBlock = panel.slice(
  panel.indexOf('entry.causes.map'),
  panel.indexOf('entry.causes.map') + 400);
check('bourse story causes preserve line breaks',
  causeBlock.includes('whitespace-pre-line'), causeBlock.slice(0, 300));

console.log(`v3826-liquidation-unsold-arabic-lines: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
