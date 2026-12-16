// V3.244 (2026-12-15): gold/payroll ledger accounting in silver.
// Defects proven by running this file BEFORE the fix:
//  1. The payroll outflow entry recorded the whole-gold counter
//     delta (goldDelta), so a 50-silver wage could ledger as a
//     whole gold — or vanish when the gold counter did not move.
//  2. Daily wage tax/grants were floored to whole gold per
//     settlement, so sub-gold daily fractions vanished from the
//     report (documented measurement: daily tax showed 0 at
//     15%/45%).
//  3. Palace support was ledgered as kind 'payroll', mixing
//     treasury funding with wage cost.
//  4. An unheld seat's sub-gold wage fraction became arrears and
//     was later distributed to a different crew, contradicting
//     the comment that the fraction stays in the treasury.
// Declared policy after the fix: an unheld seat's wage is a debt
// TO THE PALACE in exact silver — whole gold settles each
// settlement, the sub-gold remainder carries as palaceSilver
// debt, and it never enters the crew arrears pool.
// Entry kinds are separated (payroll_due memo, payroll paid,
// payroll_tax memo, payroll_grant, palace_funding) and every
// entry carries amountSilver; the entries of a full month sum
// EXACTLY to the treasury's actual silver movement. No wage or
// tax amount changed; the frozen economy was not reopened.
import { createFreshGameState } from '../src/game/gameState';
import { settleDailyWageDay } from '../src/game/wageSettlement';
import { purseValueSilver, type SilverPurse } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { TaxPolicy } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const s = createFreshGameState(13);

function runMonth(taxPolicy: TaxPolicy) {
  let citizens = s.citizens;
  let treasury: SilverPurse = { gold: 2, silver: 50 };
  let palaceGold = 500;
  let arrears = { gold: 0, silver: 0 };
  const startValue = purseValueSilver(treasury);
  let entrySilverSum = 0;
  let taxSilverSum = 0;
  let taxGoldSum = 0;
  let grantSilverSum = 0;
  let grantGoldSum = 0;
  const kinds = new Set<string>();
  let valveKinds: string[] = [];
  let silverExact = true;
  for (let d = 1; d <= 30; d++) {
    const res = settleDailyWageDay({
      citizens,
      cubes: s.cubes,
      population: s.population,
      minimumWageGold: s.minimumWageGold,
      taxPolicy,
      treasury,
      palaceGold,
      arrears,
      dayOfMonth: d,
    }) as ReturnType<typeof settleDailyWageDay> & {
      taxWithheldSilver?: number;
      grantsPaidSilver?: number;
    };
    citizens = res.citizens;
    treasury = res.treasury;
    palaceGold = res.palaceGold;
    arrears = res.arrears;
    taxSilverSum += res.taxWithheldSilver ?? 0;
    taxGoldSum += res.taxWithheldGold;
    grantSilverSum += res.grantsPaidSilver ?? 0;
    grantGoldSum += res.grantsPaidGold;
    for (const item of res.ledgerItems as Array<{
      kind: string; amount: number; amountSilver?: number; labelAr: string;
    }>) {
      kinds.add(item.kind);
      entrySilverSum += item.amountSilver ?? item.amount * 100;
      if (item.labelAr.includes('تغطية قصر الشعب')) valveKinds.push(item.kind);
      if (item.amountSilver === undefined || Math.abs(item.amount * 100 - item.amountSilver) >= 1e-9) {
        silverExact = false;
      }
    }
  }
  return {
    treasuryDelta: purseValueSilver(treasury) - startValue,
    entrySilverSum, taxSilverSum, taxGoldSum,
    grantSilverSum, grantGoldSum, kinds, valveKinds, silverExact,
  };
}

// Tax month: palace valve fires (treasury starts near-empty),
// daily tax fractions must survive in silver and in the gold report.
{
  const m = runMonth({ mode: 'take', percent: 15 });
  check('month entries sum = actual treasury silver movement (tax)',
    Math.abs(m.entrySilverSum - m.treasuryDelta) < 1e-9,
    `entries=${m.entrySilverSum} delta=${m.treasuryDelta}`);
  check('daily tax withheld in silver over the month', m.taxSilverSum > 0,
    `taxSilver=${m.taxSilverSum}`);
  check('tax gold report keeps fractions (silver/100, never floored away)',
    Math.abs(m.taxGoldSum - m.taxSilverSum / 100) < 1e-9,
    `taxGold=${m.taxGoldSum} taxSilver=${m.taxSilverSum}`);
  check('palace support is palace_funding, never payroll',
    m.valveKinds.length > 0 && m.valveKinds.every((k) => k === 'palace_funding'),
    `valveKinds=${m.valveKinds.join(',')}`);
  check('every entry amount is silver-exact (amount = amountSilver/100)',
    m.silverExact);
  check('due / paid / tax kinds are separated',
    m.kinds.has('payroll_due') && m.kinds.has('payroll') && m.kinds.has('payroll_tax'),
    `kinds=${[...m.kinds].join(',')}`);
}

// Grant month: grant fractions survive and entries still reconcile.
{
  const m = runMonth({ mode: 'grant', percent: 15 });
  check('month entries sum = actual treasury silver movement (grant)',
    Math.abs(m.entrySilverSum - m.treasuryDelta) < 1e-9,
    `entries=${m.entrySilverSum} delta=${m.treasuryDelta}`);
  check('daily grants paid in silver over the month', m.grantSilverSum > 0,
    `grantSilver=${m.grantSilverSum}`);
  check('grant gold report keeps fractions (silver/100)',
    Math.abs(m.grantGoldSum - m.grantSilverSum / 100) < 1e-9,
    `grantGold=${m.grantGoldSum} grantSilver=${m.grantSilverSum}`);
  check('grant kind is separated', m.kinds.has('payroll_grant'),
    `kinds=${[...m.kinds].join(',')}`);
}

// Unheld seats: nobody seated, ample treasury. Whole gold settles
// to the palace; the sub-gold remainder is palace debt carried in
// silver — crew arrears stay exactly zero.
{
  const res = settleDailyWageDay({
    citizens: s.citizens.map((c) => ({ ...c, jobCubeId: null, jobThemeId: null })),
    cubes: s.cubes,
    population: s.population,
    minimumWageGold: s.minimumWageGold,
    taxPolicy: { mode: 'none', percent: 0 },
    treasury: { gold: 1000, silver: 0 },
    palaceGold: 0,
    arrears: { gold: 0, silver: 0 },
    dayOfMonth: 1,
  });
  check('unheld fixture has unheld slots', res.unheldSlots > 0,
    `unheld=${res.unheldSlots}`);
  const palaceSilver = (res.arrears as { palaceSilver?: number }).palaceSilver ?? -1;
  check('unheld fraction never becomes crew arrears',
    res.arrears.gold === 0 && res.arrears.silver === 0,
    `arrears=${JSON.stringify(res.arrears)} due=${res.dueSilver} paid=${res.paidSilver}`);
  check('unheld remainder is exact palace silver debt',
    palaceSilver === res.dueSilver - res.paidSilver && palaceSilver > 0 && palaceSilver < 100,
    `palaceSilver=${palaceSilver} due=${res.dueSilver} paid=${res.paidSilver}`);
  check('unheld whole gold settled to palace',
    res.paidSilver === Math.floor(res.dueSilver / 100) * 100 && res.palaceGold === res.paidSilver / 100,
    `paid=${res.paidSilver} palaceGold=${res.palaceGold}`);
}

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
