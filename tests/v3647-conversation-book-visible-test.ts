// V3.647 — Instinct confirmed defect (V3.644): the conversation book
// was unreachable. Generation + texts exist and CitizenCard rendered
// the book ONLY when entries existed, under the title «كتاب الأحاديث»
// — with an empty log (0/29 live) no section/button existed anywhere,
// so the player could never find where conversations will appear.
// Fix: the citizen card always shows «دفتر المحادثات» with an honest
// empty state (<12 words), and real entries when generated.
import { GAME_VERSION } from '../src/game/updateGuard';
import { STRINGS } from '../src/game/strings';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.647', parseFloat(GAME_VERSION.slice(1)) >= 3.647, GAME_VERSION);

const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
// Section renders whenever the book view exists (citizen known),
// not only when entries exist.
ok('book section not gated on entries', !card.includes('bookView && bookView.length > 0'));
ok('book section gated on view only', card.includes('{bookView && ('));
// Title is the named home the player searches for.
ok('title is دفتر المحادثات', card.includes('STRINGS.conversations.title'));
ok('old كتاب الأحاديث title gone', !card.includes('كتاب الأحاديث'));
// Honest empty state shown when no entries yet.
ok('empty state rendered', card.includes('STRINGS.conversations.empty'));
ok('empty branch on zero entries', card.includes('bookView.length === 0'));
// Empty text obeys the <12-word menu law.
const words = STRINGS.conversations.empty.split(/\s+/).filter(Boolean).length;
ok('empty text under 12 words', words < 12, `${words} words: ${STRINGS.conversations.empty}`);
// Real entries still render with lines.
ok('entries still mapped', card.includes('bookView.map((record)'));
ok('lines still rendered', card.includes('record.lines.map'));

console.log(fails ? `${fails} FAIL` : 'v3647 ok');
process.exit(fails ? 1 : 0);
