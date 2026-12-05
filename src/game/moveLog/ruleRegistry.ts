// Move Log L1 — the Rule Registry (design §1.1, D-L1).
//
// The registry is DECLARED DATA, authored by the simulation team from the
// approved design documents — independent of the engine's implementation.
// The code is what gets measured; the registry is the judge. A rule without
// a named source is rejected at load ("no number without a cause" applies
// to classification itself).
//
// Checks are pure data equations. The classifier evaluates them; it never
// executes code carried by a rule or by an action (L1 security hardening).

import type { Severity } from './types';

/** How an expected amount is derived — data only, integer math only. */
export type AmountExpr =
  | { kind: 'const'; value: number }
  /** A numeric field of the action payload, optionally scaled/negated. */
  | { kind: 'actionNumber'; field: string; scale?: number; negate?: boolean }
  /** Product of two numeric payload fields (e.g. quantity x unit price). */
  | { kind: 'actionProduct'; fields: [string, string]; negate?: boolean }
  /** A declared table in the registry, keyed by a payload field. */
  | { kind: 'tableLookup'; table: string; keyField: string; negate?: boolean };

export interface CheckSpecBase {
  /** Human-readable equation id, e.g. "deduct == price". */
  id: string;
  /** Optional payload condition: the check applies only when it holds. */
  when?: { field: string; equals: string | number | boolean };
}

export type CheckSpec =
  | (CheckSpecBase & {
      kind: 'purseDelta';
      purse: string;
      amount: AmountExpr;
    })
  | (CheckSpecBase & {
      kind: 'purseGroupDelta';
      purses: string[];
      amount: AmountExpr;
    })
  | (CheckSpecBase & {
      kind: 'allOtherPursesUnchanged';
      except: string[];
    })
  | (CheckSpecBase & {
      kind: 'countDelta';
      count: string;
      amount: AmountExpr;
    })
  | (CheckSpecBase & {
      kind: 'countEquals';
      count: string;
      amount: AmountExpr;
    })
  | (CheckSpecBase & {
      kind: 'conservation';
    })
  /** A declared amount carried by the action must sit inside the legal
   *  band around its registry anchor (integer cross-multiplication only:
   *  anchor*loMilli <= amount*1000 <= anchor*hiMilli). This is the
   *  registry-side independence guard: the engine may declare the price,
   *  but the registry's own anchor table bounds what it may declare. */
  | (CheckSpecBase & {
      kind: 'actionFieldAnchored';
      field: string;
      table: string;
      keyField: string;
      loMilli: number;
      hiMilli: number;
      /** If set, the amount must be a whole multiple of this many units. */
      wholeUnits?: number;
    });

export type FamilyId = 'build' | 'market' | 'wages';

/** The access-path descriptor of §2.5, carried with the rule in v1. */
export interface AccessPathInfo {
  accessPath: string[];
  entryPoints: { code: string; name: string }[];
  does: string;
  affects: string[];
}

export interface DeclaredRule {
  ruleId: string;
  ruleVersion: number;
  actionType: string;
  family: FamilyId;
  /** Where this rule comes from (design doc / approved constant / code
   *  file the DECLARATION was read from). Mandatory — no source, no rule. */
  source: string;
  checks: CheckSpec[];
  access: AccessPathInfo;
}

export interface RegistryData {
  registryVersion: number;
  /** Declared value tables, e.g. build prices in silver. */
  tables: Record<string, Record<string, number>>;
  rules: DeclaredRule[];
}

const SEVERITY_BY_CHECK: Record<CheckSpec['kind'], Severity> = {
  purseDelta: 'value',
  purseGroupDelta: 'value',
  allOtherPursesUnchanged: 'value',
  countDelta: 'state',
  countEquals: 'state',
  conservation: 'value',
  actionFieldAnchored: 'value',
};

export function severityOf(check: CheckSpec): Severity {
  return SEVERITY_BY_CHECK[check.kind];
}

