// V3.834 — Inspector clothing-shop panel rendered
// CLOTHING_PURCHASE_RULES_AR (14 short lines joined with '\n')
// as one raw div without whitespace-pre-line, so the browser
// swallowed the breaks and the player read one long visual line.
// Against احمد's 2026-12-17 law: details in full under 12 words.
// CitizenCard already splits the same constant line by line.
import { readFileSync } from 'node:fs';
import { CLOTHING_PURCHASE_RULES_AR } from '../src/game/wardrobe';

let pass = 0; let fail = 0;
const check = (n: string, c: boolean, d = '') => {
  if (c) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n, d); }
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

const lines = CLOTHING_PURCHASE_RULES_AR.split('\n');
check('rules have many lines', lines.length >= 10, String(lines.length));
check('every rule line is short', lines.every((l) => words(l) < 12),
  lines.join(' | '));
check('joined rules would break the law',
  words(CLOTHING_PURCHASE_RULES_AR.replace(/\n/g, ' ')) >= 12);

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('inspector preserves rule breaks',
  /whitespace-pre-line[^>]*>\{CLOTHING_PURCHASE_RULES_AR\}/.test(inspector)
  || /CLOTHING_PURCHASE_RULES_AR\.split\('\\n'\)\.map/.test(inspector));
check('inspector does not render rules raw',
  !/<div className="text-\[#4F3F2B\]">\{CLOTHING_PURCHASE_RULES_AR\}<\/div>/.test(inspector));

console.log(`\nv3834: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
