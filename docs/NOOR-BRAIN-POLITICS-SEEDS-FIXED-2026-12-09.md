# The seven-seed political read, re-run with the living-only age count

Same definitions as `docs/NOOR-BRAIN-POLITICS-SEEDS-BY-SEED-2026-12-08.md` (standing at year 1000, years with standing below 0.45, riot years, flight years, voice years; concession side minus old side). Check: reading the Dec 7 sweep logs with this script gives that doc's table exactly. Then the same read on the seven fixed runs (the fix in `patches/age-living-only/`, run in my own runner copies). Sweep-runner arms.

| seed | standing old to concession | years below 0.45 | riot years | flight years | voice years |
| --- | --- | --- | --- | --- | --- |
| 7 | 0.601 to 0.685 | 136 to 179 | 545 to 547 | 312 to 299 | 120 to 131 |
| 13 | 0.553 to 0.597 | 165 to 125 | 425 to 378 | 341 to 258 | 203 to 324 |
| 17 | 0.707 to 0.706 | 147 to 138 | 383 to 416 | 262 to 215 | 336 to 347 |
| 5 | 0.663 to 0.697 | 191 to 218 | 230 to 291 | 200 to 191 | 553 to 504 |
| 777 | 0.537 to 0.569 | 133 to 57 | 224 to 242 | 280 to 231 | 485 to 512 |
| 4242 | 0.583 to 0.570 | 317 to 232 | 570 to 538 | 343 to 296 | 82 to 160 |
| 20261205 | 0.441 to 0.495 | 134 to 174 | 480 to 492 | 306 to 340 | 173 to 127 |

Paired differences, fixed (before in brackets):
| measure | mean | median | min | max | seeds where it rose |
| --- | --- | --- | --- | --- | --- |
| final standing | +0.033 (+0.019) | +0.034 (+0.023) | -0.013 (-0.047) | +0.084 (+0.097) | 5 of 7 (4) |
| years below 0.45 | -14.3 (-17.1) | -9 (-9) | -85 (-82) | +43 (+36) | 3 of 7 (3) |
| riot years | +6.7 (+5.7) | +12 (+6) | -47 (-47) | +61 (+65) | 5 of 7 (4) |
| flight years | -30.6 (-29.3) | -47 (-44) | -83 (-84) | +34 (+29) | 1 of 7 (1) |
| voice years | +21.9 (+21.6) | +11 (+11) | -49 (-57) | +121 (+122) | 5 of 7 (5) |

## What holds and what moves
- Holds: flight falls on six of seven seeds (median 47 fewer years, was 44). Voice rises on five of seven (median +11, same).
- Moves: standing at year 1000 now rises on five of seven (was four). Seed 4242 goes from -0.047 to -0.013 and seed 20261205 from -0.015 to +0.054. Standing at one year is noisy (about 0.05 in a seed), so this is a movement in a noisy figure, not a new effect. Riot years now rise on five of seven (was four), with a median of +12; range -47 to +61, so the sign is still not settled and "riot flat" stays unsupported.
- Seeds 5 and 13 (the ones flagged for reload drift): seed 13 flight 341 to 258 (was 257); seed 5 flight 200 to 191 (was 196 to 191) and voice 553 to 504 (was 561 to 504). Small changes.
- Reading limit: seven seeds, one run each, single-year standing. The fix changes the figures by little here; its main value is that runs are now exact across a reload.

## Superseded
The 2026-12-08 political table is replaced by this one for quoting. Its method and the 6-of-7 flight and 5-of-7 voice counts are unchanged.
