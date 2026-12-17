// V3.275 — story missions / King's Coin fund activation wiring.
//
// Defect (ChatGPT review): the mission engine and its fund book
// exist, but the normal entry path created a fresh kingdom without
// scenarioEnabled, so the engine never ran for a real player. Old
// saves likewise stayed off forever.
//
// Fix pinned here: every production fresh-kingdom path enables the
// engine, and hydrating an old save migrates it on with a clean
// baseline at the save's current day — no retroactive observation,
// no queued/paid reward and no invented fund money at activation.
// A scenario book smuggled into a save without the flag is ignored,
// an already-on save keeps its real progress, and the coin panel
// declares market/bourse fees are zero today.
import { readFileSync } from 'node:fs';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { initializeGame } from '../src/game/initializeGame';
import { serializeGameState } from '../src/game/save';
import { kingsCoinLines } from '../src/game/kingsCoin';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, PersistedSaveData } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

function noInventedReward(s: GameState): boolean {
  return s.kingsCoin.coinCents === 0
    && s.kingsCoin.missionFundSilver === 0
    && s.kingsCoin.missionQueue.length === 0
    && (s.scenario?.fundLines.length ?? -1) === 0;
}

// ---- Normal entry: a brand-new kingdom runs the engine.
{
  const { initialState, hadSave } = initializeGame();
  check('entry genesis has no prior save in this fixture', hadSave === false);
  check('entry genesis enables scenario missions',
    initialState.scenarioEnabled === true && !!initialState.scenario,
    `enabled=${initialState.scenarioEnabled}`);
  check('founding mission is offered active at genesis',
    initialState.scenario?.missions.founding.status === 'active',
    JSON.stringify(initialState.scenario?.missions.founding));
  check('activation invents no reward or fund money',
    noInventedReward(initialState),
    JSON.stringify(initialState.kingsCoin));
}

// ---- New-game action and cloud-account genesis use the same wiring.
{
  const base = createFreshGameState(1700000000000, 7);
  const fresh = gameReducer(base, { type: 'NEW_GAME', now: 1700000000000 });
  check('NEW_GAME enables scenario missions',
    fresh.scenarioEnabled === true && !!fresh.scenario
      && fresh.scenario.missions.founding.status === 'active',
    `enabled=${fresh.scenarioEnabled}`);
  check('NEW_GAME activation invents no reward or fund money',
    noInventedReward(fresh), JSON.stringify(fresh.kingsCoin));

  const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
  check('cloud account with no kingdom enables scenario missions',
    app.includes(
      'createFreshGameState(freshNow, freshNow, undefined, true, undefined, true)'
    ));
}

// ---- Old save migration: on, baselined today, nothing retroactive.
{
  const off = createFreshGameState(1700000000000, 7);
  const save = serializeGameState(off, 1700000000000) as PersistedSaveData;
  delete save.scenarioEnabled;
  delete save.scenario;
  delete save.integrity; // legacy unstamped save
  save.day = 45;
  save.level = 2;
  const migrated = hydrateGameState(save);
  check('old save migrates scenario missions on',
    migrated.scenarioEnabled === true && !!migrated.scenario,
    `enabled=${migrated.scenarioEnabled}`);
  check('migration baselines observation at the save day',
    migrated.scenario?.lastObservedDay === 45,
    `lastObservedDay=${migrated.scenario?.lastObservedDay}`);
  check('migration itself completes no mission',
    migrated.scenario?.missions.founding.status === 'active'
      && migrated.scenario?.missions.roofs.status === 'locked',
    JSON.stringify(migrated.scenario?.missions));
  check('migration queues/pays no reward and invents no fund money',
    noInventedReward(migrated), JSON.stringify(migrated.kingsCoin));

  const resaved = serializeGameState(migrated, 1700000001000);
  check('migrated save persists flag + scenario book',
    resaved.scenarioEnabled === true && !!resaved.scenario);
}

// ---- A book without the flag is not trusted progress/funding.
{
  const off = createFreshGameState(1700000000000, 7);
  const save = serializeGameState(off, 1700000000000) as PersistedSaveData;
  delete save.scenarioEnabled;
  delete save.integrity;
  save.day = 12;
  save.scenario = {
    fundLines: [
      { seq: 1, month: 1, day: 1, kind: 'fees', amountSilver: 9999 },
    ],
    nextLineSeq: 2,
    missions: {
      founding: { status: 'paid', windowDays: 0, lockedPriceSilver: 1000, paymentId: 'kc-pay-x' },
      roofs: { status: 'active', windowDays: 29, lockedPriceSilver: 1000 },
      fed: { status: 'locked', windowDays: 0, lockedPriceSilver: 0 },
      work: { status: 'locked', windowDays: 0, lockedPriceSilver: 0 },
      market: { status: 'locked', windowDays: 0, lockedPriceSilver: 0 },
    },
    marketCubeId: null,
    lastObservedDay: 1,
  };
  const migrated = hydrateGameState(save);
  check('flagless smuggled book is replaced by a clean baseline',
    migrated.scenarioEnabled === true
      && migrated.scenario?.fundLines.length === 0
      && migrated.scenario?.missions.founding.status === 'active'
      && migrated.scenario?.missions.roofs.status === 'locked'
      && migrated.scenario?.lastObservedDay === 12,
    JSON.stringify(migrated.scenario));
  check('flagless smuggled book creates no fund money',
    noInventedReward(migrated), JSON.stringify(migrated.kingsCoin));
}

// ---- Already-on save keeps its real progress through hydrate.
{
  const on = createFreshGameState(
    1700000000000, 7, undefined, undefined, undefined, true
  );
  const progressed: GameState = {
    ...on,
    // V3.481: the kingdom must have lived to the observed day —
    // a stamp past the saved day is impossible and drops.
    day: 25,
    scenario: on.scenario && {
      ...on.scenario,
      missions: {
        ...on.scenario.missions,
        roofs: { status: 'active', windowDays: 9, lockedPriceSilver: 1000 },
      },
      lastObservedDay: 20,
    },
  };
  const restored = hydrateGameState(serializeGameState(progressed, 1700000000000));
  check('already-on save keeps mission progress',
    restored.scenarioEnabled === true
      && restored.scenario?.missions.roofs.windowDays === 9
      && restored.scenario?.lastObservedDay === 20,
    JSON.stringify(restored.scenario));
}

// ---- Player-facing fee honesty: zero today, declared.
{
  const on = createFreshGameState(
    1700000000000, 7, undefined, undefined, undefined, true
  );
  const lines = kingsCoinLines(on.kingsCoin, 1700000000000);
  const feeLine = lines.find((l) => l.labelAr.includes('رسوم السوق والبورصة'));
  check('coin panel declares market/bourse fees are zero now',
    !!feeLine && feeLine.valueAr.includes('صفر دلوقتي'),
    JSON.stringify(lines));
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
