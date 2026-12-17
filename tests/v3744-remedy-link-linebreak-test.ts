// V3.744: remedy phrases wrapped across a line break still link.
// Blocker sentences wrap with \n inside the remedy phrase
// («ابنِ\nطاحونة»), so verbatim label matching dropped the link and
// the player saw a warning naming a remedy he could not tap.
import { readFileSync } from 'node:fs';
import { remediesForBlocker } from '../src/game/chains';
import { splitTextByRemedies } from '../src/game/remedies';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const check = (name: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) fails += 1;
};

check('version V3.744', GAME_VERSION === 'V3.744');

// Bakery starved of flour: sentence wraps inside «ابنِ طاحونة».
const bakery = remediesForBlocker('bakery_no_input');
check(
  'bakery_no_input offers mill remedy',
  bakery.some((r) => r.action.type === 'arm_theme' && r.action.themeId === 'mill')
);

// Smith starved of iron: both remedies, second wraps across lines.
const smith = remediesForBlocker('smith_no_iron');
check(
  'smith_no_iron offers mine + bourse',
  smith.length === 2 &&
    smith.some((r) => r.action.type === 'arm_theme') &&
    smith.some((r) => r.action.type === 'open_bourse')
);

// No-workers: population remedy wraps («زِد\nعدد السكان»).
const millWorkers = remediesForBlocker('mill_no_workers');
check(
  'mill_no_workers offers population + free worker',
  millWorkers.some((r) => r.action.type === 'open_kingdom') &&
    millWorkers.some((r) => r.action.type === 'open_office')
);

// Renderer: the wrapped phrase becomes one link segment, text kept.
const text = 'المخبز واقف: لا يوجد دقيق في مخزنه — ابنِ\nطاحونة وانتظر وصول الدقيق.';
const segs = splitTextByRemedies(text, bakery);
check(
  'split links wrapped phrase, text preserved',
  segs.some((s) => s.remedy) &&
    segs.map((s) => s.text).join('') === text
);

// Control: a remedy the sentence does not name stays unlinked.
const none = splitTextByRemedies('لا حل هنا.', bakery);
check('unnamed remedy stays plain', none.every((s) => !s.remedy));

// Control: plain same-line phrase still links.
const plain = splitTextByRemedies('ابنِ طاحونة الآن.', bakery);
check('same-line phrase still links', plain.some((s) => s.remedy));

// Source: both inclusion filters read the shared matcher.
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
const remedies = readFileSync(new URL('../src/game/remedies.ts', import.meta.url), 'utf8');
check('chains filter uses remedyLabelInText', /remedyLabelInText\(sentence, r\.labelAr\)/.test(chains));
check('briefing filter uses remedyLabelInText', /remedyLabelInText\(text, r\.labelAr\)/.test(remedies));

console.log(fails ? `v3744 ${fails} FAIL` : 'v3744 OK');
if (fails) process.exit(1);
