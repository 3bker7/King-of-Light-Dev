// Noor Al-Shaab — V5 Prompt 5 personality/memory/opinion harness (real modules, no UI)
// Run: bun tests/personality-test.ts
import { createFreshGameState, hydrateGameState } from '../repo/src/game/gameState';
import {
  addCitizenMemory,
  computeOpinionDrift,
  generateTraits,
  inheritTraits,
  memoryTextAr,
  opinionBandAr,
  type CitizenMemory,
} from '../repo/src/game/personality';
import { selectPrayerAttendees } from '../repo/src/game/prayer';
import { serializeGameState } from '../repo/src/game/save';
import type { Citizen, CitizenTraits, GameState } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}
const mem = (kind: CitizenMemory['kind']): CitizenMemory => ({ month: 100, kind, cubeId: null, amount: null });
const traits = (over: Partial<CitizenTraits>): CitizenTraits => ({
  generosity: 'balanced', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced', ...over,
});

// ---------- 1. Trait determinism + distribution ----------
{
  let deterministic = true;
  for (let i = 0; i < 500; i++) {
    const a = generateTraits(i * 3 + 1, i % 97);
    const b = generateTraits(i * 3 + 1, i % 97);
    if (JSON.stringify(a) !== JSON.stringify(b)) deterministic = false;
  }
  check('traits: deterministic over 500 pairs', deterministic);

  // Mega-audit Tier 2 (S2): the design changed from 3 steps (balanced a
  // 50% magnet) to 5 steps — strong pole 15%, mild lean 25%, balanced
  // 20%, mild lean 25%, strong pole 15%. This check now asserts the NEW
  // distribution: all five steps appear, the two sides are symmetric,
  // and balanced is a minority (< 30%), which is what widens the trait
  // space from 243 to 3125 vectors.
  const axes: Array<keyof CitizenTraits> = ['generosity', 'sociability', 'ambition', 'honesty', 'piety'];
  const strongPos = new Set(['generous', 'social', 'ambitious', 'honest', 'devout']);
  const mildPos = new Set(['giving', 'friendly', 'driven', 'upright', 'observant']);
  const mildNeg = new Set(['tight', 'reserved', 'easygoing', 'slippery', 'casual']);
  let fiveStepShape = true;
  for (const axis of axes) {
    const counts = { strongPos: 0, mildPos: 0, balanced: 0, mildNeg: 0, strongNeg: 0 };
    for (let i = 0; i < 2000; i++) {
      const t = generateTraits(i + 1, (i * 7) % 131);
      const v = t[axis] as string;
      if (v === 'balanced') counts.balanced++;
      else if (strongPos.has(v)) counts.strongPos++;
      else if (mildPos.has(v)) counts.mildPos++;
      else if (mildNeg.has(v)) counts.mildNeg++;
      else counts.strongNeg++;
    }
    const allPresent =
      counts.strongPos > 0 && counts.mildPos > 0 && counts.balanced > 0 &&
      counts.mildNeg > 0 && counts.strongNeg > 0;
    const symmetric =
      Math.abs(counts.strongPos - counts.strongNeg) < 200 &&
      Math.abs(counts.mildPos - counts.mildNeg) < 200;
    const balancedMinority = counts.balanced < 600; // ~20% of 2000, far below the old ~50%
    if (!(allPresent && symmetric && balancedMinority)) fiveStepShape = false;
  }
  check('traits: five steps present, sign-symmetric, balanced a minority (2000 samples)', fiveStepShape);
}

// ---------- 2. Inheritance: every axis comes from a parent ----------
{
  const mother = traits({ generosity: 'generous', sociability: 'loner', ambition: 'ambitious', honesty: 'sly', piety: 'devout' });
  const father = traits({ generosity: 'stingy', sociability: 'social', ambition: 'content', honesty: 'honest', piety: 'lax' });
  let ok = true;
  for (let i = 0; i < 200; i++) {
    const child = inheritTraits(5000 + i, 40, mother, father);
    for (const axis of Object.keys(mother) as Array<keyof CitizenTraits>) {
      if (child[axis] !== mother[axis] && child[axis] !== father[axis]) ok = false;
    }
  }
  check('inheritance: 200 children take every axis from a parent', ok);
}

// ---------- 3. Memory: cap, purity, text ----------
{
  const base = createFreshGameState(31);
  const c0 = base.citizens[0];
  let c: Citizen = c0;
  for (let i = 0; i < 20; i++) c = addCitizenMemory(c, { month: i, kind: 'job_gained', cubeId: i, amount: null });
  check('memory: cap keeps exactly 12', c.memories.length === 12, `got ${c.memories.length}`);
  check('memory: newest kept, oldest dropped', c.memories[0].month === 8 && c.memories[11].month === 19);
  check('memory: original citizen not mutated', (c0.memories?.length ?? 0) === 0);
  const kinds: CitizenMemory['kind'][] = ['job_gained', 'job_lost', 'married', 'child_born', 'got_housing', 'prayer_attended', 'death_in_family', 'land_bought', 'land_denied'];
  check('memory: text generated for every kind', kinds.every((k) => memoryTextAr(mem(k)).length > 0));
}

