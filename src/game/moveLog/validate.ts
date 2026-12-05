// Move Log L1 — record validators (design §2: the three JSON schemas as
// types + validators). Storage (L4), the developer panel (L5) and the
// consumption lines (L6) validate records with these before trusting
// them: a record that does not carry its evidence is not a record.

import type {
  CheckEvidence,
  ExpectedRecord,
  MoveRecord,
  UnexpectedRecord,
  UnknownRecord,
} from './types';

export interface ValidationResult {
  ok: boolean;
  errors: string[];
}

const SOURCES = ['human', 'script-persona', 'bot', 'system'];
const REASONS = ['no-rule', 'unserializable', 'eval-failed', 'unknown-type'];
const SEVERITIES = ['value', 'state', 'law'];

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function checkBase(rec: Record<string, unknown>, errors: string[]): void {
  if (rec.v !== 1) errors.push('v must be 1');
  if (!Number.isSafeInteger(rec.seq) || (rec.seq as number) < 1) errors.push('seq must be a positive integer');
  if (typeof rec.playerId !== 'string' || rec.playerId === '') errors.push('playerId missing');
  if (!SOURCES.includes(rec.source as string)) errors.push('source tag missing or invalid (D-L7)');
  if (!isRecord(rec.timer)) errors.push('timer missing');
  else {
    for (const k of ['gameMonth', 'gameDay', 'gameHour', 'realTs'])
      if (!Number.isSafeInteger(rec.timer[k])) errors.push(`timer.${k} must be an integer`);
  }
  if (typeof rec.click !== 'string' || rec.click === '') errors.push('click missing');
  for (const side of ['from', 'to'] as const) {
    if (!isRecord(rec[side]) || typeof rec[side].code !== 'string' || typeof rec[side].name !== 'string')
      errors.push(`${side} {code, name} missing`);
  }
  if (!isRecord(rec.action) || typeof rec.action.type !== 'string') errors.push('action.type missing');
  if (!isRecord(rec.classifier) || !Number.isSafeInteger(rec.classifier.version))
    errors.push('classifier.version missing');
}

function checkEvidenceList(list: unknown, errors: string[]): CheckEvidence[] {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push('checks must be a non-empty array (no bare label)');
    return [];
  }
  const out: CheckEvidence[] = [];
  for (const c of list as Record<string, unknown>[]) {
    if (
      !isRecord(c) ||
      typeof c.rule !== 'string' ||
      typeof c.field !== 'string' ||
      !Number.isSafeInteger(c.expected) ||
      !Number.isSafeInteger(c.actual) ||
      typeof c.pass !== 'boolean'
    ) {
      errors.push('a check entry is malformed (rule/field/expected/actual/pass required)');
      continue;
    }
    out.push(c as unknown as CheckEvidence);
  }
  return out;
}

export function validateRecord(raw: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(raw)) return { ok: false, errors: ['record is not an object'] };
  checkBase(raw, errors);
  const verdict = raw.verdict;

  if (verdict === 'expected') {
    const checks = checkEvidenceList(raw.checks, errors);
    for (const c of checks) if (!c.pass) errors.push(`expected record carries a failing check "${c.rule}"`);
  } else if (verdict === 'unexpected') {
    checkEvidenceList(raw.checks, errors);
    if (!Array.isArray(raw.deviations) || raw.deviations.length === 0) {
      errors.push('unexpected record must carry deviations[] (no bare label)');
    } else {
      for (const d of raw.deviations as Record<string, unknown>[]) {
        if (!isRecord(d) || typeof d.field !== 'string' || !Number.isSafeInteger(d.expected) || !Number.isSafeInteger(d.actual) || typeof d.rule !== 'string' || !SEVERITIES.includes(d.severity as string)) {
          errors.push('a deviation entry is malformed (field/expected/actual/rule/severity required)');
          continue;
        }
        if (d.severity === 'value' && !Number.isSafeInteger(d.deltaSilver))
          errors.push('a value deviation must carry deltaSilver');
        if (d.severity !== 'value' && !Number.isSafeInteger(d.delta))
          errors.push('a non-value deviation must carry delta');
      }
    }
  } else if (verdict === 'unknown') {
    if (!isRecord(raw.unknown)) errors.push('unknown record must carry its unknown{} block');
    else {
      if (!REASONS.includes(raw.unknown.reason as string)) errors.push('unknown.reason invalid');
      if (!Array.isArray(raw.unknown.preSourceTrace)) errors.push('unknown.preSourceTrace must be an array (the trace is mandatory)');
      if (!isRecord(raw.unknown.lastMeasurable)) errors.push('unknown.lastMeasurable missing');
    }
  } else {
    errors.push(`verdict invalid: ${String(verdict)}`);
  }
  return { ok: errors.length === 0, errors };
}

export function isExpectedRecord(r: MoveRecord): r is ExpectedRecord {
  return r.verdict === 'expected';
}
export function isUnexpectedRecord(r: MoveRecord): r is UnexpectedRecord {
  return r.verdict === 'unexpected';
}
export function isUnknownRecord(r: MoveRecord): r is UnknownRecord {
  return r.verdict === 'unknown';
}
