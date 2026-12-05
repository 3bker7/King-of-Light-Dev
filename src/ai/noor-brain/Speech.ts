/**
 * Speech: turns a Meaning into the words one particular person would use, and
 * turns the king's typed words into a Meaning.
 *
 * NEW FILE. Imports NoorBrain, Dialogue. No dependencies, runs in a browser,
 * tens of microseconds per line, no model file to download, no server.
 *
 * WHAT THIS IS, PLAINLY. It is NOT a trained language model. It is a weighted
 * grammar: a small set of phrase options per slot, each tagged with the
 * speaking-style features it suits, picked by a seeded draw whose weights come
 * from the speaker. The reasons it is built this way, with the cost of each
 * alternative, are in docs/NOOR-BRAIN-LANGUAGE.md.
 *
 * SOURCES FOR EACH PART
 *  - Content then wording: Reiter and Dale, Building NLG Systems (see Dialogue.ts).
 *  - Personality to wording: parameters such as verbosity, directness, hedging,
 *    formality and emphasis are the style dimensions Mairesse and Walker map
 *    personality onto in "Trainable generation of Big-Five personality styles",
 *    ACL 2008, https://aclanthology.org/P08-1020.pdf. We borrow the dimensions,
 *    not their trained values: no corpus exists for this game, so the mapping
 *    from a trait to a weight below is AUTHORED (design choice, not measured).
 *  - How polite or blunt: Brown and Levinson, Politeness (1987): the weight of a
 *    face-threatening act is distance + power + size of the imposition, and the
 *    larger it is the more indirect and respectful the speaker becomes.
 *    Strategies: bald, positive politeness, negative politeness, off-record.
 *    https://pure.mpg.de/rest/items/item_64421/component/file_2225570/content
 *  - Speakers pick up each other's wording: interactive alignment, Pickering
 *    and Garrod 2004, https://www.cambridge.org/core/journals/behavioral-and-brain-sciences/article/abs/toward-a-mechanistic-psychology-of-dialogue/83442BA495E0D5F81BDB615E4109DBD2
 *    (priming of recently heard forms). Used in hear() and the `heard` boost.
 *  - A personal way of speaking: each person gets a fixed seeded preference
 *    over every phrase option (idiolect). That personal weight is authored: a
 *    design choice, not a measure of how real idiolects vary.
 *
 * AUTHORED: all weights in STYLE_GAIN, IDIOLECT_RANGE, ALIGN_GAIN, and every
 * phrase option and its feature tags.
 */
import { hashInts, makeRng } from './NoorBrain';
import { fearOf } from './Morals';
import { distanceOf } from './Closeness';
import { deferenceOf, PLAYER_STANDING } from './Deference';
import { dim, trustOf, respectOf, newMind, KING, type Mind, type Meaning, type Act, type Topic, type Context, respond, applyMeaning, TOPICS } from './Dialogue';

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);
const u01 = (v: number) => (v + 1) / 2;

export type Feature = 'formal' | 'direct' | 'warm' | 'verbose' | 'hedge' | 'pious' | 'heat' | 'respect' | 'insolent';
export type Strategy = 'bald' | 'positive' | 'negative' | 'off_record';

export interface Voice {
  features: Record<Feature, number>;
  strategy: Strategy;
  /** Brown and Levinson weight of the act: (distance + power + imposition) / 3 */
  weight: number;
  distance: number;
  power: number;
  imposition: number;
  respect: number;
}

const IMPOSITION: Record<Act, number> = {
  greet: 0.05, thank: 0.05, praise: 0.1, inform: 0.15, agree: 0.15, ask: 0.3, concede: 0.3, offer: 0.3, promise: 0.4,
  petition: 0.7, complain: 0.6, refuse: 0.7, warn: 0.7, threaten: 0.95, insult: 0.9,
};

