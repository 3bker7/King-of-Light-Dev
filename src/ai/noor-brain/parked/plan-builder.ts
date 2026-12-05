/**
 * PARKED - a plan-based line builder, kept for later use. NOT IMPORTED BY ANYTHING. Nothing live reads this file.
 *
 * What it is: the line is planned first (what it is for, which register, which roles), then said left to right, and at every step the
 * only words available are the words the text puts directly after the word just said. When the first road taken leaves the line without
 * a word of its subject, or stops where nothing stops, he takes the road again from the top with a different draw, up to twelve times,
 * and prefers a continuation the text itself puts directly in front of a subject word.
 *
 * What it does, measured on the same suite as everything else (200 draws a state, same seeds, same intents):
 *
 *   shipped builder, shipped tables: meaning 733 of 800, whole gate 0 of 800, pairs calm 0.264 king 0.233 friend 0.274 hurried 0.858
 *   this builder:                    meaning 686 of 800, whole gate 6 of 800, pairs calm 0.781 king 0.746 friend 0.690 hurried 0.686
 *
 * The pair test moves a long way (0.264 to 0.781 in the calm state) and the meaning does not keep up: calm 174 against 186, to the king
 * 167 against 182, the close friend 171 against 170, hurried 174 against 195. It was parked for that reason and not thrown away.
 *
 * What it would need to work: a subject word has to be reachable from the words around it in the register the line is being said in, and
 * in street speech the subject vocabulary is barely in the tables at all (6 of the 24 tax words reachable, 3 in the vocabulary pool). So
 * either street speech about the game's own subjects has to be collected, or the plan has to be able to say the subject first and build
 * the rest of the line around it, which needs the tables to carry what precedes a subject word as well as what follows it.
 */
import { targetLength, type Intent, type Stance, type Utterance } from '../Generator';
import type { Register, ThoughtModel } from '../Thought';
import { registerOf } from '../Judge';

/** AUTHORED: the act words, one small set per register. Copied from the speech builder so the two can be compared on the same terms. */
const ACT: Record<'colloquial' | 'formal', Record<Intent['act'], string[]>> = {
  colloquial: { agree: ['أيوه', 'ماشي', 'تمام'], refuse: ['لا', 'لأ', 'مش هينفع'], ask: ['إيه', 'ليه'], plead: ['بالله', 'أرجوك'], warn: ['خد بالك', 'اسمع'], tease: ['ياه', 'بقى'], tell: ['اسمع', 'شوف'] },
  formal: { agree: ['نعم', 'حسنا'], refuse: ['لا', 'كلا'], ask: ['هل', 'لماذا'], plead: ['أرجو', 'أستحلفك'], warn: ['احذر', 'اعلم'], tease: ['عجبا'], tell: ['اعلم', 'اسمع'] },
};
/** AUTHORED: how a man opens to a close listener, a senior one, or neither. */
const ADDRESS = { close: ['يا صاحبي', 'يا عم', 'يا ابني'], senior: ['يا مولاي', 'يا سيدي'], plain: ['يا سيدي'] };

const makeRng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const pickOf = <T,>(xs: T[], rng: () => number): T => xs[Math.min(xs.length - 1, Math.floor(rng() * xs.length))];

function weightedPick(c: Record<string, number>, rng: () => number, w: (k: string) => number): string | null {
  let total = 0; for (const k in c) total += c[k] * w(k);
  if (total <= 0) return null;
  let r = rng() * total;
  for (const k in c) { r -= c[k] * w(k); if (r <= 0) return k; }
  return null;
}

export interface PlanStep { role: 'act' | 'address' | 'subject' | 'glue' }
export interface Plan { register: 'colloquial' | 'formal'; steps: PlanStep[]; target: number }

