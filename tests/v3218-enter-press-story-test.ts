// V3.218 — Ahmed defect: pressed «دخول المملكة», story did not
// appear. Cause: seen-flags suppressed every already-watched part,
// so the press went straight to the game UI; and the slides only
// rendered for a signed-in user, so a guest never saw them at all.
// Rule now: every enter press shows the FULL story up to the level
// limit (seen or not, guest or signed in), then «بدء اللعب»; only a
// story already played in this same entry is not replayed at once.
// Run: bun tests/v3218-enter-press-story-test.ts
import { readFileSync } from 'node:fs';
import { lorePartsUpToLevel } from '../src/game/loreChapter1';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

ok('level1 full story = part1', JSON.stringify(lorePartsUpToLevel(1)) === '["ch1p1"]');
ok('level2 full story = part1+part2', JSON.stringify(lorePartsUpToLevel(2)) === '["ch1p1","ch1p2"]');
ok('level3 full story = all parts', JSON.stringify(lorePartsUpToLevel(3)) === '["ch1p1","ch1p2","ch3"]');
ok('level above written story adds nothing invented', lorePartsUpToLevel(9).length === 3);
ok('level0 shows nothing beyond limit', lorePartsUpToLevel(0).length === 0);

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const enterFn = entry.slice(entry.indexOf('const enterKingdom'), entry.indexOf('const finishStoryPart'));
ok('enter press queues full story up to level (not seen-filtered)',
  enterFn.includes('lorePartsUpToLevel(playerLevelRef.current)')
  && !enterFn.includes('seenLoreParts(uid)) : []'));
ok('enter press story not gated on uid (guest sees it too)',
  !enterFn.includes('if (uid && due.length > 0)'));
ok('slides render without requiring a signed-in user',
  entry.includes(') : storyQueue && storyQueue[storyIdx] ? (')
  && !entry.includes(') : user && storyQueue'));
ok('finishing a part is not blocked for a guest',
  entry.includes('if (!storyQueue) return;')
  && !entry.includes('if (!user || !storyQueue) return;'));
ok('no back-to-back replay in same entry only',
  entry.includes('storyShownThisEntryRef'));
ok('start-play still follows the story',
  entry.includes('setAwaitStartPlay(true)') && entry.includes('START_PLAY_TEXT'));

console.log(`v3218 ${pass}/${pass + fail}`); if (fail) process.exit(1);