/**
 * The speaker's voice toward this listener in this situation. Everything is
 * derived, nothing picked from a pool. Register follows from: respect for the
 * listener (Morals.respectFor, not trust), distance, the speaker's own norm of
 * formality (culture tightness), his boldness, and how afraid he is. Insolence
 * needs low respect AND boldness AND little fear, so one character is insolent
 * to some listeners and respectful to others.
 */
export function voiceOf(m: Mind, listenerId: number, listenerStanding: number, meaning: Meaning): Voice {
  // the player is the top of the world whatever the kingdom's standing reads, and the register to him is formal whatever the closeness;
  // what falls when the king is failing is the deference he is given, which shows in insolence and in how much is said (Deference.ts)
  const toKing = listenerId === KING;
  const deference = toKing ? deferenceOf(m, listenerStanding) : 1;
  if (toKing) listenerStanding = PLAYER_STANDING;
  const trust = trustOf(m, listenerId);
  const respect = respectOf(m, listenerId, listenerStanding);
  const distance = distanceOf(m, listenerId); // closeness is its own axis (Closeness.ts); trust does not stand in for it
  const pd = dim(m, 'powerDistance');
  const power = clamp01((listenerStanding - 0.5 * m.standing) * (0.4 + 0.8 * pd));
  const imposition = IMPOSITION[meaning.act] * (0.5 + 0.5 * meaning.amount);
  const weight = (distance + power + imposition) / 3;
  const warmth = clamp01(0.4 * u01(m.traits.generosity) + 0.3 * dim(m, 'hospitality') + 0.3 * u01(trust) - 0.5 * clamp01(m.grudge[listenerId] ?? 0));
  const timid = meaning.candor === 'softened' || meaning.candor === 'pleasing_guilty';
  let strategy: Strategy = weight < 0.25 ? 'bald' : warmth > 0.55 && weight < 0.5 ? 'positive' : weight < 0.7 ? 'negative' : 'off_record';
  if (timid && (strategy === 'bald' || strategy === 'positive')) strategy = 'negative'; // the honest but timid man goes round it
  const cultureVoice = m.culture.voice;
  const heat = clamp01((m.grudge[listenerId] ?? 0) + (meaning.act === 'insult' || meaning.act === 'threaten' ? 0.4 : 0) + (cultureVoice === 'argue' ? 0.15 : 0));
  const fear = fearOf(pd, listenerStanding, trust);
  const insolent = clamp01((1 - respect) * (0.4 + 0.6 * m.boldness) * (1 - fear) * deference);
  const formalRaw = clamp01(0.35 * respect + 0.25 * weight + 0.2 * (1 - u01(m.traits.sociability)) + 0.2 * dim(m, 'tightness') + (cultureVoice === 'petition' ? 0.1 : 0) + (meaning.sincere ? 0 : 0.1) - 0.3 * insolent);
  const features: Record<Feature, number> = {
    // to the player the register is formal whatever the closeness or the contempt: closeness warms, it does not drop the register
    formal: toKing ? Math.max(0.75, formalRaw) : formalRaw,
    direct: clamp01((strategy === 'bald' ? 0.9 : strategy === 'positive' ? 0.6 : strategy === 'negative' ? 0.3 : 0.1) * 0.7 + 0.3 * u01(m.traits.honesty) + (cultureVoice === 'argue' ? 0.1 : 0) + 0.2 * (m.boldness - 0.5)),
    warm: warmth,
    verbose: clamp01(0.5 * u01(m.traits.sociability) + 0.3 * dim(m, 'hospitality') + 0.2 * (cultureVoice === 'silent' ? 0 : 0.5) - (cultureVoice === 'silent' ? 0.2 : 0)),
    hedge: clamp01(0.5 * dim(m, 'uncertaintyAvoidance') + 0.5 * (strategy === 'negative' || strategy === 'off_record' ? 1 : 0.2) + (timid ? 0.2 : 0)),
    pious: clamp01(u01(m.traits.piety) * (0.5 + 0.5 * dim(m, 'tightness'))),
    heat,
    respect,
    insolent,
  };
  return { features, strategy, weight, distance, power, imposition, respect };
}

