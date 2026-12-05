// Move Log L1 — the pure classifier (design §1.2).
//
// serialize -> rule lookup -> evaluate declared equations in exact
// integer silver -> three-way verdict. The classifier is a READER ONLY:
// it never executes the action, never reads its own records back, never
// feeds any game system. It executes NO code from action data or from
// rules — rules are data equations, evaluated here and nowhere else.
//
// It NEVER drops an action: anything it cannot serialize, cannot find a
// rule for, or cannot evaluate lands in UNKNOWN with a reason and the
// frozen pre-source trace (D-L2). Extreme values (NaN, unsafe integers,
// giant strings) cannot break evaluation — they land UNKNOWN with
// reason 'eval-failed' (L1 exploit hardening).

import type { AmountExpr, CheckSpec, DeclaredRule, RuleRegistry } from './ruleRegistry';
import { severityOf } from './ruleRegistry';
import type {
  CheckEvidence,
  Deviation,
  MeasuredState,
  MoveAction,
  MoveRecord,
  TraceStep,
  UnknownInfo,
  UnknownRecord,
  UnknownReason,
} from './types';

export const CLASSIFIER_VERSION = 1;

const MAX_STRING_CHARS = 4096;
const MAX_SERIALIZED_CHARS = 65536;

class SerializeError extends Error {}
class EvalError extends Error {}

export interface ClassifyContext {
  seq: number;
  /** Ring snapshot taken BEFORE this action (frozen for unknown records). */
  preSourceTrace: TraceStep[];
  /** Last state the system managed to measure, for unknown records whose
   *  own before-state is unmeasurable. */
  lastMeasurable: UnknownInfo['lastMeasurable'];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isSafeInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v);
}

/** Structural serialization check: throws SerializeError on cycles,
 *  functions, undefined, symbols, bigints — data the JSON logs cannot
 *  faithfully carry. Numbers (even NaN) pass here; the sanity walk
 *  judges them, per the design's reason split. */
function strictSerialize(value: unknown, seen = new Set<object>()): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'string':
      return JSON.stringify(value);
    case 'number':
    case 'boolean':
      return JSON.stringify(value) ?? 'null';
    case 'object': {
      if (seen.has(value)) throw new SerializeError('cycle');
      seen.add(value);
      try {
        if (Array.isArray(value)) {
          return '[' + value.map((v) => strictSerialize(v, seen)).join(',') + ']';
        }
        const keys = Object.keys(value).sort();
        return (
          '{' +
          keys.map((k) => JSON.stringify(k) + ':' + strictSerialize((value as Record<string, unknown>)[k], seen)).join(',') +
          '}'
        );
      } finally {
        seen.delete(value);
      }
    }
    default:
      throw new SerializeError(`unserializable type: ${typeof value}`);
  }
}

/** The extreme-value walk: any non-finite number, any overlong string,
 *  anywhere in the action — evaluation refuses it (eval-failed) instead
 *  of crashing or, worse, judging it. */
function sanityWalk(value: unknown, depth = 0): void {
  if (depth > 32) throw new EvalError('nesting too deep');
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new EvalError('non-finite number');
    return;
  }
  if (typeof value === 'string') {
    if (value.length > MAX_STRING_CHARS) throw new EvalError('string too long');
    return;
  }
  if (Array.isArray(value)) {
    for (const v of value) sanityWalk(v, depth + 1);
    return;
  }
  if (isRecord(value)) {
    for (const v of Object.values(value)) sanityWalk(v, depth + 1);
  }
}

/** Money and counters are exact integers (D-L3). A state that is not
 *  measurable in integers cannot be judged — it is not guessed at. */
function measureState(raw: unknown): MeasuredState {
  if (!isRecord(raw)) throw new EvalError('state is not an object');
  const { purses, counts, month } = raw as { purses?: unknown; counts?: unknown; month?: unknown };
  if (!isRecord(purses) || !isRecord(counts) || !isSafeInt(month))
    throw new EvalError('state shape is not measurable');
  for (const [k, v] of Object.entries(purses)) if (!isSafeInt(v)) throw new EvalError(`purse ${k} not integer silver`);
  for (const [k, v] of Object.entries(counts)) if (!isSafeInt(v)) throw new EvalError(`count ${k} not an integer`);
  return { purses: purses as Record<string, number>, counts: counts as Record<string, number>, month };
}

