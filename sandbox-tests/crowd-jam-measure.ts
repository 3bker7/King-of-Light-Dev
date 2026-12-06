// Noor Al-Shaab — where citizens stand jammed: the frozen measuring harness.
//
// Run: npx tsx sandbox-tests/crowd-jam-measure.ts --seed=4242 --months=0 --days=1
//      npx tsx sandbox-tests/crowd-jam-measure.ts --seed=13 --months=12 --days=2 --json
//
// WHAT IT MEASURES. Every threshold below is declared here, before any run,
// and is not moved after a result is seen.
//
//  - WHO IS COUNTED: the walking layer's own visible bodies
//    (PeopleAgentsManager.getRenderedPositions + getAgentSnapshots). Those are
//    the positions the player sees — the logical point plus the separation
//    offset. This file reads game state and never writes it.
//  - A JAM: three or more visible bodies packed together (each within 1.2
//    units of another in the same chain, so a ring of bodies counts as one
//    crowd), every one of them in a DWELL state (not walking) and having
//    moved less than 1.0 units NET in the previous 8 GAME minutes, held for at
//    least 8 game minutes. Net movement, not stillness: a body being shoved
//    back and forth at a door is standing still as a person and is counted. Two
//    consecutive samples belong to one episode when they share at least half
//    their members and their centroids are within 2 units. The crowd's own
//    radius is reported, not capped: a wide ring around one door is still one
//    jam.
//  - HOW LONG: episode length in game minutes (and hours).
//  - WHERE: the centroid; its nearest named anchor (a house door, the palace
//    courtyard, a venue door, or open street); its distance to the nearest
//    water cell; whether it is inside a corridor pinch.
//  - WHICH CODE PATH: the routine state of every body in the jam, and whether
//    all of them are standing at the SAME house door.
//  - BODIES ON ONE POINT: rendered pairs closer than 0.35 units (visible
//    overlap), as citizen-pair-seconds.
//  - THE CLOCK: the live rate (1 real second = 24 game seconds), the live
//    frame clamp (dt = 0.05 s, WorldEngine's own ceiling), a sync every real
//    second like WorldEngine, a sample every 0.25 s.
//
// THE KINGDOM: a seeded genesis, optionally grown by the game's own monthly
// turn. advanceMonth() below is sandbox-tests/chain5-soak-driver.ts's month
// path, copied verbatim in shape so this file stands alone. No gold is handed
// out, no player acts, no house is placed by hand.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { computeStaffing } from '../src/game/production';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { isCorridorPinchPoint } from '../src/world3d/streetPathing';
import type { GameState } from '../src/game/types';

const NOW = 1_700_000_000_000;
const GAME_SECONDS_PER_REAL_SECOND = 24; // CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK
const GAME_SECONDS_PER_DAY = 86_400;
const DT = 0.05; // WorldEngine's own per-frame ceiling
const SAMPLE_EVERY = 5; // frames -> 0.25 s real = 6 game seconds
const SYNC_EVERY = 20; // frames -> 1 s real, as WorldEngine does
const STANDING_WINDOW_REAL_S = 20; // 8 game minutes
const STANDING_EPSILON = 1.0; // net world units allowed in that window (milling, not travelling)
const GROUP_LINK = 1.2; // bodies this close are packed together
const DOOR_ZONE = 3.0; // standing this close to a door is standing at the door
const MIN_GROUP = 3; // bodies
const MIN_EPISODE_GAME_MIN = 8;
const STACK_DISTANCE = 0.35; // rendered bodies closer than this overlap
const EPISODE_LINK_DISTANCE = 2.0; // centroid continuity between samples

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function arg(name: string, dflt: string): string {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : dflt;
}
const WANT_JSON = process.argv.includes('--json');