// ------------------------------------------------------------------ lexicon
// LANGUAGE. The game's own text is Arabic (index.html lang="ar" dir="rtl", every string in
// src/game/strings.ts, names in src/game/names.ts, ConversationLine.textAr), so characters
// speak Arabic. Written without vowel marks, as the game's own strings are, so case endings
// do not show. These phrases were written by the model builder, not by a native speaker:
// a native speaker should review them (see docs/NOOR-BRAIN-LANGUAGE.md, limits).
// Gender markers: {g:m|f} follows the grammatical gender of the topic noun,
// {s:m|f} follows the speaker's own gender.

interface Opt { t: string; a: Partial<Record<Feature, number>> }
const o = (t: string, a: Partial<Record<Feature, number>> = {}): Opt => ({ t, a });

const ADDRESS_KING: Opt[] = [
  o('يا صاحب الجلالة', { formal: 1.2, respect: 1 }), o('يا مولاي', { formal: 0.4, warm: 0.5, respect: 0.6 }), o('يا مولانا', { formal: 0.8, respect: 0.8 }),
  o('يا سيدي', { warm: 0.4, respect: 0.3 }), o('يا هذا', { respect: -1.2, heat: 0.5, insolent: 1.2 }), o('', { direct: 0.6, heat: 0.4, respect: -0.4 }),
];
const ADDRESS_PEER: Opt[] = [
  o('يا صديقي', { warm: 1 }), o('يا أخي', { warm: 0.7, pious: 0.4 }), o('يا جاري', { warm: 0.2, formal: 0.2 }), o('يا سيدي', { formal: 1, respect: 0.8 }),
  o('يا هذا', { respect: -1.2, insolent: 1.2, heat: 0.4 }), o('', { direct: 0.7, heat: 0.4 }),
];
const OPENER: Opt[] = [
  o('السلام عليكم،', { pious: 1.2, formal: 0.4, warm: 0.3, respect: 0.4 }), o('حسناً،', { direct: 0.4, formal: -0.6 }), o('اسمع،', { direct: 0.8, heat: 0.4, formal: -0.5, respect: -0.6, insolent: 0.5 }),
  o('مع كل الاحترام،', { formal: 1, hedge: 0.7, respect: 0.8 }), o('إن سمحتَ،', { hedge: 1, formal: 0.6, respect: 0.5 }), o('', { direct: 0.3, verbose: -0.8 }), o('بصراحة،', { direct: 0.6, warm: 0.2 }),
];
const HEDGE: Opt[] = [o('في ظني،', { hedge: 1 }), o('على ما أرى،', { hedge: 0.7 }), o('', { direct: 0.8, hedge: -0.8 }), o('أعلم يقيناً،', { direct: 1, hedge: -0.5 })];
const TAIL: Opt[] = [
  o('إن شاء الله.', { pious: 1.3 }), o('والله.', { pious: 1, heat: 0.4, direct: 0.3 }), o('وهذه هي الحقيقة.', { direct: 0.7, heat: 0.2 }), o('', { verbose: -1 }),
  o('حفظك الله.', { pious: 1, warm: 0.7, formal: 0.3, respect: 0.4 }), o('أقولها لك كصديق.', { warm: 1, verbose: 0.4 }),
];
const STANCE_GOOD: Opt[] = [o('{g:عادل|عادلة}', { formal: 0.3 }), o('{g:منصف|منصفة}', { formal: 0.6, pious: 0.3 }), o('نعمة', { pious: 0.7, warm: 0.4 }), o('{g:جيد|جيدة}', { formal: -0.4, direct: 0.3 })];
const STANCE_BAD: Opt[] = [o('{g:ثقيل|ثقيلة}', { formal: 0.2 }), o('{g:ظالم|ظالمة}', { formal: 0.6, heat: 0.5 }), o('عبء علينا', { warm: 0.3, hedge: 0.4 }), o('{g:خانق|خانقة}', { heat: 1 }), o('{g:لا يُحتمل|لا تُحتمل}', { hedge: 0.5, pious: 0.3 })];
const STANCE_MID: Opt[] = [o('لا هذا ولا ذاك', { hedge: 0.7 }), o('{g:كما كان|كما كانت}', { formal: 0.2 }), o('{g:يصعب الحكم عليه|يصعب الحكم عليها}', { hedge: 1 })];

