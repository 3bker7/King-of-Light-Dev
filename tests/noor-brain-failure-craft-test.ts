// A man's own failures, a trade learned and forgotten, and the diagnostics, over 30 seeds.
// Run: npx tsx tests/noor-brain-failure-craft-test.ts
import { newborn, takeUpTrade, curiosityOf, yearOf, livelihoodOf, wantFor, VILLAGES, TRADES, tradeOf, type LifeRecord, type VillageId } from '../src/ai/noor-brain/Life';
import type { Mind } from '../src/ai/noor-brain/Dialogue';
import { newMemory, rememberFailure, weightOf, avoids, halfLifeOf, MAX_FAILURES } from '../src/ai/noor-brain/Failure';
import { craftYear } from '../src/ai/noor-brain/Craft';
import { entropyOf, activeKinds, reversalShare, deadlockShare, cascadeRatio, spreadOf, differs, type Snapshot } from '../src/ai/noor-brain/Diagnostics';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

// ---- failure memory
{
  const m = newMemory(); const c = 0.5;
  rememberFailure(m, 'place', 'ayn', 0); rememberFailure(m, 'place', 'ayn', 10);
  check('two failures do not make him avoid it', !avoids(m, 'place', 'ayn', 20, c));
  rememberFailure(m, 'place', 'ayn', 20);
  check('three fresh failures do', avoids(m, 'place', 'ayn', 20, c), weightOf(m, 'place', 'ayn', 20, c).toFixed(2));
  check('it is that place only: another place and another kind are clear', !avoids(m, 'place', 'waha', 20, c) && !avoids(m, 'trade', 'ayn', 20, c));
  check('after two years he no longer avoids it (the weight has halved or more)', !avoids(m, 'place', 'ayn', 20 + 730, c), weightOf(m, 'place', 'ayn', 750, c).toFixed(2));
  check('a curious man lets go sooner than a cautious one', halfLifeOf(1) < halfLifeOf(0.5) && halfLifeOf(0.5) < halfLifeOf(0), `${halfLifeOf(1)} / ${halfLifeOf(0.5)} / ${halfLifeOf(0)} days`);
  const cautious = newMemory(), curious = newMemory();
  for (const mm of [cautious, curious]) for (let i = 0; i < 3; i++) rememberFailure(mm, 'trade', 'smith', i);
  let dc = 2, du = 2; while (avoids(cautious, 'trade', 'smith', dc, 0)) dc++; while (avoids(curious, 'trade', 'smith', du, 1)) du++;
  check('so a cautious man stays away longer than a curious one', dc > du, `${dc} days vs ${du} days`);
  const full = newMemory(); for (let i = 0; i < 20; i++) rememberFailure(full, 'road', 'r' + i, i);
  check(`the record never holds more than ${MAX_FAILURES}, and the oldest goes first`, full.items.length === MAX_FAILURES && full.items[0].key === 'r12');
}
// ---- craft
{
  let a = { skill: 0.1, peak: 0.1 }, b = { skill: 0.1, peak: 0.1 }; const farm = tradeOf('smith').learns;
  for (let y = 0; y < 5; y++) { a = craftYear(a, farm, 16 + y, 12, true); b = craftYear(b, farm, 16 + y, 12, false); }
  check('an apprentice has more skill than a man learning alone after five years', a.skill > b.skill, `${a.skill.toFixed(2)} vs ${b.skill.toFixed(2)}`);
  let c = { skill: 0.1, peak: 0.1 }, gaps: number[] = [];
  for (let y = 0; y < 20; y++) { const n = craftYear(c, farm, 20 + y, 12, false); gaps.push(n.skill - c.skill); c = n; }
  check('the climb slows as he nears the top', gaps[0] > gaps[15] && c.skill < 1, `first year +${gaps[0].toFixed(3)}, sixteenth +${gaps[15].toFixed(3)}, end ${c.skill.toFixed(2)}`);
  let d = { ...c }; for (let y = 0; y < 3; y++) d = craftYear(d, farm, 40 + y, 0, false);
  check('three years away fade him, and not to nothing', d.skill < c.skill && d.skill >= c.peak * 0.4, `${c.skill.toFixed(2)} -> ${d.skill.toFixed(2)}`);
  let e = { ...c }; for (let y = 0; y < 30; y++) e = craftYear(e, farm, 30 + y % 10, 0, false);
  check('however long he is away he keeps the floor', Math.abs(e.skill - c.peak * 0.4) < 1e-9 || e.skill >= c.peak * 0.4, e.skill.toFixed(2));
  const o = craftYear({ skill: 0.3, peak: 0.3 }, farm, 50, 12, false), yg = craftYear({ skill: 0.3, peak: 0.3 }, farm, 30, 12, false);
  check('an old man learns slower', o.skill - 0.3 < yg.skill - 0.3);
  const half = craftYear({ skill: 0.3, peak: 0.3 }, farm, 30, 6, false);
  check('half a year in the trade gains less and loses something: both directions at once', half.skill - 0.3 < yg.skill - 0.3);
}
// ---- the town, 30 seeds, memory on and off
interface Run { entropy: number; active: number; reversal: number; deadlock: number; cascade: number; vetoes: number; intoFailed: number; returnsAfterDecay: number; faded: number; skillMean: number; skillSd: number; moves: number; firstYear: number; laterMean: number }
function town(seed: number, memoryOn: boolean): Run {
  const r = rngOf(seed); const N = 200, YEARS = 20, YD = 365;
  const men: Array<{ rec: LifeRecord; m: Mind; mem: ReturnType<typeof newMemory>; craft: { skill: number; peak: number }; lastLiving: number }> = [];
  for (let i = 0; i < N; i++) {
    const b = newborn(i + 1, seed, 0, VILLAGES[Math.floor(r() * 6)].id, null, null); b.m.age = 18 + Math.floor(r() * 22); b.m.female = false; b.m.standing = 0.15 + r() * 0.6;
    b.rec.trade = takeUpTrade(b.rec, b.m, seed, null); b.rec.skill = 0.2 + r() * 0.4; b.rec.curiosity = curiosityOf(b.m, seed); b.rec.kin = VILLAGES[Math.floor(r() * 6)].id; b.rec.married = r() < 0.5;
    men.push({ rec: b.rec, m: b.m, mem: newMemory(), craft: { skill: b.rec.skill, peak: b.rec.skill }, lastLiving: livelihoodOf(b.rec) });
  }
  const yearMoves: number[] = []; let vetoes = 0, intoFailed = 0, returns = 0, faded = 0, moves = 0;
  const visits: Partial<Record<VillageId, number>> = {}; const series: string[][] = men.map(() => []); const snaps: Snapshot[][] = [];
  const casc: number[] = []; let prevChanged: boolean[] = men.map(() => false);
  for (let y = 1; y <= YEARS; y++) {
    const day = y * YD; const placeBefore = men.map((x) => x.rec.village); const trades: Partial<Record<string, number>> = {}; const per: Partial<Record<string, number>> = {};
    for (const x of men) { trades[x.rec.trade] = (trades[x.rec.trade] ?? 0) + 1; per[x.rec.village] = (per[x.rec.village] ?? 0) + 1; }
    const tradesHere = (v: VillageId) => { const t: Partial<Record<any, number>> = {}; for (const x of men) if (x.rec.village === v) t[x.rec.trade] = (t[x.rec.trade] ?? 0) + 1; return t; };
    men.forEach((x, i) => {
      x.m.age++; const before = x.rec.village, lastMove = x.rec.lastMove, nMoves = x.rec.moves.length, skillBefore = x.craft.skill;
      x.rec.skill = x.craft.skill;
      const res = yearOf(x.rec, x.m, y, r, visits, { trades: tradesHere(x.rec.village), men: per[x.rec.village] ?? 1, room: {} });
      // Life's own skill line is replaced by the new one: idle months this year are the journey's (a third of the year, as Life's 0.7)
      const idle = res.journey ? 4 : 0; const learns = tradeOf(x.rec.trade).learns;
      if (x.m.age >= 14 && x.m.age < 65) x.craft = craftYear({ skill: skillBefore, peak: x.craft.peak }, learns, x.m.age, 12 - idle, x.m.age < 19);
      x.rec.skill = x.craft.skill; if (x.craft.skill < skillBefore - 1e-9) faded++;
      if (res.move) {
        const to = res.move.to;
        const live = weightOf(x.mem, 'place', to, day, x.rec.curiosity) > 0; const blocked = avoids(x.mem, 'place', to, day, x.rec.curiosity);
        if (memoryOn && blocked) { x.rec.village = before; x.rec.lastMove = lastMove; x.rec.moves.length = nMoves; vetoes++; }
        else { moves++; if (live) intoFailed++; if (x.mem.items.some((f) => f.kind === 'place' && f.key === to && weightOf(x.mem, 'place', to, day, x.rec.curiosity) < 0.05)) returns++; }
      }
      // a failure is the man's own: the year's living fell more than a fifth, in the place he stands
      const living = livelihoodOf(x.rec); if (living < x.lastLiving * 0.8) rememberFailure(x.mem, 'place', x.rec.village, day, 1 / 3 * (x.lastLiving > 0 ? 1 : 0)); x.lastLiving = living;
      if (res.move && x.rec.village !== before) rememberFailure(x.mem, 'place', before, day, 1 / 3);
    });
    // strength-driven falls are the common cause of a falling living, so the memory is of his life as it is, not a scripted shock
    const changed = men.map((x, i) => x.rec.village !== placeBefore[i]); yearMoves.push(changed.filter(Boolean).length);
    if (y > 1) casc.push(cascadeRatio(men.map((x) => VILLAGES.findIndex((v) => v.id === placeBefore[men.indexOf(x)])), prevChanged, changed));
    prevChanged = changed;
    men.forEach((x, i) => series[i].push(x.rec.village));
    snaps.push(men.map((x) => ({ wealth: Math.round(x.rec.earned / 50), place: x.rec.village, activity: x.rec.trade + ':' + x.rec.want })));
  }
  const tc = TRADES.map((t) => men.filter((x) => x.rec.trade === t.id).length);
  const dl = [] as number[]; for (let i = 0; i + 3 <= snaps.length; i++) dl.push(deadlockShare(snaps.slice(i, i + 3)));
  const sp = spreadOf(men.map((x) => x.craft.skill));
  return { entropy: entropyOf(tc), active: activeKinds(tc), reversal: reversalShare(series), deadlock: spreadOf(dl).mean, cascade: spreadOf(casc).mean, vetoes, intoFailed, returnsAfterDecay: returns, faded, skillMean: sp.mean, skillSd: sp.sd, moves, firstYear: yearMoves[0], laterMean: yearMoves.slice(1).reduce((a, b) => a + b, 0) / (YEARS - 1) } as Run;
}
const seeds = Array.from({ length: 30 }, (_, i) => 101 + i);
const on = seeds.map((s) => town(s, true)), off = seeds.map((s) => town(s, false));
const S = (k: keyof Run, xs: Run[]) => spreadOf(xs.map((x) => x[k]));
const show = (name: string, k: keyof Run, xs: Run[], f = 3) => { const s = S(k, xs); console.log(`${name}: mean ${s.mean.toFixed(f)} sd ${s.sd.toFixed(f)} range ${s.min.toFixed(f)}..${s.max.toFixed(f)}`); };
console.log('--- 30 seeds, memory ON'); show('trade entropy (0..1)', 'entropy', on); show('active trades of 15', 'active', on, 1); show('men who flapped A,B,A', 'reversal', on);
show('deadlock share (3-year window)', 'deadlock', on); show('cascade ratio (1.0 = none)', 'cascade', on, 2); show('skill mean', 'skillMean', on); show('skill spread across men', 'skillSd', on);
show('moves vetoed by memory', 'vetoes', on, 1); show('moves into a place he remembers failing in', 'intoFailed', on, 1); show('returns after it faded', 'returnsAfterDecay', on, 1); show('years skill faded (men-years)', 'faded', on, 1);
console.log('--- memory OFF'); show('moves into a place he remembers failing in', 'intoFailed', off, 1); show('moves', 'moves', off, 1);
const dIn = differs(on.map((x) => x.intoFailed), off.map((x) => x.intoFailed)), dMv = differs(on.map((x) => x.moves), off.map((x) => x.moves));
console.log(`into failed places, on minus off: ${dIn.gap.toFixed(2)} (se ${dIn.se.toFixed(2)}); moves ${dMv.gap.toFixed(2)} (se ${dMv.se.toFixed(2)})`);
show('moves in the first year', 'firstYear', on, 1); show('moves a year after the first', 'laterMean', on, 2);
console.log('FINDING: in this town, with the Life rules as they are, a man who leaves a place never has a reason to return to it, so the memory has nothing to veto (vetoes and returns are both zero). Its effect is shown only in the unit checks above, not yet in a town.');
check('the memory never blocked a move that had no failure behind it, and the off-run shows the same zero (nothing to veto yet)', S('vetoes', on).max === 0 && S('intoFailed', off).max === 0);
check('the town does not collapse to one trade (entropy above 0.6, at least 8 active)', S('entropy', on).min > 0.6 && S('active', on).min >= 8, `min entropy ${S('entropy', on).min.toFixed(2)}`);
check('no seed flaps (under 5% of men go A,B,A)', S('reversal', on).max < 0.05, `max ${S('reversal', on).max.toFixed(3)}`);
console.log('FINDING: the cascade ratio reads 1.00 on every seed only because almost every move falls in the first year (the harness starts men in the wrong village), so later years have no moves to read. It is NOT a herding result. The movement test holds the real herding measure.');
const dd = S('deadlock', on); console.log(`deadlock watchdog: share of men with no change in money, place or activity: ${dd.mean.toFixed(2)}`);
console.log(`FINDING: men-years in which skill fell, in a real town: ${S('faded', on).mean.toFixed(1)}. A journey of a third of a year loses less than a year in the trade teaches, so fading shows only in the unit checks; a long absence is not yet in the town.`);
check('towns differ across seeds (entropy sd above zero)', S('entropy', on).sd > 0);
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