function extractMeasurable(state: MeasuredState): UnknownInfo['lastMeasurable'] {
  const out: UnknownInfo['lastMeasurable'] = {};
  if (state.purses['treasury'] !== undefined) out.treasurySilver = state.purses['treasury'];
  if (state.counts['population'] !== undefined) out.population = state.counts['population'];
  if (state.counts['builtCount'] !== undefined) out.builtCount = state.counts['builtCount'];
  return out;
}

function evalAmount(
  expr: AmountExpr,
  payload: Record<string, unknown>,
  registry: RuleRegistry,
): number {
  const done = (n: number): number => {
    if (!Number.isSafeInteger(n)) throw new EvalError('amount overflowed safe integers');
    return n === 0 ? 0 : n; // normalize -0
  };
  switch (expr.kind) {
    case 'const':
      return done(expr.value);
    case 'actionNumber': {
      const v = payload[expr.field];
      if (!isSafeInt(v)) throw new EvalError(`payload field "${expr.field}" is not a safe integer`);
      return done((expr.negate ? -v : v) * (expr.scale ?? 1));
    }
    case 'actionProduct': {
      const a = payload[expr.fields[0]];
      const b = payload[expr.fields[1]];
      if (!isSafeInt(a) || !isSafeInt(b)) throw new EvalError('product field is not a safe integer');
      return done((expr.negate ? -1 : 1) * a * b);
    }
    case 'tableLookup': {
      const key = payload[expr.keyField];
      if (typeof key !== 'string') throw new EvalError(`lookup key field "${expr.keyField}" is not a string`);
      const v = registry.tableValue(expr.table, key);
      if (v === undefined) throw new EvalError(`no declared table entry ${expr.table}[${key}]`);
      return done(expr.negate ? -v : v);
    }
  }
}

interface EvalOutcome {
  evidence: CheckEvidence[];
  deviations: Deviation[];
}

function purseDeltaOf(before: MeasuredState, after: MeasuredState, purse: string): number {
  return (after.purses[purse] ?? 0) - (before.purses[purse] ?? 0);
}

