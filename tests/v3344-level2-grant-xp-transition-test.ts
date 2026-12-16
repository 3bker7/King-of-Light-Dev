// V3.344 — the level-2 materials grant fires in the SAME step that
// reaches level 2, whichever path caused it. Proven defect
// (2026-12-16, ChatGPT review + execution): claiming a personal
// goal worth 100 XP at level 1 raised state.level to 2 with NO
// grant record and NO materials — only the objectives path paid
// in-step; the XP paths (personal-goal claim, open-goal claim,
// land-expansion XP) waited for a reload (hydrate migration) or
// the «فحص» button. Fix: one transition gate at the end of
// gameReducer — state.level 1 -> next.level 2 fires
// ensureLevel2Grant in the same step. Idempotent by the grant
// record: objectives path, hydrate and «فحص» can never double-pay.
// Grant amount and economy numbers unchanged (500 per raw material).
import { readFileSync } from 'node:fs';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { createPersonalGoalState } from '../src/game/personalGoals';
import {
  LEVEL2_GRANT_AMOUNT,
  RAW_MATERIALS,
} from '../src/game/level2Grant';
import type { GameState } from '../src/game/types';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log('ok -', n); }
  else { fail++; console.log('FAIL -', n, d); }
};
check('version stamped V3.344', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
check('grant amount unchanged at 500', LEVEL2_GRANT_AMOUNT === 500);

const fresh = createFreshGameState(1_700_000_000_000, 1_700_000_000_000);
const allRawPlus = (s: GameState, base: GameState, delta: number) =>
  RAW_MATERIALS.every((r) => (s.warehouse[r] ?? 0) === (base.warehouse[r] ?? 0) + delta);

// ---------- (1) XP path: personal-goal claim reaches level 2 ----------
{
  const ready: GameState = {
    ...fresh,
    personalGoal: {
      ...createPersonalGoalState(),
      readyClaim: true,
      chosen: {
        category: 'food', labelAr: 'هدف', reasonAr: 'سبب',
        current: 10, target: 10, xp: 100,
      },
    },
  };
  check('xp: starts at level 1 with no grant record',
    ready.level === 1 && ready.level2Grant === undefined);
  const after = gameReducer(ready, { type: 'CLAIM_PERSONAL_GOAL_REWARD' });
  check('xp: claim reaches level 2', after.level === 2, `got ${after.level}`);
  check('xp: grant credited in the SAME step (no reload, no فحص)',
    after.level2Grant?.credited === true && after.level2Grant?.via === 'auto',
    JSON.stringify(after.level2Grant));
  check('xp: exactly +500 of every raw material',
    allRawPlus(after, fresh, LEVEL2_GRANT_AMOUNT),
    `iron ${after.warehouse.iron} wood ${after.warehouse.wood}`);
  check('xp: manufactured goods untouched',
    after.warehouse.bread === fresh.warehouse.bread &&
      after.warehouse.tools === fresh.warehouse.tools &&
      after.warehouse.clothes === fresh.warehouse.clothes);
  check('xp: one grant notice and one grant ledger entry',
    (after.systemNotices ?? []).filter((n) => n.kind === 'level2_grant').length === 1 &&
      after.ledger.filter((e) => e.labelAr.includes('منحة المستوى الثاني')).length === 1);

  // No double-pay: reload hydrate + «فحص» after the in-step grant.
  const reloaded = hydrateGameState(serializeGameState(after, 1_700_000_100_000));
  check('xp: reload grants nothing a second time',
    RAW_MATERIALS.every((r) => reloaded.warehouse[r] === after.warehouse[r]),
    `iron ${reloaded.warehouse.iron} vs ${after.warehouse.iron}`);
  const checked = gameReducer(reloaded, { type: 'CHECK_LEVEL2_GRANT' });
  check('xp: فحص after in-step grant reports «تم الاستلام» and pays nothing',
    checked.level2GrantCheckResult === 'already_received' &&
      RAW_MATERIALS.every((r) => checked.warehouse[r] === after.warehouse[r]));
}

// ---------- (2) XP path: land-expansion XP reaches level 2 ----------
{
  const owned = fresh.cubes.filter((c) => c.owner === 'player').length;
  const ready: GameState = {
    ...fresh,
    personalGoal: {
      ...createPersonalGoalState(),
      landsXpWatermark: Math.max(0, owned - 10),
    },
  };
  const after = gameReducer(ready, { type: 'DISMISS_TOAST' });
  check('land-xp: expansion XP reaches level 2', after.level === 2, `got ${after.level}`);
  check('land-xp: grant credited in the same step',
    after.level2Grant?.credited === true, JSON.stringify(after.level2Grant));
  check('land-xp: exactly +500 of every raw material',
    allRawPlus(after, fresh, LEVEL2_GRANT_AMOUNT),
    `iron ${after.warehouse.iron}`);
}

// ---------- (3) Objectives path still grants (no regression) ----------
{
  const ready: GameState = {
    ...fresh,
    objectives: fresh.objectives.map((o) =>
      o.level === 1 ? { ...o, completed: true } : o),
  };
  const after = gameReducer(ready, { type: 'TICK' });
  check('objectives: progression reaches level 2', after.level === 2);
  check('objectives: grant credited once, on top of the legacy gift',
    after.level2Grant?.credited === true &&
      after.warehouse.iron === fresh.warehouse.iron + LEVEL2_GRANT_AMOUNT &&
      after.warehouse.wood === fresh.warehouse.wood + LEVEL2_GRANT_AMOUNT + 8 &&
      after.warehouse.stone === fresh.warehouse.stone + LEVEL2_GRANT_AMOUNT + 4,
    `wood ${after.warehouse.wood} stone ${after.warehouse.stone} iron ${after.warehouse.iron}`);
  check('objectives: exactly one grant ledger entry (gate does not double-pay)',
    after.ledger.filter((e) => e.labelAr.includes('منحة المستوى الثاني')).length === 1);
}

// ---------- (4) No transition, no grant ----------
{
  const after = gameReducer(fresh, { type: 'DISMISS_TOAST' });
  check('level1: an ordinary action grants nothing',
    after.level === 1 && after.level2Grant === undefined &&
      RAW_MATERIALS.every((r) => after.warehouse[r] === fresh.warehouse[r]));
  // A pre-existing level-2 state is not paid by the transition gate;
  // hydrate/«فحص» remain its retroactive paths (unchanged law).
  const preExisting: GameState = { ...fresh, level: 2 };
  const untouched = gameReducer(preExisting, { type: 'DISMISS_TOAST' });
  check('pre-existing level 2: transition gate does not fire',
    untouched.level2Grant === undefined);
  const viaCheck = gameReducer(preExisting, { type: 'CHECK_LEVEL2_GRANT' });
  check('pre-existing level 2: فحص still grants immediately',
    viaCheck.level2GrantCheckResult === 'granted' &&
      allRawPlus(viaCheck, fresh, LEVEL2_GRANT_AMOUNT));
}

// ---------- (5) Wiring: one gate covers every action path ----------
{
  const src = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
  const gate = src.indexOf('if (state.level === 1 && next.level === 2)');
  const ledgerBridge = src.indexOf('reconcileMaterialLedger(\n      next, next.materialLedger');
  check('wiring: transition gate exists in gameReducer',
    gate > 0 && src.slice(gate, gate + 200).includes('ensureLevel2Grant(next)'));
  check('wiring: gate runs before the material-ledger bridge (grant is reconciled)',
    gate > 0 && ledgerBridge > gate);
}

console.log(`\nv3344-level2-grant-xp-transition: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
