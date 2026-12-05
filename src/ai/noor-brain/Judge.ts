/**
 * Judge.ts - the pair test read per register. NEW FILE.
 *
 * Why it exists (measured twice, docs/NOOR-BRAIN-LANGUAGE-SOURCES.md): the pair test in Gate.ts asks whether two neighbouring words
 * have ever sat together in ONE text. That text is everyday speech, so a formal line is judged by a standard it cannot meet, and the
 * numbers it gets are not a verdict on the line. Measured: the formal material moved formal-line agreement from 0.27 to 0.24 against
 * the everyday judge and from 0.28 to 0.35 against a judge that had seen the formal text. Same lines, opposite readings.
 *
 * So: every speech change is read against two judges, the everyday one and the formal one, and the verdict for a line comes from the
 * judge of the register the line is actually in. The other score is still reported, marked as not the verdict, because a formal line
 * that happens to agree with everyday speech is worth knowing about and a formal line that does not is not a failure.
 *
 * Research behind reading a score against the right population: the same measurement is not comparable across populations with
 * different vocabularies, which is the register version of the domain-shift problem in language modelling (Ben-David et al., "A theory
 * of learning from different domains", Machine Learning 79, 2010, https://doi.org/10.1007/s10994-009-5152-4).
 */
import type { LM, Stance, Utterance } from './Generator';
import type { ThoughtModel } from './Thought';
import { verify, type TopicLexicon, type Verdict } from './Gate';

export type RegisterName = 'everyday' | 'formal';

/** The words that make a line everyday speech rather than formal, taken from the same set Gate.ts uses for its register check. */
const STREET = new Set('مش ده دي دا ايه إيه ازاي إزاي كده كدا عايز عاوز بقى بقا اللي اللى الي دلوقتي لسه فين ليه امتى بتاع اهو أهو خالص قوي اوي يلا خلاص برضه برده كمان مفيش فيه عشان علشان بس ماشي طيب يعني'.split(' '));

export function registerOf(text: string): RegisterName {
  const w = text.split(/\s+/).filter(Boolean);
  return w.some((x) => STREET.has(x)) ? 'everyday' : 'formal';
}

/** The share of neighbouring pairs in the line that this judge has seen. 1 when the line is a single word. */
export function pairSupport(lm: LM, text: string): number {
  const w = text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
  if (w.length < 2) return 1;
  let seen = 0;
  for (let i = 1; i < w.length; i++) if (lm.bi[w[i - 1]]?.[w[i]]) seen++;
  return seen / (w.length - 1);
}

export interface BothJudges {
  /** the register the line is in, which decides whose score is the verdict */
  register: RegisterName;
  /** share of pairs the everyday judge has seen */
  everyday: number;
  /** share of pairs the formal judge has seen */
  formal: number;
  /** the score that counts: the everyday one for an everyday line, the formal one for a formal line */
  verdictScore: number;
  /** the other judge's score, reported and explicitly not the verdict */
  otherScore: number;
  /** the gate's own verdict (its thresholds are unchanged) and which judge produced it */
  gate: { pass: boolean; by: RegisterName; failed: string[] };
  /** one line a person can read, in plain words */
  reading: string;
}

/**
 * Read one line against both judges. The gate runs against the judge of the line's own register, and the other judge's number is
 * reported beside it as information. Nothing here loosens a threshold: Gate.ts's own bar is used unchanged, on the right judge.
 */
export function judgeBoth(everyday: LM, formal: LM, model: ThoughtModel, u: Utterance, s: Stance, topics: TopicLexicon = {}): BothJudges {
  const reg = registerOf(u.text);
  const by: RegisterName = reg;
  const mine = by === 'everyday' ? everyday : formal;
  const other = by === 'everyday' ? formal : everyday;
  const v: Verdict = verify(mine, u, s, topics);
  const ev = pairSupport(everyday, u.text), fo = pairSupport(formal, u.text);
  const verdictScore = by === 'everyday' ? ev : fo, otherScore = by === 'everyday' ? fo : ev;
  const otherName = by === 'everyday' ? 'formal' : 'everyday';
  return {
    register: reg, everyday: ev, formal: fo, verdictScore, otherScore,
    gate: { pass: v.pass, by, failed: v.failed },
    reading: `${reg} line: ${(verdictScore * 100).toFixed(0)}% of its pairs are in the ${by} judge (this is the verdict)`
      + `, ${(otherScore * 100).toFixed(0)}% are in the ${otherName} judge (information, not a failure)`,
  };
}

/** Both scores for a set of lines, so a change can be read per register instead of as one number. */
export function judgeSet(everyday: LM, formal: LM, model: ThoughtModel, lines: Utterance[], s: Stance, topics: TopicLexicon = {}) {
  let nE = 0, nF = 0, eOnE = 0, fOnF = 0, eOnF = 0, fOnE = 0, gatePass = 0;
  for (const u of lines) {
    const r = judgeBoth(everyday, formal, model, u, s, topics);
    if (r.gate.pass) gatePass++;
    if (r.register === 'everyday') { nE++; eOnE += r.everyday; fOnE += r.formal; }
    else { nF++; fOnF += r.formal; eOnF += r.everyday; }
  }
  return {
    nE, nF, gatePass,
    everydayLines: { onEverydayJudge: nE ? eOnE / nE : 0, onFormalJudge: nE ? fOnE / nE : 0 },
    formalLines: { onFormalJudge: nF ? fOnF / nF : 0, onEverydayJudge: nF ? eOnF / nF : 0 },
  };
}