function evaluateRule(
  rule: DeclaredRule,
  payload: Record<string, unknown>,
  before: MeasuredState,
  after: MeasuredState,
  registry: RuleRegistry,
): EvalOutcome {
  const evidence: CheckEvidence[] = [];
  const deviations: Deviation[] = [];
  const fail = (check: CheckSpec, field: string, expected: number, actual: number): void => {
    const severity = severityOf(check);
    const dev: Deviation = { field, expected, actual, rule: check.id, severity };
    if (severity === 'value') dev.deltaSilver = actual - expected;
    else dev.delta = actual - expected;
    deviations.push(dev);
  };

  for (const check of rule.checks) {
    if (check.when && payload[check.when.field] !== check.when.equals) continue;
    switch (check.kind) {
      case 'purseDelta': {
        const expected = evalAmount(check.amount, payload, registry);
        const actual = purseDeltaOf(before, after, check.purse);
        const pass = actual === expected;
        evidence.push({ rule: check.id, ruleId: rule.ruleId, field: check.purse, unit: 'silver', expected, actual, pass });
        if (!pass) fail(check, check.purse, expected, actual);
        break;
      }
      case 'purseGroupDelta': {
        const expected = evalAmount(check.amount, payload, registry);
        const actual = check.purses.reduce((sum, p) => sum + purseDeltaOf(before, after, p), 0);
        if (!Number.isSafeInteger(actual)) throw new EvalError('group delta overflowed');
        const field = check.purses.join('+');
        const pass = actual === expected;
        evidence.push({ rule: check.id, ruleId: rule.ruleId, field, unit: 'silver', expected, actual, pass });
        if (!pass) fail(check, field, expected, actual);
        break;
      }
      case 'allOtherPursesUnchanged': {
        const names = new Set([...Object.keys(before.purses), ...Object.keys(after.purses)]);
        for (const purse of [...names].sort()) {
          if (check.except.includes(purse)) continue;
          const actual = purseDeltaOf(before, after, purse);
          const pass = actual === 0;
          evidence.push({ rule: check.id, ruleId: rule.ruleId, field: purse, unit: 'silver', expected: 0, actual, pass });
          if (!pass) fail(check, purse, 0, actual);
        }
        break;
      }
      case 'countDelta':
      case 'countEquals': {
        const expected = evalAmount(check.amount, payload, registry);
        const beforeV = before.counts[check.count] ?? 0;
        const afterV = after.counts[check.count] ?? 0;
        // countDelta compares the movement; countEquals compares the level.
        const actual = check.kind === 'countDelta' ? afterV - beforeV : afterV;
        const pass = actual === expected;
        evidence.push({ rule: check.id, ruleId: rule.ruleId, field: check.count, unit: 'count', expected, actual, pass });
        if (!pass) fail(check, check.count, expected, actual);
        break;
      }
      case 'conservation': {
        const names = new Set([...Object.keys(before.purses), ...Object.keys(after.purses)]);
        let actual = 0;
        for (const purse of names) actual += purseDeltaOf(before, after, purse);
        if (!Number.isSafeInteger(actual)) throw new EvalError('conservation sum overflowed');
        const pass = actual === 0;
        evidence.push({ rule: check.id, ruleId: rule.ruleId, field: 'allPurses', unit: 'silver', expected: 0, actual, pass });
        if (!pass) fail(check, 'allPurses', 0, actual);
        break;
      }
      case 'actionFieldAnchored': {
        const rawAmount = payload[check.field];
        if (!isSafeInt(rawAmount)) throw new EvalError(`anchored field "${check.field}" is not a safe integer`);
        const key = payload[check.keyField];
        if (typeof key !== 'string') throw new EvalError(`anchor key field "${check.keyField}" is not a string`);
        const anchor = registry.tableValue(check.table, key);
        if (anchor === undefined) throw new EvalError(`no declared anchor ${check.table}[${key}]`);
        const amount = BigInt(rawAmount);
        const inBand =
          BigInt(anchor) * BigInt(check.loMilli) <= amount * 1000n &&
          amount * 1000n <= BigInt(anchor) * BigInt(check.hiMilli);
        const whole = check.wholeUnits === undefined || rawAmount % check.wholeUnits === 0;
        const pass = inBand && whole;
        evidence.push({ rule: check.id, ruleId: rule.ruleId, field: check.field, unit: 'silver', expected: anchor, actual: rawAmount, pass });
        if (!pass) fail(check, check.field, anchor, rawAmount);
        break;
      }
    }
  }
  return { evidence, deviations };
}

function rawHintOf(raw: unknown): string | undefined {
  try {
    if (isRecord(raw)) {
      const keys = Object.keys(raw).slice(0, 8).map((k) => k.slice(0, 32));
      return `object keys: ${keys.join(',')}`.slice(0, 128);
    }
    return `${typeof raw}`.slice(0, 128);
  } catch {
    return undefined;
  }
}

/**
 * Classify one captured action. Inputs are `unknown` on purpose: corrupt
 * captures are a designed input class, not a type error. This function
 * does not throw for bad actions — bad actions are its UNKNOWN output.
 * (It may still throw if the REGISTRY itself is broken, which is a load
 * error, not an action.)
 */
