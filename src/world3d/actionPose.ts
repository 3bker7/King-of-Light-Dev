// V3.1248 — owner: «كل حركه ليها انميشن حقيقي مش مكعبات او
// مجسمات وحركه للصيد وحركه للحفر وللمشي والجري و شراء و عمل»
// Pure per-action pose waveforms: every visible action moves both
// arms, braces the legs and drives the torso in its own rhythm —
// no shared generic sway renamed per job. Phase is radians and
// advances with time at the call site; poses are bounded so limbs
// never fold through the body.

export type CitizenAction =
  | 'dig' // miner pickaxe chop
  | 'fish' // cast, wait, reel
  | 'hoe' // farmer field work
  | 'saw' // woodcutter
  | 'hammer' // craftsman / workshop
  | 'knead' // baker / miller hands in the work
  | 'serve' // shopkeeper handing goods over
  | 'buy' // customer reach, inspect, take
  | 'tend' // generic attentive work (manager/police/doctor...)
  | 'talk' // conversation gestures (V3.1289)
  | 'play' // child hopping, reaching and stepping (V3.1291)
  | 'eat' // restaurant/cafe: hand to mouth in turns (V3.1293)
  | 'watch' // theater: lean, turn, clap (V3.1293)
  | 'pray' // mosque: folded arms standing, slow bow (V3.1296)
  | 'rest'; // outdoor rest/wait: weight shift and breathing

export interface ActionPose {
  armL: number; // rotation.x, negative = raised forward
  armR: number;
  legL: number;
  legR: number;
  bodyX: number; // torso pitch, positive = lean into the work
  bodyZ: number; // torso roll
  bob: number; // vertical lift in world units
}

const TAU = Math.PI * 2;

/** Asymmetric strike: slow raise, fast chop (dig/hammer feel). */
function strike(phase: number): number {
  const t = ((phase % TAU) + TAU) % TAU / TAU;
  // V3.2288: continuous cycle — the old waveform drifted
  // overhead then snapped 1 -> -1 at the wrap, teleporting
  // both arms ~109deg in one frame every cycle. Now k=1
  // (arms down) at both ends: smooth slow raise over 62%,
  // accelerating chop through the rest, same [-1,1] range.
  if (t < 0.62) {
    const u = t / 0.62;
    return 1 - 2 * (u * u * (3 - 2 * u)); // wind up overhead
  }
  const u = (t - 0.62) / 0.38;
  return -1 + 2 * u * u; // chop down through
}

