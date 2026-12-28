// V3.2765: search press must open the searched building
// first — a second-slot shop under a first-slot bakery
// read as «search opened the bread storage» (food/water
// sim 2026-12-26). Pure ordering only; no state change.
import type { SlotIndex, ThemeId } from './types';

export function orderedSlotThemes(
  cube: { themeId: ThemeId | null; secondThemeId?: ThemeId | null },
  focusTheme: ThemeId | null | undefined
): Array<{ slot: SlotIndex; themeId: ThemeId }> {
  const slots: Array<{ slot: SlotIndex; themeId: ThemeId }> = [];
  if (cube.themeId) slots.push({ slot: 0, themeId: cube.themeId });
  if (cube.secondThemeId) slots.push({ slot: 1, themeId: cube.secondThemeId });
  if (focusTheme) {
    const i = slots.findIndex((s) => s.themeId === focusTheme);
    if (i > 0) slots.unshift(slots.splice(i, 1)[0]);
  }
  return slots;
}