/** The game's own monthly turn, threaded exactly as the live reducer does. */
function advanceMonth(state: GameState, m: number, rng: () => number): GameState {
  const mp = runMonthlyProcessor({
    cubes: state.cubes,
    warehouse: state.warehouse,
    prices: state.prices,
    inflationIndex: state.inflationIndex,
    population: state.population,
    gold: state.gold,
    arrears: state.arrears,
    citizenWealth: state.citizenWealth,
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    totalMonths: state.totalMonths,
    officeFaxes: state.officeFaxes,
    policeRecords: state.policeRecords,
    monthlyBusinessTax: state.monthlyBusinessTax,
    landRequests: state.landRequests,
    privateAds: state.privateAds,
    lastSpentMonth: state.lastSpentMonth,
    palaceOfPeople: state.palaceOfPeople,
    bankTrust: state.bankTrust,
    bankLoans: state.bankLoans,
    peoplesBank: state.peoplesBank,
    constructionIstisna: state.constructionIstisna,
    salarySystem: state.salarySystem,
    treasurySilver: state.treasurySilver,
    dailyBought: state.dailyBought as Record<string, number>,
    dailySold: state.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
    taxPolicy: state.taxPolicy,
    decrees: state.decrees,
    advisorBriefing: state.advisorBriefing,
    provinces: state.provinces,
    camp: state.camp,
    provinceEvents: state.provinceEvents,
    hungerFlag: state.hungerFlag,
    isOffline: false,
    eternalRecord: state.eternalRecord,
    lastDeathMonth: state.lastDeathMonth,
    estates: state.estates,
    cemetery: state.cemetery,
    inheritanceTrusts: state.inheritanceTrusts,
    inheritanceTrustsSilver: state.inheritanceTrustsSilver,
    assetShares: state.assetShares,
    shareOffers: state.shareOffers,
    decisionLog: state.decisionLog,
    citizenLearningEnabled: state.citizenLearningEnabled,
    cultureVector: state.cultureVector,
    cultureLedger: state.cultureLedger,
    mizanSnapshots: state.mizanSnapshots,
    wagePressure: state.wagePressure,
    health: state.health,
    chains: state.chains,
    populationLedger: state.populationLedger,
    day: m * 30 + 1,
    now: NOW + m * 3_600_000,
    rng,
  });
  return {
    ...state,
    totalMonths: mp.totalMonths,
    population: mp.population,
    cubes: mp.cubes,
    warehouse: mp.warehouse,
    gold: mp.gold,
    arrears: mp.arrears,
    citizenWealth: mp.citizenWealth,
    citizens: mp.citizens,
    nextCitizenId: mp.nextCitizenId,
    officeFaxes: mp.officeFaxes,
    policeRecords: mp.policeRecords,
    lastMonthStats: mp.lastMonthStats,
    monthlyBusinessTax: mp.monthlyBusinessTax,
    landRequests: mp.landRequests,
    privateAds: mp.privateAds,
    lastSpentMonth: mp.lastSpentMonth,
    palaceOfPeople: mp.palaceOfPeople,
    bankTrust: mp.bankTrust,
    bankLoans: mp.bankLoans,
    peoplesBank: mp.peoplesBank,
    constructionIstisna: mp.constructionIstisna,
    salarySystem: mp.salarySystem,
    treasurySilver: mp.treasurySilver,
    advisorBriefing: mp.advisorBriefing,
    decrees: mp.decrees,
    provinces: mp.provinces,
    camp: mp.camp,
    provinceEvents: mp.provinceEvents,
    eternalRecord: mp.eternalRecord,
    lastDeathMonth: mp.lastDeathMonth,
    estates: mp.estates,
    cemetery: mp.cemetery,
    inheritanceTrusts: mp.inheritanceTrusts,
    inheritanceTrustsSilver: mp.inheritanceTrustsSilver,
    assetShares: mp.assetShares,
    shareOffers: mp.shareOffers,
    decisionLog: mp.decisionLog,
    cultureVector: mp.cultureVector,
    cultureLedger: mp.cultureLedger,
    mizanSnapshots: mp.mizanSnapshots,
    wagePressure: mp.wagePressure,
    health: mp.health,
    chains: mp.chains,
    populationLedger: mp.populationLedger,
  };
}

interface Body {
  id: number;
  x: number;
  z: number;
  state: string;
  visible: boolean;
  inside: boolean;
}

interface Episode {
  id: number;
  startClock: number;
  startDay: number;
  lastClock: number;
  lastDay: number;
  endClock: number;
  endDay: number;
  members: Set<number>;
  maxSize: number;
  cx: number;
  cz: number;
  radius: number;
  states: Map<string, number>; // member-samples by state
  doorCubes: Set<number>;
  sameDoorSamples: number;
  samples: number;
  open: boolean;
}

const state = (() => {
  const seed = Number(arg('seed', '4242')) >>> 0;
  const months = Math.max(0, Math.trunc(Number(arg('months', '0')) || 0));
  let s = createFreshGameState(NOW, seed, lcg(777));
  const rng = lcg(seed * 7 + 1);
  for (let m = 1; m <= months; m++) s = advanceMonth(s, m, rng);
  const buildHouses = Math.max(0, Math.trunc(Number(arg('buildHouses', '0')) || 0));
  const buildSea = Math.max(0, Math.trunc(Number(arg('buildSea', '0')) || 0));
  if (buildHouses > 0) {
    // The player's own path: buy a neutral plot, place a house, repeat.
    // Every step goes through the game's own legality and funding checks,
    // so an illegal or unaffordable plot is simply refused.
    const palace = s.cubes.find((c) => c.themeId === 'palace') ?? null;
    const palacePos = palace ? cellToWorldCenter(palace.row, palace.col) : { x: 0, z: 0 };
    const seaIds: number[] = [];
    for (let k = 0; k < buildSea; k++) {
      const candidates = s.cubes
        .filter((c) => c.owner === 'neutral')
        .map((c) => {
          const p = cellToWorldCenter(c.row, c.col);
          return { id: c.id, d: Math.hypot(p.x - palacePos.x, p.z - palacePos.z) };
        })
        .sort((a, b) => a.d - b.d);
      for (const cand of candidates) {
        s = gameReducer(s, { type: 'BUY_CUBE', cubeId: cand.id } as any);
        if (s.cubes[cand.id].owner !== 'player') continue;
        s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cand.id, themeId: 'sea' } as any);
        if (s.cubes[cand.id].themeId === 'sea') { seaIds.push(cand.id); break; }
      }
    }
    // Houses go up in the gaps around the water (or, with no water, around the palace).
    const seaPos = seaIds.length > 0
      ? (() => { const c = s.cubes[seaIds[0]]; return cellToWorldCenter(c.row, c.col); })()
      : palacePos;
    const candidates = s.cubes
      .filter((c) => c.owner === 'neutral')
      .map((c) => {
        const p = cellToWorldCenter(c.row, c.col);
        return { id: c.id, d: Math.hypot(p.x - seaPos.x, p.z - seaPos.z) };
      })
      .sort((a, b) => a.d - b.d);
    let placed = 0;
    for (const cand of candidates) {
      if (placed >= buildHouses) break;
      s = gameReducer(s, { type: 'BUY_CUBE', cubeId: cand.id } as any);
      if (s.cubes[cand.id].owner !== 'player') continue;
      s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cand.id, themeId: 'house' } as any);
      if (s.cubes[cand.id].themeId === 'house') placed++;
    }
    // One month so the housing office hands the new houses to the
    // households that were queued for one (the game's own office).
    if (placed > 0) s = advanceMonth(s, months + 1, rng);
  }
  return { s, seed, months };
})();

