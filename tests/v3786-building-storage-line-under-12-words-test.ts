// V3.786 — building storage capacity line obeys under-12-words law.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const source = readFileSync(new URL('../src/components/BuildingInfoCard.tsx', import.meta.url), 'utf8');
check('storage capacity block found', source.includes('info.storageCapacityKg'));
check('old 15-word single line gone',
  !source.includes('لكل سلعة وزن وحجم، والمخزن يخدم محلات مالكه فقط'));
check('capacity line present',
  source.includes('سعة التخزين: {info.storageCapacityKg} كجم / {info.storageCapacityLitres} لتر — لكل سلعة وزن وحجم'));
check('owner-shops line present', source.includes('يخدم محلات مالكه فقط'));
// سعة التخزين: 40 كجم / 80 لتر — لكل سلعة وزن وحجم = 10 words
check('rendered capacity line under 12 words',
  words('سعة التخزين: 40 كجم / 80 لتر — لكل سلعة وزن وحجم') < 12);
check('rendered owner line under 12 words', words('يخدم محلات مالكه فقط') < 12);
check('version is V3.786', GAME_VERSION === 'V3.786', GAME_VERSION);
console.log(`\n==== V3.786 BUILDING STORAGE LINE UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
