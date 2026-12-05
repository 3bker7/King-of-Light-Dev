// Noor Al-Shaab — Chain Step 5, NB-048 (E16): the decision
// layer's acts are their OWN type, never the dialogue acts
// (NoorBrain Self.ts, commit 0014550 — SelfAct +
// toDialogueAct).
// COPIED the RULE, ADAPTED the vocabularies — recorded:
//   - Their decision vocabulary is a closed enum of five acts
//     (refuse/ask/agree/plead/warn); their dialogue vocabulary
//     is DialogueAct (agree/refuse/warn/petition/...). ask and
//     plead have NO dialogue counterpart — the map says so
//     explicitly (both become 'petition'), never by a silent
//     cast. Their stated law: "a decision that only pretends
//     to be one of the game's acts is the kind of quiet lie
//     that shows up later as a character pleading when the game
//     asked him to offer something."
//   - OUR decision vocabulary is the D2 fold's: DecisionRecord
//     actions — context-key strings ('venue:3', 'land:12',
//     'mood_opinion', ...), an OPEN vocabulary (the fold
//     accepts any string <= 40 chars). OUR dialogue vocabulary
//     is the E5 generator's: GeneratorTopicKind (seven closed
//     kinds) + the component kinds. The map therefore cannot be
//     a closed-enum table like theirs; it is a BOUNDARY function
//     that reads the citizen's LEARNED priors: a decision action
//     the citizen actually learned from maps to the 'prior'
//     topic; a decision action with no learned prior has NO
//     dialogue counterpart and returns a NAMED GAP (never a
//     topic, never a silent cast).
//   - The map lives at the D2/E5 boundary (selectTopic's prior
//     tier, the only place a decision becomes dialogue) and the
//     tier routes through it. The other topic kinds
//     (illness/memory/need/king/job/smalltalk) are STATE
//     readings, not decisions — they are outside the map, and
//     the map never claims them.
//   - The branded DecisionAction type makes the separation
//     real at the type level: a decision action string cannot be
//     assigned where a dialogue topic is expected without going
//     through the map.
// Run: bun sandbox-tests/chain5-decision-dialogue-map-test.ts

import {
  decisionActionToTopic,
  type DecisionAction,
} from '../src/game/localModel/conversationGen';
import { generateConversation } from '../src/game/localModel/conversationGen';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

function snap(over: Partial<SpeakerSnapshot> & { id: number; name: string }): SpeakerSnapshot {
  return {
    gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 30,
    needs: [],
    memories: [],
    priors: [],
    opinions: [],
    affinityToListener: 0,
    closenessToListener: 0,
    distanceToListener: 1,
    registerToListener: 'plain',
    illnessNameAr: null,
    jobLabelAr: 'الخبّاز',
    wealth: 100,
    opinionOfKing: 0,
    ...over,
  } as SpeakerSnapshot;
}
const CTX = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: 12 };
const LI = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });
const asDecision = (s: string): DecisionAction => s as DecisionAction;

{
  const priors = [{ contextKey: 'venue:3', weight: 50, evidence: 5 }];
  const mapped = decisionActionToTopic(asDecision('venue:3'), priors);
  check(
    'NB-048: a learned decision action maps to the prior topic',
    'topic' in mapped && mapped.topic === 'prior' && mapped.contextKey === 'venue:3',
    JSON.stringify(mapped),
  );
  const gap = decisionActionToTopic(asDecision('land:12'), priors);
  check(
    'NB-048: an unlearned decision action returns a NAMED GAP, never a topic',
    'gap' in gap && typeof gap.gap === 'string' && gap.gap.length > 0 && gap.gap.includes('land:12'),
    JSON.stringify(gap),
  );
  const emptyGap = decisionActionToTopic(asDecision('venue:3'), []);
  check(
    'NB-048: with no priors at all, every decision action is a gap',
    'gap' in emptyGap,
    JSON.stringify(emptyGap),
  );
  // The map never invents a topic for a decision the citizen
  // never made — even when the string LOOKS like a context.
  const lookalike = decisionActionToTopic(asDecision('venue:99'), priors);
  check('NB-048: a lookalike context with no prior is a gap, not a topic', 'gap' in lookalike, JSON.stringify(lookalike));
}

{
  // The tier: a strong learned prior speaks as the 'prior'
  // topic; an unlearned decision never does.
  const sp = snap({
    id: 11,
    name: 'أحمد النجدي',
    priors: [{ contextKey: 'venue:3', weight: 50, evidence: 5 }],
  });
  const out = generateConversation(sp, LI, CTX);
  check('NB-048: the prior tier speaks a learned decision as the prior topic', out.topicKind === 'prior', out.topicKind);
  check(
    'NB-048: the spoken prior cites the learned context, not an invented one',
    out.citedFacts.includes('prior:venue:3'),
    out.citedFacts.join(','),
  );
  // A weak prior (below the tier bar) never becomes dialogue —
  // the decision is unlearned for the speaker's purposes.
  const weak = snap({
    id: 11,
    name: 'أحمد النجدي',
    priors: [{ contextKey: 'venue:3', weight: 10, evidence: 1 }],
  });
  const outWeak = generateConversation(weak, LI, CTX);
  check('NB-048: a weak prior never becomes the prior topic', outWeak.topicKind !== 'prior', outWeak.topicKind);
  // No priors at all: the generator never speaks a 'prior'
  // topic about a decision nobody learned from.
  const none = snap({ id: 11, name: 'أحمد النجدي', priors: [] });
  const outNone = generateConversation(none, LI, CTX);
  check('NB-048: with no priors the prior topic never appears', outNone.topicKind !== 'prior', outNone.topicKind);
}

console.log(`\n==== NB-048 DECISION-DIALOGUE MAP RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
