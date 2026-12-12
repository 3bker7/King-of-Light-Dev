// V3.67 — real capital in the class score (measured V3.62: rich
// 2.3% — an owner whose wealth is tied up in a real project read as
// middle because every business counted a flat 60 regardless of the
// land and building he actually owns). Law: score capital = the real
// land-equivalent price of his project plot(s) + the real build cost
// of his business building(s), read from live state — a bakery on
// dear land counts more than a wheat farm on cheap land, and two
// businesses count more than one. No flat invented bonus.
// Run: bun tests/v367-real-capital-score-test.ts
import { buildClassContext, classInputsFor } from '../src/game/classes';
import { createFreshGameState } from '../src/game/gameState';
import { THEMES } from '../src/game/constants';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

function ownerWith(theme: string, wealth = 100) {
  const s: any = createFreshGameState(1000000);
  const empty = s.cubes.filter((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  const cube = empty[0];
  cube.themeId = theme; cube.privateOwnerId = s.citizens[0].id;
  const citizen = { ...s.citizens[0], wealth };
  const citizens = [citizen, ...s.citizens.slice(1)];
  const ctx = buildClassContext(citizens, s.cubes);
  return { s, cube, inputs: classInputsFor(citizen, ctx) };
}

{
  const farm = ownerWith('wheat_farm');
  const bakery = ownerWith('bakery');
  check('capital is real: bakery capital > wheat farm capital (build 70 vs 30)',
    bakery.inputs.capitalGold > farm.inputs.capitalGold,
    `bakery=${bakery.inputs.capitalGold} farm=${farm.inputs.capitalGold}`);
  check('capital includes land + build, above the old flat 60',
    farm.inputs.capitalGold >= 30 + (THEMES.wheat_farm.cost ?? 0),
    `farm=${farm.inputs.capitalGold}`);
  check('score = wealth + 3mo income + real capital + outfit',
    bakery.inputs.score === bakery.inputs.wealth +
      bakery.inputs.monthlyIncome * 3 + bakery.inputs.capitalGold +
      (bakery.inputs.outfitBand === 2 ? 25 : bakery.inputs.outfitBand === 1 ? 10 : 0),
    JSON.stringify(bakery.inputs));
}
{
  // No business -> no capital, however wealthy.
  const s: any = createFreshGameState(1000000);
  const citizen = { ...s.citizens[0], wealth: 900 };
  const ctx = buildClassContext([citizen, ...s.citizens.slice(1)], s.cubes);
  const inputs = classInputsFor(citizen, ctx);
  check('non-owner capital = 0', inputs.capitalGold === 0, String(inputs.capitalGold));
}
{
  // Two businesses on two plots count both capitals.
  const s: any = createFreshGameState(1000000);
  const empty = s.cubes.filter((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  empty[0].themeId = 'mill'; empty[0].privateOwnerId = s.citizens[0].id;
  empty[1].themeId = 'bakery'; empty[1].privateOwnerId = s.citizens[0].id;
  const citizen = { ...s.citizens[0], wealth: 100 };
  const ctx = buildClassContext([citizen, ...s.citizens.slice(1)], s.cubes);
  const inputs = classInputsFor(citizen, ctx);
  const one = ownerWith('mill').inputs.capitalGold;
  check('two businesses count more capital than one',
    inputs.capitalGold > one && inputs.ownedBusinesses === 2,
    `two=${inputs.capitalGold} one=${one}`);
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
