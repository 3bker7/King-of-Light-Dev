// Decision-Trace Recorder — gate suite (sandbox/trace-recorder).
// Run: bun sandbox-tests/trace-recorder-test.ts
//
// Proves the recorder's hard invariants:
//  A. Unit level (fast, no sim): king-view summary reads the fresh-game
//     anchor (satisfaction exactly 85); dispatch counts executions
//     independently of records; a throwing sink drops records, never
//     the run; pre-poisoned records cannot alter a dispatch result.
//  B. Battery level (subprocess runs of trace-recorder-battery.ts):
//     with the recorder OFF vs ON, two personas produce identical
//     headline summaries AND identical final-state hashes; the JSONL
//     reconciles arithmetically (lines == recorded == executed −
//     dropped; exactly one SET_TAX_POLICY per month; seq 1..N).
//
// Env: TRACE_TEST_MONTHS (default 12 — the full 60-month proof is run
// as gate evidence with the same harness and cited in SANDBOX-REPORT).

import { createFreshGameState, gameReducer } from '../repo/src/game/gameState';
import {
  DecisionTraceRecorder,
  outcomeFingerprint,
  summarizeKingView,
  TRACE_SCHEMA_VERSION,
} from '../repo/src/game/traceRecorder';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL  ${name} ${detail}`); }
}

const MONTHS = Number(process.env.TRACE_TEST_MONTHS ?? 12);
const KNOWN_ACTIONS = ['SET_TAX_POLICY', 'BUY_MATERIALS', 'BUY_CUBES_BULK', 'PLACE_THEME', 'TRADE_RESOURCE'];

// ---------- A. unit level ----------
{
  const fresh = createFreshGameState(2002);
  const view = summarizeKingView(fresh);
  check('A1 fresh-state king view: satisfaction anchor exactly 85', view.satisfaction === 85, `got ${view.satisfaction}`);
  check('A2 fresh-state king view: basket index 100 at genesis anchors', view.basket === 100, `got ${view.basket}`);
  check('A3 fresh-state king view: all numeric fields finite',
    [view.treasuryGold, view.worldGold, view.population, view.foodTotal].every(Number.isFinite));
  check('A4 schema version is 1', TRACE_SCHEMA_VERSION === 1);

  // OFF: executions counted, nothing recorded, result is the reducer's.
  const off = new DecisionTraceRecorder(false);
  const s1 = off.dispatch(gameReducer, fresh, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 },
    { runId: 'unit', persona: 'HONEST', month: 1, reason: 'unit' });
  check('A5 OFF: dispatch applied (tax set)', s1.taxPolicy.mode === 'take' && s1.taxPolicy.percent === 15);
  check('A6 OFF: executed counted, zero records', off.executedCount === 1 && off.records.length === 0);

  // ON: one record, reconciles, action detached from caller mutation.
  const on = new DecisionTraceRecorder(true);
  const act = { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 } as const;
  const s2 = on.dispatch(gameReducer, fresh, act, { runId: 'unit', persona: 'HONEST', month: 1, reason: 'unit tax' });
  check('A7 ON: exactly one record for one dispatch', on.records.length === 1 && on.executedCount === 1 && on.droppedCount === 0);
  const rec = on.records[0];
  check('A8 ON: record carries before/after + reason',
    rec.before.satisfaction === 85 && rec.after.treasuryGold === s2.gold && rec.reason === 'unit tax' && rec.seq === 1);
  check('A9 ON: no-op dispatch recorded as accepted=false',
    (() => {
      const r2 = new DecisionTraceRecorder(true);
      r2.dispatch(gameReducer, s2, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 },
        { runId: 'unit', persona: 'HONEST', month: 1, reason: 'same tax again' });
      return r2.records.length === 1 && r2.records[0].after.accepted === false;
    })());

  // Failure isolation: a throwing sink drops the record, never the run.
  const sab = new DecisionTraceRecorder(true);
  sab.onRecord = () => { throw new Error('sink exploded'); };
  const s3 = sab.dispatch(gameReducer, fresh, { type: 'SET_TAX_POLICY', mode: 'grant', percent: 25 },
    { runId: 'unit', persona: 'KIND', month: 1, reason: 'sabotaged sink' });
  check('A10 isolation: run result intact despite throwing sink',
    s3.taxPolicy.mode === 'grant' && s3.taxPolicy.percent === 25);
  check('A11 isolation: drop counted, records empty, executed counted',
    sab.droppedCount === 1 && sab.records.length === 0 && sab.executedCount === 1);

  // Exploit: pre-poisoned records cannot influence a dispatch result.
  // Both arms dispatch from the SAME genesis object (the reducer does
  // not mutate its input — verified in A12b), and the comparison uses
  // the outcome fingerprint: full-JSON equality is not available here
  // because the engine stamps process-sequence ids (toasts, decrees)
  // that advance between any two dispatches in one process — those
  // stamps are not kingdom content and the fingerprint excludes them
  // by design.
  const clean = new DecisionTraceRecorder(true);
  const poisoned = new DecisionTraceRecorder(true);
  poisoned.records.push({
    v: 1, runId: 'forged', persona: 'HONEST', month: 99, seq: 999,
    action: { type: 'SET_TAX_POLICY', mode: 'take', percent: 99 },
    reason: 'forged', before: rec.before, after: rec.after,
  });
  const freshSnap = JSON.stringify(fresh);
  const a = clean.dispatch(gameReducer, fresh, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 },
    { runId: 'unit', persona: 'HONEST', month: 1, reason: 'x' });
  check('A12b reducer purity: dispatch does not mutate its input state',
    JSON.stringify(fresh) === freshSnap);
  const b = poisoned.dispatch(gameReducer, fresh, { type: 'SET_TAX_POLICY', mode: 'take', percent: 15 },
    { runId: 'unit', persona: 'HONEST', month: 1, reason: 'x' });
  check('A12 exploit: forged pre-filled records do not alter dispatch result (outcome fingerprint)',
    outcomeFingerprint(a) === outcomeFingerprint(b) &&
    a.taxPolicy.mode === b.taxPolicy.mode && a.taxPolicy.percent === b.taxPolicy.percent);
  check('A13 JSONL round-trip: every line parses as one record',
    (() => {
      const lines = on.toJSONL().split('\n').filter(Boolean);
      return lines.length === 1 && JSON.parse(lines[0]).action.type === 'SET_TAX_POLICY';
    })());
}

// ---------- B. battery level (subprocess) ----------
interface KingdomOut {
  id: string; finalStateHash: string;
  traceExecuted: number; traceRecorded: number; traceDropped: number;
  [k: string]: unknown;
}
async function runBattery(persona: string, traceOn: boolean, tag: string) {
  const outJson = `/tmp/trace-test-${tag}.json`;
  const outJsonl = `/tmp/trace-test-${tag}.jsonl`;
  const env: Record<string, string> = {
    ...process.env as Record<string, string>,
    BATTERY_ONLY: persona, BATTERY_MONTHS: String(MONTHS), BATTERY_OUT: outJson,
    TRACE: traceOn ? 'on' : 'off', TRACE_OUT: outJsonl, TRACE_RUN_ID: `suite-${tag}`,
  };
  const cwd = new URL('..', import.meta.url).pathname;
  const t0 = Date.now();
  await new Promise<void>((resolve, reject) => {
    execFile('bun', ['tests/trace-recorder-battery.ts'], { cwd, env, maxBuffer: 64 * 1024 * 1024 },
      (err) => (err ? reject(new Error(`battery ${tag} failed: ${err.message.slice(0, 400)}`)) : resolve()));
  });
  const ms = Date.now() - t0;
  const summary = JSON.parse(readFileSync(outJson, 'utf8')) as { kingdoms: KingdomOut[] };
  let jsonl: Record<string, unknown>[] = [];
  if (traceOn) {
    const text = readFileSync(outJsonl, 'utf8');
    jsonl = text.split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>);
  }
  return { kingdom: summary.kingdoms[0], jsonl, ms };
}

function headline(k: KingdomOut): string {
  const { finalStateHash: _h, traceExecuted: _e, traceRecorded: _r, traceDropped: _d, ...rest } = k;
  return JSON.stringify(rest);
}

for (const persona of ['HONEST', 'FIRM']) {
  const off = await runBattery(persona, false, `${persona.toLowerCase()}-off`);
  const on = await runBattery(persona, true, `${persona.toLowerCase()}-on`);
  check(`B1 ${persona}: headline summary identical OFF vs ON`, headline(off.kingdom) === headline(on.kingdom));
  check(`B2 ${persona}: final-state hash identical OFF vs ON`,
    off.kingdom.finalStateHash === on.kingdom.finalStateHash,
    `${off.kingdom.finalStateHash.slice(0, 12)} vs ${on.kingdom.finalStateHash.slice(0, 12)}`);
  check(`B3 ${persona}: OFF executed dispatches counted, zero recorded`,
    off.kingdom.traceExecuted > 0 && off.kingdom.traceRecorded === 0);
  check(`B4 ${persona}: reconciliation — recorded + dropped == executed`,
    on.kingdom.traceRecorded + on.kingdom.traceDropped === on.kingdom.traceExecuted,
    `recorded=${on.kingdom.traceRecorded} dropped=${on.kingdom.traceDropped} executed=${on.kingdom.traceExecuted}`);
  check(`B5 ${persona}: JSONL lines == recorded count`, on.jsonl.length === on.kingdom.traceRecorded,
    `${on.jsonl.length} vs ${on.kingdom.traceRecorded}`);
  const taxCount = on.jsonl.filter((r) => (r.action as Record<string, unknown>).type === 'SET_TAX_POLICY').length;
  check(`B6 ${persona}: exactly one SET_TAX_POLICY record per month (${MONTHS})`, taxCount === MONTHS, `got ${taxCount}`);
  check(`B7 ${persona}: seq is 1..N consecutive`,
    on.jsonl.every((r, i) => r.seq === i + 1));
  check(`B8 ${persona}: every record well-formed (known action, finite king view, reason stated)`,
    on.jsonl.every((r) => {
      const b = r.before as Record<string, unknown>;
      return KNOWN_ACTIONS.includes(String((r.action as Record<string, unknown>).type)) &&
        typeof r.reason === 'string' && (r.reason as string).length > 0 &&
        Number.isFinite(b.satisfaction as number) && Number.isFinite(b.worldGold as number) &&
        r.persona === persona && (r.month as number) >= 1 && (r.month as number) <= MONTHS;
    }));
  const overhead = Math.round(((on.ms - off.ms) / off.ms) * 1000) / 10;
  console.log(`PERF  ${persona}: OFF ${Math.round(off.ms / 1000)}s ON ${Math.round(on.ms / 1000)}s overhead ${overhead}% (subprocess wall, noise-tolerant bound 50%)`);
  check(`B9 ${persona}: recorder overhead < 50% (measured ${overhead}%)`, overhead < 50);
}

console.log(`\n==== TRACE-RECORDER RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
process.exit(fail ? 1 : 0);