const game = state.s;
const walkSeed = Number(arg('walkSeed', String(state.seed * 13 + 5))) >>> 0;
const days = Math.max(0.25, Number(arg('days', '1')) || 1);
const startHour = Number(arg('startHour', '6'));

const seaCoords = game.cubes
  .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const houses = game.cubes.filter((c) => c.themeId === 'house');

const realRandom = Math.random;
Math.random = lcg(walkSeed);

const mgr = new PeopleAgentsManager(null);
const staffed = computeStaffing(game.cubes, game.population, game.citizens).staffedSlots;
const syncAt = (clock: number, day: number) =>
  mgr.sync(
    game.cubes,
    game.population,
    game.satisfaction,
    staffed,
    seaCoords,
    game.camp,
    game.citizens,
    clock,
    game.totalMonths,
    null,
    day,
    game.estates
  );

let clock = startHour * 3600;
let day = 1;
syncAt(clock, day);

const anchors = mgr.getDebugAnchors();
const grid = anchors.streetGrid;
const palaceDoor = anchors.palaceSpot.doorstep;
const houseDoors = anchors.houseSpots.map((h) => ({ cubeId: h.cubeId, p: h.doorstep }));
const venueDoors = anchors.breakSpots.map((b) => ({ cubeId: b.cubeId, theme: b.themeId, p: b.doorstep }));

function nearestWater(x: number, z: number): number {
  let best = Infinity;
  for (const s of seaCoords) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < best) best = d;
  }
  return best;
}
function nearestHouse(x: number, z: number): { cubeId: number; d: number } {
  let best = { cubeId: -1, d: Infinity };
  for (const h of houseDoors) {
    const d = Math.hypot(h.p.x - x, h.p.z - z);
    if (d < best.d) best = { cubeId: h.cubeId, d };
  }
  return best;
}
function nearestVenue(x: number, z: number): { theme: string; d: number } {
  let best = { theme: '', d: Infinity };
  for (const v of venueDoors) {
    const d = Math.hypot(v.p.x - x, v.p.z - z);
    if (d < best.d) best = { theme: v.theme, d };
  }
  return best;
}
function whereIs(x: number, z: number): string {
  const dPalace = Math.hypot(palaceDoor.x - x, palaceDoor.z - z);
  const h = nearestHouse(x, z);
  const v = nearestVenue(x, z);
  const parts: string[] = [];
  if (dPalace <= 3.0) parts.push(`palace courtyard door (${dPalace.toFixed(1)}u)`);
  if (h.d <= 3.0) parts.push(`house door #${h.cubeId} (${h.d.toFixed(1)}u)`);
  if (v.d <= 3.0) parts.push(`${v.theme} door (${v.d.toFixed(1)}u)`);
  if (parts.length === 0) parts.push('open street');
  const w = nearestWater(x, z);
  const pinch = grid ? isCorridorPinchPoint(grid, x, z) : false;
  return `${parts.join(' + ')}; water ${w.toFixed(1)}u${pinch ? '; IN CORRIDOR PINCH' : ''}`;
}

// --- per-body trailing window for "standing still" ---
const trail = new Map<number, { t: number; x: number; z: number }[]>();
const episodes: Episode[] = [];
let openEpisodes: Episode[] = [];
let episodeSeq = 1;

let sampleIndex = 0;
let jamCitizenGameSeconds = 0;
let stackPairGameSeconds = 0;
let stackPairsPeak = 0;
const stackLongestByPair = new Map<string, number>();
const stateCitizenGameSeconds = new Map<string, number>();
const jamStateCitizenGameSeconds = new Map<string, number>();
const pinchCitizenGameSeconds = { stationary: 0, moving: 0 };
const pinchSites = new Map<string, { sec: number; states: Map<string, number>; door: number }>();
const siteMinutes = new Map<string, { min: number; episodes: number; maxSize: number; maxDur: number; where: string }>();
let visibleCitizenGameSeconds = 0;
let dwellingSamples = 0;
let dwellingShoveSum = 0;
const lastPos = new Map<number, { x: number; z: number }>();
// A "dwell run" is one body standing at one door without leaving: same door
// within DOOR_ZONE, dwelling state, from the moment he stops to the moment he
// walks away or the door changes. This is the number the owner means by
// "standing for hours".
const runOpen = new Map<number, { door: number; kind: string; startAbs: number }>();
const runLengths: number[] = [];
const runDetail: { minutes: number; state: string; kind: string; door: number; x: number; z: number; id: number }[] = [];
const runLastState = new Map<number, string>();
let runCitizenGameSecondsOverHour = 0;
let runCitizenGameSecondsOverTwoHours = 0;
let runCitizenGameSeconds = 0;
let stationaryCitizenGameSeconds = 0;
let doorCitizenGameSeconds = 0;
let houseDoorCitizenGameSeconds = 0;
let palaceDoorCitizenGameSeconds = 0;
let venueDoorCitizenGameSeconds = 0;
const frames = Math.round((days * GAME_SECONDS_PER_DAY) / (GAME_SECONDS_PER_REAL_SECOND * DT));
const gameSecondsPerSample = SAMPLE_EVERY * DT * GAME_SECONDS_PER_REAL_SECOND;

