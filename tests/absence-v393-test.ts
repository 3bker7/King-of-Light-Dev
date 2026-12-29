// Noor Al-Shaab V3.93 — trusted absence clock, chronological
// absence equation, defection shield, honest visit presence.
// Run: bun tests/absence-v393-test.ts
import { readFileSync } from 'node:fs';
import {
  fetchTrustedTimeSample,
  resolveAbsenceWindow,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { advanceAbsenceProduction } from '../src/game/absenceProduction';
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import type { GameState, PersistedSaveData } from '../src/game/types';
import {
  parsePresenceAtMs,
  presenceStatusAr,
} from '../src/net/worldTypes';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const sample = (serverNowMs: number, deviceNowMs = serverNowMs): TrustedTimeSample => ({
  serverNowMs,
  deviceNowMs,
  performanceNowMs: 0,
  source: 'test',
});

function trustedSave(mutate?: (state: GameState) => void): PersistedSaveData {
  const state = createFreshGameState(T0);
  mutate?.(state);
  const saved = serializeGameState(state, T0);
  saved.lastSavedAt = T0;
  saved.trustedSavedAt = T0;
  return saved;
}

function settle(
  saved: PersistedSaveData,
  serverNowMs: number,
  deviceNowMs = serverNowMs
) {
  return simulateOfflineProgress(saved, deviceNowMs, {
    trustedSample: sample(serverNowMs, deviceNowMs),
    deviceNowMs,
    legacySimulation: false,
  });
}

// ── Clock law: forward, backward, disconnected, migration ──────────
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: T0,
    trustedSavedAtMs: T0,
    deviceNowMs: T0 + HOUR,
    trustedSample: sample(T0 + HOUR),
  });
  check('trusted anchors grant exactly the external hour', w.trusted && w.elapsedSeconds === 3600);
}
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: T0,
    trustedSavedAtMs: T0,
    deviceNowMs: T0 + 90 * DAY,
    trustedSample: sample(T0 + HOUR, T0 + 90 * DAY),
  });
  check(
    'device clock +90d grants only the external hour',
    w.elapsedSeconds === 3600 && w.deviceElapsedSeconds === 90 * 86400,
    `elapsed=${w.elapsedSeconds}`
  );
}
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: T0,
    trustedSavedAtMs: T0,
    deviceNowMs: T0 - 30 * DAY,
    trustedSample: sample(T0 + HOUR, T0 - 30 * DAY),
  });
  check('device clock -30d neither erases nor inflates absence', w.elapsedSeconds === 3600);
}
{
  const saved = trustedSave();
  const r = simulateOfflineProgress(saved, T0 + 30 * DAY, {
    trustedSample: null,
    deviceNowMs: T0 + 30 * DAY,
    legacySimulation: false,
  });
  check(
    'disconnected: pending, nothing granted, anchors unmoved',
    r.absenceWindow.pending &&
      r.absenceWindow.elapsedSeconds === 0 &&
      r.restored.lastSavedAt === T0 &&
      r.restored.trustedSavedAt === T0 &&
      r.restored.day === saved.day,
    JSON.stringify(r.absenceWindow)
  );
  check(
    'disconnected declaration is explicit Arabic',
    (r.awayReport?.absence?.declarationAr ?? '').includes('الاتصال ما كمّلش')
  );
}
{
  const saved = trustedSave();
  delete saved.trustedSavedAt;
  saved.lastSavedAt = T0 - 30 * DAY; // clock set back before saving
  const r = settle(saved, T0 + HOUR);
  check(
    'no-anchor save: unprovable past grants nothing, anchor starts now',
    r.absenceWindow.trust === 'untrusted-no-anchor' &&
      r.absenceWindow.elapsedSeconds === 0 &&
      r.restored.trustedSavedAt === T0 + HOUR &&
      r.restored.day === saved.day
  );
}
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: T0,
    trustedSavedAtMs: T0,
    deviceNowMs: T0 + HOUR,
    trustedSample: sample(T0 - HOUR),
  });
  check('server older than anchor: refused, no time travel', w.pending && w.elapsedSeconds === 0);
}
{
  const w = resolveAbsenceWindow({
    lastSavedAtMs: T0,
    trustedSavedAtMs: T0,
    deviceNowMs: T0 + 120 * DAY,
    trustedSample: sample(T0 + 120 * DAY),
  });
  check(
    'declared cap: 120d external settles 90d and says capped',
    w.elapsedSeconds === 90 * 3600 && w.wasCapped
  );
}

