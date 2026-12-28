// V3.472 — who actually lives in this hotel right now. The housing
// office lodges queue families by citizen.hotelCubeId (V3.410, link
// survives reload V3.458); hotelGuests is a different record — paid
// wealthy stays, kept as a monthly ring. The panel used to list the
// paid ring as «المستأجرون هنا», inventing tenants who had moved
// into houses and hiding lodged families with no paid record.
// Owner law V3.405: tenants by count and name, zero said plainly,
// never invented. A tenant's latest paid record rides as a
// secondary line only.
import { computeStaffing, makeSlotKey } from './production';
import { formatSilverAr } from './silver';
import type { GameState } from './types';

export interface HotelTenantView {
  citizenId: number;
  name: string;
  paidSilver?: number;
  // V3.1775: exact gold-and-silver face for the paid record —
  // raw silver above one gold («دفع 250 فضة») hid the gold part.
  paidLabelAr?: string;
  month?: number;
}

export function hotelTenantsView(
  state: Pick<GameState, 'citizens' | 'hotelGuests' | 'cubes'>,
  cubeId: number
): { count: number; tenants: HotelTenantView[] } {
  // V3.703: tenants only under a standing hotel — a degraded
  // hotel roofs nobody (V3.557), and a stale id on a non-hotel
  // or foreign plot invents no tenants.
  const cube = state.cubes?.find((c) => c.id === cubeId);
  if (!cube || cube.owner !== 'player' || cube.degraded ||
      (cube.themeId !== 'hotel' && cube.secondThemeId !== 'hotel')) {
    return { count: 0, tenants: [] };
  }
  // V3.1360: a crewless hotel serves nobody (V3.1318) — the
  // housing office lodges no one there and counts zero hotel
  // residents, so the panel must not list tenants under it
  // either. Same staffed-unit reading as housingOffice.
  const staffedSlots = state.citizens.length > 0
    ? computeStaffing(state.cubes, state.citizens.length, state.citizens)
        .staffedSlots
    : new Set<string>();
  const staffed =
    (cube.themeId === 'hotel' && staffedSlots.has(makeSlotKey(cube.id, 0))) ||
    (cube.secondThemeId === 'hotel' &&
      staffedSlots.has(makeSlotKey(cube.id, 1)));
  if (!staffed) return { count: 0, tenants: [] };
  const tenants: HotelTenantView[] = [];
  // V3.2819: a duplicated citizen record listed one tenant
  // twice and inflated the count; first record wins.
  const seenTenants = new Set<number>();
  for (const citizen of state.citizens) {
    if (citizen.hotelCubeId !== cubeId) continue;
    if (seenTenants.has(citizen.id)) continue;
    seenTenants.add(citizen.id);
    // V3.723: tenancy reads standing shelter (V3.704 law), not raw
    // homeCubeId — since V3.722 a lodged applicant may keep a stale
    // home id on a farm/foreign plot, and the panel hid him. A
    // standing house (any slot, degraded keeps residents) wins
    // over the hotel link; a stale home id does not.
    const home = citizen.homeCubeId != null
      ? state.cubes?.find((c) => c.id === citizen.homeCubeId) : undefined;
    if (
      home?.owner === 'player' &&
      (home.themeId === 'house' || home.secondThemeId === 'house')
    ) continue;
    let paid: { paidSilver: number; month: number } | undefined;
    for (const g of state.hotelGuests ?? []) {
      if (g.citizenId === citizen.id && g.cubeId === cubeId) {
        if (!paid || g.month >= paid.month) paid = g;
      }
    }
    tenants.push({
      citizenId: citizen.id,
      name: citizen.name,
      ...(paid ? {
        paidSilver: paid.paidSilver,
        paidLabelAr: formatSilverAr(paid.paidSilver),
        month: paid.month,
      } : {}),
    });
  }
  tenants.sort((x, y) => x.citizenId - y.citizenId);
  return { count: tenants.length, tenants };
}
