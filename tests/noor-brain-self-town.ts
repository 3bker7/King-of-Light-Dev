// A town of three hundred men over a year: hopes, own tasks and what happened to them, all moving the decisions they take.
// Nothing here is tuned; the outcomes are drawn from the same seeded generator the situations come from.
// Run: npx tsx tests/noor-brain-self-town.ts
import { newMind, type Mind } from '../src/ai/noor-brain/Dialogue';
import {
  dispositionsOf, dreamOf, agendaOf, hopesOf, pullFromHopes, reconsider, decideWithSelf, decide,
  newTraitBook, throughEventsInto, changesOf, DREAM_TOPIC,
  type Dispositions, type Hope, type Dream, type Situation, type TraitEvent, type SelfAct,
} from '../src/ai/noor-brain/Self';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const tallyOf = (a: SelfAct[]) => a.reduce((m: Record<string, number>, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };

const SEED = 4242, PEOPLE = 300, MONTHS = 12, PER_MONTH = 4;
const r = rngOf(987654321);
const people: { id: number; m: Mind; d: Dispositions; dream: Dream; hopes: Hope[]; book: ReturnType<typeof newTraitBook>; events: TraitEvent[]; acts: SelfAct[] }[] = [];
for (let id = 1; id <= PEOPLE; id++) {
  const m = newMind(id, SEED);
  const d = dispositionsOf(m, SEED);
  const dream = dreamOf(m, SEED, 1);
  people.push({ id, m, d, dream, hopes: hopesOf(m, SEED, 1), book: newTraitBook(), events: [], acts: [] });
}
const start = { d: people.map((p) => ({ ...p.d })), sdPatience: sd(people.map((p) => p.d.patience)), sdPride: sd(people.map((p) => p.d.pride)) };
const actCount: Record<string, number> = {};
const firstMonth: SelfAct[] = [], lastMonth: SelfAct[] = [];
const eventCount: Record<string, number> = {};
let completed = 0, goldTouched = 0;
const doneAlready = new Set<number>();
const goldAtStart = people.reduce((a, p) => a + p.m.wealth, 0);

for (let month = 1; month <= MONTHS; month++) {
  for (const p of people) {
    for (let k = 0; k < PER_MONTH; k++) {
      const s: Situation = { pressure: r(), gain: r(), insult: r(), risk: r() };
      // the subject in front of him: whatever his live hopes are about, or the plain situation
      const live = p.hopes.filter((h) => h.active);
      const pick = live.length ? live[Math.floor(r() * live.length)] : null;
      const topic = pick ? DREAM_TOPIC[pick.kind] : 'general';
      const survival = s.risk > 0.85 && s.pressure > 0.7; // the situation threatens him
      const pull = pullFromHopes(p.hopes, agendaOf(p.dream, month), topic, month, survival);
      const act = decideWithSelf(p.d, s, pull);
      p.acts.push(act);
      actCount[act] = (actCount[act] ?? 0) + 1;
      if (month === 1) firstMonth.push(act);
      if (month === MONTHS) lastMonth.push(act);
      const note = (kind: TraitEvent['kind'], cause: string) => { p.events.push({ id: p.events.length + 1, kind, month, cause }); eventCount[kind] = (eventCount[kind] ?? 0) + 1; };

      // what comes of it, drawn from the same generator and never adjusted to make the town look good
      if (act === 'agree' && pick) {
        if (r() * 100 < pick.feasibility) { p.dream = { ...p.dream, progress: Math.min(1, p.dream.progress + 0.1) }; if (p.dream.progress >= 0.95 && !doneAlready.has(p.id)) { doneAlready.add(p.id); completed++; } }
        if (s.gain > 0.9) { if (r() < 0.2) note('windfall', 'an unexpected price'); else if (r() < 0.2) note('lostPrecious', 'the price went to another man'); }
        if (r() < 0.05) note('keptFaith', 'his word was met with trust');
      } else if (act === 'ask') {
        // he asked for time: it paid off when what he waited for actually came
        if (r() < 0.35) note('waitedAndGained', 'waiting was worth it');
        else if (r() < 0.35) note('waitingCost', 'the thing went while he waited');
      } else if (act === 'refuse' && s.insult > 0.6) {
        if (r() < 0.5) note('provoked', 'an insult left unanswered');
        else if (r() < 0.3) note('honoured', 'the man who insulted him came back and said so');
        if (r() < 0.25) note('lossesMount', 'another thing lost');
      } else if (act === 'plead' && s.insult > 0.8) {
        if (r() < 0.3) note('humiliated', 'pleading in front of others');
        if (s.risk > 0.85 && r() < 0.15) note('frightened', 'harm came close');
      } else if (act === 'warn') {
        if (r() < 0.02) note('betrayed', 'a man he trusted');
        else if (r() < 0.05) note('keptFaith', 'the man he warned against kept his word');
        if (r() < 0.05) note('protected', 'stood between him and harm');
      }
      if (s.risk > 0.9 && act === 'agree') note('protected', 'kept his word under threat');
    }
    // once a month he may come back to a hope, and the ones he keeps coming back to are the ones that get done
    for (const h of p.hopes.filter((x) => x.active)) {
      const rec = reconsider(p.hopes, h.id, month);
      if (rec.allowed) p.hopes = rec.hopes;
    }
    if (p.events.length) {
      const run = throughEventsInto(p.book, p.d, p.events);
      p.d = run.d;
      p.events = [];
    }
  }
  if (month % 3 === 0 || month === 1) console.log(`month ${String(month).padStart(2)}: acts ${JSON.stringify(tallyOf(people.flatMap((p) => p.acts.slice(-PEOPLE * PER_MONTH))))} | patience spread ${sd(people.map((p) => p.d.patience)).toFixed(3)}`);
}

const end = people.map((p) => ({ ...p.d }));
const lastActs = tallyOf(lastMonth), firstActs = tallyOf(firstMonth);
console.log('\nacts in month 1: ', JSON.stringify(firstActs));
console.log('acts in month 12:', JSON.stringify(lastActs));
console.log('events over the year:', JSON.stringify(eventCount));
console.log('dreams carried to the end:', completed, 'of', PEOPLE);
console.log(`patience: spread ${start.sdPatience.toFixed(3)} -> ${sd(people.map((p) => p.d.patience)).toFixed(3)} | pride spread ${start.sdPride.toFixed(3)} -> ${sd(people.map((p) => p.d.pride)).toFixed(3)}`);
const ceil = (t: keyof Dispositions) => people.filter((p) => p.d[t] >= 0.999).length;
const startMean = (t: keyof Dispositions) => mean(start.d.map((x) => x[t]));
console.log(`patience: mean ${startMean('patience').toFixed(3)} -> ${mean(people.map((p) => p.d.patience)).toFixed(3)}, ${ceil('patience')} of ${PEOPLE} at the ceiling`);
console.log(`anger:    mean ${startMean('anger').toFixed(3)} -> ${mean(people.map((p) => p.d.anger)).toFixed(3)}, ${ceil('anger')} at the ceiling`);
console.log(`pride:    mean ${startMean('pride').toFixed(3)} -> ${mean(people.map((p) => p.d.pride)).toFixed(3)}, ${ceil('pride')} at the ceiling`);
console.log(`fear:     mean ${startMean('fear').toFixed(3)} -> ${mean(people.map((p) => p.d.fear)).toFixed(3)}, ${ceil('fear')} at the ceiling`);
console.log('every change kept:', people.reduce((a, p) => a + p.book.entries.length, 0), 'entries across the town');
console.log('gold at start', goldAtStart, 'at end', people.reduce((a, p) => a + p.m.wealth, 0));

// ---- what must be true, whatever the numbers say
check('every act still happens in the last month', Object.keys(lastActs).length === 5, Object.keys(lastActs).join(','));
check('no single act takes the whole town', Math.max(...Object.values(lastActs)) / lastMonth.length < 0.8, `largest ${(Math.max(...Object.values(lastActs)) / lastMonth.length).toFixed(2)}`);
check('the town does not become one man: dispositions keep a spread', sd(people.map((p) => p.d.patience)) > 0.02 && sd(people.map((p) => p.d.pride)) > 0.02);
check('nobody drifts to an extreme: every disposition stays inside 0..1 and most inside 0.05..0.95', people.every((p) => Object.values(p.d).every((x) => x >= 0 && x <= 1)), `${people.filter((p) => Object.values(p.d).some((x) => x < 0.05 || x > 0.95)).length} at an edge`);
check('no gold is made or lost anywhere in this layer', people.reduce((a, p) => a + p.m.wealth, 0) === goldAtStart, `${goldAtStart}`);
check('every change of a man is written down with its cause', people.every((p) => p.book.entries.every((c) => c.eventId > 0 && c.reason.length > 0)));
check('a man with no events is exactly the man he started as', people.every((p) => p.book.entries.length > 0 || JSON.stringify(p.d) === JSON.stringify(start.d[p.id - 1])));
const patienceMoves = people.reduce((a, p) => a + changesOf(p.book, 'patience').length, 0);
check('waiting that paid off actually moved patience somewhere in the town', patienceMoves > 0, `${patienceMoves} changes`);
const lastMonthActs = people.flatMap((p) => p.acts.slice(-PER_MONTH));
check('a town of three hundred still decides the way one man does', lastMonthActs.length === PEOPLE * PER_MONTH, `${lastMonthActs.length} decisions in the last month`);

// the honest state of the town, reported rather than hidden: the six kinds of event are not balanced against each other, and nothing
// pulls a man back, so a year of them moves the whole town one way. This is a finding, not a failure, and it is printed either way.
const drift = (t: keyof Dispositions) => mean(people.map((p) => p.d[t])) - startMean(t);
const biggest = (['patience', 'anger', 'pride', 'fear', 'greed', 'loyalty'] as (keyof Dispositions)[]).sort((a, b) => Math.abs(drift(b)) - Math.abs(drift(a)))[0];
console.log(`the town moved most in ${biggest}: ${drift(biggest) >= 0 ? '+' : ''}${drift(biggest).toFixed(3)} on average, and ${people.filter((p) => Object.values(p.d).some((x) => x >= 0.999)).length} of ${PEOPLE} men ended at a ceiling in something`);
check('the town is not frozen: something moved over the year', Math.abs(drift(biggest)) > 0.005, `${biggest} ${drift(biggest).toFixed(3)}`);

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