/** Topic nouns: text, and whether grammatically feminine (non-human plurals take the feminine singular). */
const TOPIC_NOUN: Record<Topic, { t: string; f: boolean }[]> = {
  tax: [{ t: 'الضريبة', f: true }, { t: 'ما يأخذه الجابي', f: false }, { t: 'الخراج', f: false }],
  wages: [{ t: 'الأجور', f: true }, { t: 'أجر اليوم', f: false }, { t: 'الرواتب', f: true }],
  food: [{ t: 'الخبز', f: false }, { t: 'الطعام', f: false }, { t: 'القمح', f: false }],
  safety: [{ t: 'الطرق', f: true }, { t: 'الأمن', f: false }, { t: 'الحراسة', f: true }],
  justice: [{ t: 'العدل', f: false }, { t: 'القضاء', f: false }, { t: 'المحكمة', f: true }],
  trade: [{ t: 'السوق', f: false }, { t: 'التجارة', f: true }, { t: 'القوافل', f: true }],
  land: [{ t: 'الأرض', f: true }, { t: 'حقولنا', f: true }, { t: 'الأراضي', f: true }],
  kin: [{ t: 'أسرتي', f: true }, { t: 'بيتي', f: false }, { t: 'أولادي', f: false }],
  faith: [{ t: 'الدين', f: false }, { t: 'المسجد', f: false }, { t: 'صلاتنا', f: true }],
  pact: [{ t: 'الاتفاق', f: false }, { t: 'هذا الحلف', f: false }, { t: 'ما اتفقنا عليه', f: false }],
  king: [{ t: 'الملك', f: false }, { t: 'حكم الملك', f: false }, { t: 'صاحب الجلالة', f: false }],
  general: [{ t: 'الأحوال', f: true }, { t: 'الأمور', f: true }, { t: 'حال البلد', f: false }],
};
const AMOUNT = (a: number): string => (a < 0.25 ? 'قليلاً' : a < 0.6 ? 'بعضاً' : 'الكثير');

