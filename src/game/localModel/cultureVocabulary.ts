/**
 * cultureVocabulary — his 13 culture dimensions as
 * DESCRIPTIVE vocabulary in our culture ledger (NoorBrain
 * link study S12, 2026-12-05).
 *
 * Source: NoorBrain Culture.ts DIMS (dev repo main, read
 * 2026-12-05) — the thirteen names, copied as vocabulary:
 * powerDistance, tightness, collectivism, generalizedTrust,
 * hospitality, uncertaintyAvoidance, riskTolerance,
 * workEthic, reciprocity, thrift, indulgence, forgiveness,
 * homeAttachment.
 *
 * THE LAW (§3.3, unchanged): culture is descriptive-only,
 * ALWAYS. His CultureState is a decision input in his model
 * (his decide() reads a culture view); ours never is. Where
 * his code would read a dimension inside a decision, the
 * study's substitution applies (declared neutral, recorded)
 * — this module exists so the LEDGER can speak his
 * vocabulary, not so any decision can read it.
 *
 * RECORDING — from real movement events only (the E22 law):
 * of the thirteen, exactly TWO have a direct real event at
 * the E22 site today, and they are wired there:
 *   arrival    -> hospitality +1     (a stranger was received)
 *   emigration -> homeAttachment -1 (an attachment failed)
 * The other eleven are vocabulary only: no recording site
 * exists for them yet, and none is invented — a dimension
 * with no real event source stays empty rather than being
 * fed synthetic evidence. (E22's own two currents, renewal
 * and attraction, predate this vocabulary and keep their
 * names.)
 *
 * His seed values for named real cultures are AUTHORED, not
 * measured (his own docs say so): they are NOT copied here
 * and must never be shown to a player as text about a real
 * culture (the study's content warning).
 */
export const CULTURE_DIMS_13 = [
  'powerDistance',
  'tightness',
  'collectivism',
  'generalizedTrust',
  'hospitality',
  'uncertaintyAvoidance',
  'riskTolerance',
  'workEthic',
  'reciprocity',
  'thrift',
  'indulgence',
  'forgiveness',
  'homeAttachment',
] as const;

export type CultureDim13 = (typeof CULTURE_DIMS_13)[number];

/** The movement-event -> dimension mapping wired at the E22
 *  site (monthlyProcessor). One evidence unit per real
 *  event, exactly as E22 records its own currents. */
export const MOVEMENT_EVENT_DIMS: readonly {
  event: 'arrivals' | 'emigrated';
  dim: CultureDim13;
  delta: 1 | -1;
}[] = [
  { event: 'arrivals', dim: 'hospitality', delta: 1 },
  { event: 'emigrated', dim: 'homeAttachment', delta: -1 },
];