export function actionPose(action: CitizenAction, phase: number): ActionPose {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  switch (action) {
    case 'dig': {
      const k = strike(phase);
      return {
        armR: -0.9 + k * 0.95,
        armL: -0.75 + k * 0.8,
        legL: 0.22, legR: -0.18,
        bodyX: 0.18 + Math.max(0, k) * 0.42,
        bodyZ: s * 0.04,
        bob: Math.max(0, -k) * 0.03,
      };
    }
    case 'fish': {
      // One long cycle: wind back, cast forward, wait with small
      // rod-tip tremble, then reel with alternating hands.
      // V3.2289: continuous cycle — the old wind-back ended
      // near -0.4 then the cast branch restarted at -1.3,
      // the reel hand switched on near its peak, and the
      // wrap snapped 0.2 -> -0.4: both arms teleported.
      // Now the rod starts forward (0.2), winds overhead
      // (-1.3), casts back to forward, and every beat
      // envelope opens and closes at zero.
      const t = (((phase % (TAU * 2)) + TAU * 2) % (TAU * 2)) / (TAU * 2);
      const smooth = (u: number) => u * u * (3 - 2 * u);
      const cast = t < 0.18
        ? 0.2 - smooth(t / 0.18) * 1.5
        : t < 0.3
          ? -1.3 + smooth((t - 0.18) / 0.12) * 1.5
          : 0.2 + Math.sin(phase * 3) * 0.05 *
            (t < 0.72 ? Math.sin(((t - 0.3) / 0.42) * Math.PI) : 0);
      const reel = t > 0.72
        ? Math.sin(phase * 4) * 0.35 *
          Math.sin(((t - 0.72) / 0.28) * Math.PI)
        : 0;
      return {
        armR: cast,
        armL: -0.35 + reel,
        legL: 0.14, legR: -0.1,
        bodyX: 0.05 + (t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.22 : 0),
        bodyZ: s * 0.03,
        bob: 0,
      };
    }
    case 'hoe':
      return {
        armR: -0.85 + s * 0.55,
        armL: -0.7 + s * 0.45,
        legL: 0.18, legR: -0.14,
        bodyX: 0.34 + s * 0.2,
        bodyZ: c * 0.05,
        bob: Math.abs(c) * 0.02,
      };
    case 'saw':
      return {
        armR: -0.7 + s * 0.6,
        armL: -0.55 + s * 0.5,
        legL: 0.24, legR: -0.2,
        bodyX: 0.22 + s * 0.16,
        bodyZ: s * 0.06,
        bob: 0,
      };
    case 'hammer': {
      const k = strike(phase * 1.4);
      return {
        armR: -0.8 + k * 0.8,
        armL: -0.55 + Math.sin(phase * 1.4) * 0.12,
        legL: 0.16, legR: -0.12,
        bodyX: 0.16 + Math.max(0, k) * 0.3,
        bodyZ: s * 0.03,
        bob: Math.max(0, -k) * 0.02,
      };
    }
    case 'knead':
      return {
        armR: -0.75 + s * 0.4,
        armL: -0.75 - s * 0.4,
        legL: 0.1, legR: -0.08,
        bodyX: 0.26 + Math.abs(s) * 0.14,
        bodyZ: s * 0.08,
        bob: Math.abs(c) * 0.015,
      };
    case 'serve':
      return {
        armR: -0.65 + Math.max(0, s) * 0.55,
        armL: -0.45 + Math.max(0, -s) * 0.4,
        legL: 0.08, legR: -0.06,
        bodyX: 0.1 + Math.abs(s) * 0.08,
        bodyZ: s * 0.05,
        bob: 0,
      };
    case 'buy': {
      // Reach to the goods, lift and inspect, lower to take them.
      const t = (((phase % TAU) + TAU) % TAU) / TAU;
      // V3.2627: continuous cycle — the inspect wiggle
      // snapped ~0.076rad at the reach join and the
      // lower ended 0.05rad from the reach start at
      // the wrap, teleporting the arm twice a cycle
      // (same class as dig/fish V3.2288/V3.2289). The
      // wiggle envelope opens/closes at zero and the
      // lower ends exactly where the reach starts.
      const reach = t < 0.4
        ? -0.2 - Math.sin((t / 0.4) * Math.PI * 0.5) * 0.85
        : t < 0.7
          ? -1.05 + Math.sin(((t - 0.4) / 0.3) * Math.PI) *
            Math.sin(phase * 2) * 0.08
          : -1.05 + ((t - 0.7) / 0.3) * 0.85;
      return {
        armR: reach,
        armL: -0.3 + Math.max(0, Math.sin(phase - 0.7)) * 0.45,
        legL: 0.1, legR: -0.08,
        bodyX: 0.12 + Math.abs(s) * 0.1,
        bodyZ: c * 0.04,
        bob: 0,
      };
    }
    case 'talk': {
      // Speaking: hands take turns emphasising, torso nods toward
      // the partner, weight shifts foot to foot. Listening half
      // of the cycle is quieter, never frozen.
      const speak = 0.55 + 0.45 * Math.sin(phase * 0.5);
      return {
        armR: -0.35 - Math.max(0, s) * 0.75 * speak,
        armL: -0.3 - Math.max(0, -s) * 0.65 * speak,
        legL: 0.12, legR: -0.1,
        bodyX: 0.08 + Math.abs(Math.sin(phase * 1.5)) * 0.12,
        bodyZ: Math.sin(phase * 0.5) * 0.06,
        bob: Math.abs(c) * 0.012,
      };
    }
    case 'play': {
      // A child at play: small hops, arms reaching in turns and
      // feet stepping around the spot — lively, never a statue.
      const hop = Math.max(0, Math.sin(phase * 1.7));
      return {
        armR: -0.45 - Math.max(0, s) * 0.85,
        armL: -0.45 - Math.max(0, -s) * 0.85,
        legL: 0.28 * Math.sin(phase * 1.7),
        legR: -0.28 * Math.sin(phase * 1.7),
        bodyX: 0.1 + hop * 0.14,
        bodyZ: Math.sin(phase * 0.85) * 0.09,
        bob: hop * 0.055,
      };
    }
    case 'eat': {
      // At a table: right hand scoops and lifts to the mouth,
      // left hand steadies the plate and tears bread in turns,
      // torso leans in with each bite. Never a statue dining.
      const bite = Math.max(0, Math.sin(phase));
      const tear = Math.max(0, Math.sin(phase + Math.PI));
      return {
        armR: -0.45 - bite * 1.05,
        armL: -0.5 - tear * 0.55,
        legL: 0.1, legR: -0.08,
        bodyX: 0.16 + bite * 0.2,
        bodyZ: Math.sin(phase * 0.5) * 0.04,
        bob: bite * 0.008,
      };
    }
    case 'watch': {
      // Watching a show: leans toward the stage, turns with the
      // act, hands rise and clap in bursts, small excited bob.
      const clap = Math.max(0, Math.sin(phase * 2.2)) *
        (0.5 + 0.5 * Math.sin(phase * 0.45));
      return {
        armR: -0.35 - clap * 0.85,
        armL: -0.35 - Math.max(0, Math.sin(phase * 2.2 + 0.5)) * 0.8 *
          (0.5 + 0.5 * Math.sin(phase * 0.45)),
        legL: 0.1, legR: -0.08,
        bodyX: 0.1 + clap * 0.12,
        bodyZ: Math.sin(phase * 0.7) * 0.09,
        bob: clap * 0.03,
      };
    }
    case 'pray': {
      // At the mosque: stands with arms folded on the chest,
      // then bows slowly with hands toward the knees and rises
      // again. Feet planted, no sway — calm and plainly alive.
      const t = (((phase % TAU) + TAU) % TAU) / TAU;
      const bow = t < 0.45
        ? 0
        : t < 0.65
          ? Math.sin(((t - 0.45) / 0.2) * Math.PI * 0.5)
          : t < 0.8
            ? 1
            : Math.cos(((t - 0.8) / 0.2) * Math.PI * 0.5);
      return {
        armR: -0.62 + bow * 0.47,
        armL: -0.58 + bow * 0.43,
        legL: 0.04, legR: -0.03,
        bodyX: 0.05 + bow * 0.68,
        bodyZ: 0,
        bob: -bow * 0.012,
      };
    }
    case 'rest': {
      // Resting or waiting outdoors: slow weight shift from foot
      // to foot, breathing arms and a gentle torso turn. Calm,
      // but plainly a living person.
      const shift = Math.sin(phase * 0.65);
      return {
        armR: -0.12 + Math.sin(phase) * 0.16,
        armL: -0.12 - Math.sin(phase) * 0.16,
        legL: 0.1 + shift * 0.07,
        legR: -0.08 + shift * 0.07,
        bodyX: 0.04 + Math.abs(Math.sin(phase)) * 0.035,
        bodyZ: shift * 0.07,
        bob: Math.abs(Math.cos(phase)) * 0.006,
      };
    }
    default: // tend
      return {
        armR: -0.4 + s * 0.3,
        armL: -0.35 - s * 0.25,
        legL: 0.08, legR: -0.06,
        bodyX: 0.12 + Math.abs(c) * 0.08,
        bodyZ: s * 0.05,
        bob: Math.abs(s) * 0.01,
      };
  }
}

