// V3.1067 — respond() integration guard for the king taboo
// (ChatGPT ruling on V3.1065): taboo() alone was covered, the
// real respond() path was not. Probing it found three defects:
// (a) an authority-minded man's insult to the king softened to
// complain but still carried threatens:{feud} — not actually
// milder; (b) his refuse to the king still carried a feud /
// complain_up threat payload, bypassing the taboo entirely;
// (c) an ordinary listener at standing 0.95 got the king's
// protection (ruler was standing>=0.8, not the king himself).
// Fix: respond passes listenerId===KING as the ruler fact, and
// a taboo-softened (or king-directed hostile) line drops its
// threat payload. Ordinary complaint/grievance — including the
// leave threat — stays speakable. No economy/Firebase/player
// text change.
import { newMind, respond, KING, type Context, type Meaning, type Mind } from '../src/ai/noor-brain/Dialogue';
import type { MoralWeights } from '../src/ai/noor-brain/Morals';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

const W = (o: Partial<MoralWeights>): MoralWeights =>
  ({ care: 0.5, fairness: 0.5, loyalty: 0.5, authority: 0.5, sanctity: 0.5, ...o });
const ctx = (listenerStanding: number): Context =>
  ({ month: 5, seed: 7, listenerStanding, watched: 0 });
const insult: Meaning = { act: 'insult', topic: 'general', stance: -0.8, amount: 0.5, sincere: true, why: [] };
const threatenIn: Meaning = { act: 'threaten', topic: 'tax', stance: -0.8, amount: 0.5, sincere: true, why: [] };

function man(id: number, authority: number, honesty = -0.8): Mind {
  return newMind(id, 7, {
    traits: { generosity: 0, sociability: 0, ambition: 0, honesty, piety: 0 },
    culture: { dims: { powerDistance: 0.5 } },
    standing: 0.4, stubbornness: 0.9, boldness: 0.9,
    moral: W({ authority }),
  });
}

// ── 1+2) King listener at LOW reported standing is still the
// king: authority-minded insult softens to a real, milder reply.
{
  const r = respond(man(60, 0.95), KING, insult, ctx(0.1));
  check('king at low standing: insult softened to complain',
    r.act === 'complain', r.act);
  check('king at low standing: taboo reason recorded',
    r.why.some((w) => w.includes('will not insult or threaten a ruler')),
    r.why.join(' | '));
  check('softened reply carries no threat payload (actually milder)',
    r.threatens === undefined, JSON.stringify(r.threatens));
  check('softened reply is not muted praise (stance stays negative)',
    r.stance < 0, String(r.stance));
}

// ── 2b) Threatening the king head-on: he may refuse, but the
// feud / complain_up payload must not reach the king either.
{
  const r = respond(man(61, 0.95, -0.8), KING, threatenIn, ctx(0.1));
  check('authoritarian threatened by king: refuses, does not threaten back',
    r.act === 'refuse', r.act);
  check('refuse to king carries no feud threat payload',
    r.threatens === undefined, JSON.stringify(r.threatens));
  const r2 = respond(man(62, 0.95, 0.8), KING, threatenIn, ctx(0.1));
  check('honest authoritarian: no complain_up threat to the king',
    r2.act === 'refuse' && r2.threatens === undefined,
    `${r2.act} ${JSON.stringify(r2.threatens)}`);
}

// ── 3) Ordinary high-standing listener: NO king protection.
{
  const r = respond(man(63, 0.95), 99, insult, ctx(0.95));
  check('ordinary standing 0.95: insult not softened (no over-protection)',
    r.act === 'insult', r.act);
  check('ordinary standing 0.95: feud payload intact',
    r.threatens?.kind === 'feud', JSON.stringify(r.threatens));
  const r2 = respond(man(64, 0.95), 99, threatenIn, ctx(0.95));
  check('ordinary standing 0.95: refuse keeps its threat payload',
    r2.act === 'refuse' && r2.threatens?.kind === 'feud',
    `${r2.act} ${JSON.stringify(r2.threatens)}`);
}

// ── Protection is the man's morals, not a blanket king shield:
// a low-authority man still insults the king back.
{
  const r = respond(man(65, 0.1), KING, insult, ctx(0.1));
  check('low-authority man still insults the king (no blanket shield)',
    r.act === 'insult' && r.threatens?.kind === 'feud',
    `${r.act} ${JSON.stringify(r.threatens)}`);
}

// ── 4) Ordinary grievance/complaint to the king stays speakable,
// including the leave pressure — taboo must not mute it.
{
  const m = man(66, 0.95, 0.8);
  m.trustIn[KING] = -0.9; m.grudge[KING] = 0.9;
  m.opinion.tax = -0.9; m.interest.tax = 0.9;
  const ask: Meaning = { act: 'ask', topic: 'tax', stance: 0, amount: 0.3, sincere: true, why: [] };
  const r = respond(m, KING, ask, ctx(0.1));
  check('grievance to king still spoken as complaint',
    r.act === 'complain' && r.stance < 0, `${r.act} ${r.stance}`);
  check('complaint keeps its leave pressure (not muted)',
    r.threatens?.kind === 'leave', JSON.stringify(r.threatens));
  const m2 = man(67, 0.95, 0.8);
  m2.trustIn[KING] = -0.9; m2.grudge[KING] = 0.9;
  m2.opinion.tax = -0.9; m2.interest.tax = 0.9;
  const r2 = respond(m2, KING, null, ctx(0.1));
  check('speaking first, grievance to king still complains/petitions',
    r2.act === 'complain' || r2.act === 'petition', r2.act);
}

// ── Other taboos through respond() also drop the payload:
// sanctity insult on faith softens to refuse, threat-free.
{
  const m = newMind(68, 7, {
    traits: { generosity: 0, sociability: 0, ambition: 0, honesty: -0.8, piety: 0 },
    culture: { dims: { powerDistance: 0.5 } },
    standing: 0.4, stubbornness: 0.9, boldness: 0.9,
    moral: W({ authority: 0.1, sanctity: 0.95 }),
  });
  const r = respond(m, 99, { ...insult, topic: 'faith' }, ctx(0.5));
  check('sanctity taboo via respond: refuse without threat payload',
    r.act === 'refuse' && r.threatens === undefined,
    `${r.act} ${JSON.stringify(r.threatens)}`);
}

// One-minute simulation (احمد law) — game logic untouched.
const T = Date.UTC(2026, 11, 19, 8);
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} citizens=${sim.citizens.length}`);

check('boot stamp at least V3.1070', Number(GAME_VERSION.replace('V3.','')) >= 1070, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
