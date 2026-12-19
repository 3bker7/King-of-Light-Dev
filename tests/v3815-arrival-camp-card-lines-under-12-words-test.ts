// V3.815 — arrival-camp card in the advisor obeys under-12-words
// law (احمد 2026-12-17): camp title joined up to CAMP_CAPACITY (6)
// resident names into one visible line, and the guidance paragraph
// under it ran 24+ words in one block.
import { readFileSync } from 'node:fs';
import { arrivalCampCardLinesAr, CAMP_CAPACITY } from '../src/game/arrivalCamp';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const names = [
  'سامي المغربي', 'نور الخباز', 'فارس الخطيب',
  'بدر الملاح', 'ليلى السيناوي', 'عمر النوبي',
].slice(0, CAMP_CAPACITY);
const oldTitle = `مخيم الوصول — ${names.join('، ')}`;
check('old joined camp title broke the law', words(oldTitle) >= 12,
  `${words(oldTitle)} words: ${oldTitle}`);
const oldGuidance =
  'ابنِ بيتًا من قائمة البناء، ومكتب الإسكان هيخصصه بالترتيب لأول طلب مناسب في الدور، وسترى ساكن المخيم يمشي إلى بيته الجديد لما ييجي دوره.';
check('old guidance paragraph broke the law', words(oldGuidance) >= 12,
  `${words(oldGuidance)} words`);

const lines = arrivalCampCardLinesAr(names.length, names);
check('every camp line under 12 words',
  lines.every((l) => words(l) < 12), lines.join(' | '));
check('each resident name is its own line',
  names.every((n) => lines.includes(n)), lines.join(' | '));
check('resident count preserved',
  lines.some((l) => l.includes(String(names.length)) && l.includes('بلا بيت')),
  lines.join(' | '));
check('build guidance preserved',
  lines.some((l) => l.includes('ابنِ بيتًا') && l.includes('قائمة البناء')),
  lines.join(' | '));
check('queue guidance preserved',
  lines.some((l) => l.includes('مكتب الإسكان') && l.includes('بالترتيب')),
  lines.join(' | '));
check('walk-home guidance preserved',
  lines.some((l) => l.includes('يمشي') && l.includes('بيته الجديد')),
  lines.join(' | '));

const single = arrivalCampCardLinesAr(1, ['سامي المغربي']);
check('single family wording preserved',
  single.some((l) => l.includes('أسرة واحدة بلا بيت')), single.join(' | '));
check('single lines under 12 words',
  single.every((l) => words(l) < 12), single.join(' | '));

const stale = arrivalCampCardLinesAr(2, []);
check('stale ids invent no names',
  !stale.some((l) => l.includes('السكان')), stale.join(' | '));
check('stale count still declared',
  stale.some((l) => l.includes('2') && l.includes('بلا بيت')),
  stale.join(' | '));

const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
check('advisor no longer joins resident names in title',
  !overlay.includes("residentNames.join('، ')"));
check('advisor no longer carries the long guidance paragraph',
  !overlay.includes('هيخصصه') || !overlay.includes('لما ييجي دوره'));
check('advisor renders camp lines separately',
  overlay.includes('arrivalCampCardLinesAr'));

check('version at least V3.815', Number(GAME_VERSION.split('.')[1]) >= 815, GAME_VERSION);

console.log(`\n==== V3.815 ARRIVAL CAMP CARD LINES UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
