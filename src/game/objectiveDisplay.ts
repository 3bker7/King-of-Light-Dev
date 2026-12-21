// Pure objective-display logic: what the panel shows must match the
// real progression rules. A locked objective shows its REAL value
// (85 of 100, never clipped to a complete-looking 60), names its
// prerequisite, and its visual progress bar stays empty.
import {
  LEVEL_1_FOOD_TARGET,
  LEVEL_1_SATISFACTION_TARGET,
  LEVEL_2_CUBES_TARGET,
  LEVEL_2_GOLD_TARGET,
  LEVEL_2_POPULATION_TARGET,
} from './constants';
import { reachableFoodTotal } from './needs';
import { citizensCountAr, citizensObjectCountAr, landsCountAr, unitsCountAr } from './countNounAr';
import { formatGoldAmountAr } from './silver';
import { STRINGS, nameOrFallbackAr } from './strings';
import { playerLevelFromState } from './personalGoals';
import type { GameState, ObjectiveState } from './types';

/** Level-1 prerequisite chain. Each inner list is an OR group: one
 * completed id satisfies it (farm OR sea unlocks the food objective).
 * Shared by progression evaluation and display so they cannot drift. */
export const LEVEL_1_PREREQS: Record<string, string[][]> = {
  build_sea: [],
  build_farm: [],
  hold_30_food: [['build_sea', 'build_farm']],
  reach_60_satisfaction: [['hold_30_food']],
};

export type ObjectiveStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface ObjectiveDisplay {
  status: ObjectiveStatus;
  statusAr: string;
  /** Real, unclipped progress text naming its counted noun,
   *  e.g. «رضاك 85 من 100، والهدف 60 من 100» (V3.1857). */
  progressText: string | null;
  /** Visual bar fill 0..1. Locked is always 0, never full. */
  progressFraction: number;
  /** Arabic prerequisite for locked objectives, else null. */
  prerequisiteAr: string | null;
}

const STATUS_AR: Record<ObjectiveStatus, string> = {
  locked: 'مقفل',
  available: 'متاح',
  in_progress: 'جارٍ',
  completed: 'مكتمل',
};

function metric(state: GameState, id: string): { value: number; target: number } | null {
  switch (id) {
    case 'hold_30_food':
      // V3.1353: same reachable-food reading as progression, so
      // the shown progress can never promise what the rule denies.
      return { value: reachableFoodTotal(state), target: LEVEL_1_FOOD_TARGET };
    case 'reach_60_satisfaction':
      return { value: state.satisfaction, target: LEVEL_1_SATISFACTION_TARGET };
    case 'reach_25_pop':
      return { value: state.population, target: LEVEL_2_POPULATION_TARGET };
    case 'own_15_cubes':
      return {
        value: state.cubes.filter((c) => c.owner === 'player').length,
        target: LEVEL_2_CUBES_TARGET,
      };
    case 'hold_200_gold':
      return { value: state.gold, target: LEVEL_2_GOLD_TARGET };
    default:
      return null;
  }
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);
}

/** V3.1857: progress face names its counted noun/scale on both
 *  sides, like sibling goal faces — never a bare ratio. */
export function objectiveProgressAr(
  id: string, value: number, target: number
): string | null {
  switch (id) {
    case 'hold_30_food':
      return `طعامك ${unitsCountAr(value)} من ${unitsCountAr(target)}`;
    case 'reach_60_satisfaction':
      return `رضاك ${fmt(value)} من 100، والهدف ${fmt(target)} من 100`;
    case 'reach_25_pop':
      return `${citizensCountAr(value)} من ${citizensObjectCountAr(target)}`;
    case 'own_15_cubes':
      return `${landsCountAr(value)} من ${landsCountAr(target)}`;
    case 'hold_200_gold':
      return `${formatGoldAmountAr(value)} من ${formatGoldAmountAr(target)}`;
    default:
      return null;
  }
}

export function objectiveDisplay(state: GameState, obj: ObjectiveState): ObjectiveDisplay {
  const m = metric(state, obj.id);
  const progressText = m ? objectiveProgressAr(obj.id, m.value, m.target) : null;

  if (obj.completed) {
    return {
      status: 'completed',
      statusAr: STATUS_AR.completed,
      progressText,
      progressFraction: 1,
      prerequisiteAr: null,
    };
  }

  const completedIds = new Set(
    state.objectives.filter((o) => o.completed).map((o) => o.id)
  );
  const unmetGroups = (obj.level === 1 ? LEVEL_1_PREREQS[obj.id] ?? [] : []).filter(
    (group) => !group.some((id) => completedIds.has(id))
  );
  const playerLevel = playerLevelFromState(state);
  if (obj.level > playerLevel || unmetGroups.length > 0) {
    const prerequisiteAr =
      obj.level > playerLevel
        ? `يتطلب أولًا: الوصول إلى المستوى ${obj.level}`
        : `يتطلب أولًا: ${unmetGroups
            .map((group) =>
              group
                .map((id) => nameOrFallbackAr(STRINGS.objectives.items[id], 'objective'))
                .join(' أو ')
            )
            .join(' و')}`;
    return {
      status: 'locked',
      statusAr: STATUS_AR.locked,
      progressText,
      progressFraction: 0,
      prerequisiteAr,
    };
  }

  const inProgress = !!m && m.value > 0;
  return {
    status: inProgress ? 'in_progress' : 'available',
    statusAr: inProgress ? STATUS_AR.in_progress : STATUS_AR.available,
    progressText,
    progressFraction: m ? Math.max(0, Math.min(1, m.value / m.target)) : 0,
    prerequisiteAr: null,
  };
}
