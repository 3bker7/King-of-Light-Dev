// V3.843 — bank overlay loan-clamp and istisna-blocked facts were
// joined into visual lines past احمد's under-12 law (2026-12-17).
import { readFileSync } from 'node:fs';
import {
  bankIstisnaBlockedLinesAr,
  bankLoanClampLinesAr,
} from '../src/game/bankView';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const allShort = (lines: string[]) =>
  lines.length > 0 && lines.every((l) => words(l) < 12);

const clamp = bankLoanClampLinesAr(1430, 100, 1430, 70);
check(allShort(clamp), 'clamp lines under 12', clamp.join(' | '));
check(clamp.some((l) => l.includes('1430')), 'clamp shows effective');
check(clamp.some((l) => l.includes('100')), 'clamp shows minimum');
check(clamp.some((l) => l.includes('70')), 'clamp shows trust');

const blocked = bankIstisnaBlockedLinesAr(400, 1000);
check(allShort(blocked), 'blocked lines under 12', blocked.join(' | '));
check(blocked.some((l) => l.includes('400')), 'blocked shows bank gold');
check(blocked.some((l) => l.includes('1000')), 'blocked shows reserve');
check(blocked.some((l) => l.includes('601')), 'blocked shows needed rise');
check(bankIstisnaBlockedLinesAr(5006, 1000).length === 0,
  'no blocked lines when reserve covered');

const overlay = readFileSync(
  new URL('../src/components/BankOverlay.tsx', import.meta.url), 'utf8');
check(!overlay.includes('وأكتر قرض دلوقتي'), 'joined clamp sentence gone');
check(!overlay.includes('محتاج ذهب البنك يزيد'), 'joined blocked sentence gone');
check(overlay.includes('bankLoanClampLinesAr'), 'overlay uses clamp lines');
check(overlay.includes('bankIstisnaBlockedLinesAr'), 'overlay uses blocked lines');

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
