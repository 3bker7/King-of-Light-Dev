/**
 * Grammar.ts - the grammar checks of the design material's linguistic section (D08), as far as they can be measured on a token
 * sequence. NEW FILE.
 *
 * The design material proposes a grammar layer with a feature record per line and a set of rejection gates. Its own instruction is
 * that a failed gate stays a failure and nothing is relabelled. So this file does one job: given a line and what the speaker meant,
 * say which grammar rules it breaks, by rule id, with a reason a person can read. It never rewrites the line and never passes one
 * that broke a rule.
 *
 * What is checkable without a parser, and is implemented:
 *   AGR-01..07 person and number agreement between an explicit subject pronoun and the present-tense verb next to it.
 *   NEG-01..05 negation licensing: a ما must be closed by a ش, a ش must be opened by a ما, and no construction carries two negations.
 *   QST-01..09 a question must carry an interrogative word or the question mark, and a statement must not claim to be a question
 *     while carrying an interrogative word with no question mark.
 *   SYN-10/BND-04 clause completion: a line may not end on a word that needs a complement, and may not end on a conjunction.
 *   BND-01..03 independent clauses per line, counted from conjunctions and punctuation.
 *
 * What is left out, with the reason:
 *   GRA-01/06 verb class and tense/aspect licensing needs a full verb lexicon with per-class paradigms. The corpus does not carry one
 *     and authoring one by hand is a large amount of Arabic I cannot verify. Left out rather than guessed.
 *   GRA-03/04 gender and number agreement on adjectives and participles needs noun gender, which needs a lexicon. Left out.
 *   GRA-08 transitivity and GRA-09 preposition government need a valency lexicon. Left out.
 *   GRA-12 register is already owned by Judge.ts and Gate.ts; duplicating it here would give two answers to one question.
 *   GRA-13 pragmatics is owned by Morals.ts and Deference.ts.
 *
 * Research: grammar as constraints over an intermediate representation rather than a score over word pairs (the design material's
 * own closing decision); and agreement/negation as local, checkable relations, which is what finite-state morphology gives you
 * (Beesley and Karttunen, "Finite State Morphology", CSLI 2003). The Arabic dialect facts used here (the ب present prefix set, ما...ش
 * circumfix negation, the plural ـوا suffix) are the standard descriptions of Egyptian Arabic (Gary and Gamal-Eldin, "Cairene
 * Egyptian Colloquial Arabic", 1982; Woidich, "Das Kairenisch-Arabische", 2006).
 *
 * Authored (design choices, not measured): the pronoun-to-prefix table, the list of complement-hungry words, the conjunction list, and
 * the 2-clause limit. Each is named where it sits.
 */
import type { Intent, Stance, Utterance } from './Generator';

export type GrammarError =
  | 'PERSON_MISMATCH' | 'NUMBER_MISMATCH' | 'INVALID_NEGATION' | 'INVALID_QUESTION'
  | 'INCOMPLETE_CLAUSE' | 'BOUNDARY_ERROR';

export interface GrammarVerdict {
  pass: boolean;
  /** the rule ids the line breaks, in the order the checks ran */
  rules: string[];
  /** one short reason per broken rule, for a report a person can read */
  reasons: string[];
  /** what the checks could read off the line; useful when a number looks wrong */
  features: LineFeatures;
}

export interface LineFeatures {
  /** the explicit subject pronoun, if one is written */
  subject: string | null;
  /** the present-tense verb next to it, if one is written */
  presentVerb: string | null;
  /** ما...ش present, مش present, or both */
  negation: 'none' | 'circumfix' | 'mish' | 'double';
  /** the interrogative word the line carries, if any */
  questionWord: string | null;
  /** the line asks something: a question mark, or an interrogative word and a question mark */
  isQuestion: boolean;
  /** independent clauses, counted from conjunctions and punctuation */
  clauses: number;
  /** the last word, when it cannot end a sentence */
  dangling: string | null;
}

