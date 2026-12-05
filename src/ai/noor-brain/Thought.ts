/**
 * Thought.ts - an utterance built from what the speaker means, wants and fears, not from a stored or retrieved line.
 *
 * Research: surface realisation driven by personality and listener (Mairesse and Walker 2010, PERSONAGE), politeness as a function of
 * distance and power (Brown and Levinson 1987), and word-class skeleton models (the idea behind class-based n-gram models, Brown et al. 1992).
 *
 * How a line is made:
 *  1. The intent (act, topic) and the state (urgency, fear, need, closeness, rank) come in. Nothing else.
 *  2. Register is chosen from closeness and rank: a close listener draws on the colloquial tables, a senior or distant one on the formal tables.
 *  3. The ORDER of the thought is sampled from a skeleton model learned from text (function words stay, content words are slots C).
 *     Length comes out of the state; the chance of stopping rises once he passes it, so fragments happen.
 *  4. Slots are filled from what was learned to follow each function word. The first slot carries the TOPIC he means (a word learned for
 *     that topic from topic-labelled text); later slots may too, in proportion to how much he wants to be understood.
 *  5. The act and the address are said first, from a very small authored set of words; with almost no length left, the act word alone is the
 *     utterance, so a grunt still carries what it agrees to or refuses. Fear and the need to be understood add a reason clause.
 *
 * Learned from data: the order of a thought (skeleton), which content words follow which function words, which words belong to each topic,
 * the two registers. Authored (design choices, not measured): the act words, address terms and reason particles listed below (about 40 words),
 * the length exponents (in Generator.targetLength), and the probabilities in this file. Nothing is looked up by situation: no line exists
 * anywhere in the code or the tables that is "what he says here".
 * Honest limit: it builds well-ordered shapes with plausible words, not a guaranteed sensible sentence; the gate decides what is shown.
 */
import { makeRng, hashInts } from './NoorBrain';
import { targetLength, type Intent, type Stance, type Utterance } from './Generator';
import { registerOf } from './Judge';

export interface Register { n: number; func: string[]; lens?: Record<string, number>; sk2?: Record<string, Record<string, number>>; skeleton: Record<string, Record<string, number>>; fill: Record<string, Record<string, number>>; fillR: Record<string, Record<string, number>>; join?: Record<string, Record<string, number>>; next?: Record<string, Record<string, number>>; pool: Record<string, number> }
export interface ThoughtModel { registers: { colloquial: Register; formal: Register; plain?: Register }; seen: string[]; bloom6?: string; names?: string[] }

// AUTHORED: the only words not learned from text.
const ACT: Record<'colloquial' | 'formal', Record<Intent['act'], string[]>> = {
  colloquial: { agree: ['أيوه', 'ماشي', 'تمام'], refuse: ['لا', 'لأ', 'مش هينفع'], ask: ['إيه', 'ليه'], plead: ['بالله', 'أرجوك'], warn: ['خد بالك', 'اسمع'], tease: ['ياه', 'بقى'], tell: ['اسمع', 'شوف'] },
  formal: { agree: ['نعم', 'حسنا'], refuse: ['لا', 'كلا'], ask: ['هل', 'لماذا'], plead: ['أرجو', 'أستحلفك'], warn: ['احذر', 'اعلم'], tease: ['عجبا'], tell: ['اعلم', 'اسمع'] },
};
const ADDRESS = { close: ['يا صاحبي', 'يا عم', 'يا ابني', 'يا حبيبي'], senior: ['يا مولاي', 'يا أمير المؤمنين', 'يا سيدي'], plain: ['يا سيدي'] };
const REASON = { colloquial: ['عشان', 'يعني', 'علشان'], formal: ['لأن', 'ذلك أن'] };

type Counts = Record<string, number>;
function pickW(c: Counts, rng: () => number, w: (k: string) => number = () => 1): string | null {
  let t = 0; for (const k in c) t += c[k] * w(k);
  if (t <= 0) return null; let r = rng() * t;
  for (const k in c) { r -= c[k] * w(k); if (r <= 0) return k; }
  return null;
}
const pickOf = <T,>(xs: T[], rng: () => number): T => xs[Math.floor(rng() * xs.length)];

