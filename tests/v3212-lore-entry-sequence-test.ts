import {
  ENTERING_KINGDOM_TEXT, ENTER_LEVEL_CHECK_MS, LORE_CH1P2, LORE_CH3,
  LORE_PART_SLIDES, START_PLAY_TEXT, lorePartsDueUpToLevel, wordCountAr,
} from '../src/game/loreChapter1';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

// Ahmed 2026-12-14: press enter -> internal check of player level ->
// full story up to that level limit -> «بدء اللعب» button.
ok('level1 sees part1 only', JSON.stringify(lorePartsDueUpToLevel(1, [])) === '["ch1p1"]');
ok('level2 sees part1+part2 in order', JSON.stringify(lorePartsDueUpToLevel(2, [])) === '["ch1p1","ch1p2"]');
ok('level3+ sees full story to limit', JSON.stringify(lorePartsDueUpToLevel(9, [])) === '["ch1p1","ch1p2","ch3"]');
ok('seen parts skipped, rest still due', JSON.stringify(lorePartsDueUpToLevel(3, ['ch1p1'])) === '["ch1p2","ch3"]');
ok('all seen = no story', lorePartsDueUpToLevel(3, ['ch1p1', 'ch1p2', 'ch3']).length === 0);
ok('never beyond level limit', !lorePartsDueUpToLevel(2, []).includes('ch3'));
ok('each part 10 slides, 10-20 words each',
  Object.values(LORE_PART_SLIDES).every((slides) => slides.length === 10
    && slides.every((s) => wordCountAr(s.text) >= 10 && wordCountAr(s.text) <= 20)));
ok('part2 canon titles', LORE_CH1P2[0].title === 'ثمانية عشر عامًا' && LORE_CH1P2[9].title === 'إرث على المحك');
ok('monopoly canon present', LORE_CH3.some((s) => s.title === 'الاحتكار'));
ok('exact entering text', ENTERING_KINGDOM_TEXT === 'جاري دخول المملكة مرحبا بك ...');
ok('exact start-play text', START_PLAY_TEXT === 'بدء اللعب');
ok('level-check cover is brief', ENTER_LEVEL_CHECK_MS > 0 && ENTER_LEVEL_CHECK_MS <= 1500);

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const enterFn = entry.slice(entry.indexOf('const enterKingdom'), entry.indexOf('const finishStoryPart'));
ok('same press: entering state set before level check timer',
  enterFn.indexOf('setEntering(true)') > 0
  && enterFn.indexOf('setEntering(true)') < enterFn.indexOf('ENTER_LEVEL_CHECK_MS'));
ok('level checked inside, queue = full story to limit',
  enterFn.includes('lorePartsDueUpToLevel(playerLevelRef.current, seenLoreParts(uid))')
  && enterFn.includes('setStoryQueue(due)'));
ok('entering button opposite colours + loading logo + text',
  entry.includes('entry-entering-btn')
  && entry.includes('bg-[#0A2A25]') && entry.includes('text-[#F5C04E]')
  && entry.includes('animate-spin') && entry.includes('{ENTERING_KINGDOM_TEXT}'));
ok('gold enter buttons flip opposite on press (active:)',
  entry.includes('active:bg-[#0A2A25]') && entry.includes('active:text-[#F5C04E]'));
ok('parts play sequentially, seen marked per part',
  entry.includes('setStoryIdx(storyIdx + 1)')
  && entry.includes('loreSeenKey(user.uid, part)'));
ok('after story finishes, start-play button, then game UI',
  entry.includes('setAwaitStartPlay(true)')
  && entry.includes('{START_PLAY_TEXT}')
  && entry.includes('setAwaitStartPlay(false); doEnter();'));
ok('game UI only via doEnter/onEntered after sequence',
  entry.indexOf('onEntered?.()') === entry.lastIndexOf('onEntered?.()'));
console.log(`v3212 ${pass}/${pass + fail}`); if (fail) process.exit(1);