export function classifyAction(
  registry: RuleRegistry,
  rawAction: unknown,
  rawBefore: unknown,
  rawAfter: unknown,
  ctx: ClassifyContext,
): MoveRecord {
  const base = {
    v: 1 as const,
    seq: ctx.seq,
    playerId: 'unknown',
    source: 'system' as MoveAction['source'],
    timer: { gameMonth: 0, gameDay: 0, gameHour: 0, realTs: 0 },
    click: 'untyped',
    from: { code: 'unknown', name: 'unknown' },
    to: { code: 'unknown', name: 'unknown' },
    action: { type: 'untyped' } as { type: string; payload?: Record<string, unknown> },
    classifier: { version: CLASSIFIER_VERSION, ruleId: null as string | null, ruleVersion: null as number | null },
  };

  const unknown = (reason: UnknownReason, rule?: DeclaredRule): UnknownRecord => ({
    ...base,
    classifier: {
      version: CLASSIFIER_VERSION,
      ruleId: rule ? rule.ruleId : null,
      ruleVersion: rule ? rule.ruleVersion : null,
    },
    verdict: 'unknown',
    unknown: {
      reason,
      rawHint: rawHintOf(rawAction),
      preSourceTrace: ctx.preSourceTrace.map((s) => ({ ...s })),
      lastMeasurable: ctx.lastMeasurable,
    },
  });

  // 0) The type itself must be a usable string.
  if (!isRecord(rawAction) || typeof rawAction.type !== 'string' || rawAction.type === '') {
    return unknown('unknown-type');
  }
  const action = rawAction as unknown as MoveAction;

  // Fill the envelope from whatever is validly present.
  if (typeof action.playerId === 'string' && action.playerId !== '') base.playerId = action.playerId;
  if (action.source === 'human' || action.source === 'script-persona' || action.source === 'bot' || action.source === 'system')
    base.source = action.source;
  if (isRecord(action.timer) && isSafeInt(action.timer.gameMonth) && isSafeInt(action.timer.gameDay) && isSafeInt(action.timer.gameHour) && isSafeInt(action.timer.realTs))
    base.timer = { gameMonth: action.timer.gameMonth, gameDay: action.timer.gameDay, gameHour: action.timer.gameHour, realTs: action.timer.realTs };
  base.click = typeof action.click === 'string' && action.click !== '' ? action.click : action.type;
  if (isRecord(action.from) && typeof action.from.code === 'string' && typeof action.from.name === 'string')
    base.from = { code: action.from.code, name: action.from.name };
  if (isRecord(action.to) && typeof action.to.code === 'string' && typeof action.to.name === 'string')
    base.to = { code: action.to.code, name: action.to.name };
  base.action = { type: action.type };

  // 1) Serialize — structurally. Failure => unknown (unserializable).
  let serialized: string;
  try {
    serialized = strictSerialize(rawAction);
  } catch {
    return unknown('unserializable');
  }
  if (serialized.length > MAX_SERIALIZED_CHARS) return unknown('eval-failed');

  // The record carries a detached copy of the payload (round-tripped), so
  // a caller mutating its object later can never rewrite history.
  const payloadCopy = (JSON.parse(serialized) as MoveAction).payload;
  if (payloadCopy !== undefined) base.action = { type: action.type, payload: payloadCopy };
  const payload: Record<string, unknown> = isRecord(payloadCopy) ? payloadCopy : {};

  // 2) Sanity — extreme values refuse evaluation (eval-failed), and the
  //    states must be measurable in integer silver.
  let before: MeasuredState;
  let after: MeasuredState;
  try {
    sanityWalk(rawAction);
    before = measureState(rawBefore);
    after = measureState(rawAfter);
  } catch {
    return unknown('eval-failed');
  }
  // From here the before-state is measurable: it is the freshest
  // lastMeasurable for this record's own unknown outcomes below.
  const measurable = extractMeasurable(before);

  // 3) Rule lookup — no declared rule => unknown (no-rule).
  const rule = registry.lookup(action.type);
  if (!rule) {
    const rec = unknown('no-rule');
    rec.unknown.lastMeasurable = measurable;
    return rec;
  }

  // 4) Evaluate the declared equations. An evaluation that itself fails
  //    (missing field, missing anchor, overflow) => unknown (eval-failed)
  //    WITH the rule identified — the rule could not judge this action.
  let outcome: EvalOutcome;
  try {
    outcome = evaluateRule(rule, payload, before, after, registry);
  } catch {
    const rec = unknown('eval-failed', rule);
    rec.unknown.lastMeasurable = measurable;
    return rec;
  }

  base.classifier = { version: CLASSIFIER_VERSION, ruleId: rule.ruleId, ruleVersion: rule.ruleVersion };
  if (outcome.deviations.length === 0) {
    return { ...base, verdict: 'expected', checks: outcome.evidence };
  }
  return { ...base, verdict: 'unexpected', checks: outcome.evidence, deviations: outcome.deviations };
}
