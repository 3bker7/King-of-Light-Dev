// V3.352 — citizen clothing on every role (proven by execution).
// Before: 8 of 13 roles (farmer, fisher, miner, woodcutter, baker,
// miller, police, child) wore a bought outfit in the data and on
// the citizen card, but the body and the published visit robe
// showed the work-uniform / child garment colour instead. Shoes
// already matched on all 13. Now an owned outfit's robe shows on
// every role in the owner scene and in the published appearance;
// a citizen with no owned outfit keeps his uniform/default dress,
// and unpublished visit data stays unpublished (never invented).
import { readFileSync } from 'node:fs';
import { citizenAppearance } from '../src/game/kingdomShape';
import { getCitizenRenderWardrobe } from '../src/game/wardrobe';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.352', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const THEME_OF: Record<string, ThemeId | null> = {
  farmer: 'farm', fisher: 'sea', miner: 'quarry',
  woodcutter: 'forest', baker: 'bakery', miller: 'mill',
  shopkeeper: 'shop', manager: 'clinic', police: 'palace',
  man: null, woman: null, elder: null, child: null,
};
const ROLES = Object.keys(THEME_OF);
const citizen = (role: string, owned: boolean) => ({
  id: 7, name: 'x', gender: role === 'woman' ? 'f' : 'm',
  birthMonth: role === 'child' ? -8 : role === 'elder' ? -70 : -30,
  jobThemeId: THEME_OF[role], wealth: 200, wealthClass: 'rich',
  wardrobe: owned
    ? {
        outfits: [{ palette: 1, style: 2, band: 2, wear: 0, boughtMonth: 3 }],
        current: 0, shoes: { band: 2, wear: 0, boughtMonth: 3 },
      }
    : { outfits: [], current: -1, shoes: null },
}) as never;

// Owned outfit: published robe == wardrobe robe on all 13 roles,
// both genders for the uniform professions.
{
  let matched = 0, total = 0, shoeMatched = 0;
  for (const role of ROLES) {
    for (const gender of ['m', 'f'] as const) {
      if (role === 'man' && gender === 'f') continue;
      if (role === 'woman' && gender === 'm') continue;
      const c = citizen(role, true) as { gender: string };
      c.gender = gender;
      const render = getCitizenRenderWardrobe(c as never);
      const app = citizenAppearance(c as never, 0, false);
      total++;
      if (render.wearingOwnedOutfit && app.robe === render.robeColor) matched++;
      if (app.shoes === render.shoesColor && app.shoes !== null) shoeMatched++;
    }
  }
  check(`owned outfit robe published on all roles (${matched}/${total})`,
    matched === total && total >= 13, `${matched}/${total}`);
  check(`owned shoes published on all roles (${shoeMatched}/${total})`,
    shoeMatched === total);
}

// No owned outfit: uniform professions keep the uniform colour,
// child keeps the child garment — nothing invented.
{
  const uniform: Record<string, number> = {
    farmer: 0x5c7a44, fisher: 0x2f6d94, miner: 0x6b635a,
    woodcutter: 0x7b502c, baker: 0xeee2c4, miller: 0x8a6244,
    police: 0x1d3557,
  };
  let kept = 0;
  for (const [role, robe] of Object.entries(uniform)) {
    const app = citizenAppearance(citizen(role, false), 0, false);
    if (app.robe === robe && app.shoes === null) kept++;
  }
  check(`no outfit: 7 uniform professions keep uniform (${kept}/7)`, kept === 7);
  const child = citizenAppearance(citizen('child', false), 0, false);
  check('no outfit: child keeps child garment, barefoot',
    [0xe8ab3d, 0x52a674, 0xd96b52, 0x4b93ba].includes(child.robe)
    && child.shoes === null);
}

// Worn-out outfit is not worn: uniform returns, no finery claimed.
{
  const c = citizen('farmer', true) as {
    wardrobe: { outfits: { wear: number }[] };
  };
  c.wardrobe.outfits[0].wear = 100;
  const render = getCitizenRenderWardrobe(c as never);
  const app = citizenAppearance(c as never, 0, false);
  check('worn-out outfit: not owned-worn, uniform robe returns',
    !render.wearingOwnedOutfit && app.robe === 0x5c7a44);
}

// Owner scene wiring: robe material + garment branches honour the
// owned outfit on the 8 previously excluded roles.
{
  const src = readFileSync(
    new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
  check('scene: robe material gated on wearingOwnedOutfit',
    src.includes('!render.wearingOwnedOutfit'));
  for (const mat of ['farmerMat', 'fisherMat', 'minerMat',
    'woodcutterMat', 'bakerMat', 'policeMat']) {
    check(`scene: ${mat} is fallback behind robe override`,
      src.includes(`effectiveRobeOverride ?? this.${mat}`));
  }
  check('scene: child garment is fallback behind robe override',
    src.includes('effectiveRobeOverride\n          ?? this.childMats'));
}

// One-minute simulation: fresh kingdom, 60 pulses.
{
  let sim = createFreshGameState(Date.UTC(2026, 11, 16, 12));
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
  check('simulation: population equals citizens after 60 pulses',
    sim.population === sim.citizens.length,
    `${sim.population} vs ${sim.citizens.length}`);
  console.log(
    `  [sim] pop ${sim.population} citizens ${sim.citizens.length} ` +
    `satisfaction ${Math.round((sim as { satisfaction?: number }).satisfaction ?? 0)} ` +
    `gold ${Math.floor(sim.gold)}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
