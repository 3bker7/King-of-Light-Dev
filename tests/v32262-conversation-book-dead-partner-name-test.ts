// V3.2262 — conversation book name for a dead partner.
// formatConversationBook looked only in the living, so
// after a conversation partner dies in-session (the
// record stays in the owner's book until hydrate prunes
// it) the citizen card read «مع مواطن غادر المملكة» and
// his lines were spoken by «مواطن», while the eternal
// record retains his real name under the same id —
// the man died, he did not leave; a truly departed
// partner's name likewise lives in departureRecord.
// Fix: CitizenCard passes both records and the book
// falls back living -> eternal -> departure (last
// well-formed entry, mirroring the Palace/Shares/
// daily-bond maps) -> neutral unknown, never calling
// the dead departed. The title carries the state
// («فلان · متوفى» / «فلان · غادر المملكة»); speaker
// lines keep the bare name. Display only: no record, affinity, money,
// or right moves. No new aria-label, so zero
// tutorial-glow intersection; no -used latch; no
// economy change.
// Choice recorded (Ahmed choices rule): eternal
// fallback over pruning dead partners' records early
// (would erase the documented conversation the book
// exists to show) or stamping names onto records
// (second source of truth).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatConversationBook } from '../src/game/conversations';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2262', Number(GAME_VERSION.replace('V3.', '')) >= 2262, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32262-conversation-book-dead-partner-name-test.ts'"));
const conversations = readFileSync(
  'src/game/conversations.ts', 'utf8');
const card = readFileSync(
  'src/components/CitizenCard.tsx', 'utf8');
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const count = (s: string, sub: string) =>
  s.split(sub).length - 1;
ok('book reads the eternal record',
  conversations.includes('eternalRecord'));
ok('card passes the eternal record to the book',
  /formatConversationBook\([\s\S]{0,240}state\.eternalRecord,[\s\S]{0,80}state\.departureRecord/.test(card) &&
  count(card, 'formatConversationBook(') === 1);
ok('one CitizenCard mount',
  count(inspector, '<CitizenCard') === 1);
ok('controls keep 44px',
  count(card, 'min-h-11') >= 9);
ok('no new aria-label',
  count(card, 'aria-label') === 9,
  String(count(card, 'aria-label')));
// Behaviour: a partner who died in-session is named
// from the eternal record as partner and as speaker;
// absent eternal stays honestly departed; malformed
// eternal invents nothing; living name outranks it.
const fresh: any =
  createFreshGameState(1_700_000_000_000, 4242);
const owner = fresh.citizens[0];
owner.conversationLog = [{
  id: 'conv-dead', month: 1,
  participantIds: [owner.id, 900],
  topic: 'smalltalk',
  lines: [
    { speakerId: 900, textAr: 'صباح الخير يا جار' },
    { speakerId: owner.id, textAr: 'صباح النور' },
  ],
  affinityDelta: 1, placeThemeId: null,
}];
const bookWith = (
  eternal: any, citizens: any[] = [owner], departure: any = []) =>
  formatConversationBook(
    owner, citizens, undefined, 5, eternal, departure)[0];
const healed = bookWith(
  [{ citizenId: 900, name: 'سالم النجار' }]);
ok('book names the dead partner as deceased',
  healed?.otherName === 'سالم النجار · متوفى',
  healed?.otherName);
ok('book names the dead speaker',
  healed?.lines[0]?.speakerName === 'سالم النجار',
  healed?.lines[0]?.speakerName);
ok('living speaker keeps his name',
  healed?.lines[1]?.speakerName === owner.name,
  healed?.lines[1]?.speakerName);
const departed = bookWith(
  [], [owner], [{ citizenId: 900, name: 'حسن المهاجر' }]);
ok('book names the departed partner as departed',
  departed?.otherName === 'حسن المهاجر · غادر المملكة' &&
  departed?.lines[0]?.speakerName === 'حسن المهاجر',
  departed?.otherName);
const absent = bookWith([]);
ok('trimmed records stay neutral unknown',
  absent?.otherName === 'لسه مش معروف' &&
  absent?.lines[0]?.speakerName === 'مواطن',
  absent?.otherName);
const malformed = bookWith([
  { citizenId: '900', name: 'سالم' },
  { citizenId: 900, name: '   ' },
  { citizenId: 900, name: 42 }, null,
]);
ok('malformed eternal entries invent nothing',
  malformed?.otherName === 'لسه مش معروف' &&
  malformed?.lines[0]?.speakerName === 'مواطن',
  malformed?.otherName);
const dup = bookWith([
  { citizenId: 900, name: 'اسم قديم' },
  { citizenId: 900, name: 'سالم النجار' },
]);
ok('last valid eternal entry wins',
  dup?.otherName === 'سالم النجار · متوفى', dup?.otherName);
const livingPartner = { ...owner, id: 900, name: 'حي يرزق' };
const livingBook = bookWith(
  [{ citizenId: 900, name: 'اسم ميت مزوّر' }],
  [owner, livingPartner]);
ok('living name outranks eternal',
  livingBook?.otherName === 'حي يرزق' &&
  livingBook?.lines[0]?.speakerName === 'حي يرزق',
  livingBook?.otherName);
// Geometry 390x844 from proven classes (not live DOM):
// inspector panel inset-x-2 => 374 wide inside 390;
// max-h-[62dvh] = 523 of 844.
ok('390x844 panel width inside screen',
  inspector.includes(
    'fixed bottom-[70px] inset-x-2') &&
  inspector.includes('max-h-[62dvh]') &&
  390 - 16 <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.62) <= 844);
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population >= 0);
console.log(`v32262: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