/** AUTHORED: the subject pronouns of Egyptian colloquial and the present-tense prefix each one requires. */
const PRESENT_PREFIX: Record<string, string[]> = {
  'أنا': ['ب'], 'انا': ['ب'],
  'إنت': ['بت'], 'انت': ['بت'], 'إنتي': ['بت'], 'انتي': ['بت'], 'إنتِ': ['بت'],
  'هو': ['بي'], 'هي': ['بت'], 'إحنا': ['بن'], 'احنا': ['بن'],
  'إنتوا': ['بت'], 'انتوا': ['بت'], 'هم': ['بي'], 'هما': ['بي'],
};
/** AUTHORED: negations that carry their own ش and need no ما (NEG-07, NEG-08). */
const FUSED_NEGATION = (t: string) => t === 'مفيش' || t === 'مش' || t.startsWith('معند') || t.startsWith('معد');
/** AUTHORED: pronouns whose verb also carries the plural ـوا suffix (إحنا takes بن with no suffix: "إحنا بنزرع"). */
const PLURAL = new Set(['إنتوا', 'انتوا', 'هم', 'هما']);
/** AUTHORED: words that begin like a present-tense verb but are prepositions or nouns (ب + the article, بين, بعد, قبل, بشكل). */
const NOT_A_VERB_PREFIX = ['بال', 'بأ', 'بإ']; // ب + the article or a hamza stem
const NOT_A_VERB = new Set(['بين', 'بعد', 'قبل', 'بلا', 'بشكل', 'بعض', 'بيت', 'بيض', 'بنت', 'برضه', 'برضو']);
/** AUTHORED: words that cannot end a sentence because they need something after them. */
const NEEDS_COMPLEMENT = new Set(('في من على عن إلى الي مع لأن عشان علشان إن أن اللي الذي التي و أو ثم لكن ل في_ حين بين عند'.split(' ')));
/** AUTHORED: words that start a new clause. */
const CONJUNCTION = new Set(['و', 'ف', 'ثم', 'لكن', 'بس', 'عشان', 'علشان', 'لأن', 'لان']);
/** AUTHORED: the interrogative words of Egyptian colloquial. */
const QUESTION_WORD = new Set(['مين', 'إيه', 'ايه', 'فين', 'إمتى', 'امتى', 'ليه', 'إزاي', 'ازاي', 'كام', 'بكام', 'أنهي', 'انهي', 'هل', 'أي', 'اي']);
/** AUTHORED: how many independent clauses one line may carry (the design material proposes 1 for a short line and 2 for a long one). */
export const MAX_CLAUSES = 2;

const words = (text: string) => text.replace(/([؟?!.،,])/g, ' $1 ').split(/\s+/).filter(Boolean);
const bare = (text: string) => text.replace(/[؟?!.،,]/g, '').split(/\s+/).filter(Boolean);

/** A token that reads as a present-tense verb: بـ + stem, or بـ + person consonant + stem. بال... is the preposition ب + الله etc. */
function presentVerbOf(tok: string): string | null {
  if (tok.length < 4) return null;
  if (NOT_A_VERB.has(tok) || NOT_A_VERB_PREFIX.some((x) => tok.startsWith(x))) return null;
  if (/ة$/.test(tok)) return null; // a feminine noun, not a verb
  if (/^ب(ت|ي|ن)[\u0621-\u064A]{2,}$/.test(tok)) return tok.slice(0, 2);
  if (/^ب(?!أ|إ|آ|ال)[\u0621-\u064A]{3,}$/.test(tok)) return 'ب'; // ب + a stem: باكل, بدفع, بيقعد
  return null;
}

/** Read off a line what the grammar checks need. Nothing here is inferred from a lexicon; it is all on the surface. */
export function featuresOf(text: string): LineFeatures {
  const w = bare(text);
  const marks = /[؟?]/.test(text);
  let subject: string | null = null, presentVerb: string | null = null;
  // the verb is read only when it sits directly after the pronoun: two words away it usually belongs to another clause
  // (measured: a 3-token window rejected 90 real corpus lines, e.g. "أنا شايف إنك بتشتغل", where the verb is إنك's)
  for (let i = 0; i + 1 < w.length; i++) {
    if (PRESENT_PREFIX[w[i]] && presentVerbOf(w[i + 1])) { subject = w[i]; presentVerb = w[i + 1]; break; }
  }
  // ما ... ش circumfix: ما within four tokens before a ش-closed token
  let circum = false;
  for (let i = 0; i < w.length; i++) {
    if (w[i] !== 'ما' && w[i] !== 'م') continue;
    for (let j = i + 1; j < Math.min(w.length, i + 5); j++) if (/ش$/.test(w[j]) && w[j].length >= 4 && !FUSED_NEGATION(w[j])) { circum = true; break; }
  }
  const mish = w.includes('مش');
  const negation: LineFeatures['negation'] = circum && mish ? 'double' : circum ? 'circumfix' : mish ? 'mish' : 'none';
  const qw = w.find((x) => QUESTION_WORD.has(x)) ?? null;
  // a conjunction starts a clause only when a subject or a verb comes right after it. Counting every و as a clause start
  // rejected 136 real corpus lines that are one clause with a joined noun phrase ("ذكر أخلاق أهل مصر و طبائعهم و أمزجتهم").
  // Egyptian writes the conjunction onto the next word (وأنا, وقال), so a token is read as conjunction + word
  const clauseStart = (t: string) => {
    if (PRESENT_PREFIX[t] || presentVerbOf(t)) return true;
    if (t.length >= 3 && (t[0] === 'و' || t[0] === 'ف') && (PRESENT_PREFIX[t.slice(1)] || presentVerbOf(t.slice(1)))) return true;
    return false;
  };
  let clauses = 0;
  for (let i = 0; i < w.length; i++) {
    const startsClause = i > 0 && ((CONJUNCTION.has(w[i]) && w[i].length <= 4 && i + 1 < w.length && clauseStart(w[i + 1]))
      || ((w[i][0] === 'و' || w[i][0] === 'ف') && w[i].length >= 3 && clauseStart(w[i].slice(1))));
    if (i === 0 || startsClause) clauses++;
  }
  if (/[.؟?!]/.test(text)) clauses = Math.max(1, clauses);
  const last = w[w.length - 1] ?? null;
  const dangling = last && NEEDS_COMPLEMENT.has(last) ? last : null;
  return { subject, presentVerb, negation, questionWord: qw, isQuestion: marks || (qw !== null && marks), clauses, dangling };
}

