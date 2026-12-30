
/** Owner 2026-12-30 12:16: land is named by its real use or
 *  owner from existing data only — أرض المخبز, أرض المحل,
 *  أرض الملك, بيت عائلة محمود — never «أرض + رقم» and never
 *  an invented name. Unknown stays plain and honest. */
import { STRINGS } from './strings';
import type { Cube } from './types';

export function landDisplayNameAr(
  cube: Pick<Cube, 'themeId' | 'secondThemeId' | 'owner' | 'naturalFeature'>,
  ownerFamilyName?: string | null,
): string {
  const theme = cube.themeId ?? cube.secondThemeId;
  if (theme === 'palace') return 'أرض الملك';
  if (theme === 'house') {
    const fam = (ownerFamilyName ?? '').trim();
    return fam ? `بيت عائلة ${fam}` : 'بيت سكني';
  }
  if (theme) {
    const name = STRINGS.themes[theme]?.name;
    if (name) return `أرض ${name}`;
  }
  if (cube.naturalFeature === 'forest') return 'أرض الغابة';
  if (cube.naturalFeature === 'sea') return 'أرض البحر';
  if (cube.owner === 'player') return 'أرض خالية';
  return 'أرض للشراء';
}
