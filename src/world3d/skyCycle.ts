import { CLOCK_CONSTANTS } from '../game/clock';

export interface SkySample {
  secondsOfDay: number;
  darkness: number; // 0 by full day (06:30..17:30), 1 by full night (19:00..05:00)
  lampGlow: number; // Same curve as darkness: ramps up 17:30->19:00, down 05:00->06:30
  sunIntensity: number; // 0.35 (night moonlight) .. 2.55 (noon anchor)
  sunColorHex: number; // 0xffd9a0 at 12:00, 0x8fb4ff at night
  sunOffset: { x: number; y: number; z: number }; // (+70, 78, +40) at 12:00
  hemiSkyHex: number; // 0xcfe8ef at 12:00
  hemiGroundHex: number; // 0xcaa96a at 12:00
  hemiIntensity: number; // 0.64 at 12:00
  fogColorHex: number; // 0xe8d9b0 at 12:00
  skyColorHex: number;
  exposure: number; // 1.08 at 12:00, floor >= 0.85 (0.88 at night)
  envIntensity: number; // 0.82 at 12:00, 0.32 at night
  starOpacity: number; // 0 by day, 0.92 at night
  moonOpacity: number; // 0 by day, 0.95 at night
  moonProgress: number; // 0 at 18:00, 0.5 at 00:00, 1 at 06:00
  isNight: boolean;
  /** V3.1076 unlit-surface night tints (owner phone 21:07 read as
   *  daylight): terrain/basic/water are MeshBasicMaterial, so the
   *  lit-light floors never darkened them; tinting only to
   *  0.60/0.65 left night bright. One source here, engine consumes. */
  terrainTint: number; // 1 by day, 0.38 full night
  basicTint: number; // 1 by day, 0.45 full night (bodies/people)
  waterTint: number; // 1 by day, 0.40 full night
  /** V3.1107 owner: graphics got worse — the grey scalar tint
   *  washed night colours muddy. Per-channel cool tints keep hue
   *  separation (blue lifted, red cut) so sand/buildings/people
   *  stay distinct against warm lamp pools; noon stays 1/1/1. */
  terrainTintRgb: { r: number; g: number; b: number };
  basicTintRgb: { r: number; g: number; b: number };
  waterTintRgb: { r: number; g: number; b: number };
  /** V3.1058 ONE visible lighting phase: entry icon/palette, sky
   *  and lamps all derive from this sample — no second boundary
   *  table. Citizen work schedules keep their own clock law. */
  phase: 'day' | 'dusk' | 'night' | 'dawn';
}

const DAWN_START_S = 5 * 3_600; // 05:00 (18,000)
const DAWN_END_S = 6.5 * 3_600; // 06:30 (23,400)
const NOON_S = 12 * 3_600; // 12:00 (43,200)
const DUSK_START_S = 17.5 * 3_600; // 17:30 (63,000)
const DUSK_END_S = 19 * 3_600; // 19:00 (68,400)

// Verified Prompt-1-v4 noon anchor colors
const NOON_SUN_HEX = 0xffd9a0;
const NOON_HEMI_SKY_HEX = 0xcfe8ef;
const NOON_HEMI_GROUND_HEX = 0xcaa96a;
const NOON_FOG_HEX = 0xe8d9b0;
const NOON_SKY_HEX = 0xdbe6dc;

// V3.2754: dawn and dusk are two of the owner's four lighting
// modes, but one shared golden palette made mirrored 05:45 and
// 18:15 bit-identical. Dawn is pale peach (cool, fresh); dusk
// keeps the deep amber below. Noon/night anchors untouched.
const DAWN_SUN_HEX = 0xffc490;
const DAWN_HEMI_SKY_HEX = 0xf0d3b8;
const DAWN_HEMI_GROUND_HEX = 0xc7a271;
const DAWN_FOG_HEX = 0xe6c69e;
const DAWN_SKY_HEX = 0xecc9a3;

