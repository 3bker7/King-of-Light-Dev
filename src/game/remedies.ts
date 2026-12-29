// Actionable deep-links — the shared remedy vocabulary (owner rulings
// 22:23 + 22:26, decisions 122).
//
// LAW: every remedy mentioned in a warning/panel/advisor line renders as a
// DISTINCTIVELY COLOURED LINK; tapping it jumps straight into that action
// (a building -> placement mode with that building preselected and the
// camera ready; anything else -> its relevant panel/action). Objectives are
// first-class deep-link sources — no objective is a dead label.
//
// The mechanism is inclusion-checked by construction: a remedy only renders
// as a link when its labelAr occurs verbatim in the line's text
// (splitTextByRemedies drops anything absent), so a renamed sentence can
// never produce a link that lies about where it jumps.
import { STRINGS } from './strings';
import type {
  AdvisorAction,
  BriefLine,
  Cube,
  PalaceOfficeTab,
  Remedy,
  ThemeId,
} from './types';
import type { MizanDetectorId } from './mizanDetectors';

export type { Remedy };

/** The single CSS class for every remedy link (defined in src/index.css).
 * One constant so no surface invents its own link colour. */
export const REMEDY_LINK_CLASS = 'remedy-link';

/**
 * Sentence forms of «ابنِ <name>» where the display name is NOT what the
 * sentences write: the well is «بئر» in every sentence (display name «بئر
 * ماء»), the tannery is «دباغة» (display «الدباغة»), the forest is «غابة»
 * (display «غابة أخشاب»). The override is the bare prefix that occurs in
 * both tanwin spellings («بئراً» / «بئرًا»).
 */
const BUILD_LABEL_OVERRIDES: Partial<Record<ThemeId, string>> = {
  well: 'ابنِ بئر',
  tannery: 'ابنِ دباغة',
  forest: 'ابنِ غابة',
};

/** The build remedy for a theme: «ابنِ <name>» -> placement with it armed. */
export function buildThemeRemedy(themeId: ThemeId): Remedy {
  const labelAr =
    BUILD_LABEL_OVERRIDES[themeId] ??
    `ابنِ ${STRINGS.themes[themeId]?.name ?? themeId}`;
  return {
    labelAr,
    action: { type: 'arm_theme', themeId },
  };
}

/** Arabic labels for the palace offices, for open_office remedies. */
export const OFFICE_TAB_LABELS: Record<PalaceOfficeTab, string> = {
  labor: 'مكتب العمل',
  housing: 'مكتب الإسكان',
  marriage: 'مكتب الزواج',
  police: 'السجل المدني',
  travel: 'مكتب السفر',
  citizens: 'سجل المواطنين',
  eternal: 'السجل الأبدي',
  shares: 'الأسهم',
  possessions: 'الممتلكات',
};

/** Fallback label for an action whose line names no exact span (used for
 * the separate action button, never invented as an in-text link). */
export function remedyLabelForAction(action: AdvisorAction): string {
  switch (action.type) {
    case 'arm_theme':
      return buildThemeRemedy(action.themeId).labelAr;
    case 'open_bourse':
      return 'البورصة';
    case 'open_bank':
      return 'البنك';
    case 'focus_cube':
      return 'الأرض';
    case 'open_build_dock':
      return 'قائمة البناء';
    case 'open_office':
      return OFFICE_TAB_LABELS[action.tab];
    case 'open_kingdom':
      return 'المملكة';
    case 'open_objectives':
      return 'أهداف اليوم';
    case 'none':
      return '';
  }
}

/** «زِد عدد السكان» — population has no build button; its relevant panel
 * is the kingdom card (population, satisfaction, housing queue). */
export const POPULATION_REMEDY: Remedy = {
  labelAr: 'زِد عدد السكان',
  action: { type: 'open_kingdom' },
};

/** «حرّر عاملاً» — freeing a worker is managed in the labor office.
 * The game spells it three ways across sentences (عاملاً / عاملًا /
 * عاملَين); all three variants are offered and the renderer keeps only
 * the one the sentence actually contains. */
export function freeWorkerRemedies(): Remedy[] {
  const action: AdvisorAction = { type: 'open_office', tab: 'labor' };
  return [
    { labelAr: 'حرّر عاملاً', action },
    { labelAr: 'حرّر عاملًا', action },
    { labelAr: 'حرّر عاملَين', action },
  ];
}

/** Build objectives -> the theme their tap arms. Every build_* objective
 * in createInitialObjectives must appear here (the test enforces it). */
export const OBJECTIVE_BUILD_THEME: Record<string, ThemeId> = {
  build_sea: 'sea',
  build_farm: 'farm',
  build_cemetery: 'cemetery',
};