/** Core clause per act. {T} topic noun, {S} stance word, {A} amount word. */
const CORE: Record<Act, Opt[]> = {
  greet: [o('حياك الله', { warm: 1, pious: 0.4 }), o('أهلاً بك', { warm: 0.6, formal: 0.2 }), o('أسلّم عليك', { formal: 1 }), o('جئتَ إذن', { direct: 0.8, heat: 0.3, warm: -0.5, respect: -0.5 })],
  thank: [o('أنا {s:ممتن|ممتنة} لك على {T}', { warm: 1, formal: 0.3 }), o('أحسنتَ إليّ في {T}', { warm: 0.7, direct: 0.4 }), o('لن أنسى لك {T}', { warm: 0.8, pious: 0.3 })],
  praise: [o('{T} {S}، وهذا من فضلك', { formal: 0.5, respect: 0.5 })],
  inform: [o('{T} {S}', { direct: 0.7 }), o('أما {T} {g:فهو|فهي} {S}', { verbose: 0.8 }), o('أرى أن {T} {S}', { hedge: 0.8 })],
  agree: [o('نعم، {T} {S}', { direct: 0.6, warm: 0.3 }), o('نحن على رأي واحد في {T}', { warm: 0.8, formal: 0.3 }), o('لا أخالفك في {T}', { hedge: 0.8 })],
  ask: [o('ماذا ستفعل بشأن {T}؟', { direct: 0.8 }), o('هل لي أن أسأل عمّا تنوي في {T}؟', { formal: 1, hedge: 0.7, respect: 0.5 })],
  concede: [o('أستطيع أن أتنازل {A} في {T} إن تنازلتَ {A} أيضاً', { direct: 0.4, formal: 0.2 }), o('حسناً، {A} في {T} ولا أكثر', { direct: 0.6, heat: 0.2 }), o('قد أتحمل {A} في {T} إن شئتَ', { formal: 0.8, hedge: 0.6, respect: 0.4 })],
  offer: [o('أقدّم {A} من أجل {T}', { direct: 0.7 }), o('دعني أعطي {A} في {T}', { warm: 0.9 })],
  promise: [o('أعطيك كلمتي في {T}', { formal: 0.5, pious: 0.4 }), o('سيكون لك {A} في {T}، أقسم', { pious: 0.8, direct: 0.6 }), o('سأحلّ أمر {T}، لك كلمتي', { warm: 0.5 })],
  petition: [o('أطلب {A} في {T}، {g:فهو|فهي} {S}', { direct: 0.6, formal: 0.2 }), o('جئتك بشكوى في {T}، وهو شأن {S}', { formal: 1, hedge: 0.4, respect: 0.6 }), o('لا يمكننا أن نستمر في {T} هكذا، {g:إنه|إنها} {S}', { heat: 0.8, direct: 0.5 }), o('عذراً على الطلب، هل يمكن تخفيف {T}؟', { formal: 1, hedge: 1, direct: -0.5, respect: 0.8 })],
  complain: [o('{T} {S}، ولا أحد يسمع', { heat: 1, direct: 0.7 }), o('عندي كلام في {T}', { hedge: 1, direct: -0.7 }), o('لا أستطيع السكوت عن {T}، {g:فهو|فهي} {S}', { heat: 0.6, verbose: 0.4 })],
  refuse: [o('لا، ليس في {T}', { direct: 1, heat: 0.4, respect: -0.3 }), o('{s:آسف|آسفة}، لا أستطيع الموافقة في {T}', { formal: 1, hedge: 0.7, respect: 0.7 }), o('هذا ما لا أقدر عليه في {T}', { direct: 0.5, formal: 0.3 }), o('يصعب أن أقول نعم في {T}', { hedge: 1, direct: -0.6 })],
  warn: [o('احذر في {T}', { hedge: 0.6, warm: 0.3 }), o('مصير {T} إلى سوء، فاحفظ كلامي', { heat: 0.8, direct: 0.5 })],
  threaten: [o('إن زدتَ في {T} فستجدنا قد رحلنا', { heat: 1, direct: 1, respect: -0.6 }), o('لا يسرني أن أرى ما سيحدث بسبب {T}', { hedge: 0.6, heat: 0.5, direct: -0.3 })],
  insult: [o('أنت لا تعرف شيئاً عن {T}', { heat: 1, direct: 1, formal: -0.8, insolent: 1, respect: -1 }), o('عجيب أمر {T} من رجل مثلك', { heat: 0.8, formal: -0.3, insolent: 0.8, respect: -0.8 })],
};

/** Gain on each affinity: a feature at 1 against an option's tag of 1 multiplies the weight by about e^(2.5). Authored. */
export const STYLE_GAIN = 2.5;
/** Range of the fixed personal preference for any one option: weight x e^(-r..r). Authored. */
export const IDIOLECT_RANGE = 0.9;
/** How strongly a recently heard phrase is favoured. Authored; capped at three hearings. Pickering and Garrod give the effect, not the size. */
export const ALIGN_GAIN = 0.35;

function idiolect(m: Mind, key: string): number {
  // a fixed number per (person, phrase), in -1..1
  const h = hashInts(m.id, ...Array.from(key).map((c) => c.charCodeAt(0)));
  return ((h % 2001) / 1000) - 1;
}