/** The plan, before any word is chosen: what the line is for and in what order its roles come. */
export function planFor(model: ThoughtModel, intent: Intent, s: Stance, seed: number): Plan {
  const rng = makeRng(seed * 2246822519 >>> 0);
  const colloq = !s.toKing && rng() < 0.15 + 0.8 * s.closeness - 0.25 * s.rank;
  const target = Math.max(1, Math.round(targetLength(s) * Math.exp((rng() - 0.5) * 0.7)));
  const steps: PlanStep[] = [{ role: 'act' }];
  // the address comes second when the line is long enough to carry one and the state says he would name the listener
  if (target > 3 && rng() < 0.2 + 0.5 * s.closeness * (1 - s.urgency) + 0.4 * s.rank * (1 - s.urgency)) steps.push({ role: 'address' });
  // then subject and glue in alternation: the subject carries what he is talking about, the glue is what the text puts around it
  while (steps.length < Math.max(2, target)) steps.push({ role: steps.filter((x) => x.role === 'subject').length === 0 ? 'subject' : (steps.length % 2 === 0 ? 'subject' : 'glue') });
  return { register: colloq ? 'colloquial' : 'formal', steps, target };
}

const registerTable = (m: ThoughtModel, r: 'colloquial' | 'formal'): Register => (r === 'colloquial' ? m.registers.colloquial : (m.registers.plain ?? m.registers.formal));

/**
 * The line. Each word is taken from what the text puts after the word before it, filtered by the role the plan is on. A step with no
 * licensed candidate ends the line rather than inventing one, and the line is trimmed back to the last word the text can end a
 * sentence on.
 */
/** Does the line carry a word of its subject, and does it stop somewhere the text can stop? A way of saying it that fails either is tried again. */
function acceptable(words: string[], tw: Set<string>, canEnd: (w: string) => boolean): boolean {
  const hasSubject = tw.size === 0 || words.some((w) => tw.has(w));
  const last = words[words.length - 1];
  return words.length >= 2 && hasSubject && !!last && canEnd(last);
}

export function planLine(model: ThoughtModel, intent: Intent, s: Stance, seed: number, topicWords: string[] = []): Utterance | null {
  // A plan is a road, and a road can be walked again. He tries a way of saying it, and if the line comes out with no word of its subject
  // or stops where nothing stops, he takes the road again from the top with a different draw. Measured before this: 123 of 200 calm
  // lines carried no subject word, because the first road taken had none.
  let fallback: Utterance | null = null;
  for (let attempt = 0; attempt < 12; attempt++) {
    const u = planOnce(model, intent, s, seed, topicWords, attempt);
    if (!u) continue;
    if (!fallback) fallback = u;
    if (acceptable(u.text.split(/\s+/).filter(Boolean), new Set(topicWords), endableFor(model, s))) return u;
  }
  return fallback;
}

function endableFor(model: ThoughtModel, s: Stance): (w: string) => boolean {
  const colloq = !s.toKing;
  const reg = registerTable(model, colloq ? 'colloquial' : 'formal');
  return (w: string) => (reg.fillR['</s>']?.[w] ?? 0) > 0 || /[؟?!.،]$/.test(w);
}

