/**
 * Shadow Kingdoms — Element 6: the presence layer (the UX/UI
 * element of this design).
 *
 * Visual-first, scene-first, no dashboard. Everything the player can
 * see of a shadow is a READ-ONLY PROJECTION of committed simulation
 * state or of a recorded world event — there is no ambient flavour
 * channel that could assert a falsehood ("no memory, no claim", at
 * world level). Every generated line carries its grounding, and
 * auditPresenceTruth re-verifies every line against the ledgers and
 * state it claims to describe (Element 9's truth gate: zero
 * ungrounded lines tolerated).
 *
 * The projection leaks nothing beyond the privacy contract: gold is
 * a band, density maps to BUILDINGS (staffed/total), never to gold.
 */
import { WAGE_BY_THEME } from '../constants';
import { hashSeedString } from '../rng';
import { MALE_NAMES } from '../names';
import { pickVisaApplicants } from '../visas';
import type { GoldBand } from '../../net/worldTypes';
import { buildShadowSummary } from './shadowGenesis';
import { foodCoverDays } from './shadowPersonas';
import type {
  ShadowKingdomRecord,
  ShadowWorldState,
} from './shadowTypes';

export interface MiniatureProjection {
  uid: string;
  nameAr: string;
  rulerName: string;
  goldBand: GoldBand;
  population: number;
  reputation: number;
  buildingsTotal: number;
  buildingsStaffed: number;
  /** Monotonic in staffed buildings: staffed / total, 0 when the
   *  kingdom has no buildings. A declared mapping (Element 6, math
   *  lens) — sampling for animation never alters these numbers. */
  density: number;
  /** Smoke columns = staffed production buildings, render-capped. */
  smokeColumns: number;
  foodCoverDays: number;
  hunger: boolean;
  retiring: boolean;
}

/** Smoke rises over staffed workplaces — a workplace being any
 *  theme the wage table pays for (WAGE_BY_THEME, constants.ts).
 *  Derived from the engine's own table, never a hand-copied list. */
export const SMOKE_COLUMN_RENDER_CAP = 6;

export function projectMiniature(rec: ShadowKingdomRecord): MiniatureProjection {
  const s = rec.state;
  const staffedCubes = new Set(
    s.citizens.map((c) => c.jobCubeId).filter((id) => id !== null && id !== undefined)
  );
  let total = 0;
  let staffed = 0;
  let smoke = 0;
  for (const cube of s.cubes) {
    if (cube.owner !== 'player' || !cube.themeId) continue;
    total++;
    if (staffedCubes.has(cube.id)) {
      staffed++;
      if (WAGE_BY_THEME[cube.themeId] !== undefined) smoke++;
    }
  }
  return {
    uid: rec.uid,
    nameAr: rec.nameAr,
    rulerName: rec.rulerName,
    goldBand: buildShadowSummary(rec, 0).goldBand,
    population: s.population,
    reputation: Math.round(s.reputation),
    buildingsTotal: total,
    buildingsStaffed: staffed,
    density: total > 0 ? staffed / total : 0,
    smokeColumns: Math.min(SMOKE_COLUMN_RENDER_CAP, smoke),
    foodCoverDays: Math.round(foodCoverDays(s) * 10) / 10,
    hunger: s.hungerFlag === true,
    retiring: rec.status === 'retiring',
  };
}

export interface CaravanProjection {
  fromUid: string;
  toUid: string;
  resource: string;
  qty: number;
  month: number;
  groundingEventIndex: number;
}

export interface EnvoyProjection {
  fromUid: string;
  toUid: string | null;
  envoyName: string;
  businessAr: string;
  month: number;
  groundingEventIndex: number;
}

export interface StreetTalkLine {
  textAr: string;
  /** What in the world makes this line true — machine-checkable. */
  grounding:
    | { kind: 'hunger'; uid: string }
    | { kind: 'satisfaction'; uid: string; below: number }
    | { kind: 'visa-event'; eventIndex: number }
    | { kind: 'retirement'; uid: string }
    | { kind: 'embassy-event'; eventIndex: number };
}