// Warm golden dusk tint colors (deep amber sunset)
const GOLDEN_SUN_HEX = 0xff9442;
const GOLDEN_HEMI_SKY_HEX = 0xf4b684;
const GOLDEN_HEMI_GROUND_HEX = 0xb57c4b;
const GOLDEN_FOG_HEX = 0xd99b6c;
const GOLDEN_SKY_HEX = 0xd88c5c;

// V1.4 (owner phone 2026-12-10 11:24 «ارض عامله ليه كده»): the old
// saturated-blue night palette turned desert sand deep blue. Night
// stays dark and cool-leaning but near-neutral, with warm sand bounce
// from the ground hemisphere, so land reads as dark warm sand.
const NIGHT_MOON_HEX = 0xeadfc6; // V3.3176 owner night/map: warm moonlight lifted readable over desert, never cool grey-blue wash, noon unchanged
const NIGHT_HEMI_SKY_HEX = 0xb5b3a6; // V3.3216 owner night/map: hemi sky warm lifted readable over desert, never grey-black crush, noon unchanged
const NIGHT_HEMI_GROUND_HEX = 0xc5a06a; // V3.3224 owner night/map: warm sand bounce lifted readable, owned land never black silhouette, noon unchanged
const NIGHT_FOG_HEX = 0x605747; // V3.3208 owner night/map: warm desert fog lifted readable, never grey-black wash over kingdoms, noon unchanged
const NIGHT_SKY_HEX = 0x4e483e; // V3.3232 owner night/map: sky horizon warm lifted readable over desert, never black crush, noon unchanged

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

function lerpColorHex(a: number, b: number, t: number): number {
  const k = clamp01(t);
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return (r << 16) | (g << 8) | bl;
}

/**
 * Pure continuous sky/lighting evaluator driven strictly by secondsOfDay (0..86399).
 * - Building-contrast grade at 12:00 noon (sun 0xffd9a0 @ 2.55, hemi 0.64, exposure 1.08, fog 0xe8d9b0)
 * - Strictly monotonic intensity rising through dawn (05:00 -> 12:00) and falling through dusk (12:00 -> 19:00)
 * - Cool silver-blue moonlight (0x8fb4ff @ 0.35) and indigo night temperature with exposure >= 0.85
 * - Zero discontinuities across midnight wrap (23:59 -> 00:00 -> 06:00)
 */