function planOnce(model: ThoughtModel, intent: Intent, s: Stance, seed: number, topicWords: string[], attempt: number): Utterance | null {
  const plan = planFor(model, intent, s, seed);
  const reg = registerTable(model, plan.register);
  const func = new Set(reg.func);
  const next = reg.next ?? {};
  const canEnd = (w: string) => (reg.fillR['</s>']?.[w] ?? 0) > 0 || /[؟?!.،]$/.test(w);
  const rng = makeRng((seed * 2654435761 >>> 0) ^ (attempt * 40503));
  const tw = new Set(topicWords);
  const out: string[] = [];
  const used = new Set<string>();
  let twUsed = 0;

  // step 0: the act, said first. This is the one part of the line that is not drawn from the text's own pairs, and it is authored.
  const actWords = ACT[plan.register === 'colloquial' ? 'colloquial' : 'formal'][intent.act];
  for (const w of pickOf(actWords, rng).split(' ')) { out.push(w); used.add(w); }
  if (out.length >= plan.target) return finish(out, intent, plan.target);

  const addressDue = plan.steps.some((x) => x.role === 'address');
  const cap = plan.target + 4;
  for (let guard = 0; guard < 60 && out.length < cap; guard++) {
    const i = out.length;
    const role: PlanStep['role'] = i === 1 && addressDue ? 'address' : (twUsed === 0 && i >= 1 ? 'subject' : (i % 2 === 0 ? 'subject' : 'glue'));
    const cur = out[out.length - 1];
    if (role === 'address') {
      const pool = s.rank > 0.6 && s.closeness < 0.6 ? ADDRESS.senior : s.closeness > 0.6 ? ADDRESS.close : ADDRESS.plain;
      const a = pickOf(pool, rng).split(' ');
      // the address is only said when the text itself puts it after the act word
      if (next[cur]?.[a[0]]) { for (const w of a) { out.push(w); used.add(w); } }
      continue;
    }
    const cands = next[cur];
    const wantsContent = role === 'subject';
    const long = out.length + 2 >= 6;
    const subjectDue = twUsed === 0 || (long && twUsed === 1 && i > 2);
    const leadsToSubject = (k: string) => { const nx = next[k]; if (!nx) return false; for (const x in nx) if (tw.has(x)) return true; return false; };
    const w = cands ? weightedPick(cands, rng, (k) => {
      if (k === '</s>') return 0;
      const isFunc = func.has(k);
      // the role decides which kind of word can be taken here; when the role has nothing left, the other kind is allowed at low weight
      let weight = wantsContent ? (isFunc ? 0.05 : 1) : (isFunc ? 1 : 0.25);
      if (used.has(k)) weight *= 0.15;
      // what the line is about: while the subject is due, a subject word is worth far more than any other, and so is a word that the text
      // itself puts directly in front of one — that is the road to the subject when the subject is not the next word
      if (subjectDue && tw.has(k)) weight *= 8;
      else if (subjectDue && leadsToSubject(k)) weight *= 4;
      else if (tw.has(k) && twUsed >= 1 && !long) weight *= 0.3;
      return weight;
    }) : null;
    if (w) {
      out.push(w); used.add(w);
      if (tw.has(w)) twUsed++;
      // a man who is hurried cuts himself off once he has said as much as he meant to
      if (out.length >= plan.target && rng() < 0.5 && canEnd(w)) break;
      continue;
    }
    // A dead end is the end of a sentence, not the end of the line: he finishes where the text finishes, then starts the next sentence the
    // way the text starts one. Measured without this: the walk died after three words and the calm line came out at 3.1 words where the
    // state asks for nine.
    if (out.length >= plan.target || !reg.fill['<s>']) break;
    if (canEnd(out[out.length - 1])) out.push('.');
    const w2 = weightedPick(reg.fill['<s>'], rng, (k) => (used.has(k) ? 0.2 : 1) * (tw.has(k) && twUsed === 0 ? 6 : 1));
    if (!w2) break;
    out.push(w2); used.add(w2); if (tw.has(w2)) twUsed++;
  }
  // trim back to a word the text can end a sentence on, so the line does not stop mid-clause
  let end = out.length - 1;
  while (end > 0 && !canEnd(out[end])) end--;
  const trimmed = out.slice(0, end + 1);
  if (!trimmed.length) return null;
  // the line must answer its subject: if no subject word was taken and one is licensed anywhere, say it at the end
  if (twUsed === 0 && topicWords.length) {
    const last = trimmed[trimmed.length - 1];
    const alt = Object.keys(next[last] ?? {}).find((k) => tw.has(k));
    if (alt) trimmed.push(alt);
  }
  return finish(trimmed, intent, plan.target);
}

function finish(words: string[], intent: Intent, target: number): Utterance | null {
  const text = words.join(' ').replace(/ ([؟?!.،])/g, '$1');
  if (!text.trim()) return null;
  return { text, words: words.length, meaning: intent, target, fragment: words.length < target };
}

/** The register this line came out in, so a caller can read it against the right judge without guessing. */
export const registerOfLine = registerOf;