/**
 * Candidate remedies for a food-shortage cause line. The cause sentences
 * (spending.ts / foodChannel.ts) name one of a small closed set of
 * remedies — the missing producer, the well, the mill, the wheat farm,
 * more people, or a freed worker. Candidates are inclusion-checked at
 * render time, so only the remedy the sentence actually names links.
 */
export function causeLineRemedies(rootThemeId: ThemeId | null): Remedy[] {
  const out: Remedy[] = [];
  const seen = new Set<string>();
  const push = (r: Remedy) => {
    const key = `${r.labelAr}|${JSON.stringify(r.action)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(r);
  };
  if (rootThemeId) push(buildThemeRemedy(rootThemeId));
  push(buildThemeRemedy('well'));
  push(buildThemeRemedy('mill'));
  push(buildThemeRemedy('wheat_farm'));
  push(POPULATION_REMEDY);
  for (const r of freeWorkerRemedies()) push(r);
  return out;
}

/**
 * Remedies for a bourse «وجهتك» (your destination) line, by detector.
 * Only detectors with ONE clear destination link; the rest name a review
 * («راجع…») with no single action and honestly stay plain text.
 */
export function detectorRemedies(
  id: MizanDetectorId,
  vacantThemeId?: ThemeId | null
): Remedy[] {
  if (id === 'profession_unemployment') {
    const out: Remedy[] = [
      { labelAr: 'مكتب العمل', action: { type: 'open_office', tab: 'labor' } },
    ];
    if (vacantThemeId) {
      out.push({
        labelAr: 'الثيم الشاغر',
        action: { type: 'arm_theme', themeId: vacantThemeId },
      });
    }
    return out;
  }
  if (id === 'treasury_stress') {
    return [{ labelAr: 'مالية القصر', action: { type: 'open_kingdom' } }];
  }
  return [];
}

/**
 * Remedies for an advisor briefing line, derived AT RENDER TIME from the
 * line's own words and action — never stored on the line. The monthly
 * briefing is part of the serialized GameState, and the OFF soak hashes
 * the whole state (ac04a883): storing presentation metadata on the lines
 * would move the hash without moving a single simulation number. So the
 * stored line keeps exactly {severity, textAr, action} and this helper —
 * the single place that knows which words are remedies — runs in the
 * overlay. Candidates are inclusion-checked, so only the remedies the
 * sentence actually names survive.
 */
/** V3.589: a clinic counts for the remedy gate only while it
 *  stands — a degraded stopped clinic treats nobody
 *  (advisorClinicState, V3.542), so it must not suppress the
 *  «العيادة» remedy link on the disease-deaths line. */
export function hasStandingClinic(cubes: readonly Cube[]): boolean {
  return cubes.some(
    (c) =>
      c.owner === 'player' &&
      !c.degraded &&
      (c.themeId === 'clinic' || c.secondThemeId === 'clinic')
  );
}

export function briefingLineRemedies(
  line: BriefLine,
  opts?: { hasClinic?: boolean; focusLabelAr?: string }
): Remedy[] {
  const text = line.textAr;
  const out: Remedy[] = [];
  const seen = new Set<string>();
  const push = (r: Remedy) => {
    const key = `${r.labelAr}|${JSON.stringify(r.action)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(r);
  };
  const a = line.action;
  if (a.type === 'arm_theme') {
    // Cause lines and ordinary build lines share one candidate set: the
    // missing producer, the well, the mill, the wheat farm, more people,
    // a freed worker. Only named ones survive the filter below.
    for (const r of causeLineRemedies(a.themeId)) push(r);
    // One «ابنِ» governing two buildings.
    if (text.includes('ابنِ مزرعة أو بحراً')) {
      push({ labelAr: 'مزرعة', action: { type: 'arm_theme', themeId: 'farm' } });
      push({ labelAr: 'بحراً', action: { type: 'arm_theme', themeId: 'sea' } });
    }
    // Two crafts named in one line. V3.745: the live tool-repair
    // sentence names them in the accusative («زوّد الحدادين
    // والنجارين») — both cases link, inclusion-checked as always.
    if (text.includes('الحدادون')) {
      push({ labelAr: 'الحدادون', action: { type: 'arm_theme', themeId: 'blacksmith' } });
    }
    if (text.includes('الحدادين')) {
      push({ labelAr: 'الحدادين', action: { type: 'arm_theme', themeId: 'blacksmith' } });
    }
    if (text.includes('النجارون')) {
      push({ labelAr: 'النجارون', action: { type: 'arm_theme', themeId: 'carpenter' } });
    }
    if (text.includes('النجارين')) {
      push({ labelAr: 'النجارين', action: { type: 'arm_theme', themeId: 'carpenter' } });
    }
    // The deaths line names «العيادة» without «ابنِ» — link it only when
    // no clinic stands (a kingdom WITH a clinic needs a doctor, not a
    // second clinic).
    if (
      a.themeId === 'clinic' &&
      text.includes('العيادة') &&
      opts?.hasClinic !== true
    ) {
      push({ labelAr: 'العيادة', action: a });
    }
    // The waiting-arrivals line names «بيوتًا» without «ابنِ» (the
    // verb agrees with the count — ينتظر/ينتظران/ينتظرون — so the
    // named homes word itself carries the link at every count; the
    // shortened face text) — link the named homes to arming a house,
    // same pattern as the clinic line above (V3.1267).
    if (a.themeId === 'house' && text.includes('بيوتًا')) {
      push({ labelAr: 'بيوتًا', action: a });
    }
  } else if (a.type === 'open_bourse') {
    push({ labelAr: 'البورصة', action: a });
  } else if (a.type === 'open_bank') {
    push({ labelAr: 'بنك الشعب', action: a });
    push({ labelAr: 'لوحة بنك الشعب', action: a });
    push({ labelAr: 'لوحة البنك', action: a });
    push({ labelAr: 'البنك', action: a });
  } else if (a.type === 'focus_cube') {
    push({ labelAr: 'الأراضي المحجوزة', action: a });
    // Defected village: «راجع رضا» jumps to the province it names.
    if (text.includes('راجع رضا')) push({ labelAr: 'راجع رضا', action: a });
    // Daily secretary: an idle workplace's own name is the link —
    // the overlay resolves it from the cube the line focuses.
    if (opts?.focusLabelAr) push({ labelAr: opts.focusLabelAr, action: a });
  } else if (a.type === 'open_office') {
    // Daily secretary: a named office is its own link.
    push({ labelAr: OFFICE_TAB_LABELS[a.tab], action: a });
  } else if (a.type === 'none') {
    // Lines whose stored action is none can still NAME a remedy — the
    // jump is derived from the words themselves.
    if (text.includes('ابنِ مشاريع')) {
      push({ labelAr: 'ابنِ مشاريع', action: { type: 'open_build_dock' } });
    }
    if (text.includes('ابنِ عيادة')) {
      push({ labelAr: 'ابنِ عيادة', action: { type: 'arm_theme', themeId: 'clinic' } });
    }
    if (
      text.includes('العيادة بدوائها وطبيبها') &&
      opts?.hasClinic !== true
    ) {
      push({ labelAr: 'العيادة', action: { type: 'arm_theme', themeId: 'clinic' } });
    }
    if (text.includes('راجع رضا')) {
      push({ labelAr: 'راجع رضا', action: { type: 'open_kingdom' } });
    }
  }
  return out.filter((r) => remedyLabelInText(text, r.labelAr));
}


/** V3.744: a remedy phrase wrapped across a line break («ابنِ\nطاحونة»
 *  in the blocker sentences) is still the named remedy — matching
 *  treats any whitespace run between label words as one space, so
 *  wrapping never drops the player's link. Words themselves must
 *  still occur verbatim and in order. */
function remedyLabelPattern(labelAr: string): RegExp {
  const escaped = labelAr
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\s+');
  return new RegExp(escaped);
}

export function remedyLabelInText(textAr: string, labelAr: string): boolean {
  return remedyLabelPattern(labelAr).test(textAr);
}

export interface RemedyTextSegment {
  text: string;
  remedy?: Remedy;
}

/**
 * Split a line's text on its remedy labels, left to right. A remedy whose
 * label does not occur verbatim is dropped (no link). Duplicate candidates
 * collapse to one link. Deterministic: earliest occurrence wins; on a tie
 * the longest label wins so «ابنِ بئراً» beats its own prefix «ابنِ بئر».
 */
export function splitTextByRemedies(
  textAr: string,
  remedies: Remedy[]
): RemedyTextSegment[] {
  const unique = new Map<string, Remedy>();
  for (const r of remedies) {
    if (!unique.has(r.labelAr)) unique.set(r.labelAr, r);
  }
  const segments: RemedyTextSegment[] = [];
  let rest = textAr;
  let restOffset = 0;
  while (rest.length > 0) {
    let best: { index: number; remedy: Remedy; length: number } | null = null;
    for (const remedy of unique.values()) {
      const m = remedyLabelPattern(remedy.labelAr).exec(rest);
      if (!m) continue;
      const index = m.index;
      if (
        best === null ||
        index < best.index ||
        (index === best.index && m[0].length > best.length)
      ) {
        best = { index, remedy, length: m[0].length };
      }
    }
    if (best === null) {
      segments.push({ text: rest });
      break;
    }
    if (best.index > 0) {
      segments.push({ text: rest.slice(0, best.index) });
    }
    segments.push({
      text: rest.slice(best.index, best.index + best.length),
      remedy: best.remedy,
    });
    const cut = best.index + best.length;
    rest = rest.slice(cut);
    restOffset += cut;
    void restOffset;
  }
  return segments;
}
