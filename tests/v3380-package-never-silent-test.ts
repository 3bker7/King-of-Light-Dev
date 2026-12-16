// V3.380 — theme packages never silent. Continuing the player-
// silence scan after V3.379 (decrees): proven by execution before
// the fix, 14 package attempts returned identical toasts — claim
// success / already-owned / unknown, activate unowned / already-
// active / unknown / success, building-variant unowned / unknown /
// success / same-again / back-to-base. Refusal AND success were
// silent. Fix: every attempt answers — refusals name the binding
// reason (unknown package / not owned yet / already owned /
// already active / already showing) and are never deduped away
// (V3.372 lesson), successes are announced. Refusals change
// nothing and charge nothing; real claim/activate/variant still
// apply. No economy number changes.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.380', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';

// Claim: success announced, ownership still recorded, no charge.
const claimed = act(fresh, { type: 'CLAIM_THEME_PACKAGE', packageId: 'pharaonic' });
check('claim success announced', lastMsg(claimed).includes('استلمت حزمة الفراعنة'), lastMsg(claimed));
check('claim success still records ownership',
  claimed.visualSelection.ownedPackages.includes('pharaonic')
  && claimed.gold === fresh.gold);
// Claim: already owned refuses by name, changes nothing.
const claimAgain = act(claimed, { type: 'CLAIM_THEME_PACKAGE', packageId: 'pharaonic' });
check('claim owned refuses by name', lastMsg(claimAgain).includes('عندك أصلًا'), lastMsg(claimAgain));
check('claim owned changes nothing',
  claimAgain.visualSelection.ownedPackages.length === claimed.visualSelection.ownedPackages.length
  && claimAgain.gold === claimed.gold);
const claimBase = act(fresh, { type: 'CLAIM_THEME_PACKAGE', packageId: 'base' });
check('claim base refuses already owned', lastMsg(claimBase).includes('الحزمة الأساسية عندك أصلًا'), lastMsg(claimBase));
// Claim: unknown package refuses by name.
const claimUnknown = act(fresh, { type: 'CLAIM_THEME_PACKAGE', packageId: 'golden' });
check('claim unknown refuses by name', lastMsg(claimUnknown).includes('مش معروفة'), lastMsg(claimUnknown));
check('claim unknown changes nothing',
  claimUnknown.visualSelection.ownedPackages.length === 1 && claimUnknown.gold === fresh.gold);

// Activate: unowned refuses by name, changes nothing.
const actUnowned = act(fresh, { type: 'SET_VISUAL_PACKAGE', packageId: 'pharaonic' });
check('activate unowned refuses by name',
  lastMsg(actUnowned).includes('لسه مش عندك') && lastMsg(actUnowned).includes('استلمها الأول'),
  lastMsg(actUnowned));
check('activate unowned changes nothing',
  actUnowned.visualSelection.packageId === 'base' && actUnowned.gold === fresh.gold);
// Activate: already active answers; unknown refuses.
const actSame = act(fresh, { type: 'SET_VISUAL_PACKAGE', packageId: 'base' });
check('activate already active answers', lastMsg(actSame).includes('شغالة أصلًا'), lastMsg(actSame));
const actUnknown = act(fresh, { type: 'SET_VISUAL_PACKAGE', packageId: 'golden' });
check('activate unknown refuses by name', lastMsg(actUnknown).includes('مش معروفة'), lastMsg(actUnknown));
// Activate: owned success announced and still applies.
const active = act(claimed, { type: 'SET_VISUAL_PACKAGE', packageId: 'pharaonic' });
check('activate success announced', lastMsg(active).includes('اتفعّلت حزمة الفراعنة'), lastMsg(active));
check('activate success still applies', active.visualSelection.packageId === 'pharaonic');
const actAgain = act(active, { type: 'SET_VISUAL_PACKAGE', packageId: 'pharaonic' });
check('activate again answers already active', lastMsg(actAgain).includes('شغالة أصلًا'), lastMsg(actAgain));

// Variant: unowned / unknown refuse by name, change nothing.
const varUnowned = act(fresh, { type: 'SET_BUILDING_VARIANT', themeId: 'house', packageId: 'pharaonic' });
check('variant unowned refuses by name', lastMsg(varUnowned).includes('لسه مش عندك'), lastMsg(varUnowned));
check('variant unowned changes nothing',
  Object.keys(varUnowned.visualSelection.overrides).length === 0 && varUnowned.gold === fresh.gold);
const varUnknown = act(fresh, { type: 'SET_BUILDING_VARIANT', themeId: 'house', packageId: 'golden' });
check('variant unknown refuses by name', lastMsg(varUnknown).includes('مش معروفة'), lastMsg(varUnknown));
// Variant: success announced and still applies; same again answers.
const variant = act(claimed, { type: 'SET_BUILDING_VARIANT', themeId: 'house', packageId: 'pharaonic' });
check('variant success announced', lastMsg(variant).includes('بقى شكل بيت من حزمة الفراعنة'), lastMsg(variant));
check('variant success still applies', variant.visualSelection.overrides.house === 'pharaonic');
const varSame = act(variant, { type: 'SET_BUILDING_VARIANT', themeId: 'house', packageId: 'pharaonic' });
check('variant same again answers already showing', lastMsg(varSame).includes('شغال أصلًا'), lastMsg(varSame));
// Variant: back to the active package announced and still clears.
const varBack = act(variant, { type: 'SET_BUILDING_VARIANT', themeId: 'house', packageId: 'base' });
check('variant back announced', lastMsg(varBack).includes('رجع شكل بيت'), lastMsg(varBack));
check('variant back still clears override', !('house' in varBack.visualSelection.overrides));
// Activate whole package over a variant announces the clearing.
const actOverVariant = act(variant, { type: 'SET_VISUAL_PACKAGE', packageId: 'base' });
check('activate over variant announces clearing',
  lastMsg(actOverVariant).includes('اتشالت تبديلات المباني المنفردة'), lastMsg(actOverVariant));
check('activate over variant still clears',
  Object.keys(actOverVariant.visualSelection.overrides).length === 0);

// Every repeated refusal answers again — never deduped silent.
const once = act(fresh, { type: 'SET_VISUAL_PACKAGE', packageId: 'pharaonic' });
const twice = act(once, { type: 'SET_VISUAL_PACKAGE', packageId: 'pharaonic' });
check('repeated package refusal answers again with a fresh toast',
  twice.toasts[twice.toasts.length - 1].id !== once.toasts[once.toasts.length - 1].id
  && lastMsg(twice).includes('لسه مش عندك'), lastMsg(twice));

// One-minute simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
}
check('one-minute simulation sound', sim.population > 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