for (let f = 0; f < frames; f++) {
  clock += DT * GAME_SECONDS_PER_REAL_SECOND;
  if (clock >= GAME_SECONDS_PER_DAY) {
    clock -= GAME_SECONDS_PER_DAY;
    day += 1;
  }
  mgr.setClockSeconds(clock);
  if (f % SYNC_EVERY === 0) syncAt(clock, day);
  mgr.update(DT);
  if (f % SAMPLE_EVERY !== 0) continue;
  sampleIndex++;

  const tReal = f * DT;
  const snaps = mgr.getAgentSnapshots();
  const posById = new Map<number, { x: number; z: number }>();
  for (const p of mgr.getRenderedPositions()) posById.set(p.id, p);
  const bodies: Body[] = [];
  for (const s of snaps) {
    const p = posById.get(s.id);
    if (!p) continue; // not visible / indoors
    bodies.push({ id: s.id, x: p.x, z: p.z, state: s.state, visible: s.visible, inside: s.insideBuilding });
  }
  visibleCitizenGameSeconds += bodies.length * gameSecondsPerSample;
  for (const b of bodies) {
    stateCitizenGameSeconds.set(b.state, (stateCitizenGameSeconds.get(b.state) ?? 0) + gameSecondsPerSample);
    const arr = trail.get(b.id) ?? [];
    arr.push({ t: tReal, x: b.x, z: b.z });
    while (arr.length > 2 && tReal - arr[0].t > STANDING_WINDOW_REAL_S) arr.shift();
    trail.set(b.id, arr);
  }
  const stateById = new Map<number, string>();
  for (const b of bodies) stateById.set(b.id, b.state);
  const dwelling = (st: string): boolean =>
    !(st.startsWith('TO_') || st.startsWith('ENTERING_') || st === 'RETURNING_FROM_PRAYER');
  const still = (id: number): boolean => {
    const st = stateById.get(id);
    if (!st || !dwelling(st)) return false;
    const arr = trail.get(id);
    if (!arr || arr.length < 4) return false;
    const first = arr[0];
    for (const p of arr) if (Math.hypot(p.x - first.x, p.z - first.z) > STANDING_EPSILON) return false;
    return true;
  };

  // jostling: how far a body STANDING AT A DOOR is displaced per sample.
  // Only door-standing bodies count: a WORKING body walks between field
  // spots by design, and counting that as shove would flatter or damn the
  // wrong thing.
  for (const b of bodies) {
    if (!dwelling(b.state)) continue;
    const atDoor = Math.min(
      nearestHouse(b.x, b.z).d,
      Math.hypot(palaceDoor.x - b.x, palaceDoor.z - b.z),
      nearestVenue(b.x, b.z).d
    ) <= DOOR_ZONE;
    if (!atDoor) continue;
    const prev = lastPos.get(b.id);
    if (prev) {
      dwellingShoveSum += Math.hypot(b.x - prev.x, b.z - prev.z);
      dwellingSamples++;
    }
  }
  for (const b of bodies) lastPos.set(b.id, { x: b.x, z: b.z });

  // standing at a door: stationary bodies within DOOR_ZONE of any door
  for (const b of bodies) {
    if (!still(b.id)) continue;
    stationaryCitizenGameSeconds += gameSecondsPerSample;
    const dh = nearestHouse(b.x, b.z).d;
    const dp = Math.hypot(palaceDoor.x - b.x, palaceDoor.z - b.z);
    const dv = nearestVenue(b.x, b.z).d;
    const d = Math.min(dh, dp, dv);
    if (d <= DOOR_ZONE) {
      doorCitizenGameSeconds += gameSecondsPerSample;
      if (dh === d) houseDoorCitizenGameSeconds += gameSecondsPerSample;
      else if (dp === d) palaceDoorCitizenGameSeconds += gameSecondsPerSample;
      else venueDoorCitizenGameSeconds += gameSecondsPerSample;
    }
  }

  // dwell runs: one body, one door, one uninterrupted stretch
  for (const b of bodies) {
    const dh = nearestHouse(b.x, b.z).d;
    const dp = Math.hypot(palaceDoor.x - b.x, palaceDoor.z - b.z);
    const dv = nearestVenue(b.x, b.z).d;
    const best = Math.min(dh, dp, dv);
    const absNow = day * GAME_SECONDS_PER_DAY + clock;
    const open = runOpen.get(b.id);
    if (dwelling(b.state) && best <= DOOR_ZONE) {
      const door = dh === best ? nearestHouse(b.x, b.z).cubeId : dp === best ? -1 : -2;
      const kind = dh === best ? 'house' : dp === best ? 'palace' : 'venue';
      if (!open || open.door !== door) {
        if (open) {
          runLengths.push((absNow - open.startAbs) / 60);
          runDetail.push({ minutes: (absNow - open.startAbs) / 60, state: runLastState.get(b.id) ?? '?', kind: open.kind, door: open.door, x: b.x, z: b.z, id: b.id });
        }
        runLastState.set(b.id, b.state);
        runOpen.set(b.id, { door, kind, startAbs: absNow });
      } else {
        runLastState.set(b.id, b.state);
        const len = absNow - open.startAbs;
        runCitizenGameSeconds += gameSecondsPerSample;
        if (len >= 3600) runCitizenGameSecondsOverHour += gameSecondsPerSample;
        if (len >= 7200) runCitizenGameSecondsOverTwoHours += gameSecondsPerSample;
      }
    } else if (open) {
      runLengths.push((absNow - open.startAbs) / 60);
      runDetail.push({ minutes: (absNow - open.startAbs) / 60, state: runLastState.get(b.id) ?? '?', kind: open.kind, door: open.door, x: b.x, z: b.z, id: b.id });
      runOpen.delete(b.id);
    }
  }

  // a body that goes out of sight (inside a house or a service building)
  // ends his stand at the door — an invisible man is not standing anywhere
  {
    const visibleIds = new Set(bodies.map((b) => b.id));
    const absNow = day * GAME_SECONDS_PER_DAY + clock;
    for (const [id, open] of [...runOpen.entries()]) {
      if (visibleIds.has(id)) continue;
      runLengths.push((absNow - open.startAbs) / 60);
      const lp = lastPos.get(id) ?? { x: 0, z: 0 };
      runDetail.push({
        minutes: (absNow - open.startAbs) / 60,
        state: runLastState.get(id) ?? '?',
        kind: open.kind,
        door: open.door,
        x: lp.x,
        z: lp.z,
        id,
      });
      runOpen.delete(id);
    }
  }

  // bodies on one point (visible overlap)
  const pairsNow = new Set<string>();
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const d = Math.hypot(bodies[i].x - bodies[j].x, bodies[i].z - bodies[j].z);
      if (d < STACK_DISTANCE) {
        const key = `${Math.min(bodies[i].id, bodies[j].id)}-${Math.max(bodies[i].id, bodies[j].id)}`;
        pairsNow.add(key);
        stackPairGameSeconds += gameSecondsPerSample;
        stackLongestByPair.set(key, (stackLongestByPair.get(key) ?? 0) + gameSecondsPerSample);
      }
    }
  }
  stackPairsPeak = Math.max(stackPairsPeak, pairsNow.size);

  // corridor pinch occupancy
  if (grid) {
    for (const b of bodies) {
      if (isCorridorPinchPoint(grid, b.x, b.z)) {
        if (still(b.id)) {
          pinchCitizenGameSeconds.stationary += gameSecondsPerSample;
          const key = `${Math.round(b.x / 3) * 3},${Math.round(b.z / 3) * 3}`;
          const rec = pinchSites.get(key) ?? { sec: 0, states: new Map(), door: 0 };
          rec.sec += gameSecondsPerSample;
          rec.states.set(b.state, (rec.states.get(b.state) ?? 0) + 1);
          rec.door = +Math.min(
            nearestHouse(b.x, b.z).d,
            Math.hypot(palaceDoor.x - b.x, palaceDoor.z - b.z)
          ).toFixed(1);
          pinchSites.set(key, rec);
        } else pinchCitizenGameSeconds.moving += gameSecondsPerSample;
      }
    }
  }

  // clusters of standing bodies
  const standers = bodies.filter((b) => still(b.id));
  const seen = new Set<number>();
  const groups: Body[][] = [];
  for (const b of standers) {
    if (seen.has(b.id)) continue;
    const stack = [b];
    seen.add(b.id);
    const group: Body[] = [];
    while (stack.length > 0) {
      const cur = stack.pop()!;
      group.push(cur);
      for (const o of standers) {
        if (seen.has(o.id)) continue;
        if (Math.hypot(cur.x - o.x, cur.z - o.z) <= GROUP_LINK) {
          seen.add(o.id);
          stack.push(o);
        }
      }
    }
    groups.push(group);
  }

  const currentGroups: { members: Set<number>; cx: number; cz: number; radius: number; group: Body[] }[] = [];
  for (const g of groups) {
    if (g.length < MIN_GROUP) continue;
    const cx = g.reduce((a, b) => a + b.x, 0) / g.length;
    const cz = g.reduce((a, b) => a + b.z, 0) / g.length;
    let radius = 0;
    for (const b of g) radius = Math.max(radius, Math.hypot(b.x - cx, b.z - cz));
    currentGroups.push({ members: new Set(g.map((b) => b.id)), cx, cz, radius, group: g });
    jamCitizenGameSeconds += g.length * gameSecondsPerSample;
    for (const b of g) {
      jamStateCitizenGameSeconds.set(b.state, (jamStateCitizenGameSeconds.get(b.state) ?? 0) + gameSecondsPerSample);
    }
  }

  // extend / open episodes
  const used = new Set<Episode>();
  for (const cg of currentGroups) {
    let hit: Episode | null = null;
    for (const ep of openEpisodes) {
      if (used.has(ep)) continue;
      if (Math.hypot(ep.cx - cg.cx, ep.cz - cg.cz) > EPISODE_LINK_DISTANCE) continue;
      let shared = 0;
      for (const m of cg.members) if (ep.members.has(m)) shared++;
      if (shared * 2 < Math.max(cg.members.size, ep.members.size)) continue;
      hit = ep;
      break;
    }
    if (!hit) {
      hit = {
        id: episodeSeq++,
        startClock: clock,
        startDay: day,
        lastClock: clock,
        lastDay: day,
        endClock: clock,
        endDay: day,
        members: new Set(cg.members),
        radius: cg.radius,
        maxSize: cg.group.length,
        cx: cg.cx,
        cz: cg.cz,
        states: new Map(),
        doorCubes: new Set(),
        sameDoorSamples: 0,
        samples: 0,
        open: true,
      };
      episodes.push(hit);
      openEpisodes.push(hit);
    }
    used.add(hit);
    hit.lastClock = clock;
    hit.lastDay = day;
    hit.endClock = clock;
    hit.endDay = day;
    hit.maxSize = Math.max(hit.maxSize, cg.group.length);
    hit.radius = Math.max(hit.radius, cg.radius);
    hit.samples++;
    hit.cx = hit.cx * 0.7 + cg.cx * 0.3;
    hit.cz = hit.cz * 0.7 + cg.cz * 0.3;
    for (const b of cg.group) {
      hit.members.add(b.id);
      hit.states.set(b.state, (hit.states.get(b.state) ?? 0) + 1);
      hit.doorCubes.add(nearestHouse(b.x, b.z).cubeId);
    }
    if (hit.doorCubes.size === 1 && cg.group.length >= MIN_GROUP) hit.sameDoorSamples++;
  }
  // close episodes not continued for 1 s real
  const stillOpen: Episode[] = [];
  for (const ep of openEpisodes) {
    if (used.has(ep)) stillOpen.push(ep);
    else {
      ep.open = false;
      if (episodeLengthGameMin(ep) >= MIN_EPISODE_GAME_MIN) recordSite(ep);
    }
  }
  openEpisodes = stillOpen;
}

