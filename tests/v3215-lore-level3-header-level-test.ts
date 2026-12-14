import {
  LORE_CH3, LORE_PART_ORDER, LORE_PART_SLIDES, loreMotivationText,
  lorePartsDueUpToLevel, nextLockedLorePart, wordCountAr,
} from '../src/game/loreChapter1';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

// Ahmed 2026-12-14: complete level-3 story, more slides, realistic
// plot, Level fixed in the header.
ok('30 slides: 3 parts x 10', LORE_PART_ORDER.every((p) => LORE_PART_SLIDES[p].length === 10)
  && LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p]).length === 30);
ok('every slide 10-20 words, unique ids',
  LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p])
    .every((s) => wordCountAr(s.text) >= 10 && wordCountAr(s.text) <= 20)
  && new Set(LORE_PART_ORDER.flatMap((p) => LORE_PART_SLIDES[p].map((s) => s.id))).size === 30);
ok('level3 due = all three parts in order',
  JSON.stringify(lorePartsDueUpToLevel(3, [])) === '["ch1p1","ch1p2","ch3"]');
ok('level3 after parts 1-2 seen = monopoly chapter due',
  JSON.stringify(lorePartsDueUpToLevel(3, ['ch1p1', 'ch1p2'])) === '["ch3"]');
ok('level2 never sees monopoly chapter',
  !lorePartsDueUpToLevel(2, []).includes('ch3')
  && loreMotivationText(2) === 'ارفع مستواك للمستوى 3 علشان تعرف كامل القصة');
ok('level3+ no locked part, no invented level 4',
  nextLockedLorePart(3) === null && loreMotivationText(3) === null);
ok('monopoly chapter ends with the player turn',
  LORE_CH3[LORE_CH3.length - 1].id === 'your-turn');
ok('monopoly slides have their own scenes',
  ['rumours', 'panic', 'hoard', 'monopoly', 'weak-king', 'suffer', 'your-turn']
    .every((scene) => LORE_CH3.some((s) => s.scene === scene)));
const slides = readFileSync('src/components/LoreSlides.tsx', 'utf8');
ok('scene renderer knows every monopoly scene',
  ['rumours', 'panic', 'hoard', 'monopoly', 'weak-king', 'suffer', 'your-turn']
    .every((scene) => slides.includes(`kind === '${scene}'`)));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('Level fixed in header vitals (not folded/hidden)',
  top.includes('Level <span') && top.includes('playerLevel')
  && top.slice(top.indexOf('Level — fixed'), top.indexOf('Level <span')).includes('border-[#C9962E]'));
ok('header Level reads the XP level + progress',
  top.includes('state.personalGoal?.level') && top.includes('xpForLevel(playerLevel)')
  && top.includes('xpPct'));
const guard = readFileSync('src/game/updateGuard.ts', 'utf8');
ok('version gate V3.215', guard.includes("GAME_VERSION = 'V3.215'"));
console.log(`v3215 ${pass}/${pass + fail}`); if (fail) process.exit(1);
