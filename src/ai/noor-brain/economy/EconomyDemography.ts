/**
 * THE DEMOGRAPHIC SETTING OF THE WORLD: what people are born and what they die of.
 *
 * Every other number in the model rests on this one. A kingdom that runs thirteen births and seventeen deaths per thousand
 * is not a pre-industrial society and cannot grow at any size; the measurements of poverty, relief, politics and growth
 * taken before this setting was corrected were taken in a world that was quietly dying, and they have to be read again.
 *
 * THE WORLD THIS SETS. A pre-industrial society: thirty-five to forty births and thirty to thirty-five deaths per thousand
 * people a year, which is roughly a half of one per cent of growth a year at its best. Not a modern society with modern
 * survival, and not a dying one.
 *
 * THE TWO NUMBERS THAT PRODUCE IT, measured on the model's own town:
 *
 *   fertilityBaseline 3.0   the annual rate per eligible person before the household's own multipliers, which bring it down
 *                           to what a household can actually carry
 *   mortalityScale    3.5   a multiplier on every death probability the town already had
 *
 * Measured with those two at two hundred and five hundred people, over three seeds and a hundred years: births 31.7 to
 * 36.9 per thousand, deaths 31.7 to 33.6, and the town roughly stable or growing slowly. At forty people the same setting
 * is violent - one seed ran 23.8 births against 39.7 deaths - because a village of forty is not a society and its rates
 * are not a rate.
 *
 * WHAT THIS IS NOT. It is not a measurement of any real country; it is the band a pre-industrial society sits in, and the
 * two numbers are authored to land inside it on this model. They are declared here, once, so that a later run can be
 * checked against them rather than argued about.
 */

export interface DemographicSetting {
  /** The band the world is meant to sit in, per thousand people a year. */
  birthsFrom: number;
  birthsTo: number;
  deathsFrom: number;
  deathsTo: number;
  /** The two numbers the model is run with to sit in it. */
  fertilityBaseline: number;
  mortalityScale: number;
}

export const PRE_INDUSTRIAL: DemographicSetting = {
  birthsFrom: 35,
  birthsTo: 40,
  deathsFrom: 30,
  deathsTo: 35,
  fertilityBaseline: 3,
  mortalityScale: 3.5,
};

export interface CrudeRates {
  birthsPerThousand: number;
  deathsPerThousand: number;
  growthPerYear: number;
}

/** Crude rates from a run: births, deaths and the people-years they happened over. */
export function crudeRates(births: number, deaths: number, personYears: number): CrudeRates {
  if (personYears <= 0) return { birthsPerThousand: 0, deathsPerThousand: 0, growthPerYear: 0 };
  const b = (births / personYears) * 1000;
  const d = (deaths / personYears) * 1000;
  return { birthsPerThousand: b, deathsPerThousand: d, growthPerYear: (b - d) / 1000 };
}

export interface BandCheck {
  inBand: boolean;
  birthsInBand: boolean;
  deathsInBand: boolean;
  because: string;
}

export function checkBand(r: CrudeRates, s: DemographicSetting = PRE_INDUSTRIAL): BandCheck {
  const birthsInBand = r.birthsPerThousand >= s.birthsFrom && r.birthsPerThousand <= s.birthsTo;
  const deathsInBand = r.deathsPerThousand >= s.deathsFrom && r.deathsPerThousand <= s.deathsTo;
  return {
    inBand: birthsInBand && deathsInBand,
    birthsInBand,
    deathsInBand,
    because:
      `births ${r.birthsPerThousand.toFixed(1)} per thousand (band ${s.birthsFrom}-${s.birthsTo}) and deaths ` +
      `${r.deathsPerThousand.toFixed(1)} (band ${s.deathsFrom}-${s.deathsTo}): ` +
      (birthsInBand && deathsInBand ? 'in band' : `${birthsInBand ? '' : 'births out of band '}${deathsInBand ? '' : 'deaths out of band'}`.trim()),
  };
}

/** The doubling or halving time a growth rate implies, in years; a negative rate halves. */
export function yearsToDouble(growthPerYear: number): number | null {
  if (!Number.isFinite(growthPerYear) || growthPerYear === 0) return null;
  return Math.log(2) / Math.log(1 + growthPerYear);
}

/**
 * THE SAME WORLD, IN THE ECONOMY LAYER'S OWN KNOBS.
 *
 * The town model takes the band as `fertilityBaseline 3` and `mortalityScale 3.5`. The economy layer has its own three
 * numbers for the same two facts - `base_mortality`, `infant_mortality`, `fertility_base` - and it ships with none of them
 * in the band: measured on twelve seeds over sixty years it runs 45.6 births and 20.7 deaths per thousand, a world growing
 * at two and a half per cent a year. That is not the dying world the town model was in; it is the opposite fault.
 *
 * These are the three numbers that put it in the band, and they were measured, not chosen: with them the same twelve seeds
 * run 38.6 births and 32.3 deaths per thousand over sixty years, both inside the band, and the kingdom holds ninety-one
 * people at the end of sixty years where it holds two hundred and thirty-one as it ships. Pre-industrial death rates cut
 * the size this economy carries by more than half.
 *
 * It is an override, never the default. The layer is a parity port of the Python reference and its numbers are the
 * reference's; a measurement taken in the band says so by passing these, and the parity fixtures are untouched.
 */
export const PRE_INDUSTRIAL_ECONOMY = {
  base_mortality: 0.0215,
  infant_mortality: 0.23,
  fertility_base: 0.38,
} as const;

/** Apply the band to an economy config, leaving every other field as it was. */
export function inPreIndustrialBand<T extends Record<string, unknown>>(cfg: T): T {
  return { ...cfg, ...PRE_INDUSTRIAL_ECONOMY };
}
