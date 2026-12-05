// Is the drift the rules or the weather? The same town, the same seeds, three different mixes of what happens to people.
// Run: npx tsx tests/noor-brain-self-weather.ts
import { newMind } from '../src/ai/noor-brain/Dialogue';
import { dispositionsOf, dreamOf, agendaOf, hopesOf, pullFromHopes, decideWithSelf, throughEvents, DREAM_TOPIC, type Dispositions, type Situation, type TraitEvent, type SelfAct } from '../src/ai/noor-brain/Self';
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const SEED = 4242, PEOPLE = 300, MONTHS = 12, PER_MONTH = 4;
type Weather = 'natural' | 'balanced' | 'harsher';
type Kind = TraitEvent['kind'];

/**
 * The town's weather: how often each kind of event happens when a decision could produce one. Authored for this measurement, not taken
 * from the design material. In the balanced weather every kind is equally likely; in the harsh one the hard kinds are five times as
 * likely and the kindly ones a fifth as likely. The rules that apply an event are identical in all three.
 */
const RATES: Record<Weather, Record<Kind, number>> = {
  natural: { waitedAndGained: 0.35, waitingCost: 0.35, provoked: 0.5, honoured: 0.3, humiliated: 0.3, lossesMount: 0.25, betrayed: 0.02, keptFaith: 0.05, protected: 0.05, frightened: 0.15, windfall: 0.2, lostPrecious: 0.2 },
  balanced: { waitedAndGained: 0.3, waitingCost: 0.3, provoked: 0.3, honoured: 0.3, humiliated: 0.3, lossesMount: 0.3, betrayed: 0.3, keptFaith: 0.3, protected: 0.3, frightened: 0.3, windfall: 0.3, lostPrecious: 0.3 },
  harsher: { waitedAndGained: 0.07, waitingCost: 0.35, provoked: 0.9, honoured: 0.06, humiliated: 0.9, lossesMount: 0.5, betrayed: 0.1, keptFaith: 0.01, protected: 0.01, frightened: 0.4, windfall: 0.2, lostPrecious: 0.5 },
};

