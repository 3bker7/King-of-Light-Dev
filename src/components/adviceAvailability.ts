// AUD-11: advice must only route to what the player can actually use
// now. A locked building / locked bourse is named with its opening
// level in simple Arabic instead of silently arming a build the
// player cannot place (or opening an unrelated panel).
import { THEMES } from '../game/constants';
import { STRINGS } from '../game/strings';
import type { AdvisorAction } from '../game/types';

export interface AdviceAvailability {
  available: boolean;
  /** Simple player-facing reason when unavailable; null when available. */
  lockedReasonAr: string | null;
  unlockLevel: number | null;
}

const AVAILABLE: AdviceAvailability = {
  available: true,
  lockedReasonAr: null,
  unlockLevel: null,
};

export function adviceAvailability(
  action: AdvisorAction,
  playerLevel: number,
  isDeveloper = false
): AdviceAvailability {
  if (isDeveloper) return AVAILABLE;
  const level = Number.isFinite(playerLevel) ? Math.max(1, Math.floor(playerLevel)) : 1;
  if (action.type === 'arm_theme') {
    const def = THEMES[action.themeId];
    if (!def) {
      return {
        available: false,
        lockedReasonAr: 'هذا المبنى غير متاح الآن.',
        unlockLevel: null,
      };
    }
    if (def.unlockLevel > level) {
      return {
        available: false,
        lockedReasonAr: `${STRINGS.themes[action.themeId]?.name ?? 'هذا المبنى'} يفتح في المستوى ${def.unlockLevel}. مستواك الآن ${level}، فابنِ ما هو متاح الآن أولًا.`,
        unlockLevel: def.unlockLevel,
      };
    }
    return AVAILABLE;
  }
  if (action.type === 'open_bourse' && level < 2) {
    return {
      available: false,
      lockedReasonAr: `البورصة تفتح في المستوى 2. مستواك الآن ${level}، فابنِ الأكل والماء أولًا.`,
      unlockLevel: 2,
    };
  }
  return AVAILABLE;
}