function episodeLengthGameMin(ep: Episode): number {
  const startAbs = ep.startDay * GAME_SECONDS_PER_DAY + ep.startClock;
  const endAbs = ep.endDay * GAME_SECONDS_PER_DAY + ep.endClock;
  return (endAbs - startAbs) / 60;
}
function recordSite(ep: Episode): void {
  const dur = episodeLengthGameMin(ep);
  if (dur < MIN_EPISODE_GAME_MIN) return;
  const cellX = Math.round(ep.cx / 3) * 3;
  const cellZ = Math.round(ep.cz / 3) * 3;
  const key = `${cellX},${cellZ}`;
  const rec = siteMinutes.get(key) ?? { min: 0, episodes: 0, maxSize: 0, maxDur: 0, where: whereIs(ep.cx, ep.cz) };
  rec.min += dur * ep.maxSize;
  rec.episodes += 1;
  rec.maxSize = Math.max(rec.maxSize, ep.maxSize);
  rec.maxDur = Math.max(rec.maxDur, dur);
  rec.where = whereIs(ep.cx, ep.cz);
  siteMinutes.set(key, rec);
}
for (const ep of openEpisodes) {
  ep.open = false;
  if (episodeLengthGameMin(ep) >= MIN_EPISODE_GAME_MIN) recordSite(ep);
}

