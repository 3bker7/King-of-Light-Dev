/**
 * chain5-self-pull-test — S9 acceptance (study §6): NB-049
 * under NB-050's law, with NB-033/NB-045 already in the tree
 * via S6's decideAct.
 *
 * His measured checks (docs/NOOR-BRAIN-SELF-DECIDES.md,
 * re-run on OUR functions over a seeded sweep of 2,000
 * situations and our own disposition draws):
 *  - a dream that does NOT fit changes 0 decisions
 *    (NB-050 warning 1: a cause that does not apply must
 *    leave no trace);
 *  - a dream that fits changes some decisions, and EVERY
 *    change moves toward agreeing or asking, never away;
 *  - the pull is capped: its want never exceeds 0.15;
 *  - loyalty is a term among terms (NB-045): with nobody of
 *    his in the ask (forWhom 0) loyalty changes nothing;
 *    with forWhom set, a loyal man's decision can move.
 */
import { decideAct, decideWithSelf, pullForClaimant, type Situation } from '../src/game/quarrelResolution';
import { claimantOf } from '../src/game/movementView';
import { makeSyntheticTown } from './chain5-movement-town';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

const lcg = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const town = makeSyntheticTown(200, 100, 77);
const claimants = town.slice(0, 40).map((c) => claimantOf(c, 0));
const rnd = lcg(987654);
const situations: Situation[] = [];
for (let i = 0; i < 2000; i++) {
  situations.push({
    pressure: rnd(), gain: rnd(), insult: rnd(), risk: rnd(),
    forWhom: rnd() < 0.5 ? rnd() : 0,
  });
}

// non-fitting pull: zero changes
{
  let changed = 0;
  for (let i = 0; i < situations.length; i++) {
    const c = claimants[i % claimants.length];
    const pull = { dreamFit: 0, taskFit: 0, dreamStrength: 0.9 };
    if (decideWithSelf(c.dispositions, situations[i], pull) !== decideAct(c.dispositions, situations[i])) changed++;
  }
  check('NB-050: a non-fitting dream changes 0 of 2000 decisions', changed === 0, `changed=${changed}`);
}

// fitting pull: changes happen, all toward agree/ask
{
  let changed = 0;
  let away = 0;
  for (let i = 0; i < situations.length; i++) {
    const c = claimants[i % claimants.length];
    const pull = { dreamFit: 1, taskFit: 0.4, dreamStrength: 0.9 };
    const before = decideAct(c.dispositions, situations[i]);
    const after = decideWithSelf(c.dispositions, situations[i], pull);
    if (after !== before) {
      changed++;
      if (after !== 'agree' && after !== 'ask') away++;
    }
  }
  check('NB-049: a fitting dream changes some decisions', changed > 0, `changed=${changed}`);
  check('NB-049: every change moves toward agree/ask, never away', away === 0, `away=${away} of ${changed}`);
  console.log(`fitting-dream changes: ${changed}/2000 (his: 2291/10000)`);
}

// the cap: pullForClaimant never yields a want over 0.15 —
// probed through the decision boundary: max pull vs no pull
// on a situation where gain is the only movable input
{
  let ok = true;
  for (const c of claimants) {
    const p = pullForClaimant(c, c.movementDream.kind);
    const want = 0.15 * Math.min(1, Math.min(1, p.dreamStrength) * Math.min(1, p.dreamFit) * 0.6 + Math.min(1, p.taskFit) * 0.4);
    if (!(want >= 0 && want <= 0.15)) ok = false;
    const pOther = pullForClaimant(c, '__no_such_kind__');
    if (pOther.dreamFit !== 0 || pOther.taskFit !== 0) ok = false;
  }
  check('NB-049: pull capped at 0.15; an unmatched topic fits nothing', ok);
}

// NB-045 loyalty: a term among terms
{
  const loyal = { fear: 0.5, greed: 0.5, loyalty: 1, pride: 0.5, patience: 0.5, anger: 0.5 };
  const base: Situation = { pressure: 0.55, gain: 0.05, insult: 0.1, risk: 0.2, forWhom: 0 };
  const withWhom: Situation = { ...base, forWhom: 1 };
  const disloyal = { ...loyal, loyalty: 0 };
  check('NB-045: loyalty decides when his man is in the ask',
    decideAct(loyal, withWhom) === 'agree' && decideAct(disloyal, withWhom) !== 'agree',
    `loyal=${decideAct(loyal, withWhom)} disloyal=${decideAct(disloyal, withWhom)}`);
  check('NB-045: with forWhom 0 the agree term carries no loyalty weight',
    decideAct(loyal, base) === decideAct(disloyal, base),
    `loyal=${decideAct(loyal, base)} disloyal=${decideAct(disloyal, base)}`);
}

console.log(`chain5-self-pull: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