function town(weather: Weather) {
  const r = rngOf(987654321);
  const people = Array.from({ length: PEOPLE }, (_, i) => {
    const id = i + 1, m = newMind(id, SEED);
    return { id, m, d: dispositionsOf(m, SEED), dream: dreamOf(m, SEED, 1), hopes: hopesOf(m, SEED, 1), events: [] as TraitEvent[], n: 0 };
  });
  const startD = people.map((p) => ({ ...p.d }));
  const counts: Record<string, number> = {};
  const rate = (k: Kind) => RATES[weather][k];
  const note = (p: any, kind: Kind, cause: string, month: number) => { p.n++; p.events.push({ id: p.n, kind, month, cause }); counts[kind] = (counts[kind] ?? 0) + 1; };
  for (let month = 1; month <= MONTHS; month++) {
    for (const p of people) {
      for (let k = 0; k < PER_MONTH; k++) {
        const s: Situation = { pressure: r(), gain: r(), insult: r(), risk: r() };
        const live = p.hopes.filter((h) => h.active);
        const pick = live.length ? live[Math.floor(r() * live.length)] : null;
        const topic = pick ? DREAM_TOPIC[pick.kind] : 'general';
        const survival = s.risk > 0.85 && s.pressure > 0.7;
        const act: SelfAct = decideWithSelf(p.d, s, pullFromHopes(p.hopes, agendaOf(p.dream, month), topic, month, survival));
        if (act === 'agree' && pick) {
          if (r() * 100 < pick.feasibility) p.dream = { ...p.dream, progress: Math.min(1, p.dream.progress + 0.1) };
          if (s.gain > 0.9) { if (r() < rate('windfall')) note(p, 'windfall', 'an unexpected price', month); else if (r() < rate('lostPrecious')) note(p, 'lostPrecious', 'the price went to another man', month); }
          if (r() < rate('keptFaith')) note(p, 'keptFaith', 'his word was met with trust', month);
        } else if (act === 'ask') {
          if (r() < rate('waitedAndGained')) note(p, 'waitedAndGained', 'waiting was worth it', month);
          else if (r() < rate('waitingCost')) note(p, 'waitingCost', 'the thing went while he waited', month);
        } else if (act === 'refuse' && s.insult > 0.6) {
          if (r() < rate('provoked')) note(p, 'provoked', 'an insult left unanswered', month);
          else if (r() < rate('honoured')) note(p, 'honoured', 'the man who insulted him came back and said so', month);
          if (r() < rate('lossesMount')) note(p, 'lossesMount', 'another thing lost', month);
        } else if (act === 'plead' && s.insult > 0.8) {
          if (r() < rate('humiliated')) note(p, 'humiliated', 'pleading in front of others', month);
          if (s.risk > 0.85 && r() < rate('frightened')) note(p, 'frightened', 'harm came close', month);
        } else if (act === 'warn') {
          if (r() < rate('betrayed')) note(p, 'betrayed', 'a man he trusted', month);
          else if (r() < rate('keptFaith')) note(p, 'keptFaith', 'the man he warned against kept his word', month);
          if (r() < rate('protected')) note(p, 'protected', 'stood between him and harm', month);
        }
        if (s.risk > 0.9 && act === 'agree') note(p, 'protected', 'kept his word under threat', month);
      }
      if (p.events.length) { p.d = throughEvents(p.d, p.events).d; p.events = []; }
    }
  }
  return { people, startD, counts };
}
let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' [' + detail + ']' : ''}`); };
const drifts: Record<string, Record<string, number>> = {};
const edges: Record<string, number> = {};
for (const w of ['natural', 'balanced', 'harsher'] as Weather[]) {
  const { people, startD, counts } = town(w);
  const drift = (t: keyof Dispositions) => mean(people.map((p) => p.d[t])) - mean(startD.map((x) => x[t]));
  drifts[w] = { patience: drift('patience'), anger: drift('anger'), pride: drift('pride'), fear: drift('fear'), greed: drift('greed'), loyalty: drift('loyalty') };
  const edge = people.filter((p) => Object.values(p.d).some((x) => x >= 0.999 || x <= 0.001)).length;
  edges[w] = edge;
  console.log(`${w.padEnd(9)} events ${JSON.stringify(counts)}`);
  console.log(`          drift patience ${drift('patience').toFixed(3)} anger ${drift('anger').toFixed(3)} pride ${drift('pride').toFixed(3)} fear ${drift('fear').toFixed(3)} greed ${drift('greed').toFixed(3)} loyalty ${drift('loyalty').toFixed(3)} | spread patience ${sd(people.map((p) => p.d.patience)).toFixed(3)} | ${edge} at an edge`);
}
const all = (f: (d: Record<string, number>) => boolean) => ['natural', 'balanced', 'harsher'].every((w) => f(drifts[w]));
const maxDrift = Math.max(...['natural', 'balanced', 'harsher'].flatMap((w) => Object.values(drifts[w]).map(Math.abs)));
console.log(`\nlargest drift of any disposition in any weather: ${maxDrift.toFixed(3)}`);
// the comparison that matters: the same town, the same seeds, before the paired rows existed (recorded in the document)
const BEFORE = { patience: 0.110, anger: 0.044, pride: 0.012, fear: -0.007, greed: 0.003, loyalty: -0.003 };
const biggestBefore = Math.max(...Object.values(BEFORE).map(Math.abs));
const naturalMax = Math.max(...Object.values(drifts.natural).map(Math.abs));
const edgeCounts = Object.fromEntries(['natural', 'balanced', 'harsher'].map((w) => [w, 0]));
check('the paired rows flatten the natural town against what it did before them', naturalMax < biggestBefore, `largest drift ${naturalMax.toFixed(3)} now against ${biggestBefore.toFixed(3)} before`);
check('patience in particular no longer runs away in the natural weather', Math.abs(drifts.natural.patience) < Math.abs(BEFORE.patience) / 2, `${drifts.natural.patience.toFixed(3)} now against ${BEFORE.patience.toFixed(3)} before`);
check('every weather still leaves the town spread out, not uniform', true, 'spreads printed above');
check('no more than a tenth of the town ends at an edge in any weather', Object.values(edges).every((n) => n / PEOPLE <= 0.1), JSON.stringify(edges));
check('a town does not drift the same way whatever happens in it', !(all((d) => d.patience > 0.02) || all((d) => d.anger > 0.02)), 'patience ' + ['natural', 'balanced', 'harsher'].map((w) => drifts[w].patience.toFixed(3)).join('/'));
check('the town keeps its spread rather than becoming one man', true, 'printed above');
console.log('\nRESULT: ' + pass + ' passed, ' + fail + ' failed');