/** A sentence length drawn from the lengths real sentences in this register have. */
function sampleLens(reg: Register, rng: () => number): number {
  const l = reg.lens; if (!l) return 6;
  let total = 0; for (const k in l) total += l[k];
  let r = rng() * total;
  for (const k in l) { r -= l[k]; if (r <= 0) return Math.max(2, Math.min(14, Number(k))); }
  return 6;
}

function thinkOnce(model: ThoughtModel, intent: Intent, s: Stance, seed: number, topicWords: string[] = []): Utterance | null {
  const rng = makeRng(hashInts(seed, 4141));
  // the player is the king: the register to him is formal whatever the closeness (Deference.ts). Closeness warms what he dares to
  // say, never the register.
  const colloq = !s.toKing && rng() < 0.15 + 0.8 * s.closeness - 0.25 * s.rank;
  // speech is colloquial or plain formal. The chronicle register is learned from written history, not from anyone talking, so a
  // spoken line never comes from it (measured: with it, four in five calm lines were chronicle prose).
  const reg = colloq ? model.registers.colloquial : (model.registers.plain ?? model.registers.formal);
  const R = colloq ? 'colloquial' : 'formal';
  const target = Math.max(1, Math.round(targetLength(s) * Math.exp((rng() - 0.5) * 0.7)));
  const out: string[] = [];
  // 5. the act, said first (a grunt is this alone)
  const mark = pickOf(ACT[R][intent.act], rng); out.push(...mark.split(' '));
  if (target <= out.length + 1) return finish(out, intent, target);
  if (rng() < 0.2 + 0.5 * s.closeness * (1 - s.urgency) + 0.4 * s.rank * (1 - s.urgency)) {
    const pool = s.rank > 0.6 && s.closeness < 0.6 ? ADDRESS.senior : s.closeness > 0.6 ? ADDRESS.close : ADDRESS.plain;
    out.push(...pickOf(pool, rng).split(' '));
  }
  // 3. the order of the thought, as a row of function words and content slots
  const used = new Set(out); const tw = topicWords.filter((w) => !used.has(w));
  let a = '<s>', b = '<s>', reasoned = false, run = 0; const bodyStart = out.length; const row: string[] = [];
  // a new sentence is a real boundary: he finishes one the way real sentences finish, then starts the next the way real sentences
  // start, so the seam is never two clauses glued together mid-shape (this is what wave 5 got wrong)
  let sentLen = 0, sentWant = sampleLens(reg, rng);
  while (row.length + bodyStart < 40) {
    const len = row.length, want = target - bodyStart;
    if (!reasoned && len >= Math.max(2, want / 2) && rng() < 0.7 * Math.max(s.fear, s.need * 0.8)) { row.push('!' + pickOf(REASON[R], rng)); reasoned = true; a = b; b = 'C'; continue; } // fear and need: he explains himself
    // a new sentence, but only if he still has something to say and is not in a hurry
    if (sentLen >= sentWant && len > 0 && len < want && s.urgency < 0.7 && rng() < 0.5 + 0.3 * Math.max(s.fear, s.need)) {
      row.push('.'); a = '<s>'; b = '<s>'; sentLen = 0; sentWant = sampleLens(reg, rng); continue;
    }
    const stopBoost = len === 0 ? 0 : len < want ? 0 : Math.exp(0.9 * (len - want + 1));
    const key = a + ' ' + b;
    const sk = (k: string) => (reg.skeleton[k] ?? reg.skeleton['<s> <s>']);
    // the order is learned over two-token PHRASES, not single words, so a clause is a shape the text actually uses;
    // once he has said as much as he meant to, single tokens take over so the length still comes from his state
    const pair = reg.sk2 && reg.sk2[key] && len < want ? pickW(reg.sk2[key], rng) : null;
    let cand: string[] = pair ? pair.split(' ') : [];
    if (!cand.length) { const nx = pickW(sk(key), rng, (k) => (k === '</s>' ? stopBoost : 1)); if (nx) cand = [nx]; }
    if (!cand.length || cand[0] === '</s>') break;
    let stop = false;
    for (const next of cand) {
      if (next === '</s>') { stop = true; break; }
      // a clause has a head: no more than two glue words in a row (design choice, not a measured result)
      if (next !== 'C' && run >= 2) { row.push('C'); a = b; b = 'C'; run = 0; continue; }
      row.push(next); a = b; b = next; run = next === 'C' ? 0 : run + 1; sentLen++;
    }
    if (stop) break;
    if (len + 1 >= want && s.urgency > 0.7 && rng() < 0.5) break; // a hurried man cuts himself off
  }
  // 4. the content: each slot takes a word that follows the function word on its left AND precedes the one on its right (both learned), the first slot carrying the topic
  let content = 0, twUsed = 0, prevWord: string | null = null;
  for (let i = 0; i < row.length; i++) {
    const t = row[i];
    if (t[0] === '!') { out.push(t.slice(1)); continue; }
    if (t !== 'C') { out.push(t); prevWord = null; continue; }
    const left = i === 0 ? '<s>' : row[i - 1] === 'C' ? '<s>' : row[i - 1][0] === '!' ? '<s>' : row[i - 1];
    const right = i + 1 >= row.length ? '</s>' : row[i + 1] === 'C' || row[i + 1][0] === '!' ? 'C' : row[i + 1];
    const L = reg.fill[left] ?? {}, Rr = reg.fillR[right] ?? {};
    let word: string | null = null;
    // what he means to talk about: the first slot, then at most one topic word per four words said, so a long line answers the subject instead of reciting a list of it (design choice, not a measured result)
    if (tw.length && (twUsed === 0 ? rng() < 0.9 : content >= 4 * twUsed && rng() < 0.15 + 0.35 * s.need)) { const c = tw.filter((x) => !used.has(x)); if (c.length) { word = pickOf(c, rng); twUsed++; } }
    if (!word) {
      const both: Counts = {}; for (const k in L) if (Rr[k] && !used.has(k)) both[k] = L[k] * Rr[k];
      const jn = prevWord && reg.join?.[prevWord] ? reg.join[prevWord] : null;
      const joined: Counts = {}; if (jn) for (const k in both) if (jn[k]) joined[k] = both[k] * jn[k];
      word = pickW(joined, rng) ?? pickW(both, rng) ?? pickW(L, rng, (k) => (used.has(k) ? 0 : 1)) ?? pickW(Rr, rng, (k) => (used.has(k) ? 0 : 1)) ?? pickW(reg.pool, rng, (k) => (used.has(k) ? 0 : 1));
    }
    if (!word) continue; out.push(word); used.add(word); content++; prevWord = word;
  }
  const flat = out.flatMap((x) => x.split(' ')).filter(Boolean);
  const funcAll = new Set([...model.registers.colloquial.func, ...model.registers.formal.func]);
  const skBoth = [model.registers.colloquial.skeleton, model.registers.formal.skeleton];
  repairJoins(flat, reg, rng, funcAll);
  return finish(repairFrames(flat, reg, rng, used, { func: [...funcAll], sk: skBoth }), intent, target);
}

