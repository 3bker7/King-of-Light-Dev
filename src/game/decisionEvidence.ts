// Close-readiness (2026-12-09): ONE visible monthly AI decision.
//
// The decision log (priors.appendDecisionLog, the single write point)
// has recorded real monthly citizen decisions for a long time —
// mood->opinion pulls, leisure visits/skips — but no surface ever
// showed one, so the "AI decides" claim was invisible to the player
// and unauditable in play. This module is the read side only: it
// picks a citizen's LATEST recorded decision and renders it with its
// recorded evidence (factors + outcome + month). It invents nothing:
// unknown actions/factors fall back to plain Arabic (never the raw key), and a
// citizen with no record yields null (the card hides the section).

import { pointsObjectCountAr } from './countNounAr';
import { STRINGS } from './strings';
import type { DecisionRecord } from './types';

export interface DecisionEvidenceView {
  month: number;
  action: string;
  actionAr: string;
  /** Recorded evidence, Arabic-labelled, in recorded order. */
  factorsAr: string[];
  outcomeAr: string;
}

const ACTION_AR: Record<string, string> = {
  mood_opinion: 'حرّك رأيه في الملك بحسب مزاجه',
  leisure_visit: 'زار مكان ترفيه',
  leisure_skipped_mourning: 'ترك الترفيه هذا الشهر لحداده',
  leisure_guaranteed_celebration: 'خرج للترفيه احتفالًا',
};

// V3.804: every recorded factor key has an Arabic label — the venue
// themeId via STRINGS.themes, engine keys named plainly. An unknown
// key reads «عامل مسجل», never the raw English key on the face.
const FACTOR_AR: Record<string, string> = {
  mood: 'المزاج',
  need: 'الحاجة',
  trait: 'الطبع',
  memory: 'الذاكرة',
  relationship: 'العلاقات',
  goal: 'الهدف',
  wage: 'الأجر',
};

function factorAr(factor: { key: string; weight: number }): string {
  const label = FACTOR_AR[factor.key]
    ?? (STRINGS.themes as Record<string, { name: string } | undefined>)[factor.key]?.name
    ?? 'عامل مسجل';
  const sign = factor.weight > 0 ? '+' : '';
  return `${label}: ${sign}${factor.weight}`;
}

function outcomeAr(record: DecisionRecord): string {
  if (record.action === 'mood_opinion') {
    const sign = record.outcome > 0 ? '+' : '';
    return `تغيّر رأيه في الملك ${sign}${pointsObjectCountAr(record.outcome)}`;
  }
  if (record.outcome === 1) return 'تمّ القرار';
  if (record.outcome === 0) return 'لم يتمّ القرار';
  // Unknown outcome value: declare it, never a bare number.
  return 'النتيجة غير معروفة';
}

/** Latest recorded decision for one citizen, or null when none. */
export function latestDecisionEvidence(
  decisionLog: readonly DecisionRecord[] | undefined,
  citizenId: number
): DecisionEvidenceView | null {
  if (!decisionLog || decisionLog.length === 0) return null;
  for (let i = decisionLog.length - 1; i >= 0; i--) {
    const record = decisionLog[i];
    if (record.citizenId !== citizenId) continue;
    return {
      month: record.month,
      action: record.action,
      // Unknown action (old/future save): plain Arabic, never the raw key.
      actionAr: ACTION_AR[record.action] ?? 'قرار مسجل',
      factorsAr: record.factors.map(factorAr),
      outcomeAr: outcomeAr(record),
    };
  }
  return null;
}
