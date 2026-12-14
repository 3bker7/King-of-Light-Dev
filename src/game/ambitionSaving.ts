import type { AmbitionTrait, CitizenMemoryKind, CitizenTraits } from './types';

/**
 * V3.206 (Ahmed): citizen ambition logic. Who wants to become rich
 * from zero saves on himself — he lives on the minimum needs or
 * slightly above, does not buy the best food/drink or leisure, and
 * saves for his future and his projects. The cycle repeats project
 * after project (the ambitious path toward becoming a millionaire),
 * while a small ambition is satisfied with one or two projects and
 * then spends normally.
 *
 * Saving is NOT a fixed percentage or a fixed amount: the reserve
 * varies per citizen with ambition strength (trait + intelligence +
 * a stable per-person variation), household size (minimum needs of
 * the family), relationships (marriage/children raise the future
 * he saves for; a new marriage also loosens spending briefly) and
 * life events (job loss/illness/death make him cautious; a new job,
 * land or a royal grant give confidence and loosen the reserve).
 * So a poor ambitious citizen saves hard, a rich unambitious one
 * spends, and the reverse can happen when events change his path.
 *
 * The reserve is protected, not a ban: wealth ABOVE it is spendable
 * surplus. When he buys a project and his purse drops below the
 * reserve, saving resumes — the repeat cycle. Essentials (basic
 * food basket, wearable clothes/shoes) are never gated.
 */
export interface AmbitionContext {
  citizenId?: number;
  householdSize?: number;
  married?: boolean;
  intelligence?: number;
  mood?: number;
  /** Recent memory kinds (newest last), with months if known. */
  recentEvents?: readonly CitizenMemoryKind[];
  currentMonth?: number;
  eventMonths?: readonly number[];
}

export interface AmbitionSavingProfile {
  mode: 'millionaire' | 'saving' | 'satisfied';
  targetProjects: number;
  /** Gold kept untouched for future/projects while saving (variable). */
  reserveGold: number;
  saving: boolean;
  /** 0..~1.6 ambition strength actually applied (not a fixed %). */
  strength: number;
}

const BASE: Record<AmbitionTrait, { targetProjects: number; reserveGold: number; strength: number }> = {
  ambitious: { targetProjects: Number.POSITIVE_INFINITY, reserveGold: 240, strength: 1 },
  driven: { targetProjects: 2, reserveGold: 150, strength: 0.7 },
  balanced: { targetProjects: 1, reserveGold: 60, strength: 0.4 },
  easygoing: { targetProjects: 0, reserveGold: 0, strength: 0.15 },
  content: { targetProjects: 0, reserveGold: 0, strength: 0.05 },
};

/** Stable per-person variation 0.75..1.25 — two citizens with the
 * same trait never save the identical amount. */
function personalVariation(citizenId: number | undefined): number {
  if (typeof citizenId !== 'number') return 1;
  let h = (citizenId | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  const unit = ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  return 0.75 + unit * 0.5;
}

export function ambitionSavingProfile(
  traits: CitizenTraits | null | undefined,
  ownedProjects: number,
  ctx: AmbitionContext = {},
): AmbitionSavingProfile {
  const trait: AmbitionTrait = traits?.ambition ?? 'balanced';
  const base = BASE[trait] ?? BASE.balanced;
  const owned = Math.max(0, Math.trunc(ownedProjects) || 0);
  const saving = owned < base.targetProjects;
  if (!saving || base.reserveGold === 0) {
    return {
      mode: 'satisfied',
      targetProjects: base.targetProjects,
      reserveGold: 0,
      saving: false,
      strength: base.strength,
    };
  }

  // Ambition strength: trait base, bent by intelligence (a sharper
  // citizen plans further) and stable personal variation.
  const intel = typeof ctx.intelligence === 'number'
    ? Math.max(0, Math.min(100, ctx.intelligence))
    : 50;
  let strength = base.strength * (0.8 + (intel / 100) * 0.4) * personalVariation(ctx.citizenId);

  // Relationships: a family is a future to save for; a brand-new
  // marriage loosens spending for the celebration months.
  const household = Math.max(1, Math.trunc(ctx.householdSize ?? 1));
  let factor = 1 + Math.min(0.6, (household - 1) * 0.12);
  if (ctx.married) factor += 0.1;

  // Life events change the path: hardship -> caution (reserve up,
  // discretionary down); good fortune -> confidence (reserve down).
  const events = ctx.recentEvents ?? [];
  const months = ctx.eventMonths ?? [];
  const now = ctx.currentMonth ?? Number.POSITIVE_INFINITY;
  events.forEach((kind, i) => {
    const age = Number.isFinite(now) && typeof months[i] === 'number'
      ? Math.max(0, now - months[i])
      : 0;
    if (age > 6) return; // old events no longer bend spending
    const fresh = age <= 2 ? 1 : 0.5;
    switch (kind) {
      case 'job_lost':
      case 'fell_ill':
      case 'death_in_family':
      case 'land_denied':
        factor += 0.18 * fresh;
        break;
      case 'child_born':
        factor += 0.15 * fresh;
        break;
      case 'married':
        factor -= 0.2 * fresh; // celebration loosens the purse
        break;
      case 'job_gained':
      case 'land_bought':
      case 'investment_grant':
      case 'recovered':
      case 'got_housing':
        factor -= 0.12 * fresh;
        break;
      default:
        break;
    }
  });

  // Mood colours it too: deep sadness hoards, joy spends a little.
  if (typeof ctx.mood === 'number') {
    factor += ctx.mood <= -40 ? 0.15 : ctx.mood >= 40 ? -0.1 : 0;
  }

  strength = Math.max(0.1, Math.min(1.6, strength));
  factor = Math.max(0.4, Math.min(2, factor));
  // Minimum-needs floor: the family basket (~5 gold/person/month)
  // for a few months is always part of what he protects, slightly
  // above minimum for stronger ambition — never a fixed percentage
  // of income or wealth.
  const needsFloor = household * 5 * (2 + Math.round(strength * 2));
  const reserveGold = Math.max(needsFloor, Math.round(base.reserveGold * strength * factor));
  return {
    mode: trait === 'ambitious' ? 'millionaire' : 'saving',
    targetProjects: base.targetProjects,
    reserveGold,
    saving: true,
    strength,
  };
}

export function discretionaryAboveAmbition(
  wealthGold: number,
  traits: CitizenTraits | null | undefined,
  ownedProjects: number,
  ctx: AmbitionContext = {},
): number {
  return wealthGold - ambitionSavingProfile(traits, ownedProjects, ctx).reserveGold;
}