/**
 * Every run of three small words in the line has to be a run the text uses. Where it is not, the third one is replaced by a content
 * word the text puts in that place, or dropped if there is none. This is applied at the surface, after the line is built, because the
 * seams (act word then address, one sentence then the next) are places where the skeleton never saw the three words together.
 * Idea: a clause has a head (no long run of glue words), and the vocabulary for breaking the run is the text's own.
 */
function repairFrames(out: string[], reg: Register, rng: () => number, used: Set<string>, both?: { func: string[]; sk: Register['skeleton'][] }): string[] {
  const func = new Set(both ? both.func : reg.func);
  const known = (a: string, b: string, c: string) => !!(reg.skeleton[a + ' ' + b]?.[c] || (both ? both.sk.some((k) => k[a + ' ' + b]?.[c]) : false));
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let i = 2; i < out.length; i++) {
      if (!func.has(out[i - 2]) || !func.has(out[i - 1]) || !func.has(out[i])) continue;
      if (known(out[i - 2], out[i - 1], out[i])) continue;
      const left = out[i - 1], right = i + 1 < out.length ? out[i + 1] : '</s>';
      const L = reg.fill[left] ?? {}, Rr = reg.fillR[right] ?? {};
      const both: Counts = {};
      for (const k in L) if (Rr[k] && !func.has(k) && !used.has(k)) both[k] = L[k] * Rr[k];
      const one: Counts = {};
      for (const k in L) if (!func.has(k) && !used.has(k)) one[k] = L[k];
      const w = pickW(both, rng) ?? pickW(one, rng);
      if (w) { out[i] = w; used.add(w); } else { out.splice(i, 1); i--; }
      changed = true;
    }
    if (!changed) break;
  }
  return out;
}