function isInt(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n);
}

function validateAmountExpr(expr: AmountExpr, tables: RegistryData['tables'], where: string): void {
  switch (expr.kind) {
    case 'const':
      if (!isInt(expr.value)) throw new Error(`registry: ${where}: const amount must be a safe integer`);
      break;
    case 'actionNumber':
      if (expr.scale !== undefined && !isInt(expr.scale))
        throw new Error(`registry: ${where}: scale must be a safe integer`);
      break;
    case 'actionProduct':
      break;
    case 'tableLookup':
      if (!tables[expr.table]) throw new Error(`registry: ${where}: unknown table "${expr.table}"`);
      break;
  }
}

/** Validates authored registry data; throws on the first defect. A broken
 *  registry must fail loudly at load, never silently misjudge actions. */
export function validateRegistryData(data: RegistryData): void {
  if (!isInt(data.registryVersion) || data.registryVersion < 1)
    throw new Error('registry: registryVersion must be a positive integer');
  for (const [tableName, table] of Object.entries(data.tables)) {
    for (const [key, value] of Object.entries(table)) {
      if (!isInt(value))
        throw new Error(`registry: table "${tableName}" key "${key}": value must be a safe integer (silver)`);
    }
  }
  const seenTypes = new Set<string>();
  const seenIds = new Set<string>();
  for (const rule of data.rules) {
    if (!rule.ruleId || seenIds.has(rule.ruleId))
      throw new Error(`registry: duplicate or empty ruleId "${rule.ruleId}"`);
    seenIds.add(rule.ruleId);
    if (!rule.actionType || seenTypes.has(rule.actionType))
      throw new Error(`registry: duplicate or empty actionType "${rule.actionType}"`);
    seenTypes.add(rule.actionType);
    if (!isInt(rule.ruleVersion) || rule.ruleVersion < 1)
      throw new Error(`registry: rule ${rule.ruleId}: ruleVersion must be a positive integer`);
    if (!rule.source || rule.source.trim() === '')
      throw new Error(`registry: rule ${rule.ruleId}: a declared rule must name its source`);
    if (!rule.checks || rule.checks.length === 0)
      throw new Error(`registry: rule ${rule.ruleId}: a rule with no checks would label bare — forbidden`);
    if (!rule.access || !rule.access.does)
      throw new Error(`registry: rule ${rule.ruleId}: missing access-path descriptor (§2.5)`);
    for (const check of rule.checks) {
      if (!check.id) throw new Error(`registry: rule ${rule.ruleId}: check with empty id`);
      if (check.kind === 'actionFieldAnchored') {
        if (!data.tables[check.table])
          throw new Error(`registry: rule ${rule.ruleId} check "${check.id}": unknown table "${check.table}"`);
        if (!isInt(check.loMilli) || !isInt(check.hiMilli) || check.loMilli < 0 || check.hiMilli < check.loMilli)
          throw new Error(`registry: rule ${rule.ruleId} check "${check.id}": bad band milli-bounds`);
      } else if (check.kind !== 'allOtherPursesUnchanged' && check.kind !== 'conservation') {
        validateAmountExpr(check.amount, data.tables, `rule ${rule.ruleId} check "${check.id}"`);
      }
    }
  }
}

export class RuleRegistry {
  readonly registryVersion: number;
  private readonly byType = new Map<string, DeclaredRule>();
  private readonly tables: RegistryData['tables'];

  constructor(data: RegistryData) {
    validateRegistryData(data);
    this.registryVersion = data.registryVersion;
    this.tables = data.tables;
    for (const rule of data.rules) this.byType.set(rule.actionType, rule);
  }

  lookup(actionType: string): DeclaredRule | undefined {
    return this.byType.get(actionType);
  }

  tableValue(table: string, key: string): number | undefined {
    const t = this.tables[table];
    return t ? t[key] : undefined;
  }

  actionTypes(): string[] {
    return [...this.byType.keys()];
  }
}
