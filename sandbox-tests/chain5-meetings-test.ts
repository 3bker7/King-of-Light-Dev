/**
 * chain5-meetings-test — S5 acceptance (study §4/§5.2): the
 * meeting engine (NB-058 + NB-060 + NB-059) on OUR town.
 *
 * BANDS PRE-REGISTERED before the run (study §5.2 + §4 step
 * 3, NB-007 method — his own measured shares in parentheses):
 *   - 'nothing' in 70–80% of meetings (his: 74–77%)
 *   - requests < 25% (his failure pattern: 83%)
 *   - quarrels < 15% (his failure pattern: 43%)
 *   - every kind present in every seed
 *   - non-rivalry outcomes occur at the well (his failure
 *     pattern: nothing but quarrels there)
 * Plus the decoupling law: a quarrel meeting carries a
 * situation record and NO outcome — generation never
 * resolves. And determinism: same seed, same meetings.
 */
import { monthInTown, meet, meetingCarrierOf, type MeetingInputs } from '../src/game/meetings';
import { formTownClaimants } from '../src/game/movementView';
import { makeSyntheticTown } from './chain5-movement-town';
import { seeded01 } from '../src/game/localModel/adapters';
import { ageYears } from '../src/game/citizens';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

// closeness fixture: most men are strangers to each other
// (his closeness builds from contact; in his towns most
// pairs have none) — 15% of pairs carry a seeded closeness.
const closenessOf = (a: number, b: number) => {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return seeded01(lo * 100000 + hi, 0, 55) < 0.15
    ? seeded01(lo * 100000 + hi, 1, 55)
    : 0;
};
const emptyBook: MeetingInputs = {
  closenessOf,
  wrongBetween: () => null,
};

const KINDS = ['nothing', 'quarrel', 'request', 'kindness', 'slight'] as const;

for (const townSeed of [77, 78, 79]) {
  const citizens = makeSyntheticTown(200, 100, townSeed).filter((c) => ageYears(c, 0) >= 14);
  const claimants = formTownClaimants(citizens, 0);
  let n = 0;
  const counts: Record<string, number> = {};
  let wellNonRivalry = 0;
  let decoupled = true;
  for (let m = 0; m < 12; m++) {
    let s = townSeed * 100000 + m * 7919;
    const rnd = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    const meetings = monthInTown(claimants, emptyBook, m, rnd);
    n += meetings.length;
    for (const mt of meetings) {
      counts[mt.kind] = (counts[mt.kind] ?? 0) + 1;
      if (mt.place === 'well' && mt.kind !== 'quarrel') wellNonRivalry++;
      if (mt.kind === 'quarrel') {
        const sit = mt.situation;
        if (!sit || sit.kind !== 'quarrel' || !('stake' in sit) || ('winner' in (sit as unknown as Record<string, unknown>))) decoupled = false;
        if (sit && (sit.stake.public !== (mt.place === 'market' || mt.place === 'palace'))) decoupled = false;
      }
    }
  }
  const share = (k: string) => ((counts[k] ?? 0) / n) * 100;
  check(`seed ${townSeed}: nothing in 70-80%`, share('nothing') >= 70 && share('nothing') <= 80, `got ${share('nothing').toFixed(1)}% of ${n}`);
  check(`seed ${townSeed}: requests < 25%`, share('request') < 25, `got ${share('request').toFixed(1)}%`);
  check(`seed ${townSeed}: quarrels < 15%`, share('quarrel') < 15, `got ${share('quarrel').toFixed(1)}%`);
  check(`seed ${townSeed}: every kind present`, KINDS.every((k) => (counts[k] ?? 0) > 0), JSON.stringify(counts));
  check(`seed ${townSeed}: non-rivalry outcomes at the well`, wellNonRivalry > 0, `got ${wellNonRivalry}`);
  check(`seed ${townSeed}: quarrels decoupled + NB-060 public rule`, decoupled);
  console.log(`seed ${townSeed}: ` + KINDS.map((k) => `${k} ${share(k).toFixed(1)}%`).join(' · ') + ` (n=${n})`);
}

// The grudge path: a held wrong makes a quarrel SITUATION
// with cause 'grudge' and the wrong's own amount as the
// stake — and still no resolution.
{
  const citizens = makeSyntheticTown(200, 100, 77).filter((c) => ageYears(c, 0) >= 14);
  const claimants = formTownClaimants(citizens, 0);
  const [a, b] = claimants;
  const book: MeetingInputs = {
    closenessOf: () => 0,
    wrongBetween: (against, by) =>
      against === a.id && by === b.id ? { topic: 'well', amount: 350 } : null,
  };
  const mt = meet(meetingCarrierOf(a), meetingCarrierOf(b), 'market', book, () => 0.99);
  check('grudge: quarrel situation, cause grudge, stake = the wrong amount, public at market',
    mt.kind === 'quarrel' && mt.situation?.cause === 'grudge' &&
    mt.situation.stake.worth === 350 && mt.situation.stake.public === true &&
    mt.situation.stake.what === 'well');
}

// Determinism: same seed, same month of meetings.
{
  const citizens = makeSyntheticTown(200, 100, 78).filter((c) => ageYears(c, 0) >= 14);
  const claimants = formTownClaimants(citizens, 0);
  const run = () => {
    let s = 424242;
    const rnd = () => {
      s = (s * 1103515245 + 12345) % 2147483648;
      return s / 2147483648;
    };
    return JSON.stringify(monthInTown(claimants, emptyBook, 0, rnd));
  };
  check('determinism: same seed -> identical meetings', run() === run());
}

console.log(`chain5-meetings: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