function pickOpt(m: Mind, v: Voice, slot: string, opts: readonly Opt[], rng: () => number): Opt {
  const w = opts.map((op) => {
    let s = 0;
    for (const f of Object.keys(op.a) as Feature[]) s += (op.a[f] ?? 0) * (v.features[f] - 0.5) * 2;
    const heard = Math.min(3, m.heard[slot + ':' + op.t] ?? 0);
    const said = m.said[slot + ':' + op.t] ?? 0; // variety: a person avoids saying the identical thing again and again (authored 0.3)
    return Math.exp(STYLE_GAIN * s * 0.5 + IDIOLECT_RANGE * idiolect(m, slot + ':' + op.t)) * (1 + ALIGN_GAIN * heard) / (1 + 0.3 * said);
  });
  const tot = w.reduce((a, b) => a + b, 0);
  let r = rng() * tot;
  for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; }
  return opts[opts.length - 1];
}

export interface Utterance { text: string; meaning: Meaning; voice: Voice; parts: string[] }

function fill(s: string, topicNoun: string, stanceWord: string, amount: number, topicFem: boolean, speakerFem: boolean): string {
  const out = s.replace(/\{T\}/g, topicNoun).replace(/\{S\}/g, stanceWord).replace(/\{A\}/g, AMOUNT(amount));
  return out
    .replace(/\{g:([^|}]+)\|([^}]+)\}/g, (_x, mm: string, ff: string) => (topicFem ? ff : mm))
    .replace(/\{s:([^|}]+)\|([^}]+)\}/g, (_x, mm: string, ff: string) => (speakerFem ? ff : mm));
}

/** Say a Meaning in this person's voice to this listener. Deterministic for (seed, speaker, listener, month, turn). */
export function say(m: Mind, listenerId: number, listenerStanding: number, meaning: Meaning, ctx: Context, turn = 0): Utterance {
  const rng = makeRng(hashInts(ctx.seed, m.id, listenerId, ctx.month, turn, 31));
  const v = voiceOf(m, listenerId, listenerStanding, meaning);
  const parts: string[] = [];
  const take = (slot: string, opts: readonly Opt[]): string => { const p = pickOpt(m, v, slot, opts, rng); parts.push(slot + ':' + p.t); return p.t; };
  const nouns = TOPIC_NOUN[meaning.topic];
  const noun = nouns[hashInts(m.id, TOPICS.indexOf(meaning.topic)) % nouns.length];
  const stanceOpts = meaning.stance > 0.25 ? STANCE_GOOD : meaning.stance < -0.25 ? STANCE_BAD : STANCE_MID;
  const bits: string[] = [];
  const opener = v.features.verbose > 0.3 || meaning.act === 'greet' ? take('opener', OPENER) : '';
  if (opener) bits.push(opener);
  const addr = take('address', listenerId === KING ? ADDRESS_KING : ADDRESS_PEER);
  if (addr) bits.push(addr + '،');
  if (v.strategy === 'negative' || v.strategy === 'off_record') { const h = take('hedge', HEDGE); if (h && meaning.act !== 'greet' && meaning.act !== 'thank' && meaning.act !== 'refuse') bits.push(h); }
  // he refers back to what was said before, when he has said it before to this listener
  if (meaning.recalls) bits.push(take('recall', RECALL));
  const stanceWord = take('stance', stanceOpts);
  const core = take('core:' + meaning.act, CORE[meaning.act]);
  bits.push(fill(core, noun.t, stanceWord, meaning.wants?.amount ?? meaning.offers?.amount ?? meaning.amount, noun.f, m.female));
  let tailText = '';
  if (v.features.verbose > 0.45 || v.features.pious > 0.6 || meaning.act === 'promise') tailText = take('tail', TAIL);
  let text = bits.join(' ').replace(/\s+،/g, '،').replace(/\s+/g, ' ').trim();
  if (tailText) text += '، ' + tailText;
  if (!/[.?!؟]$/.test(text)) text += '.';
  for (const p of parts) m.said[p] = (m.said[p] ?? 0) + 1;
  return { text, meaning, voice: v, parts };
}

const RECALL: Opt[] = [o('كما قلت لك من قبل،', { direct: 0.6, heat: 0.3 }), o('سبق أن حدثتك في هذا،', { formal: 0.6, hedge: 0.3 }), o('أعيد عليك ما قلته،', { heat: 0.5, verbose: 0.4 })];