// ---------- 4. Opinion drift math ----------
{
  const cit = (opinionOfKing: number, t: CitizenTraits) => ({ opinionOfKing, traits: t });
  check('opinion: job_gained = +6', computeOpinionDrift(cit(0, traits({})), [mem('job_gained')]) === 6);
  check('opinion: job_lost = -8', computeOpinionDrift(cit(0, traits({})), [mem('job_lost')]) === -8);
  check('opinion: clamp at 100', computeOpinionDrift(cit(95, traits({})), [mem('job_gained')]) === 100);
  check('opinion: prayer devout = +2', computeOpinionDrift(cit(0, traits({ piety: 'devout' })), [mem('prayer_attended')]) === 2);
  check('opinion: prayer balanced = +1', computeOpinionDrift(cit(0, traits({})), [mem('prayer_attended')]) === 1);
  check('opinion: stacking (married + child = +7)', computeOpinionDrift(cit(0, traits({})), [mem('married'), mem('child_born')]) === 7);
  check('opinion: decay 50 -> 45 with no events', computeOpinionDrift(cit(50, traits({})), []) === 45);
  check('opinion: decay -5 -> -4 (toward zero, never past)', computeOpinionDrift(cit(-5, traits({})), []) === -4);
  check('opinion: bands', opinionBandAr(50) === 'مُوالٍ' && opinionBandAr(0) === 'محايد' && opinionBandAr(-50) === 'غاضب');
}

// ---------- 5. Prayer selection: piety before distance ----------
{
  const base = createFreshGameState(33);
  const template = base.citizens[0];
  const mkCitizen = (id: number, piety: CitizenTraits['piety'], homeCubeId: number): Citizen => ({
    ...template,
    id,
    name: `مواطن ${id}`,
    birthMonth: 75,
    homeCubeId,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobThemeId: null,
    traits: traits({ piety }),
    memories: [],
    opinionOfKing: 0,
  });
  const citizens: Citizen[] = [];
  for (let i = 1; i <= 10; i++) citizens.push(mkCitizen(i, 'devout', 0)); // far: cube (0,0)
  for (let i = 11; i <= 20; i++) citizens.push(mkCitizen(i, 'balanced', 60)); // mid: cube (5,0)
  for (let i = 21; i <= 30; i++) citizens.push(mkCitizen(i, 'lax', 64)); // adjacent: cube (5,4)
  const state: GameState = {
    ...base,
    totalMonths: 100,
    citizens,
    population: 30,
    clock: { secondsOfDay: 20 * 3600, totalGameSeconds: 0 },
  };
  const mosque = state.cubes[65]; // cube (5,5)
  const selected = selectPrayerAttendees(state, [mosque]);
  const ids = selected.map((a) => a.citizenId);
  check('prayer: capacity 24 respected', selected.length === 24, `got ${selected.length}`);
  check('prayer: all 10 devout selected despite distance', ids.slice(0, 10).every((id) => id >= 1 && id <= 10), `first10=${ids.slice(0, 10)}`);
  check('prayer: all 10 balanced selected next', ids.slice(10, 20).every((id) => id >= 11 && id <= 20), `next10=${ids.slice(10, 20)}`);
  check('prayer: exactly 4 lax fill the rest', ids.slice(20).length === 4 && ids.slice(20).every((id) => id >= 21 && id <= 30), `rest=${ids.slice(20)}`);
  check('prayer: no mosque -> nobody', selectPrayerAttendees(state, []).length === 0);
}

// ---------- 6. Save roundtrip: traits + memories + opinion survive ----------
{
  const base = createFreshGameState(35);
  let c = base.citizens[0];
  c = addCitizenMemory(c, { month: 3, kind: 'married', cubeId: null, amount: null });
  c = { ...c, opinionOfKing: 37 };
  const state: GameState = { ...base, citizens: base.citizens.map((x) => (x.id === c.id ? c : x)) };
  const restored = hydrateGameState(serializeGameState(state, Date.now()));
  const rc = restored.citizens.find((x) => x.id === c.id)!;
  check('roundtrip: traits identical', JSON.stringify(rc.traits) === JSON.stringify(c.traits));
  check('roundtrip: memory preserved', rc.memories.length === 1 && rc.memories[0].kind === 'married');
  check('roundtrip: opinion preserved', rc.opinionOfKing === 37, `got ${rc.opinionOfKing}`);
}

console.log(`\n==== PERSONALITY RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