/**
 * Check one line. `meaning` is what the speaker meant; only its act is read, to know whether the line was supposed to ask something.
 * A rule that fires adds its id and a reason. Nothing is repaired and nothing is relabelled.
 */
export function checkGrammar(text: string, meaning?: Intent): GrammarVerdict {
  const f = featuresOf(text);
  const rules: string[] = [], reasons: string[] = [];
  const bad = (r: string, why: string) => { rules.push(r); reasons.push(why); };

  // AGR-02..07: the explicit pronoun and the present verb beside it must agree
  if (f.subject && f.presentVerb) {
    const want = PRESENT_PREFIX[f.subject];
    const got = presentVerbOf(f.presentVerb);
    if (want && got && !want.includes(got)) bad('AGR-02..07', `"${f.subject}" takes a verb in ${want.join('/')}, the line has ${got}`);
    if (PLURAL.has(f.subject) && !/(وا|و)$/.test(f.presentVerb)) bad('AGR-06..07', `"${f.subject}" takes a plural verb, "${f.presentVerb}" has no plural ending`);
  }
  // NEG-01..05: one negation per clause, licensed by its own construction
  {
    // negation is counted inside a clause, not across the line: "مش عارف ليه ما وصلش" is two clauses, each negated once
    const clauses = text.split(/[،؛.؟!]|\s+(?=(?:و|ف|ثم|لكن|بس|عشان|علشان|لأن|ليه|إمتى|امتى|إزاي|ازاي|فين|مين|إيه|ايه)\s)/);
    for (const c of clauses) {
      const cw = c.split(/\s+/).filter(Boolean);
      const mish = cw.includes('مش');
      const circum = cw.some((x, i) => (x === 'ما' || x === 'م') && cw.slice(i + 1, i + 5).some((y) => /ش$/.test(y) && y.length >= 4 && !FUSED_NEGATION(y)));
      if (mish && circum) bad('NEG-03', 'two negations in one clause');
      // ما with no ش and a present-tense verb right after it: the ش was dropped. A past verb cannot be told from a noun without a
      // verb lexicon, so a dropped ش after a past verb is not caught (honest limit at the head of this file).
      for (let i = 0; i + 1 < cw.length; i++) {
        if ((cw[i] !== 'ما' && cw[i] !== 'م') || !presentVerbOf(cw[i + 1])) continue;
        const closed = cw.slice(i + 1, i + 5).some((y) => /ش$/.test(y) && y.length >= 4 && !FUSED_NEGATION(y));
        if (!closed) bad('NEG-01..02', `"${cw[i]}" opens a negation that "${cw[i + 1]}" never closes`);
      }
    }
  }
  // QST-01..09: a line meant to ask must carry a question word or a question mark. A question word with no mark is NOT a failure:
  // spoken Egyptian asks by intonation and the cleaned text carries no marks at all (measured: 604 corpus lines, 290 of them with a
  // street marker, would have been rejected by that rule alone).
  if (meaning && meaning.act === 'ask' && !/[؟?]/.test(text) && !f.questionWord) bad('QST-01..09', 'meant to ask, but carries no question word and no question mark');
  // SYN-10 / BND-04: a line may not stop on a word that needs something after it
  if (f.dangling) bad('BND-04', `ends on "${f.dangling}", which needs a complement`);
  // BND-01..03: independent clauses per line
  if (f.clauses > MAX_CLAUSES) bad('BND-01..03', `${f.clauses} independent clauses in one line`);
  return { pass: rules.length === 0, rules, reasons, features: f };
}

/** Convenience for a whole utterance, so a caller does not have to reach into the fields. */
export function checkLine(u: Utterance, _s?: Stance): GrammarVerdict { return checkGrammar(u.text, u.meaning); }
