/**
 * chain5-reputation-test — S7 acceptance (study §6): the
 * reputation proposals (Reputation.ts) re-checked on OUR
 * shapes — his own three checks from the study:
 *   - an unseen (non-public) quarrel moves nobody;
 *   - a story from a stranger moves nothing;
 *   - the story dies by hop decay (⅓ per hop, floor 0.005).
 * Plus: witnessed deltas carry his weights (0.12 saw / 0.05
 * heard, closeness discount), the parties never judge
 * themselves, and the functions are pure proposals (inputs
 * untouched, nothing written anywhere).
 */
import {
  witnessed, heardOf, spreadStory, standingAfter,
  TELL_AT, HOP_SHARE, WORTH_TELLING, type ClosenessLookup,
} from '../src/game/reputation';
import type { QuarrelResolution } from '../src/game/quarrelResolution';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

const resolution: QuarrelResolution = {
  winner: 'a', why: 'fixture', actA: 'refuse', actB: 'agree',
  holdA: 0.7, holdB: 0.3, movedGold: 2, eventsA: [], eventsB: [], settled: true,
};
const view = { resolution, public: true, aId: 1, bId: 2 };
const noneView = { resolution: { ...resolution, winner: 'none' as const }, public: true, aId: 1, bId: 2 };
const privateView = { resolution, public: false, aId: 1, bId: 2 };

// closeness fixture: 3 is close to the winner (0.8), 4 is a
// stranger to everyone, 5 is close to teller 3 (0.5); for
// the spread chain, 9 is a stranger to both parties (a full
// seed weight), 5 is close to 9 (0.5), 6 is close to 5 (0.5)
const closeness: ClosenessLookup = (viewer, subject) => {
  if (viewer === 3 && subject === 1) return 0.8;
  if (viewer === 5 && subject === 3) return 0.5;
  if (viewer === 5 && subject === 9) return 0.5;
  if (viewer === 6 && subject === 5) return 0.5;
  return 0;
};

// witnessed: weights + parties excluded
{
  const out = witnessed(view, [1, 2, 3, 4], closeness);
  const forWin = out.find((c) => c.viewer === 4 && c.subject === 1);
  const forLose = out.find((c) => c.viewer === 4 && c.subject === 2);
  check('witnessed: stranger witness moves at the full saw weight 0.12',
    forWin?.delta === 0.12 && forLose?.delta === -0.12, JSON.stringify(out));
  const close = out.find((c) => c.viewer === 3 && c.subject === 1);
  check('witnessed: closeness discounts the move (1 - 0.8*0.6)',
    close !== undefined && Math.abs(close.delta - 0.12 * (1 - 0.8 * 0.6)) < 1e-9,
    JSON.stringify(close));
  check('witnessed: the parties never appear as viewers',
    out.every((c) => c.viewer !== 1 && c.viewer !== 2));
  check('witnessed: all changes marked saw=true', out.every((c) => c.saw));
}

// his check 1: an unseen quarrel moves nobody
check('unseen quarrel moves nobody (witnessed)',
  witnessed(privateView, [3, 4, 5], closeness).length === 0);
check('unseen quarrel moves nobody (heardOf)',
  heardOf(privateView, [5], 3, closeness).length === 0);
check('a none outcome moves nobody',
  witnessed(noneView, [3, 4], closeness).length === 0);

// his check 2: a story from a stranger moves nothing
{
  const fromStranger = heardOf(view, [5], 4, closeness);
  check('story from a stranger moves nothing', fromStranger.length === 0, JSON.stringify(fromStranger));
  const fromFriend = heardOf(view, [5], 3, closeness);
  check('story from a close teller moves at 0.05 x trust x discount',
    fromFriend.length === 2 && Math.abs(fromFriend[0].delta - 0.05 * 0.5) < 1e-9,
    JSON.stringify(fromFriend));
}

// his check 3: the story dies by hop decay
{
  const { changes, reached, hops } = spreadStory(view, [9], [9, 5, 6, 7, 8], closeness, []);
  check('spread: reaches the closeness chain 9 -> 5 -> 6', reached.includes(5) && reached.includes(6), JSON.stringify(reached));
  check('spread: does not reach strangers (7, 8)', !reached.includes(7) && !reached.includes(8));
  const hop1 = changes.find((c) => c.viewer === 5 && c.subject === 1);
  const hop2 = changes.find((c) => c.viewer === 6 && c.subject === 1);
  check('spread: each hop carries a third of the last',
    hop1 !== undefined && hop2 !== undefined &&
    Math.abs(hop2.delta - hop1.delta * HOP_SHARE) < 1e-9,
    `hop1=${hop1?.delta} hop2=${hop2?.delta}`);
  check('spread: hops bounded and weight dies below WORTH_TELLING',
    hops >= 1 && hops <= 6 && HOP_SHARE === 1 / 3 && WORTH_TELLING === 0.005 && TELL_AT === 0.3);
  const agg = standingAfter(changes);
  check('standingAfter aggregates per viewer->subject',
    typeof agg.get('5->1') === 'number' && typeof agg.get('5->2') === 'number');
}

// purity: proposals mutate nothing
{
  const before = JSON.stringify(view);
  witnessed(view, [3, 4], closeness);
  heardOf(view, [5], 3, closeness);
  spreadStory(view, [3], [5, 6], closeness, []);
  check('proposals are pure (inputs untouched)', JSON.stringify(view) === before);
}

console.log(`chain5-reputation: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