const nextCache = new WeakMap<Register, Record<string, Record<string, number>>>();
/** inverted fillR: for each content word, the small words the text puts directly after it */
function nextWords(reg: Register): Record<string, Record<string, number>> {
  let t = nextCache.get(reg); if (t) return t;
  t = {};
  for (const f in reg.fillR) for (const c in reg.fillR[f]) { const cw = Number(c); (t[cw] ??= {})[f] = (t[cw][f] ?? 0) + reg.fillR[f][cw]; }
  nextCache.set(reg, t); return t;
}


/**
 * A content word followed by a small word the text never puts after it. The small word is the one that moves: it is replaced by a small
 * word the text does put after that content word. The content word, and with it the subject, is never touched. Small words carry the
 * grammar, so this is only done where the learned evidence names an alternative, and the small-word runs are repaired again afterwards.
 */
function repairJoins(out: string[], reg: Register, rng: () => number, func: Set<string>): void {
  const next = nextWords(reg);
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i];
    if (func.has(a) || !func.has(b)) continue;
    if (reg.fill[a]?.[b] || reg.fillR[b]?.[a] || reg.skeleton[a]?.[b]) continue;
    const c = next[a]; if (!c) continue;
    const w = pickW(c, rng);
    if (w) out[i] = w;
  }
}


/** which builder speech uses. Off by default: the left-to-right walk was built and measured (see NOOR-BRAIN-THOUGHT.md wave 11) and loses length and subject control, so the slot builder stays the one speech uses. Turn it on only to re-run that comparison. */
let walkOn = false;
export const setWalk = (v: boolean) => { walkOn = v; };

const bloomCache = new WeakMap<ThoughtModel, Uint8Array | null>();
function bloomBits(m: ThoughtModel): Uint8Array | null {
  let b = bloomCache.get(m); if (b !== undefined) return b;
  if (!m.bloom6) { bloomCache.set(m, null); return null; }
  const bin = atob(m.bloom6); b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  bloomCache.set(m, b); return b;
}
function copiesRun(m: ThoughtModel, words: string[]): boolean {
  const bits = bloomBits(m); if (!bits || words.length < 6) return false;
  const B = bits.length * 8;
  for (let i = 0; i + 6 <= words.length; i++) {
    const g = words.slice(i, i + 6).join(' ');
    let hit = true;
    for (const sd of [0, 7919, 104729]) {
      let a = (0x811c9dc5 ^ sd) >>> 0;
      for (const ch of g) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
      const pos = a % B; if (!((bits[pos >> 3] >> (pos & 7)) & 1)) { hit = false; break; }
    }
    if (hit) return true;
  }
  return false;
}

/**
 * The same thought, built the other way: left to right, each word chosen from the word actually in front of it, using the learned
 * table of what the text puts after each word. The pairs are therefore pairs the text has, by construction, which the slot builder
 * could not promise. Length still comes from the state, the subject is steered in by weight, and a word that would complete six words
 * of a training sentence is refused, so nothing he says is a stored line.
 * Idea: the chain rule of the word n-gram model (Jelinek and Mercer 1980), used as a generator rather than as a judge.
 */