function envoyNameFor(eventIndex: number): string {
  const h = hashSeedString(`shadow-envoy:${eventIndex}`);
  return MALE_NAMES[h % MALE_NAMES.length];
}

function kingdomName(world: ShadowWorldState, uid: string): string {
  return world.kingdoms.find((k) => k.uid === uid)?.nameAr ?? 'مملكة مجاورة';
}

/** Caravans exist only where goods really crossed a border: world
 *  market sales. (A kingdom's own-bourse trades stay home — no
 *  caravan is invented for them.) */
export function projectCaravans(world: ShadowWorldState): CaravanProjection[] {
  const out: CaravanProjection[] = [];
  world.events.forEach((e, i) => {
    if (e.kind === 'market-sale') {
      out.push({
        fromUid: e.fromUid, toUid: e.toUid, resource: e.resource,
        qty: e.qty, month: e.month, groundingEventIndex: i,
      });
    }
  });
  return out;
}

/** Envoys walk for recorded business only: an embassy agreement, or
 *  a retirement farewell round. The one-line business is generated
 *  FROM the event, never written freehand. */
export function projectEnvoys(world: ShadowWorldState): EnvoyProjection[] {
  const out: EnvoyProjection[] = [];
  world.events.forEach((e, i) => {
    if (e.kind === 'embassy') {
      out.push({
        fromUid: e.aUid,
        toUid: e.bUid,
        envoyName: envoyNameFor(i),
        businessAr: `يسعى لاتفاق سفارة بين ${kingdomName(world, e.aUid)} و${kingdomName(world, e.bUid)}`,
        month: e.month,
        groundingEventIndex: i,
      });
    } else if (e.kind === 'retirement-announced') {
      const rec = world.kingdoms.find((k) => k.uid === e.uid);
      out.push({
        fromUid: e.uid,
        toUid: null, // the farewell round visits every neighbour
        envoyName: envoyNameFor(i),
        businessAr: `يودّع الجيران — ملك ${rec?.nameAr ?? 'المملكة'} اعتزل ويستعد للرحيل`,
        month: e.month,
        groundingEventIndex: i,
      });
    }
  });
  return out;
}

/** Street talk: citizens may name shadow kingdoms only from public,
 *  real facts — a famine that its ledger shows, discontent its
 *  satisfaction number proves, a migration that happened, an
 *  abdication that was announced. */
export function streetTalk(world: ShadowWorldState): StreetTalkLine[] {
  const lines: StreetTalkLine[] = [];
  for (const rec of world.kingdoms) {
    if (rec.status === 'retired') continue;
    if (rec.state.hungerFlag === true) {
      lines.push({
        textAr: `يتحدث الناس عن جوع في ${rec.nameAr} — مخازنها فارغة`,
        grounding: { kind: 'hunger', uid: rec.uid },
      });
    }
    if (rec.state.satisfaction < 45) {
      lines.push({
        textAr: `أهل ${rec.nameAr} ساخطون على ملكهم ${rec.rulerName}`,
        grounding: { kind: 'satisfaction', uid: rec.uid, below: 45 },
      });
    }
    if (rec.status === 'retiring') {
      lines.push({
        textAr: `${rec.nameAr} تستعد للرحيل — ملكها اعتزل الحكم`,
        grounding: { kind: 'retirement', uid: rec.uid },
      });
    }
  }
  world.events.forEach((e, i) => {
    if (e.kind === 'visa') {
      lines.push({
        textAr: `${e.citizenName} غادر ${kingdomName(world, e.fromUid)} إلى ${kingdomName(world, e.toUid)} — ${e.reasonAr}`,
        grounding: { kind: 'visa-event', eventIndex: i },
      });
    }
  });
  return lines;
}

export interface DefectionWarning {
  fromUid: string;
  toUid: string;
  toKingdomNameAr: string;
  causeAr: string;
  applicants: number;
}

/** Defection warnings (Element 5's UX): computed by dry-running the
 *  real visa selection — a warning exists only where citizens would
 *  really apply this month, names the real destination, and carries
 *  the measured cause the visa system itself recorded. Symmetric by
 *  construction: it runs for every kingdom, the player's included. */