// ── HTTP Date sample: parse, midpoint, failure is disconnect ───────
{
  const serverMs = Date.parse('Wed, 01 Jan 2025 00:00:00 GMT');
  let perf = 1000;
  const ok = await fetchTrustedTimeSample({
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      perf = 1200;
      return new Response(null, {
        headers: { date: 'Wed, 01 Jan 2025 00:00:00 GMT' },
      });
    }) as typeof fetch,
    deviceNow: () => T0,
    performanceNow: () => perf,
  });
  check(
    'HTTP Date sample centres the second + half round trip',
    ok?.serverNowMs === serverMs + 500 + 100,
    `got ${ok?.serverNowMs}`
  );
  const noHeader = await fetchTrustedTimeSample({
    url: 'https://example.invalid/',
    fetchFn: (async () => new Response(null)) as typeof fetch,
  });
  const failed = await fetchTrustedTimeSample({
    url: 'https://example.invalid/',
    fetchFn: (async () => {
      throw new Error('offline');
    }) as typeof fetch,
  });
  check('missing Date / network failure => null, never device fallback', noHeader === null && failed === null);
}

// ── Production: no 12h stop; event skipping == per-second ──────────
function chainKingdom(): GameState {
  const state = createFreshGameState(T0);
  // Founding board now holds fewer than 4 empty player plots; grant
  // the adjacent western block as bought land for the chain fixture.
  state.cubes = state.cubes.map((c) =>
    c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null
      ? { ...c, owner: 'player' as const }
      : c
  );
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const themes = ['wheat_farm', 'mill', 'bakery', 'clothing_shop'] as const;
  themes.forEach((theme, i) => {
    empty[i].themeId = theme;
    empty[i].builtAt = 1;
  });
  state.warehouse.water = 500;
  state.warehouse.seeds = 200;
  state.population = 30;
  return state;
}

function productionInput(state: GameState, seconds: number) {
  return {
    cubes: structuredClone(state.cubes),
    warehouse: { ...state.warehouse },
    chains: structuredClone(state.chains),
    population: state.population,
    citizens: structuredClone(state.citizens),
    prices: { ...state.prices },
    livePressure: {},
    gold: {
      gold: state.gold,
      treasurySilver: state.treasurySilver,
      citizenWealth: state.citizenWealth,
      palaceOfPeople: structuredClone(state.palaceOfPeople),
      peoplesBank: structuredClone(state.peoplesBank),
      ledger: [...state.ledger],
      day: state.day,
      citizens: structuredClone(state.citizens),
    },
    kingdomPath: state.kingdomPath,
    bridges: state.bridges,
    day: state.day,
    totalMonths: state.totalMonths,
    startTotalGameMinutes: 0,
    seconds,
  };
}