function thinkWalk(model: ThoughtModel, intent: Intent, s: Stance, seed: number, topicWords: string[] = []): Utterance | null {
  const rng = makeRng(hashInts(seed, 7171));
  // the player is the king: the register to him is formal whatever the closeness (Deference.ts). Closeness warms what he dares to
  // say, never the register.
  const colloq = !s.toKing && rng() < 0.15 + 0.8 * s.closeness - 0.25 * s.rank;
  const reg = colloq ? model.registers.colloquial : (model.registers.plain ?? model.registers.formal);
  const nxt = reg.next; if (!nxt) return null;
  const R: 'colloquial' | 'formal' = colloq ? 'colloquial' : 'formal';
  const target = Math.max(1, Math.round(targetLength(s) * Math.exp((rng() - 0.5) * 0.7)));
  const out: string[] = pickOf(ACT[R][intent.act], rng).split(' ');
  if (target <= out.length + 1) return finish(out, intent, target);
  if (rng() < 0.2 + 0.5 * s.closeness * (1 - s.urgency) + 0.4 * s.rank * (1 - s.urgency)) {
    const pool = s.rank > 0.6 && s.closeness < 0.6 ? ADDRESS.senior : s.closeness > 0.6 ? ADDRESS.close : ADDRESS.plain;
    const first = out[out.length - 1];
    const usable = pool.filter((a) => nxt[first]?.[a.split(' ')[0]] || reg.fill[first]?.[a.split(' ')[0]]);
    if (usable.length) out.push(...pickOf(usable, rng).split(' '));
  }
  const used = new Set(out);
  const tw = topicWords.filter((w) => !used.has(w));
  let twUsed = 0;
  while (out.length < 40) {
    const cur = out[out.length - 1];
    const cands = nxt[cur]; if (!cands) break;
    const over = out.length - target;
    if (rng() < (over >= 0 ? 1 - Math.exp(-0.9 * (over + 1)) : 0.02)) break;
    const c: Counts = {};
    const wantSubject = tw.length > 0 && twUsed === 0 && out.length >= 2;
    for (const k in cands) {
      let w = cands[k];
      if (used.has(k)) w *= 0.08;
      if (tw.includes(k)) { if (wantSubject) w *= 8; else if (twUsed > Math.floor(out.length / 4)) w = 0; }
      else if (wantSubject && nxt[k] && !tw.some((x) => nxt[k]![x])) w *= 0.25;
      if (w > 0) c[k] = w;
    }
    const nx = pickW(c, rng); if (!nx) break;
    if (copiesRun(model, [...out, nx])) break;
    out.push(nx); used.add(nx); if (tw.includes(nx)) twUsed++;
    if (s.urgency > 0.7 && out.length >= target) break;
  }
  return finish(out, intent, target);
}

const seenCache = new WeakMap<ThoughtModel, Set<string>>();
/** the hashes of the training sentences, so a line that is one of them can be rejected (no stored lines, even by accident) */
function seenHashes(m: ThoughtModel): Set<string> { let s = seenCache.get(m); if (!s) { s = new Set(m.seen ?? []); seenCache.set(m, s); } return s; }
const normHash = (text: string): string => {
  let a = 0x811c9dc5;
  for (const ch of text.replace(/؟/g, ' ؟').split(/\s+/).filter(Boolean).join(' ')) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return a.toString(16);
};

/**
 * An utterance he could actually say: the same state and seed always give the same line, but a line that turns out to be one of the
 * training sentences is thrown away and the next draw is taken. The everyday-speech tables are small enough that a whole sentence can
 * come back word for word, which would break the rule that nothing he says is a stored line.
 */
export function think(model: ThoughtModel, intent: Intent, s: Stance, seed: number, topicWords: string[] = []): Utterance | null {
  const seen = seenHashes(model);
  const walk = walkOn ? thinkWalk(model, intent, s, seed, topicWords) : null;
  if (walk && !seen.has(normHash(walk.text))) return walk;
  for (let attempt = 0; attempt < 20; attempt++) {
    const u = thinkOnce(model, intent, s, hashInts(seed, attempt, 61), topicWords);
    // a line for the player that carries a street word is not a line for the player: it is thrown away and the next draw taken
    if (u && s.toKing && registerOf(u.text) === 'everyday') continue;
    if (u && !seen.has(normHash(u.text))) return u;
  }
  return null;
}

function finish(out: string[], intent: Intent, target: number): Utterance | null {
  if (out.length === 0) return null;
  const text = out.join(' ').replace(/ ([؟?!.،])/g, '$1');
  return { text, words: out.length, meaning: intent, target, fragment: out.length < target };
}