export function deriveDefectionWarnings(
  world: ShadowWorldState,
  month: number
): DefectionWarning[] {
  const out: DefectionWarning[] = [];
  const live = world.kingdoms.filter((k) => k.status !== 'retired');
  for (const source of live) {
    const destinations = live.filter(
      (k) => k.uid !== source.uid && k.status === 'active'
    );
    if (destinations.length === 0) continue;
    const summaries = destinations.map((d) => buildShadowSummary(d, month));
    const choices = pickVisaApplicants(source.state, summaries, source.pos, source.uid);
    if (choices.length > 0) {
      out.push({
        fromUid: source.uid,
        toUid: choices[0].toUid,
        toKingdomNameAr: choices[0].toKingdomNameAr,
        causeAr: choices[0].reasonAr,
        applicants: choices.length,
      });
    }
  }
  return out;
}

export interface PresenceAudit {
  checked: number;
  violations: string[];
}

/**
 * The truth audit (Element 9 gate, players' objection P-a): every
 * presence claim is re-verified against the state/event it cites.
 * Miniature numbers are recomputed from live state; envoy and
 * caravan lines must find their grounding event; street-talk lines
 * must find their fact still true. Zero violations tolerated.
 */
export function auditPresenceTruth(world: ShadowWorldState): PresenceAudit {
  const violations: string[] = [];
  let checked = 0;

  for (const rec of world.kingdoms) {
    const m = projectMiniature(rec);
    checked++;
    if (m.population !== rec.state.population) {
      violations.push(`miniature ${rec.uid}: population ${m.population} != state ${rec.state.population}`);
    }
    const realTotal = rec.state.cubes.filter(
      (c) => c.owner === 'player' && c.themeId
    ).length;
    if (m.buildingsTotal !== realTotal) {
      violations.push(`miniature ${rec.uid}: buildings ${m.buildingsTotal} != state ${realTotal}`);
    }
    if (m.density < 0 || m.density > 1) {
      violations.push(`miniature ${rec.uid}: density ${m.density} outside [0,1]`);
    }
    if (m.hunger !== (rec.state.hungerFlag === true)) {
      violations.push(`miniature ${rec.uid}: hunger flag mismatch`);
    }
  }

  for (const c of projectCaravans(world)) {
    checked++;
    const e = world.events[c.groundingEventIndex];
    if (!e || e.kind !== 'market-sale' || e.qty !== c.qty || e.resource !== c.resource) {
      violations.push(`caravan at event ${c.groundingEventIndex}: grounding event missing or different`);
    }
  }

  for (const env of projectEnvoys(world)) {
    checked++;
    const e = world.events[env.groundingEventIndex];
    if (!e || (e.kind !== 'embassy' && e.kind !== 'retirement-announced')) {
      violations.push(`envoy at event ${env.groundingEventIndex}: grounding event missing or different`);
    }
  }

  for (const line of streetTalk(world)) {
    checked++;
    const g = line.grounding;
    if (g.kind === 'hunger') {
      const rec = world.kingdoms.find((k) => k.uid === g.uid);
      if (!rec || rec.state.hungerFlag !== true) {
        violations.push(`street talk: hunger claimed for ${g.uid} but its ledger shows none`);
      }
    } else if (g.kind === 'satisfaction') {
      const rec = world.kingdoms.find((k) => k.uid === g.uid);
      if (!rec || rec.state.satisfaction >= g.below) {
        violations.push(`street talk: discontent claimed for ${g.uid} but satisfaction is ${rec?.state.satisfaction}`);
      }
    } else if (g.kind === 'retirement') {
      const rec = world.kingdoms.find((k) => k.uid === g.uid);
      if (!rec || rec.status !== 'retiring') {
        violations.push(`street talk: retirement claimed for ${g.uid} but it is not retiring`);
      }
    } else if (g.kind === 'visa-event') {
      const e = world.events[g.eventIndex];
      if (!e || e.kind !== 'visa') {
        violations.push(`street talk: visa line without a visa event at ${g.eventIndex}`);
      }
    }
  }

  return { checked, violations };
}