export function evaluateSkyState(rawSecondsOfDay: number): SkySample {
  const dayLen = CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
  const secondsOfDay = Number.isFinite(rawSecondsOfDay)
    ? ((rawSecondsOfDay % dayLen) + dayLen) % dayLen
    : CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY;

  // Darkness curve: 0 during 06:30..17:30, smooth ramp up 17:30->19:00, 1 during 19:00..05:00, smooth ramp down 05:00->06:30
  let darkness = 0;
  if (secondsOfDay < DAWN_START_S || secondsOfDay >= DUSK_END_S) {
    darkness = 1;
  } else if (secondsOfDay < DAWN_END_S) {
    darkness = 1 - smoothstep(DAWN_START_S, DAWN_END_S, secondsOfDay);
  } else if (secondsOfDay >= DUSK_START_S) {
    darkness = smoothstep(DUSK_START_S, DUSK_END_S, secondsOfDay);
  }

  // Smooth elevation bell strictly increasing 05:00->12:00, strictly decreasing 12:00->19:00, 0 at night
  let dayElevation = 0;
  if (secondsOfDay > DAWN_START_S && secondsOfDay <= NOON_S) {
    const t = (secondsOfDay - DAWN_START_S) / (NOON_S - DAWN_START_S);
    dayElevation = Math.sin(t * Math.PI * 0.5);
  } else if (secondsOfDay > NOON_S && secondsOfDay < DUSK_END_S) {
    const t = (DUSK_END_S - secondsOfDay) / (DUSK_END_S - NOON_S);
    dayElevation = Math.sin(t * Math.PI * 0.5);
  }

  // Golden low-sun tint peaks during dawn & dusk, strictly 0 at noon (12:00) and full night
  const goldenFactor = Math.sin(dayElevation * Math.PI);
  const morning = secondsOfDay < NOON_S;
  const goldenSunHex = morning ? DAWN_SUN_HEX : GOLDEN_SUN_HEX;
  const goldenHemiSkyHex = morning ? DAWN_HEMI_SKY_HEX : GOLDEN_HEMI_SKY_HEX;
  const goldenHemiGroundHex = morning
    ? DAWN_HEMI_GROUND_HEX : GOLDEN_HEMI_GROUND_HEX;
  const goldenFogHex = morning ? DAWN_FOG_HEX : GOLDEN_FOG_HEX;
  const goldenSkyHex = morning ? DAWN_SKY_HEX : GOLDEN_SKY_HEX;

  // Directional light intensity: 0.68 moonlight -> 2.55 noon anchor.
  // Restored pre-break readable natural night (values from before
  // the Dec-9 material/merge changes; owner: «كانت كويسه»). The
  // 1.45/1.1/1.28/0.85 floors made 3am daylight; the 0.55/0.5/1.0/
  // 0.35 cut plus Lambert bodies made night bodies indistinguishable.
  // V3.1058: night floor back inside the visibility-test range
  // (0.50..0.80) — Instinct live read general dimming with no lit
  // lamp head/pool at the 0.30 floor. Noon anchor 2.55 untouched.
  // V3.1252 owner: night read switched-on bright — deepen floors,
  // lamp glow stays full so pools pop against real darkness.
  const sunIntensity = lerp(0.52, 2.55, dayElevation); // moonlight floor readable

  // Directional light color temperature: cool moon -> warm amber dawn/dusk -> noon white-gold
  const baseLightHex = lerpColorHex(
    NIGHT_MOON_HEX,
    NOON_SUN_HEX,
    Math.min(1, dayElevation * 1.45)
  );
  const sunColorHex = lerpColorHex(baseLightHex, goldenSunHex, goldenFactor * 0.68);

  // Hemisphere sky/ground & intensity
  const hemiSkyBase = lerpColorHex(NIGHT_HEMI_SKY_HEX, NOON_HEMI_SKY_HEX, 1 - darkness);
  const hemiSkyHex = lerpColorHex(hemiSkyBase, goldenHemiSkyHex, goldenFactor * 0.5);

  const hemiGroundBase = lerpColorHex(
    NIGHT_HEMI_GROUND_HEX,
    NOON_HEMI_GROUND_HEX,
    1 - darkness
  );
  const hemiGroundHex = lerpColorHex(
    hemiGroundBase,
    goldenHemiGroundHex,
    goldenFactor * 0.35
  );
  // V3.3088 owner night: hemisphere floor 0.44 crushed owned
  // kingdom to black silhouette; 0.50 keeps moonlit readable.
  const hemiIntensity = lerp(0.50, 0.64, dayElevation);

  // Fog & sky color temperature
  const fogBase = lerpColorHex(NIGHT_FOG_HEX, NOON_FOG_HEX, 1 - darkness);
  const fogColorHex = lerpColorHex(fogBase, goldenFogHex, goldenFactor * 0.52);

  const skyBase = lerpColorHex(NIGHT_SKY_HEX, NOON_SKY_HEX, 1 - darkness);
  const skyColorHex = lerpColorHex(skyBase, goldenSkyHex, goldenFactor * 0.5);

  // Exposure stays strictly >= 0.85 so night remains readable while 12:00 hits exact 1.08
  const exposure = lerp(0.96, 1.08, dayElevation); // noon 1.08 kept
  const envIntensity = lerp(0.40, 0.82, dayElevation); // V3.3088 night env floor

  // Sun arc (06:00 -> 18:00): sweeps East -> Noon (+70, 78, +40) -> West
  const sunP = clamp01(
    (secondsOfDay - CLOCK_CONSTANTS.SUNRISE_SECONDS) /
      (CLOCK_CONSTANTS.SUNSET_SECONDS - CLOCK_CONSTANTS.SUNRISE_SECONDS)
  );
  const sunAngle = sunP * Math.PI;
  const sunArcX = Math.cos(sunAngle) * 95 + Math.sin(sunAngle) * 70;
  const sunArcY = 18 + Math.sin(sunAngle) * 60;
  const sunArcZ = 40;

  // Moon mirrored arc (18:00 -> 06:00)
  const nightSpan = dayLen - (CLOCK_CONSTANTS.SUNSET_SECONDS - CLOCK_CONSTANTS.SUNRISE_SECONDS);
  const nightElapsed =
    secondsOfDay >= CLOCK_CONSTANTS.SUNSET_SECONDS
      ? secondsOfDay - CLOCK_CONSTANTS.SUNSET_SECONDS
      : secondsOfDay + (dayLen - CLOCK_CONSTANTS.SUNSET_SECONDS);
  const moonProgress = clamp01(nightElapsed / nightSpan);
  const moonAngle = moonProgress * Math.PI;
  const moonArcX = -Math.cos(moonAngle) * 88 - Math.sin(moonAngle) * 55;
  const moonArcY = 20 + Math.sin(moonAngle) * 52;
  const moonArcZ = -35 + Math.sin(moonAngle) * 18;

  // Blend light offset smoothly across twilight so there is zero jump at 06:00 or 18:00
  const sunWeight = 1 - darkness;
  const sunOffset = {
    x: lerp(moonArcX, sunArcX, sunWeight),
    y: lerp(moonArcY, sunArcY, sunWeight),
    z: lerp(moonArcZ, sunArcZ, sunWeight),
  };

  // Visible phase from the same darkness curve the sky/lamps use:
  // dusk 17:30->19:00, night 19:00->05:00, dawn 05:00->06:30.
  const phase: SkySample['phase'] =
    secondsOfDay >= DUSK_START_S && secondsOfDay < DUSK_END_S
      ? 'dusk'
      : secondsOfDay >= DAWN_START_S && secondsOfDay < DAWN_END_S
        ? 'dawn'
        : darkness === 1
          ? 'night'
          : 'day';
  // Icon boundary stays 18:00/06:00, now read from this same sample
  // (entry palette derives from evaluateSkyState, not a second table):
  // at 18:00 icon=night, phase=dusk, lamps ramping — one transition.
  const isNight =
    secondsOfDay < CLOCK_CONSTANTS.SUNRISE_SECONDS ||
    secondsOfDay >= CLOCK_CONSTANTS.SUNSET_SECONDS;

  return {
    secondsOfDay,
    darkness,
    lampGlow: darkness,
    sunIntensity,
    sunColorHex,
    sunOffset,
    hemiSkyHex,
    hemiGroundHex,
    hemiIntensity,
    fogColorHex,
    skyColorHex,
    exposure,
    envIntensity,
    starOpacity: darkness * 0.92,
    moonOpacity: darkness * 0.95,
    moonProgress,
    isNight,
    // Ahmed 2026-12-29 owner night defect: kingdoms black.
    // Owned vertex x brick x old tint (0.20/0.27/0.38) crushed
    // land to near-black blue-grey. Moonlit warm floor keeps
    // night night (darkness 1, lamps full) with readable sand.
    terrainTint: 1 - darkness * 0.48,
    basicTint: 1 - darkness * 0.44,
    waterTint: 1 - darkness * 0.58,
    terrainTintRgb: {
      r: 1 - darkness * 0.46,
      g: 1 - darkness * 0.48,
      b: 1 - darkness * 0.52,
    },
    basicTintRgb: {
      r: 1 - darkness * 0.42,
      g: 1 - darkness * 0.44,
      b: 1 - darkness * 0.48,
    },
    // V3.3080 owner night/map: red floor 0.20 crushed merged
    // sea to black and broke original map identity; readable
    // moonlit water, still clearly night (blue floor 0.48).
    waterTintRgb: {
      r: 1 - darkness * 0.62,
      g: 1 - darkness * 0.6,
      b: 1 - darkness * 0.52,
    },
    phase,
  };
}
