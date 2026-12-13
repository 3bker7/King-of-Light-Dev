// V3.187: finish line is a gate list, not a version count.
// Preventive: the finish-line doc must keep naming the same
// thresholds the certification harness actually gates, so
// "done" can never drift from the measurement.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const doc = readFileSync(new URL('../PLANS/finish-line-2026-12-13.md', import.meta.url), 'utf8');
const cert = readFileSync(new URL('./economy-certification-test.ts', import.meta.url), 'utf8');
check('doc names full gate 6x4x36', doc.includes('6 بذور × 4 أنماط حكم × 36 شهر'));
check('cert defaults are 36 months / 6 seeds / 4 patterns',
  cert.includes("CERT_MONTHS ?? 36") && cert.includes("'11,42,101,4242,7777,20261209'") &&
  cert.includes("'no-tax'") && cert.includes('welfare') && cert.includes('inclusive') && cert.includes('extractive'));
check('similarity gate <15% every family in both', doc.includes('التشابه < 15% في كل عائلة') && cert.includes('similarity <15% every family'));
check('poverty cap 35% in both', doc.includes('≤ 35%') && cert.includes('poorCap'));
check('rich cap 30% in both', doc.includes('≤ 30%') && cert.includes('rich+investor <= 30%'));
check('phone proof + owner word before public', doc.includes('Redmi 13') && doc.includes('كلمته الصريحة قبل أي'));
check('current state honest: 40/43, families still fail', doc.includes('40/43') && doc.includes('لسه فوق 15%'));
console.log(`v3187-finish-line: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
