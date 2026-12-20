// V3.831 — Inspector chain panel joined every stored good (23 labels)
// plus every inbound good into one inline visual line, and joined the
// crew tool kit with ' · ' on one line. Against احمد's 2026-12-17 law
// (details in full must not reach 12 words). Each good/tool is its own
// short line now; an empty store still declares «المخزن فارغ».
import { readFileSync } from 'node:fs';
import { chainStoreLinesAr, toolSlotLinesAr } from '../src/game/chains';
import type { ChainResourceKey } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (lines: string[]) => lines.every((l) => words(l) < 12);

const labels: Array<{ key: ChainResourceKey; label: string }> = [
  { key: 'wheat', label: 'قمح' },
  { key: 'flour', label: 'دقيق' },
  { key: 'bread', label: 'خبز' },
  { key: 'hide', label: 'جلد خام' },
  { key: 'leather', label: 'جلد مدبوغ' },
  { key: 'meal', label: 'وجبات جاهزة' },
  { key: 'drink', label: 'مشروبات جاهزة' },
];

// 1) Many stored goods + inbound: one short line each, none joined.
const lines = chainStoreLinesAr(
  labels,
  { wheat: 40, flour: 12, bread: 7, hide: 3, leather: 2, meal: 9, drink: 5 },
  { wheat: 10, flour: 4 },
);
check('each stored good own line', lines.length === 11, lines.join(' | '));
check('store lines under 12 words', allShort(lines), lines.join(' | '));
check('store lines name goods and counts',
  lines.includes('قمح: 40 وحدة') && lines.includes('وجبات جاهزة: 9 وحدات'),
  lines.join(' | '));
check('inbound goods own lines',
  lines.includes('قمح في الطريق: 10 وحدات') && lines.includes('دقيق في الطريق: 4 وحدات'),
  lines.join(' | '));

// 2) Empty store declares itself; inbound still listed.
const empty = chainStoreLinesAr(labels, {}, { bread: 6 });
check('empty store declared', empty[0] === 'المخزن فارغ', empty.join(' | '));
check('empty store keeps inbound line',
  empty.includes('خبز في الطريق: 6 وحدات') && allShort(empty), empty.join(' | '));

// 3) Zero counts are not listed.
const sparse = chainStoreLinesAr(labels, { wheat: 0, bread: 2 }, {});
check('zero goods omitted', sparse.length === 1 && sparse[0] === 'خبز: 2 وحدتان',
  sparse.join(' | '));

// 4) Tool kit: title then each tool its own short line.
const tools = toolSlotLinesAr([
  'ميزان كفّتين وأوزان',
  'قلم ومحبرة ودفتر حسابات',
  'أكياس ولفائف تغليف',
]);
check('tool lines title + each own line',
  tools.length === 4 && tools[0] === 'العدّة:' && allShort(tools),
  tools.join(' | '));

// 5) Inspector renders block lines, no inline join left in chain panel.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('inspector uses chain store lines',
  inspector.includes('chainStoreLinesAr('), '');
check('inspector uses tool slot lines',
  inspector.includes('toolSlotLinesAr('), '');
check('inspector chain panel has no tool join',
  !inspector.includes(".join(' · ')"), '');

console.log(`\nv3831: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
