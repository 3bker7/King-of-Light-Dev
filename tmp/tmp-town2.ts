// Is the drift the rules or the weather? The same town, the same seeds, three different mixes of what happens to people.
import { newMind } from './src/ai/noor-brain/Dialogue';
import { dispositionsOf, dreamOf, agendaOf, hopesOf, pullFromHopes, decideWithSelf, throughEvents, DREAM_TOPIC, type Dispositions, type Situation, type TraitEvent, type SelfAct } from './src/ai/noor-brain/Self';
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const SEED = 4242, PEOPLE = 300, MONTHS = 12, PER_MONTH = 4;
type Weather = 'natural' | 'balanced' | 'harsher';
function town(weather: Weather) {
  const r = rngOf(987654321);
  const people = Array.from({ length: PEOPLE }, (_, i) => {
    const id = i + 1, m = newMind(id, SEED);
    return { id, m, d: dispositionsOf(m, SEED), dream: dreamOf(m, SEED, 1), hopes: hopesOf(m, SEED, 1), events: [] as TraitEvent[], n: 0 };
  });
  const startD = people.map((p) => ({ ...p.d }));
  const counts: Record<string, number> = {};
  const note = (p: any, kind: TraitEvent['kind'], cause: string, month: number) => { p.n++; p.events.push({ id: p.n, kind, month, cause }); counts[kind] = (counts[kind] ?? 0) + 1; };
  const chance = (kind: TraitEvent['kind'], natural: number) => weather === 'natural' ? natural
    : weather === 'balanced' ? 0.3
      : (kind === 'waitedAndGained' ? natural / 5 : kind === 'windfall' ? natural : natural * 5);
  for (let month = 1; month <= MONTHS; month++) {
    for (const p of people) {
      for (let k = 0; k < PER_MONTH; k++) {
        const s: Situation = { pressure: r(), gain: r(), insult: r(), risk: r() };
        const live = p.hopes.filter((h) => h.active);
        const pick = live.length ? live[Math.floor(r() * live.length)] : null;
        const topic = pick ? DREAM_TOPIC[pick.kind] : 'general';
        const survival = s.risk > 0.85 && s.pressure > 0.7;
        const act: SelfAct = decideWithSelf(p.d, s, pullFromHopes(p.hopes, agendaOf(p.dream, month), topic, month, survival));
        if (act === 'agree' && pick) { if (r() * 100 < pick.feasibility) p.dream = { ...p.dream, progress: Math.min(1, p.dream.progress + 0.1) }; if (s.gain > 0.9 && r() < chance('windfall', 0.2)) note(p, 'windfall', 'an unexpected price', month); }
        else if (act === 'ask') { if (r() < chance('waitedAndGained', 0.35)) note(p, 'waitedAndGained', 'waiting was worth it', month); }
        else if (act === 'refuse' && s.insult > 0.6) { if (r() < chance('provoked', 0.5)) note(p, 'provoked', 'an insult left unanswered', month); }
        else if (act === 'plead' && s.insult > 0.8) { if (r() < chance('humiliated', 0.3)) note(p, 'humiliated', 'pleading in front of others', month); }
        else if (act === 'warn') { if (r() < chance('betrayed', 0.02)) note(p, 'betrayed', 'a man he trusted', month); if (r() < chance('protected', 0.05)) note(p, 'protected', 'stood between him and harm', month); }
        if (s.risk > 0.9 && act === 'agree') note(p, 'protected', 'kept his word under threat', month);
      }
      if (p.events.length) { p.d = throughEvents(p.d, p.events).d; p.events = []; }
    }
  }
  return { people, startD, counts };
}
for (const w of ['natural', 'balanced', 'harsher'] as Weather[]) {
  const { people, startD, counts } = town(w);
  const drift = (t: keyof Dispositions) => mean(people.map((p) => p.d[t])) - mean(startD.map((x) => x[t]));
  const edge = people.filter((p) => Object.values(p.d).some((x) => x >= 0.999)).length;
  console.log(`${w.padEnd(9)} events ${JSON.stringify(counts)}`);
  console.log(`          drift patience ${drift('patience').toFixed(3)} anger ${drift('anger').toFixed(3)} pride ${drift('pride').toFixed(3)} fear ${drift('fear').toFixed(3)} greed ${drift('greed').toFixed(3)} loyalty ${drift('loyalty').toFixed(3)} | spread patience ${sd(people.map((p) => p.d.patience)).toFixed(3)} | ${edge} at a ceiling`);
}
