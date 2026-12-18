// V3.873 — inspector land-buy shortfall note glued treasury,
// palace valve, shortfall amount and purpose into one visual
// line: «خزنتك وصمام قصر الشعب مع بعض ناقصهم {n} ذهب عشان
// تشتري الأرض دي» = 13 words, past احمد's under-12 law
// (2026-12-17). Each fact now sits on its own block line.
// No land funding logic or numbers changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const glued = 'خزنتك وصمام قصر الشعب مع بعض ناقصهم 50 ذهب عشان تشتري الأرض دي';
check(words(glued) === 13, 'glued shortfall line was 13 words', String(words(glued)));
check(words('خزنتك وصمام قصر الشعب مع بعض') < 12,
  'treasury/valve line under 12 words');
check(words('ناقصهم 50 ذهب عشان تشتري الأرض دي') < 12,
  'shortfall/purpose line under 12 words');

const panel = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url),
  'utf8');
const at = panel.indexOf('خزنتك وصمام قصر الشعب');
check(at >= 0, 'land shortfall note present');
const note = at >= 0 ? panel.slice(at - 300, at + 400) : '';
check(!note.includes('مع بعض ناقصهم {landFunding.shortfall}'),
  'treasury/valve and shortfall no longer glued');
check(note.includes('className="block">خزنتك وصمام قصر الشعب مع بعض</span>'),
  'treasury/valve on own block line');
check(note.includes(
  'className="block">ناقصهم {landFunding.shortfall} ذهب عشان تشتري الأرض دي</span>'),
  'shortfall/purpose on own block line');
check(note.includes('!landFunding.fundingOk'),
  'shortfall note condition unchanged');

check(GAME_VERSION === 'V3.873', 'version is V3.873', GAME_VERSION);

console.log(`\n==== V3.873 LAND SHORTFALL SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
