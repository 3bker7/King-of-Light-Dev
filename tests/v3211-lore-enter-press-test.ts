import { lorePartDue, loreSeenKey, shouldShowLorePart } from '../src/game/loreChapter1';
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(c ? 'PASS' : 'FAIL', n); };

// Ahmed defect 2026-12-14: pressed «دخول المملكة», game UI appeared,
// no story. Restored session = authenticated but no explicit login
// this entry; the enter press itself must confirm entry and gate UI.
ok('restored session alone does not auto-start story',
  !shouldShowLorePart({ uid: 'u', entryConfirmed: false, playerLevel: 1, part: 'ch1p1', seen: false }));
ok('enter press while authenticated shows story first',
  shouldShowLorePart({ uid: 'u', entryConfirmed: true, playerLevel: 1, part: 'ch1p1', seen: false }));
ok('part1 missed past level1 is still due (not lost)',
  shouldShowLorePart({ uid: 'u', entryConfirmed: true, playerLevel: 3, part: 'ch1p1', seen: false })
  && lorePartDue(3, []) === 'ch1p1');
ok('parts never together: part2 waits for part1 seen',
  !shouldShowLorePart({ uid: 'u', entryConfirmed: true, playerLevel: 2, part: 'ch1p2', seen: false })
  && shouldShowLorePart({ uid: 'u', entryConfirmed: true, playerLevel: 2, part: 'ch1p2', seen: false, seenParts: ['ch1p1'] }));
ok('seen part never reshows',
  !shouldShowLorePart({ uid: 'u', entryConfirmed: true, playerLevel: 1, part: 'ch1p1', seen: true }));
ok('broken v1 seen flag invalidated (v2 key)',
  loreSeenKey('u', 'ch1p1') === 'noor:lore-v2-ch1p1-seen:u');

const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const enterFn = entry.slice(entry.indexOf('const enterKingdom'), entry.indexOf('const handleGoogle'));
ok('enterKingdom intercepts due lore before onEntered/UI',
  enterFn.indexOf('loreDueNow(user.uid, true)') > 0
  && enterFn.indexOf('loreDueNow(user.uid, true)') < enterFn.indexOf('onEntered?.()')
  && enterFn.includes('setLoreRequestedFor(user.uid)')
  && enterFn.includes('setEnterAfterLore(true)'));
ok('story render accepts enter-press confirmation',
  entry.includes('entryConfirmed: signedInThisEntry || loreRequestedFor === user.uid'));
ok('after story, entry continues without second press',
  entry.includes('if (enterAfterLore) { setEnterAfterLore(false); enterKingdom(); }')
  && entry.includes('loreDoneRef.current = user.uid'));
ok('guest path untouched (no user, no lore gate)',
  enterFn.includes('if (user && loreDueNow(user.uid, true))'));
console.log(`v3211 ${pass}/${pass + fail}`); if (fail) process.exit(1);
