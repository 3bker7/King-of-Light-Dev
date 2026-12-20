// AUD-11: advice must only route to what the player can actually use
// now. A locked building / locked bourse is named with its opening
// level in simple Arabic instead of silently arming a build the
// player cannot place (or opening an unrelated panel).
// V3.246: this is the ONE availability check, shared by the advisor
// when it prepares a recommendation and by the app when a remedy is
// pressed, so advice can never promise what execution would refuse.
import { THEMES } from './constants';
import { STRINGS } from './strings';
import type { AdvisorAction } from './types';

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
      const name = STRINGS.themes[action.themeId]?.name ?? 'هذا المبنى';
      // V3.1462: the verb agrees with the building name — a
      // feminine head noun («عيادة», «غابة أخشاب») takes «تفتح»,
      // as every other surface already says (V3.1457-61).
      const verb = name.split(' ')[0].endsWith('ة') ? 'تفتح' : 'يفتح';
      return {
        available: false,
        // No generic "build something else" tail: an alternative is
        // only honest when it treats the recorded problem itself.
        lockedReasonAr: `${name} ${verb} في المستوى ${def.unlockLevel}. مستواك الآن ${level}.`,
        unlockLevel: def.unlockLevel,
      };
    }
    return AVAILABLE;
  }
  if (action.type === 'open_bourse' && level < 2) {
    return {
      available: false,
      lockedReasonAr: `البورصة تفتح في المستوى 2. مستواك الآن ${level}\n، فابنِ الأكل والماء أولًا.`,
      unlockLevel: 2,
    };
  }
  return AVAILABLE;
}