/** The listener starts to echo what he heard (alignment). Call after say(). */
export function hear(listener: Mind, u: Utterance): void {
  for (const p of u.parts) listener.heard[p] = (listener.heard[p] ?? 0) + 1;
}

// ---------------------------------------------------------------- conversation

export interface Turn { speaker: number; text: string; meaning: Meaning; changes: string[] }

/**
 * Two characters talk. `a` speaks first. After each line the listener's
 * mind is changed by applyMeaning and the listener echoes what he heard.
 * The transcript carries the meaning of every line.
 */
export function converse(a: Mind, b: Mind, ctx: Context, turns = 4): Turn[] {
  const out: Turn[] = [];
  let speaker = a, listener = b, incoming: Meaning | null = null;
  for (let i = 0; i < turns; i++) {
    const meaning = respond(speaker, listener.id, incoming, { ...ctx, listenerStanding: listener.standing });
    const u = say(speaker, listener.id, listener.standing, meaning, ctx, i);
    const changes = applyMeaning(speaker, listener, meaning, ctx);
    hear(listener, u);
    out.push({ speaker: speaker.id, text: u.text, meaning, changes });
    incoming = meaning;
    [speaker, listener] = [listener, speaker];
  }
  return out;
}

// ------------------------------------------------------------- the king's words