/** Which action a working role performs at his doorstep/spot. */
export function actionForRole(role: string, themeId?: string): CitizenAction {
  if (themeId === 'carpenter') return 'saw';
  // V3.2571: grove/apiary hands tend palms, hives and
  // rubber trees — they wear the farmer profession now
  // (citizenLook) but never hoe soil that is not there.
  if (themeId === 'palm_grove' || themeId === 'apiary' ||
      themeId === 'rubber_grove') return 'tend';
  // V3.2617: kiln/furnace crews wear the miner
  // profession for seat and uniform, but their station
  // is the kiln/furnace mouth — they tend the fire,
  // never chop a pickaxe where there is no mine face.
  if (themeId === 'brick_kiln' ||
      themeId === 'glass_furnace' ||
      themeId === 'steel_furnace') return 'tend';
  // V3.2634: the oil-well hand also wears miner, but
  // his station is the pump — his work lines say he
  // watches the pumping and inspects the pumps, so
  // he tends them, never chops a pickaxe at the well.
  if (themeId === 'oil_well') return 'tend';
  // V3.2638: the gem-mine hand also wears miner, but
  // his station is the sorting entrance — his work
  // lines say he sorts and polishes gems there, so
  // he tends that work, never chops a pickaxe at it.
  if (themeId === 'gem_mine') return 'tend';
  // V3.2618: craft crews wear shopkeeper for seat and
  // uniform, but a weaver tends his loom, clothing
  // hands tend sewing and a tanner tends hides — none
  // serves goods at the workshop door. Pasture and
  // orchard hands wear farmer, but they tend animals
  // and trees, never hoe soil beside them.
  if (themeId === 'weaver' ||
      themeId === 'clothing_factory' ||
      themeId === 'tannery' ||
      themeId === 'pasture' ||
      themeId === 'sheep_pasture' ||
      themeId === 'orchard') return 'tend';
  // V3.2636: restaurant/cafe crews wear baker for seat
  // and uniform and carry the serving tray, but their
  // work lines say they prepare and serve meals/drinks
  // — they serve, never knead dough with a tray in hand
  // (GLB rig punched, fallback body kneaded).
  if (themeId === 'restaurant' ||
      themeId === 'cafe') return 'serve';
  if (themeId && /workshop|forge|smith|gear|shoe/.test(themeId)) return 'hammer';
  if (themeId && /bakery|mill/.test(themeId)) return 'knead';
  if (themeId && /shop|market/.test(themeId)) return 'serve';
  switch (role) {
    case 'miner': return 'dig';
    case 'fisher': return 'fish';
    case 'farmer': return 'hoe';
    case 'woodcutter': return 'saw';
    case 'baker': case 'miller': return 'knead';
    case 'shopkeeper': return 'serve';
    default: return 'tend';
  }
}

/** 0 = walking gait, 1 = full run, by actual ground speed. */
export function runFactorForSpeed(speed: number): number {
  if (!Number.isFinite(speed) || speed <= 2.4) return 0;
  if (speed >= 3.2) return 1;
  const t = (speed - 2.4) / 0.8;
  return t * t * (3 - 2 * t);
}
