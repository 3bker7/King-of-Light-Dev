/**
 * chain5-episodic-book-test — S10 acceptance (study §6): the
 * D3 knowledge substrate.
 *
 *  - NB-008: episodes record by/to/topic/amount/witnesses/
 *    salience; retention follows the power-law forgetting
 *    curve (a party holds longer than a witness, a witness
 *    longer than hearsay; higher salience holds longer);
 *    forgetting is deterministic (same seed -> same holds).
 *  - NB-036 regression (the study's named addition): an
 *    episode is never told by a man who does not hold it,
 *    and recall never returns an episode to raise with a
 *    listener who has no part in it when the speaker was
 *    only told about it himself.
 *  - NB-021: recall picks the strongest raisable exchange;
 *    a man who was not there stays silent (null).
 *  - NB-004: an absent value reads 0.5, never 0.
 *  - NB-017: inference attends to the loudest three signals
 *    only, vivid weighs double, and names what it ignored.
 *  - NB-015 self-check: every D3-relevant Citizen field in
 *    the registry has at least one real reader in src/ —
 *    a field with no reader fails the build.
 *  - §3.2: the book is a fact log — recording episodes never
 *    touches Citizen.priors (checked by construction: the
 *    module imports nothing from priors.ts).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  newEpisodeBook, recordDeed, recordEpisode, tellEpisode, holdsEpisode,
  retention, memoryOf, recallAbout, canRaise, readOrNeutral, infer,
} from '../src/game/localModel/episodicBook';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

const SEED = 7;
// 1 wronged 2 over 'land' at month 0, witness 3 present;
// 4 only hears of it later.
const book = newEpisodeBook();
const ep = recordDeed(book, 'wronged', 1, 2, 'land', 300, [3], 0, 0.85);
check('record: episode carries parties/topic/amount/witnesses',
  ep.by === 1 && ep.to === 2 && ep.topic === 'land' && ep.amount === 300 && ep.present.includes(3));

check('retention: party holds at month 0', retention(book, ep, 1, 0, SEED) > 0.9, `${retention(book, ep, 1, 0, SEED)}`);
check('retention: witness holds less than a party',
  retention(book, ep, 3, 0, SEED) < retention(book, ep, 1, 0, SEED));
check('retention: a stranger who never heard holds nothing',
  retention(book, ep, 4, 0, SEED) === 0);
check('tell: a holder can tell', tellEpisode(book, ep.id, 1, 4, 1, SEED) === true);
check('retention: hearsay holds less than a witness',
  retention(book, ep, 4, 1, SEED) > 0 && retention(book, ep, 4, 1, SEED) < retention(book, ep, 3, 1, SEED));
check('NB-036: a man who does not hold it cannot tell it',
  tellEpisode(book, ep.id, 99, 5, 1, SEED) === false);

// forgetting: far future — low salience dies, high salience lingers
const faint = recordEpisode(book, { month: 0, kind: 'said', by: 1, to: 2, topic: 'weather', stance: 0, amount: 0, present: [], salience: 0.05 });
const heavy = recordEpisode(book, { month: 0, kind: 'broken', by: 2, to: 1, topic: 'land', stance: 0, amount: 500, present: [], salience: 1 });
check('forgetting: a faint episode is gone long before a heavy one',
  !holdsEpisode(book, faint, 1, 120, SEED) || retention(book, heavy, 1, 120, SEED) > retention(book, faint, 1, 120, SEED));
check('forgetting is deterministic',
  memoryOf(book, 1, 30, SEED).map((e) => e.id).join(',') === memoryOf(book, 1, 30, SEED).map((e) => e.id).join(','));

// NB-021 recall
{
  const r = recallAbout(book, 1, 2, 'land', 2, SEED);
  check('recall: the wronged man can raise the land wrong with its author',
    r !== null && r.party === true && r.ep.topic === 'land', JSON.stringify(r?.ep.id));
  check('recall: a man who was not there stays silent on the subject',
    recallAbout(book, 99, 2, 'land', 2, SEED) === null && !canRaise(book, 99, 2, 'land', 2, SEED));
  check('recall: nothing held about an unknown topic',
    recallAbout(book, 1, 2, 'moon', 2, SEED) === null);
}

// NB-004
check('NB-004: absent reads 0.5 neutral, present reads itself',
  readOrNeutral(undefined) === 0.5 && readOrNeutral(null) === 0.5 && readOrNeutral(0) === 0 && readOrNeutral(0.8) === 0.8);

// NB-017
{
  const out = infer(0.5, 0.5, [
    { name: 'quiet', implies: 0.1, reliability: 0.9, salience: 0.1 },
    { name: 'loud1', implies: 0.9, reliability: 0.5, salience: 0.9 },
    { name: 'loud2', implies: 0.8, reliability: 0.5, salience: 0.8 },
    { name: 'loud3', implies: 0.7, reliability: 0.5, salience: 0.7 },
    { name: 'vivid-faint', implies: 0.2, reliability: 0.5, salience: 0.45, vivid: true },
  ]);
  check('NB-017: only the loudest three are used (vivid counts double)',
    out.used.length === 3 && out.used.includes('vivid-faint') && out.ignored.includes('quiet'),
    JSON.stringify(out));
  check('NB-017: estimate stays in 0..1', out.estimate >= 0 && out.estimate <= 1);
}

// NB-015: field -> reader registry self-check
{
  const root = new URL('..', import.meta.url).pathname;
  const registry: Record<string, string[]> = {
    wealth: ['src/game/goldLedger.ts'],
    wageSilver: ['src/game/goldLedger.ts'],
    traits: ['src/game/localModel/adapters.ts'],
    priors: ['src/game/priors.ts'],
    affinities: ['src/game/modelWiring.ts'],
    memories: ['src/game/modelWiring.ts'],
    spouseId: ['src/game/citizens.ts'],
    parentIds: ['src/game/citizens.ts'],
    homeCubeId: ['src/game/movementDecisions.ts'],
    jobThemeId: ['src/game/movementView.ts'],
    illness: ['src/game/modelWiring.ts'],
    movementRecord: ['src/game/citizens.ts'],
    opinionOfKing: ['src/game/modelWiring.ts'],
    wealthClass: ['src/game/movementView.ts'],
    conversationLog: ['src/game/modelWiring.ts'],
  };
  const dead: string[] = [];
  for (const [field, files] of Object.entries(registry)) {
    const found = files.some((f) => {
      const text = readFileSync(join(root, f), 'utf8');
      return text.includes(`.${field}`) || text.includes(`${field}:`) || text.includes(`${field}?`);
    });
    if (!found) dead.push(field);
  }
  check('NB-015: every registered Citizen field has a real reader', dead.length === 0, `dead: ${dead.join(',')}`);
}

// §3.2 by construction: the substrate imports no learning writer
{
  const src = readFileSync(new URL('../src/game/localModel/episodicBook.ts', import.meta.url), 'utf8');
  check('§3.2: episodicBook never imports priors (fact log, not a learning memory)',
    !/^\s*import[^;]*priors/m.test(src) && !/^\s*import[^;]*applyPriorEvidence/m.test(src));
}

console.log(`chain5-episodic-book: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
