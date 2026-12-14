// V3.219 — Ahmed 2026-12-14: the story is a film that plays on
// EVERY «دخول المملكة» press, every time; whoever wants to skip,
// skips (the whole film). Two small boxes «الفصل السابق» /
// «الفصل التالي» sit opposite «تخطي». No chapter before Chapter 1
// Part 1, and the next-chapter box is tied to the level limit —
// it can never take the player above their level.
// Run: bun tests/v3219-lore-chapter-boxes-test.ts
import { readFileSync } from 'node:fs';
import {
  loreChapterNav, NEXT_CHAPTER_TEXT, PREV_CHAPTER_TEXT, SKIP_STORY_TEXT,
} from '../src/game/loreChapter1';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

ok('box labels exact', PREV_CHAPTER_TEXT === 'الفصل السابق'
  && NEXT_CHAPTER_TEXT === 'الفصل التالي' && SKIP_STORY_TEXT === 'تخطي');
ok('no chapter before ch1 part1 (level3)', loreChapterNav(3, 'ch1p1').prev === null);
ok('level1: no prev, no next above level', loreChapterNav(1, 'ch1p1').prev === null
  && loreChapterNav(1, 'ch1p1').next === null);
ok('level2 part1 -> next is part2', loreChapterNav(2, 'ch1p1').next === 'ch1p2');
ok('level2 part2: next locked above level (no ch3)', loreChapterNav(2, 'ch1p2').next === null
  && loreChapterNav(2, 'ch1p2').prev === 'ch1p1');
ok('level3 part2 -> next monopoly, prev part1', loreChapterNav(3, 'ch1p2').next === 'ch3'
  && loreChapterNav(3, 'ch1p2').prev === 'ch1p1');
ok('level3 monopoly: no next beyond written story', loreChapterNav(3, 'ch3').next === null
  && loreChapterNav(3, 'ch3').prev === 'ch1p2');
ok('level above story invents no chapter', loreChapterNav(9, 'ch3').next === null);
ok('current above level is unreachable by buttons', loreChapterNav(1, 'ch3').prev === null
  && loreChapterNav(1, 'ch3').next === null);

const slides = readFileSync('src/components/LoreSlides.tsx', 'utf8');
const head = slides.slice(slides.indexOf('lore-head'), slides.indexOf('lore-image-wrap'));
ok('two chapter boxes opposite skip in head', head.includes('lore-chapter-boxes')
  && head.includes('PREV_CHAPTER_TEXT') && head.includes('NEXT_CHAPTER_TEXT')
  && head.indexOf('lore-chapter-boxes') < head.indexOf('lore-skip'));
ok('chapter boxes disabled at limits', head.includes('disabled={!hasPrevChapter}')
  && head.includes('disabled={!hasNextChapter}'));
ok('skip button uses whole-story skip', head.includes('onSkip ?? onDone'));

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const enterFn = entry.slice(entry.indexOf('const enterKingdom'), entry.indexOf('const finishStoryPart'));
ok('every enter press queues full story (no same-entry exception)',
  enterFn.includes('const due = lorePartsUpToLevel(playerLevelRef.current);')
  && !enterFn.includes('storyShownThisEntryRef.current\n        ? []'));
ok('skip skips whole film to start-play', entry.includes('const skipStory')
  && entry.includes('onSkip={skipStory}'));
ok('chapter jump tied to level nav helper', entry.includes('loreChapterNav(playerLevelRef.current, current)')
  && entry.includes('hasNextChapter={!!loreChapterNav(playerLevel, storyQueue[storyIdx]).next}'));

const css = readFileSync('src/index.css', 'utf8');
ok('small chapter box styling', css.includes('.lore-chapter-box{font-size:13px')
  && css.includes('.lore-chapter-box:disabled{opacity:.3}'));

console.log(`v3219 ${pass}/${pass + fail}`); if (fail) process.exit(1);