for (const [, r] of runOpen) {
  const absNow = day * GAME_SECONDS_PER_DAY + clock;
  runLengths.push((absNow - r.startAbs) / 60);
}
const fallbackStats = mgr.getRouteFallbackStats();
const agentCount = mgr.getAgentSnapshots().length;
Math.random = realRandom;
mgr.dispose();

const kept = episodes.filter((e) => episodeLengthGameMin(e) >= MIN_EPISODE_GAME_MIN);
const gameHours = (days * 24);
const jamCitizenGameHours = jamCitizenGameSeconds / 3600;
const longest = [...kept].sort((a, b) => episodeLengthGameMin(b) - episodeLengthGameMin(a));
const stackPairs = [...stackLongestByPair.entries()].sort((a, b) => b[1] - a[1]);
const fallbacks = { total: fallbackStats.total };

const summary = {
  seed: state.seed,
  months: state.months,
  walkSeed,
  days,
  kingdom: {
    population: game.population,
    citizens: game.citizens.length,
    houses: houses.length,
    cubes: game.cubes.length,
    totalMonths: game.totalMonths,
    homeCubes: new Set(game.citizens.map((c) => c.homeCubeId).filter((h) => h !== null)).size,
    homeless: game.citizens.filter((c) => c.homeCubeId === null).length,
    households: new Set(game.citizens.map((c) => c.householdId)).size,
    citizensPerHome: Object.values(
      game.citizens.reduce((acc: Record<string, number>, c) => {
        const k = String(c.homeCubeId);
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {})
    ).sort((a, b) => b - a),
  },
  agents: agentCount,
  visibleCitizenGameHours: +(visibleCitizenGameSeconds / 3600).toFixed(2),
  jams: {
    episodes: kept.length,
    episodesPerDay: +(kept.length / days).toFixed(2),
    citizenGameHoursInJam: +jamCitizenGameHours.toFixed(2),
    shareOfVisibleTime: visibleCitizenGameSeconds > 0 ? +(jamCitizenGameSeconds / visibleCitizenGameSeconds).toFixed(3) : 0,
    longestGameMinutes: longest.length ? +episodeLengthGameMin(longest[0]).toFixed(1) : 0,
    medianGameMinutes: kept.length
      ? +[...kept.map(episodeLengthGameMin)].sort((a, b) => a - b)[Math.floor(kept.length / 2)].toFixed(1)
      : 0,
    biggestCrowd: kept.reduce((a, e) => Math.max(a, e.maxSize), 0),
  },
  stacks: {
    pairGameHours: +(stackPairGameSeconds / 3600).toFixed(2),
    peakPairs: stackPairsPeak,
    longestPairGameMinutes: stackPairs.length ? +(stackPairs[0][1] / 60).toFixed(1) : 0,
    longestPair: stackPairs.length ? stackPairs[0][0] : null,
  },
  dwellRuns: (() => {
    const sorted = [...runLengths].sort((a, b) => a - b);
    const pct = (q: number) => (sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(1) : 0);
    return {
      runs: sorted.length,
      medianGameMinutes: pct(0.5),
      p90GameMinutes: pct(0.9),
      longestGameMinutes: sorted.length ? +sorted[sorted.length - 1].toFixed(1) : 0,
      citizenGameHoursStandingAtADoor: +(runCitizenGameSeconds / 3600).toFixed(2),
      shareOfThatInRunsOverOneGameHour: runCitizenGameSeconds > 0 ? +(runCitizenGameSecondsOverHour / runCitizenGameSeconds).toFixed(3) : 0,
      shareOfThatInRunsOverTwoGameHours: runCitizenGameSeconds > 0 ? +(runCitizenGameSecondsOverTwoHours / runCitizenGameSeconds).toFixed(3) : 0,
    };
  })(),
  jostle: {
    dwellingSamples,
    meanShovePerSample: dwellingSamples ? +(dwellingShoveSum / dwellingSamples).toFixed(4) : 0,
    shoveUnitsPerGameMinute: dwellingSamples
      ? +((dwellingShoveSum / dwellingSamples) * (60 / gameSecondsPerSample)).toFixed(2)
      : 0,
  },
  standing: {
    shareStationary: +(stationaryCitizenGameSeconds / Math.max(1, visibleCitizenGameSeconds)).toFixed(3),
    atADoorShare: +(doorCitizenGameSeconds / Math.max(1, visibleCitizenGameSeconds)).toFixed(3),
    houseDoorShare: +(houseDoorCitizenGameSeconds / Math.max(1, visibleCitizenGameSeconds)).toFixed(3),
    palaceDoorShare: +(palaceDoorCitizenGameSeconds / Math.max(1, visibleCitizenGameSeconds)).toFixed(3),
    venueDoorShare: +(venueDoorCitizenGameSeconds / Math.max(1, visibleCitizenGameSeconds)).toFixed(3),
    citizenGameHoursAtADoor: +(doorCitizenGameSeconds / 3600).toFixed(2),
  },
  pinchSites: [...pinchSites.entries()]
    .sort((a, b) => b[1].sec - a[1].sec)
    .slice(0, 6)
    .map(([k, v]) => ({
      cell: k,
      citizenGameMinutes: +(v.sec / 60).toFixed(0),
      nearestDoorUnits: v.door,
      states: Object.fromEntries([...v.states.entries()].sort((a, b) => b[1] - a[1])),
    })),
  pinch: {
    stationaryCitizenGameHours: +(pinchCitizenGameSeconds.stationary / 3600).toFixed(2),
    movingCitizenGameHours: +(pinchCitizenGameSeconds.moving / 3600).toFixed(2),
  },
  routeFallbacks: fallbacks.total,
  stateShare: Object.fromEntries(
    [...stateCitizenGameSeconds.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [k, +(v / Math.max(1, visibleCitizenGameSeconds)).toFixed(3)])
  ),
  jamStateShare: Object.fromEntries(
    [...jamStateCitizenGameSeconds.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => [k, +(v / Math.max(1, jamCitizenGameSeconds)).toFixed(3)])
  ),
  sites: [...siteMinutes.entries()]
    .sort((a, b) => b[1].min - a[1].min)
    .slice(0, 12)
    .map(([k, v]) => ({
      cell: k,
      where: v.where,
      episodes: v.episodes,
      citizenGameMinutes: +v.min.toFixed(0),
      maxSize: v.maxSize,
      maxEpisodeGameMinutes: +v.maxDur.toFixed(1),
    })),
  longestEpisodes: longest.slice(0, 12).map((e) => ({
    day: e.startDay,
    at: clockLabel(e.startClock),
    gameMinutes: +episodeLengthGameMin(e).toFixed(1),
    size: e.maxSize,
    radius: +e.radius.toFixed(2),
    where: whereIs(e.cx, e.cz),
    states: Object.fromEntries([...e.states.entries()].sort((a, b) => b[1] - a[1])),
    sameHouseDoor: e.doorCubes.size === 1,
  })),
};

function clockLabel(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

if (WANT_JSON) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`kingdom: seed ${state.seed}, ${state.months} months grown, population ${game.population}, ` +
    `citizens ${game.citizens.length}, houses ${houses.length}, visible agents ${summary.agents}, ` +
    `${days} game day(s) from ${startHour}:00, walk seed ${walkSeed}`);
  console.log(`visible citizen-time ${summary.visibleCitizenGameHours} game hours over ${gameHours} game hours of clock`);
  console.log('');
  console.log(`JAMS: ${summary.jams.episodes} episodes (${summary.jams.episodesPerDay}/day), ` +
    `${summary.jams.citizenGameHoursInJam} citizen-game-hours jammed ` +
    `(${(summary.jams.shareOfVisibleTime * 100).toFixed(1)}% of all visible citizen-time), ` +
    `longest ${summary.jams.longestGameMinutes} game min, median ${summary.jams.medianGameMinutes} game min, ` +
    `biggest crowd ${summary.jams.biggestCrowd}`);
  console.log(`STACKS: ${summary.stacks.pairGameHours} citizen-pair-game-hours inside 0.35u, peak ${summary.stacks.peakPairs} pairs, ` +
    `longest pair ${summary.stacks.longestPairGameMinutes} game min (${summary.stacks.longestPair})`);
  console.log(`STANDING: ${(summary.standing.shareStationary * 100).toFixed(1)}% of all visible citizen-time is spent ` +
    `not moving; ${(summary.standing.atADoorShare * 100).toFixed(1)}% is spent standing within ${DOOR_ZONE}u of a door ` +
    `(house ${(summary.standing.houseDoorShare * 100).toFixed(1)}%, palace ${(summary.standing.palaceDoorShare * 100).toFixed(1)}%, ` +
    `venue ${(summary.standing.venueDoorShare * 100).toFixed(1)}%) = ${summary.standing.citizenGameHoursAtADoor} citizen-game-hours`);
  console.log(`DWELL RUNS: ${summary.dwellRuns.runs} uninterrupted stretches standing at a door, ` +
    `median ${summary.dwellRuns.medianGameMinutes} game min, p90 ${summary.dwellRuns.p90GameMinutes}, ` +
    `longest ${summary.dwellRuns.longestGameMinutes} game min ` +
    `(${(summary.dwellRuns.longestGameMinutes / 60).toFixed(1)} game hours); ` +
    `${(summary.dwellRuns.shareOfThatInRunsOverOneGameHour * 100).toFixed(1)}% of that standing time is inside a run longer than ` +
    `one game hour, ${(summary.dwellRuns.shareOfThatInRunsOverTwoGameHours * 100).toFixed(1)}% longer than two`);
  console.log(`JOSTLE: a body standing at a door is shoved ${summary.jostle.meanShovePerSample}u per 0.25s sample = ` +
    `${summary.jostle.shoveUnitsPerGameMinute} units per game minute while it stands (${dwellingSamples} samples)`);
  console.log(`PINCH: ${summary.pinch.stationaryCitizenGameHours} citizen-game-hours standing in a corridor pinch, ` +
    `${summary.pinch.movingCitizenGameHours} passing through one`);
  console.log(`states (share of visible citizen-time): ${JSON.stringify(summary.stateShare)}`);
  console.log(`states inside jams: ${JSON.stringify(summary.jamStateShare)}`);
  for (const ps of summary.pinchSites) {
    console.log(`  pinch cell ${ps.cell}: ${ps.citizenGameMinutes} citizen-game-min, nearest door ${ps.nearestDoorUnits}u, ${JSON.stringify(ps.states)}`);
  }
  console.log('LONGEST DWELL RUNS:');
  for (const r of [...runDetail].sort((a, b) => b.minutes - a.minutes).slice(0, 6)) {
    console.log(`  ${r.minutes.toFixed(1)} game min at ${r.kind} door ${r.door} agent ${r.id} at (${r.x.toFixed(1)},${r.z.toFixed(1)}) state ${r.state}`);
  }
  console.log('');
  console.log('WHERE THE JAMS ARE (by citizen-game-minutes):');
  for (const s of summary.sites) {
    console.log(`  ${s.cell.padEnd(10)} ${String(s.episodes).padStart(3)} eps  ${String(s.citizenGameMinutes).padStart(6)} cgm  ` +
      `max ${s.maxSize} bodies  max ${s.maxEpisodeGameMinutes} game min  ${s.where}`);
  }
  console.log('');
  console.log('LONGEST EPISODES:');
  for (const e of summary.longestEpisodes) {
    console.log(`  day ${e.day} ${e.at}  ${String(e.gameMinutes).padStart(7)} game min  ${e.size} bodies  r=${e.radius}  ` +
      `${e.sameHouseDoor ? 'same house door' : 'mixed doors'}  ${JSON.stringify(e.states)}  ${e.where}`);
  }
}