{
  const state = chainKingdom();
  const bulk = advanceAbsenceProduction(productionInput(state, 3600));
  let cur = productionInput(state, 1);
  let last = advanceAbsenceProduction(cur);
  for (let i = 1; i < 3600; i++) {
    cur = {
      ...cur,
      cubes: last.cubes,
      warehouse: last.warehouse,
      chains: last.chains,
      citizens: last.citizens,
      prices: last.prices,
      livePressure: last.livePressure,
      gold: last.gold,
      startTotalGameMinutes: i / 60,
      seconds: 1,
    };
    last = advanceAbsenceProduction(cur);
  }
  check(
    'event-skipped hour equals per-second hour (warehouse+prices+gold)',
    JSON.stringify(bulk.warehouse) === JSON.stringify(last.warehouse) &&
      JSON.stringify(bulk.prices) === JSON.stringify(last.prices) &&
      bulk.gold.gold === last.gold.gold,
    `bulk=${JSON.stringify(bulk.warehouse)} perSec=${JSON.stringify(last.warehouse)}`
  );
  check(
    'chain actually produced/traded in the fixture hour',
    bulk.chainTradeQty > 0 ||
      Object.values(bulk.producedByResource).some((v) => (v ?? 0) > 0),
    `tradeQty=${bulk.chainTradeQty} produced=${JSON.stringify(bulk.producedByResource)}`
  );
}
{
  const saved = trustedSave((state) => {
    state.cubes = state.cubes.map((c) =>
      c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null
        ? { ...c, owner: 'player' as const }
        : c
    );
    const empty = state.cubes.filter(
      (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
    );
    empty[0].themeId = 'wheat_farm';
    empty[1].themeId = 'mill';
    empty[2].themeId = 'bakery';
    state.warehouse.water = 5000;
    state.warehouse.seeds = 1000;
    state.population = 30;
  });
  const r = settle(saved, T0 + 24 * HOUR);
  check(
    'production runs the full 24h absence, no 12h stop',
    r.awayReport?.absence?.productionSeconds === 24 * 3600 &&
      r.awayReport.daysElapsed === 24,
    `prod=${r.awayReport?.absence?.productionSeconds} days=${r.awayReport?.daysElapsed}`
  );
}

// ── Chronological settlement: months, daily wage, aggregate ────────
{
  const saved = trustedSave();
  const r = settle(saved, T0 + 65 * HOUR);
  check(
    '65 game days settle 65 daily + 2 monthly, one aggregate report',
    r.awayReport?.absence?.dailySettlements === 65 &&
      r.awayReport?.absence?.monthlySettlements === 2 &&
      r.restored.day === saved.day + 65 &&
      r.restored.totalMonths === saved.totalMonths + 2,
    JSON.stringify(r.awayReport?.absence)
  );
  const again = settle(structuredClone(saved), T0 + 65 * HOUR);
  check(
    'same save + same trusted window is deterministic',
    JSON.stringify(again.restored) === JSON.stringify(r.restored)
  );
}
{
  const saved = trustedSave((state) => {
    state.salarySystem = { ...state.salarySystem, mode: 'daily' };
    state.gold = 100000;
    state.treasurySilver = 100000;
  });
  const oneDay = settle(structuredClone(saved), T0 + HOUR);
  const month = settle(structuredClone(saved), T0 + 30 * HOUR);
  const dailyPaid = month.awayReport?.absence?.dailyWagePaidSilver ?? 0;
  check(
    'daily wages settle day by day across a month boundary',
    dailyPaid > 0 &&
      (oneDay.awayReport?.absence?.dailyWagePaidSilver ?? 0) > 0 &&
      dailyPaid > (oneDay.awayReport?.absence?.dailyWagePaidSilver ?? 0) &&
      month.awayReport?.absence?.monthlySettlements === 1,
    `oneDay=${oneDay.awayReport?.absence?.dailyWagePaidSilver} month=${dailyPaid}`
  );
}

// ── Defection shield ────────────────────────────────────────────────
{
  const saved = trustedSave((state) => {
    state.reputation = 0;
    state.satisfaction = 0;
    state.warehouse.crops = 0;
    state.warehouse.water = 0;
    state.warehouse.bread = 0;
    // Founding production would feed the kingdom and no collapse
    // would occur; strip it so the shield is what is measured.
    state.cubes = state.cubes.map((c) =>
      c.themeId === 'palace' ? c : { ...c, themeId: null, secondThemeId: null }
    );
    state.gold = 0;
  });
  const startPop = saved.population;
  const floor = startPop - Math.max(1, Math.floor(startPop * 0.1));
  const r = settle(saved, T0 + 30 * HOUR);
  check(
    'shield: satisfaction collapse cannot empty the kingdom in absence',
    r.restored.population >= floor &&
      (r.awayReport?.absence?.shieldedDefections ?? 0) > 0,
    `pop ${startPop} -> ${r.restored.population}, floor=${floor}, shielded=${r.awayReport?.absence?.shieldedDefections}`
  );
  check(
    'return shield is stamped for the live days after return',
    (r.restored.absenceShieldUntilDay ?? 0) >= r.restored.day + 7 &&
      (r.restored.absenceShieldFloor ?? 0) > 0,
    `floor=${r.restored.absenceShieldFloor} until=${r.restored.absenceShieldUntilDay} day=${r.restored.day}`
  );
}

// ── Visit presence honesty ──────────────────────────────────────────
{
  check(
    'presence parse: Timestamp-like, seconds, number, junk',
    parsePresenceAtMs({ toMillis: () => T0 }) === T0 &&
      parsePresenceAtMs({ seconds: T0 / 1000, nanoseconds: 0 }) === T0 &&
      parsePresenceAtMs(T0) === T0 &&
      parsePresenceAtMs('now') === null &&
      parsePresenceAtMs(undefined) === null
  );
  check(
    'fresh server presence is live',
    presenceStatusAr(T0 - 60_000, T0).live === true
  );
  const stale = presenceStatusAr(T0 - 3 * HOUR, T0);
  check(
    'stale presence declares absent last-published, never live',
    !stale.live && stale.labelAr.includes('غائب') && stale.labelAr.includes('ليست بثاً حياً'),
    stale.labelAr
  );
  const none = presenceStatusAr(null, T0);
  check(
    'no presence stamp declares untrusted, never live',
    !none.live && none.labelAr.includes('مفيش تأكيد حضور لصاحبها')
  );
  check(
    'no trusted visitor clock cannot confirm liveness',
    presenceStatusAr(T0 - 60_000, null).live === false
  );
  const rules = readFileSync(
    new URL('../firestore.rules', import.meta.url),
    'utf8'
  );
  check(
    'firestore rules bind presenceAt to server request.time',
    (rules.match(/presenceAt == request\.time/g) ?? []).length >= 3
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
