/**
 * EconomySociety.ts - the seams where culture, authority and freedom attach. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/society.py. Every default is neutral and takes exactly the plain path in
 * the engine, so a neutral society reproduces the reference's numbers. Each field is read at one place in the engine.
 *
 * The reference layer does not invent the rules that fill these fields; research supplies them. Nothing here decides
 * what a kingdom believes or what its law allows.
 */

import { neutralEducation, type Education } from './EconomyEducation';

export type EconomyClassName = 'poor' | 'ordinary' | 'middle' | 'rich';
export type { Education } from './EconomyEducation';

export interface Culture {
  /** multiplier on every man's own thrift before his saving share */
  thrift_norm: number;
  /** willingness to trade with a stranger */
  trust_strangers: number;
  /** pulls a man toward or away from craft, trade or service */
  trade_respect: Record<string, number>;
  /** how much a family values a learned son */
  schooling_norm: number;
  /** what a household expects back from its sons (not read by the engine yet) */
  son_duty: number;
}

export interface Authority {
  /** null: take the plain economy's rate */
  tax_rate: number | null;
  /** standing share of the crown take given up, 0..0.75; optional: old saves omit it (V3.129) */
  tax_concession?: number;
  tax_threshold: number | null;
  /** multiplies the relief a class receives: who the law protects */
  protected: Record<string, number>;
  /** of the crown purse spent on the poor; null: the config's share */
  relief_share: number | null;
  /** 1.0: a holding is safe; below that, a share slips back to the crown each year */
  property_rights: number;
  /** 0.0: the law is the same for everyone; above, the top tenth pays less */
  favouritism: number;
}

export interface Freedom {
  may_move: boolean;
  may_trade: boolean;
  may_own_land: boolean;
  may_open_workshop: boolean;
  /** what a permit costs, in baskets */
  permit_cost: number;
  /** trades a man may not enter at all */
  forbidden_sectors: readonly number[];
}

export interface Society { culture: Culture; authority: Authority; freedom: Freedom; education: Education }

export function neutralCulture(): Culture {
  return {
    thrift_norm: 1.0,
    trust_strangers: 1.0,
    trade_respect: { farm: 1.0, craft: 1.0, trade: 1.0, service: 1.0 },
    schooling_norm: 1.0,
    son_duty: 1.0,
  };
}

export function neutralAuthority(): Authority {
  return {
    tax_rate: null,
    tax_threshold: null,
    protected: { poor: 1.0, ordinary: 1.0, middle: 1.0, rich: 1.0 },
    relief_share: null,
    property_rights: 1.0,
    favouritism: 0.0,
  };
}

export function neutralFreedom(): Freedom {
  return { may_move: true, may_trade: true, may_own_land: true, may_open_workshop: true, permit_cost: 0.0, forbidden_sectors: [] };
}

/** Society.neutral(): the plain economy - no culture effect, the crown's own tax, all doors open. */
export function neutralSociety(): Society {
  return { culture: neutralCulture(), authority: neutralAuthority(), freedom: neutralFreedom(), education: neutralEducation() };
}

/** Fills a partial society (what a game save or a caller may hand in) with neutral values. */
export function readSociety(raw: unknown): Society {
  const r = (raw ?? {}) as Partial<Society>;
  return {
    culture: { ...neutralCulture(), ...(r.culture ?? {}) },
    authority: { ...neutralAuthority(), ...(r.authority ?? {}) },
    freedom: { ...neutralFreedom(), ...(r.freedom ?? {}) },
    education: { ...neutralEducation(), ...(r.education ?? {}) },
  };
}

/** Culture.sector_pull */
export function sectorPull(c: Culture, sector: string): number {
  const v = c.trade_respect[sector];
  return v === undefined ? 1.0 : v;
}

/** true when a seam map is anything other than all-neutral, the guard the engine uses */
export function anyNonNeutral(values: Record<string, number>): boolean {
  for (const v of Object.values(values)) if (Math.abs(v - 1.0) > 1e-12) return true;
  return false;
}