const ACT_WORDS: [Act, RegExp][] = [
  ['threaten', /(\b(or else|i will punish|you will pay|i will take|i will hang|dare)\b|وإلا|سأعاقب|ستدفع|سأشنق)/],
  ['insult', /(\b(fool|liar|coward|worthless|dog|idiot)\b|غبي|كذاب|جبان|حقير|كلب)/],
  ['promise', /(\b(i promise|i swear|my word|you have my word|i will (lower|cut|reduce|give|build|pay|raise|fix))\b|أعدك|أقسم|وعد|كلمتي|سأخفض|سأرفع|سأعطي|سأبني|سأصلح)/],
  ['thank', /(\b(thank|grateful|well done)\b|شكرا|شكراً|أشكر|أحسنت)/],
  ['praise', /(\b(praise|admire|honou?r|respect you|good work)\b|أثني|أحترمك|عمل جيد|ما شاء الله)/],
  ['offer', /(\b(i offer|i can give|i give|take this|grant|reward|gift)\b|أقدم|أعطيك|أمنح|مكافأة|هدية)/],
  ['petition', /(\b(i ask you|i beg|help me|please)\b|أرجوك|ساعدني|أطلب)/],
  ['warn', /(\b(beware|careful|warn)\b|احذر|حذار|انتبه)/],
  ['greet', /(\b(peace|hello|greetings|good (morning|day|evening)|salaam|salam)\b|السلام|مرحبا|أهلا|صباح|مساء)/],
  ['ask', /(\?|؟|\b(what|how|why|do you|are you|will you|tell me|is it)\b|ماذا|كيف|لماذا|هل|أخبرني)/],
];
const TOPIC_WORDS: [Topic, RegExp][] = [
  ['tax', /(\b(tax|taxes|levy|collector|duty)\b|ضريب|خراج|جابي)/], ['wages', /(\b(wage|wages|pay|salary|paid|work)\b|أجر|راتب|رواتب)/], ['food', /(\b(food|bread|grain|hunger|harvest|famine)\b|خبز|طعام|قمح|جوع|حصاد|مجاعة)/],
  ['safety', /(\b(safe|safety|road|roads|watch|thief|thieves|crime)\b|أمن|طريق|طرق|حراسة|لص|جريمة)/], ['justice', /(\b(justice|judge|court|law|fair)\b|عدل|قاضي|محكمة|قانون)/], ['trade', /(\b(trade|market|caravan|merchant|price|prices)\b|تجارة|سوق|قافلة|تاجر|أسعار|سعر)/],
  ['land', /(\b(land|field|fields|plot|farm)\b|أرض|حقل|حقول|مزرعة)/], ['kin', /(\b(family|children|wife|son|daughter|household)\b|أسرة|عائلة|أولاد|زوجة|ابن)/], ['faith', /(\b(faith|mosque|prayer|god|pray)\b|دين|مسجد|صلاة|الله)/], ['pact', /(\b(pact|alliance|agreement|together)\b|اتفاق|حلف|تحالف)/],
];
const UP = /(\b(raise|increase|more|higher|build|better|give)\b|ارفع|زيادة|أكثر|أعلى|أبني|أعطي|سأرفع)/;
const DOWN = /(\b(lower|cut|reduce|less|fewer|ease|lift|forgive|end|stop)\b|اخفض|أخفض|خفض|أقل|أعفي|أوقف|ألغي|سأخفض)/;
const NEG = /(\b(not|no|never|don't|won't|cannot|can't)\b|(^|\s)لا\s|لن\s|ليس)/;

/**
 * Read the king's typed words into a Meaning. This is a keyword and pattern
 * reader, not language understanding. It handles acts, topics, a direction
 * (lower or raise), simple negation, and an amount ("a little", "10%", "half",
 * "much"). It will misread sarcasm, long sentences and anything outside these
 * words, and it says so in `why`: when nothing matches the act is `inform`, the
 * topic `general`, and the why says "not understood".
 */
export function parseKing(text: string): Meaning {
  const s = text.toLowerCase();
  const why: string[] = [];
  let act: Act = 'inform';
  let found = false;
  for (const [a, re] of ACT_WORDS) if (re.test(s)) { act = a; found = true; break; }
  let topic: Topic = 'general';
  for (const [t, re] of TOPIC_WORDS) if (re.test(s)) { topic = t; break; }
  let amount = 0.4;
  const pct = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).match(/(\d{1,3})\s*(%|percent|بالمئة|٪)/);
  if (pct) amount = clamp01(Number(pct[1]) / 100);
  else if (/(\b(a little|slightly|a bit)\b|قليلا|قليلاً)/.test(s)) amount = 0.15;
  else if (/(\bhalf\b|نصف)/.test(s)) amount = 0.5;
  else if (/(\b(much|greatly|a lot|all|double)\b|كثيرا|كثيراً|ضعف)/.test(s)) amount = 0.85;
  let stance = DOWN.test(s) ? -0.5 : UP.test(s) ? 0.5 : 0;
  if (NEG.test(s)) stance = -stance || -0.3;
  if (!found && topic === 'general') why.push('not understood: treated as plain information');
  else why.push(`read as ${act} about ${topic}, amount ${amount.toFixed(2)}`);
  const m: Meaning = { act, topic, stance, amount, sincere: true, why };
  if (act === 'promise') m.promise = { topic, amount, dueIn: 3 };
  if (act === 'offer') m.offers = { topic, amount };
  if (act === 'threaten') m.threatens = { kind: 'withhold', amount };
  return m;
}

/** The king talks to a character. One call: parse, respond, say, apply. */
export function kingSpeaks(king: { standing: number }, m: Mind, text: string, ctx: Context, kingMind?: Mind): { reply: Utterance; read: Meaning; changes: string[] } {
  const read = parseKing(text);
  const c = { ...ctx, listenerStanding: king.standing };
  const meaning = respond(m, KING, read, c);
  const reply = say(m, KING, king.standing, meaning, c, 0);
  // the king's line lands on the character, so it must change him
  const changes = kingMind ? applyMeaning(kingMind, m, read, c) : applyKingLine(m, read, c, king.standing);
  return { reply, read, changes };
}

/** The king need not have a Mind: his line is applied to the listener only. */
function applyKingLine(listener: Mind, line: Meaning, ctx: Context, kingStanding: number): string[] {
  const ghost = newMind(KING, ctx.seed, { standing: kingStanding });
  return applyMeaning(ghost, listener, line, ctx);
}
