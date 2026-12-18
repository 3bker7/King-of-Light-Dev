#!/usr/bin/env node
/**
 * Test runner (AUD-05, 2026-12-14 audit).
 *
 * Before this, there was no `npm test` and no CI: 400+ test files
 * existed but nothing proved the project from a clean checkout, and
 * ~92 of them imported through a non-existent `repo/` path.
 *
 * Modes:
 *   node scripts/run-tests.mjs              curated reliable suite (default, `npm test`)
 *   node scripts/run-tests.mjs --all        every tests/*-test.ts (`npm run test:legacy`)
 *   node scripts/run-tests.mjs <substr>...  only files whose path contains a substring
 *   node scripts/run-tests.mjs --list       print the selected files, run nothing
 *   node scripts/run-tests.mjs --report=path.json   also write a JSON summary
 *
 * Per-file timeout: TEST_TIMEOUT_MS (default 180000). A file passes
 * only on exit code 0 — note some legacy files print internal
 * failures yet exit 0; they are deliberately NOT in the curated set.
 *
 * Curated = verified exit-code-honest and green on 2026-12-14.
 * Add a file here only after running it green; never add a file
 * whose assertions contradict current game law (e.g. the legacy
 * fresh-satisfaction-85 anchor — see tests/aud06-fresh-kingdom-anchor-test.ts).
 * Legacy failures are reported, not hidden: `--all` exits 1 and
 * lists every failing file.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

export const CURATED = [
  'tests/aud06-fresh-kingdom-anchor-test.ts',
  'tests/level1-food-or-test.ts',
  'tests/cloudflare-build-closure-test.ts',
  'tests/live-bundle-gate-test.ts',
  'tests/honest-text-test.ts',
  'tests/foundations-test.ts',
  'tests/gold-test.ts',
  'tests/update-guard-test.ts',
  'tests/path-memory-test.ts',
  'tests/v386-bridge-journey-simulation-test.ts',
  'tests/v389-gradual-defection-test.ts',
  'tests/v3898-absence-shield-monthly-count-test.ts',
  'tests/v3899-istisna-collateral-sale-retry-test.ts',
  'tests/v3900-royal-wage-grant-taper-test.ts',
  'tests/v3901-well-no-crew-water-source-pin-test.ts',
  'tests/v3902-satisfaction-collapse-floor-pin-test.ts',
  'tests/v3885-lore-unified-level-test.ts',
  'tests/v3212-lore-entry-sequence-test.ts',
  'tests/v3904-build-category-search-literal-test.ts',
  'tests/v3906-kings-coin-grant-wording-pin-test.ts',
  'tests/v3907-play-hour-ready-same-tick-test.ts',
  'tests/v3908-card-spendable-wage-reserve-test.ts',
  'tests/v3909-percent-spacing-test.ts',
  'tests/v3912-food-need-flat-draw-stars-counter-pin-test.ts',
  'tests/v3913-build-category-names-material-routes-pin-test.ts',
  'tests/v3914-work-age-noorbrain-trust-pin-test.ts',
  'tests/v3915-visit-cap-level-unlock-pin-test.ts',
  'tests/v3916-lore-photos-replay-declared-test.ts',
  'tests/v3917-settings-absence-limits-declared-test.ts',
  'tests/v3918-gold-ledger-scope-pin-test.ts',
  'tests/v3919-advisor-derived-marriage-limits-test.ts',
  'tests/v3920-bank-source-istisna-terms-pin-test.ts',
  'tests/v3921-world-bourse-closed-declared-test.ts',
  'tests/v3922-clinic-shop-limits-declared-test.ts',
  'tests/v3923-prayer-times-approx-declared-test.ts',
  'tests/v3924-land-transport-limits-declared-test.ts',
  'tests/v3925-investment-working-capital-declared-test.ts',
  'tests/v3926-embassy-plot-gate-comment-face-test.ts',
  'tests/v3927-clothing-monthly-food-household-declared-test.ts',
  'tests/v3928-wages-saving-tax-evasion-declared-test.ts',
  'tests/v3929-minister-weather-pack-declared-test.ts',
  'tests/v3930-kingscoin-diamond-limits-declared-test.ts',
  'tests/v3931-trade-receipt-login-limits-declared-test.ts',
  'tests/v3932-camp-applicant-count-monthsworked-declared-test.ts',
  'tests/v3933-jobs-skill-thirst-declared-test.ts',
  'tests/v3934-absence-shield-distinct-count-stars-pin-test.ts',
  'tests/v3935-xp-one-level-claim-local-declared-test.ts',
  'tests/v3936-build-cost-material-refusal-storage-cap-test.ts',
  'tests/v3937-alert-advisor-visit-limits-declared-test.ts',
  'tests/v3938-entry-settings-limits-declared-test.ts',
  'tests/v3939-absence-ledger-limits-declared-test.ts',
  'tests/v3940-population-advisor-limits-declared-test.ts',
  'tests/v3941-bank-bourse-source-closed-declared-test.ts',
  'tests/v3942-clinic-shop-mosque-palace-prayer-declared-test.ts',
  'tests/v3943-land-warehouse-settlement-shipping-declared-test.ts',
  'tests/v3944-investment-referral-closed-declared-test.ts',
  'tests/v3945-embassy-clothing-limits-declared-test.ts',
  'tests/v3946-food-wage-saving-limits-declared-test.ts',
  'tests/v3947-tax-minister-limits-declared-test.ts',
  'tests/v3948-weather-pack-diamond-coin-limits-test.ts',
  'tests/v3949-monthly-login-registry-limits-test.ts',
  'tests/v3950-housing-jobs-limits-declared-test.ts',
  'tests/v3951-thirst-shield-limits-declared-test.ts',
  'tests/v3952-stars-level-limits-declared-test.ts',
  'tests/v3953-claim-local-storage-cap-declared-test.ts',
  'tests/v3954-alerts-visit-entry-settings-limits-test.ts',
  'tests/v3955-absence-ledger-population-advisor-limits-test.ts',
  'tests/v3956-bank-bourse-clinic-mosque-limits-test.ts',
  'tests/v3957-land-warehouse-investment-referral-limits-test.ts',
  'tests/v3958-embassy-clothing-food-wage-limits-test.ts',
  'tests/v3959-tax-preview-minister-title-limits-test.ts',
  'tests/v3960-weather-pack-diamond-coin-face-test.ts',
  'tests/v3961-goal-claim-registry-limits-test.ts',
  'tests/v3962-housing-jobs-thirst-shield-face-test.ts',
  'tests/v3963-stars-level-face-limits-test.ts',
  'tests/v3964-claim-local-warehouse-cap-face-test.ts',
  'tests/v3965-advisor-alert-visit-face-test.ts',
  'tests/v3966-entry-absence-face-limits-test.ts',
  'tests/v3967-ledger-population-satisfaction-face-test.ts',
  'tests/v3968-bank-loan-world-bourse-face-test.ts',
  'tests/v3969-clinic-shop-mosque-face-test.ts',
  'tests/v3970-land-shipment-face-limits-test.ts',
  'tests/v3971-investment-referral-face-promise-test.ts',
  'tests/v3972-embassy-clothing-face-promise-test.ts',
  'tests/v3973-food-saving-arrears-face-promise-test.ts',
  'tests/v3974-entry-loading-92-stall-test.ts',
  'tests/v3975-tax-decree-minister-face-promise-test.ts',
  'tests/v3976-weather-pack-diamond-coin-face-promise-test.ts',
  'tests/v3977-monthly-login-face-promise-test.ts',
  'tests/v3978-registry-housing-skill-face-promise-test.ts',
  'tests/v3979-thirst-shield-stars-level-face-promise-test.ts',
  'tests/v3980-claim-toast-warehouse-cap-face-promise-test.ts',
  'tests/v3981-advisor-arm-visit-face-promise-test.ts',
  'tests/v3982-entry-absence-face-promise-test.ts',
  'tests/v3983-ledger-population-satisfaction-face-promise-test.ts',
  'tests/construction-test.ts',
  'tests/v348-visit-real-people-clothes-test.ts',
  'tests/v350-visit-counter-speed-test.ts',
  'tests/v351-visit-real-body-test.ts',
  'tests/v386-visit-truth-test.ts',
  'tests/v3557-degraded-hotel-lodging-test.ts',
  'tests/v3721-arrival-camp-standing-shelter-test.ts',
  'tests/v3731-housing-capacity-standing-shelter-test.ts',
  'tests/v3742-housing-queue-chip-standing-shelter-test.ts',
  'tests/v392-material-chains-test.ts',
  'tests/v3226-audit-security-test.ts',
  'tests/v3226-audit-player-test.ts',
  'tests/v3227-plain-menus-runner-test.ts',
  'tests/v3230-plain-advisor-food-causes-test.ts',
  'tests/v3231-plain-bank-test.ts',
  'tests/v3232-plain-bourse-test.ts',
  'tests/v3233-plain-clinic-shop-test.ts',
  'tests/v3234-rules-owner-reads-test.ts',
  'tests/v3235-plain-population-registry-test.ts',
  'tests/v3236-plain-goals-test.ts',
  'tests/v3237-plain-satisfaction-test.ts',
  'tests/v3238-claim-button-test.ts',
  'tests/v3239-readme-ci-honesty-test.ts',
  'tests/v3240-aud21-founding-viability-test.ts',
  'tests/v3241-objective-claim-persist-exact-test.ts',
  'tests/v3243-population-invariant-test.ts',
  'tests/v3244-gold-payroll-ledger-silver-test.ts',
  'tests/v3245-save-before-reload-test.ts',
  'tests/v3246-advisor-locked-building-test.ts',
  'tests/v3247-honest-player-text-test.ts',
  'tests/v3248-cloud-save-status-honesty-test.ts',
  'tests/v3249-market-cursor-pagination-test.ts',
  'tests/v3250-daily-advisor-locked-building-test.ts',
  'tests/v3251-goldflat-reward-funding-test.ts',
  'tests/v3252-build-menu-no-confusion-test.ts',
  'tests/v3253-stars-no-inflation-test.ts',
  'tests/v3254-entry-cloud-gate-test.ts',
  'tests/v3255-invite-code-works-test.ts',
  'tests/v3256-ledger-silver-month-totals-test.ts',
  'tests/v3257-advisor-bourse-treasury-material-test.ts',
  'tests/v3258-worker-count-one-source-test.ts',
  'tests/v3259-low-graphics-real-test.ts',
  'tests/v3260-embassy-rules-transitions-test.ts',
  'tests/v3261-food-purchase-eating-one-stock-test.ts',
  'tests/v3262-investor-self-share-actual-test.ts',
  'tests/v3263-kings-coin-surplus-conservation-test.ts',
  'tests/v3264-invite-diamond-honesty-test.ts',
  'tests/v3265-wage-shortfall-reason-test.ts',
  'tests/v3266-business-tax-statement-test.ts',
  'tests/v3267-marriage-housing-capacity-test.ts',
  'tests/v3268-material-request-rematch-honesty-test.ts',
  'tests/v3269-settings-save-honesty-test.ts',
  'tests/v3270-water-hunger-reason-test.ts',
  'tests/v3271-shared-bourse-lock-honesty-test.ts',
  'tests/v3272-mosque-satisfaction-honesty-test.ts',
  'tests/v3273-embassy-plot-allocation-test.ts',
  'tests/v3274-household-pantry-own-family-test.ts',
  'tests/v3275-scenario-missions-activation-test.ts',
  'tests/v3276-citizen-reward-silver-save-test.ts',
  'tests/v3277-arrears-reason-fix-route-test.ts',
  'tests/v3278-main-objectives-effective-level-test.ts',
  'tests/v3279-absence-forfeit-anchor-test.ts',
  'tests/v3280-palace-funding-treasury-ledger-test.ts',
  'tests/v3281-diamond-credit-save-test.ts',
  'tests/v3282-degraded-well-water-estimate-test.ts',
  'tests/v3283-new-hire-skill-timing-test.ts',
  'tests/v3284-market-deposit-cap-test.ts',
  'tests/v3285-market-client-deposit-wiring-test.ts',
  'tests/v3286-claim-cost-ledger-test.ts',
  'tests/v3287-build-effective-level-test.ts',
  'tests/v3288-first-minute-guidance-test.ts',
  'tests/v3289-topbar-names-ticker-test.ts',
  'tests/v3290-market-open-test.ts',
  'tests/v3291-build-click-reserve-rule-test.ts',
  'tests/v3292-alert-multiplicity-test.ts',
  'tests/v3293-material-card-level1-test.ts',
  'tests/v3294-no-cube-word-player-text-test.ts',
  'tests/v3295-tax-gold-silver-display-test.ts',
  'tests/v3296-advisor-stale-satisfaction-cause-test.ts',
  'tests/v3297-bank-rejection-source-test.ts',
  'tests/v3298-clinic-restock-shortfall-tools-test.ts',
  'tests/v3299-warehouse-shipment-cost-cancel-test.ts',
  'tests/v3300-investment-funded-waiting-settlement-test.ts',
  'tests/v3301-invite-recorded-waiting-test.ts',
  'tests/v3302-alliance-embassy-honesty-test.ts',
  'tests/v3303-clothing-buy-wear-honesty-test.ts',
  'tests/v3304-food-effect-honesty-test.ts',
  'tests/v3305-wage-ambition-saving-honesty-test.ts',
  'tests/v3306-tax-collection-honesty-test.ts',
  'tests/v3307-minister-honesty-test.ts',
  'tests/v3308-graphics-quality-honesty-test.ts',
  'tests/v3309-kings-coin-funding-reserve-spend-test.ts',
  'tests/v3310-diamond-balance-reward-spend-test.ts',
  'tests/v3311-monthly-rewards-condition-progress-claim-test.ts',
  'tests/v3312-login-day-hour-claim-test.ts',
  'tests/v3313-civil-registry-citizen-family-work-test.ts',
  'tests/v3314-housing-house-capacity-waiting-test.ts',
  'tests/v3315-jobs-seat-skill-unemployment-test.ts',
  'tests/v3316-food-water-stock-consumption-hunger-test.ts',
  'tests/v3317-claim-retry-after-rejection-test.ts',
  'tests/v3318-satisfaction-migration-reason-fix-test.ts',
  'tests/v3319-stars-trust-influence-test.ts',
  'tests/v3320-level-xp-unlock-honesty-test.ts',
  'tests/v3321-claim-press-funding-spend-test.ts',
  'tests/v3322-build-menu-lock-reason-test.ts',
  'tests/v3323-material-required-missing-route-test.ts',
  'tests/v3324-alert-problem-cause-fix-test.ts',
  'tests/v3325-visit-kingdom-published-simulation-test.ts',
  'tests/v3326-entry-loading-story-start-test.ts',
  'tests/v3327-settings-sound-graphics-save-test.ts',
  'tests/v3328-absence-time-shield-settlement-test.ts',
  'tests/v3329-gold-ledger-movement-balance-reason-test.ts',
  'tests/v3330-population-registered-visible-transition-test.ts',
  'tests/v3331-advisor-diagnosis-route-fix-test.ts',
  'tests/v3332-bank-request-source-repayment-test.ts',
  'tests/v3333-bourse-price-deal-source-test.ts',
  'tests/v3334-clinic-shop-medicine-doctor-shelf-test.ts',
  'tests/v3335-mosque-prayer-satisfaction-existence-test.ts',
  'tests/v3336-land-ownership-price-purchase-test.ts',
  'tests/v3337-warehouse-shop-shipment-capacity-transport-test.ts',
  'tests/v3338-citizen-investment-financing-project-contract-test.ts',
  'tests/v3339-invite-code-verification-reward-test.ts',
  'tests/v3340-embassy-request-fee-privilege-test.ts',
  'tests/v3341-citizen-clothing-purchase-wear-test.ts',
  'tests/v3342-citizen-food-need-variety-effect-test.ts',
  'tests/v3343-material-market-request-storage-cap-test.ts',
  'tests/v3344-level2-grant-xp-transition-test.ts',
  'tests/v3345-shadow-exception-golden-restore-write-test.ts',
  'tests/v3346-partner-liquidity-purse-test.ts',
  'tests/v3347-housing-stale-job-priority-test.ts',
  'tests/v3348-trade-goal-seller-uid-test.ts',
  'tests/v3349-family-formation-partner-view-test.ts',
  'tests/v3350-citizen-origin-nationality-test.ts',
  'tests/v3351-visa-origin-rules-candidate-test.ts',
  'tests/v3352-citizen-clothing-all-roles-test.ts',
  'tests/v3353-wardrobe-rewear-before-buy-test.ts',
  'tests/v3354-housing-head-skip-preserve-turn-test.ts',
  'tests/v3355-invite-code-palace-grant-test.ts',
  'tests/v3356-challenge-goal-nature-test.ts',
  'tests/v3357-bank-collateral-sale-value-test.ts',
  'tests/v3358-absence-wage-reconciliation-test.ts',
  'tests/v3359-alert-bourse-level-lock-test.ts',
  'tests/v3360-embassy-fetch-unknown-marker-test.ts',
  'tests/v3361-embassy-active-arrears-fee-test.ts',
  'tests/v3362-market-qty-cap-mill-refusal-test.ts',
  'tests/v3363-topbar-fold-1280-test.ts',
  'tests/v3364-referral-link-system-test.ts',
  'tests/v3365-market-qty-build-refusal-test.ts',
  'tests/v3366-material-chip-four-routes-test.ts',
  'tests/v3367-remedy-no-arm-escape-test.ts',
  'tests/v3368-placement-never-silent-test.ts',
  'tests/v3369-buy-demolish-never-silent-test.ts',
  'tests/v3370-placement-verdict-persists-test.ts',
  'tests/v3371-first-escape-closes-menu-test.ts',
  'tests/v3372-owned-plot-refusal-answers-test.ts',
  'tests/v3373-founding-toast-no-infinity-test.ts',
  'tests/v3373-alert-badge-tap-test.ts',
  'tests/v3374-tap-target-accuracy-test.ts',
  'tests/v3375-ledger-reconciliation-gap-test.ts',
  'tests/v3376-trade-never-silent-test.ts',
  'tests/v3377-buy-materials-never-silent-test.ts',
  'tests/v3378-clothing-own-shop-gains-test.ts',
  'tests/v3379-decree-never-silent-test.ts',
  'tests/v3380-package-never-silent-test.ts',
  'tests/v3381-personal-goal-never-silent-test.ts',
  'tests/v3382-pasture-project-never-silent-test.ts',
  'tests/v3383-late-cloud-save-deferred-test.ts',
  'tests/v3384-mosque-per-building-capacity-test.ts',
  'tests/v3385-shipment-cancel-permission-test.ts',
  'tests/v3386-birth-house-capacity-test.ts',
  'tests/v3387-bridge-land-border-never-silent-test.ts',
  'tests/v3388-bank-objective-multi-never-silent-test.ts',
  'tests/v3389-contract-material-refusal-never-silent-test.ts',
  'tests/v3390-market-embassy-never-silent-test.ts',
  'tests/v3391-multi-cap-land-block-never-silent-test.ts',
  'tests/v3392-bourse-partial-fill-never-silent-test.ts',
  'tests/v3393-goal-claim-press-never-silent-test.ts',
  'tests/v3394-bridge-any-terrain-merge-test.ts',
  'tests/v3395-demolish-success-never-silent-test.ts',
  'tests/v3396-land-buy-success-named-test.ts',
  'tests/v3397-bridge-success-named-test.ts',
  'tests/v3397-mill-card-in-food-test.ts',
  'tests/v3398-build-success-named-test.ts',
  'tests/v3399-bank-success-named-test.ts',
  'tests/v3400-collect-success-never-merges-test.ts',
  'tests/v3401-share-success-named-test.ts',
  'tests/v3402-entry-short-text-test.ts',
  'tests/v3403-side-return-panel-test.ts',
  'tests/v3404-sea-forest-resource-land-test.ts',
  'tests/v3405-boot-timeout-hotel-guests-test.ts',
  'tests/v3406-badge-zoom-paving-test.ts',
  'tests/v3407-person-tap-opens-card-test.ts',
  'tests/v3408-no-reload-mid-play-test.ts',
  'tests/v3409-goal-reward-grant-test.ts',
  'tests/v3410-tents-jobs-immediate-test.ts',
  'tests/v3411-tip-activates-escape-land-test.ts',
  'tests/v3412-header-dev-return-test.ts',
  'tests/v3413-global-search-test.ts',
  'tests/v3414-neighbour-coordinate-guidance-test.ts',
  'tests/v3415-save-v3-gate-test.ts',
  'tests/v3416-bridge-demolish-silence-test.ts',
  'tests/v3417-absence-sheet-test.ts',
  'tests/v3418-lighting-lamps-grammar-test.ts',
  'tests/v3419-movement-work-anchors-test.ts',
  'tests/v3420-cloud-save-rules-shape-test.ts',
  'tests/v3421-face-text-15-words-test.ts',
  'tests/v3422-partial-crew-employment-test.ts',
  'tests/v3423-tip-routes-escape-test.ts',
  'tests/v3424-movable-header-test.ts',
  'tests/v3425-save-transfer-gate-test.ts',
  'tests/v3427-search-citizens-lands-night-return-test.ts',
  'tests/v3428-save-transfer-ui-test.ts',
  'tests/v3429-summary-ui-audit-test.ts',
  'tests/v3430-release-sha-manifest-test.ts',
  'tests/v3431-lighting-four-modes-test.ts',
  'tests/v3432-ci-workflow-test.ts',
  'tests/v3433-appcheck-prep-test.ts',
  'tests/v3434-aud-evidence-ledger-test.ts',
  'tests/v3437-suite-crown-housing-night-test.ts',
  'tests/v3438-crown-bridge-housing-bounded-reads-test.ts',
  'tests/v3439-side-menu-never-covers-rail-test.ts',
  'tests/v3440-escape-closes-top-menus-test.ts',
  'tests/v3441-embassy-cursor-pagination-test.ts',
  'tests/v3442-bounded-reads-gate-test.ts',
  'tests/v3443-search-return-toast-status-test.ts',
  'tests/v3444-verdict-toast-never-evicted-test.ts',
  'tests/v3445-all-verdict-toasts-protected-test.ts',
  'tests/v3446-crown-return-search-escape-test.ts',
  'tests/v3447-grant-wording-no-treasury-condition-test.ts',
  'tests/v3448-pro-speed-rungs-real-test.ts',
  'tests/v3449-absence-private-wages-once-test.ts',
  'tests/v3449-return-search-palace-escape-test.ts',
  'tests/v3450-return-to-palace-offices-test.ts',
  'tests/v3451-return-to-palace-panel-test.ts',
  'tests/v3452-search-no-crown-landmarks-test.ts',
  'tests/v3453-return-press-escape-root-test.ts',
  'tests/v3454-offices-close-returns-palace-test.ts',
  'tests/v3455-eternal-origin-death-detail-test.ts',
  'tests/v3456-loading-tip-rotation-test.ts',
  'tests/v3457-grant-hotel-persistence-test.ts',
  'tests/v3458-hotel-lodging-survives-reload-test.ts',
  'tests/v3459-level2-notice-survives-reload-test.ts',
  'tests/v3460-pending-food-import-survives-reload-test.ts',
  'tests/v3461-active-prayer-survives-reload-test.ts',
  'tests/v3462-price-history-copper-step-test.ts',
  'tests/v3463-payroll-record-silver-step-test.ts',
  'tests/v3464-month-stats-money-step-test.ts',
  'tests/v3465-upkeep-stats-copper-step-test.ts',
  'tests/v3466-tool-service-stats-survive-reload-test.ts',
  'tests/v3467-human-need-stats-survive-reload-test.ts',
  'tests/v3468-shelf-oil-istisna-stats-survive-reload-test.ts',
  'tests/v3469-revenue-gold-step-test.ts',
  'tests/v3470-chain-progress-wholesale-step-test.ts',
  'tests/v3471-inflation-index-live-prices-test.ts',
  'tests/v3472-hotel-tenants-current-test.ts',
  'tests/v3473-cv-filed-month-not-invented-test.ts',
  'tests/v3474-prayer-buff-expiry-bounded-test.ts',
  'tests/v3475-promo-expiry-bounded-test.ts',
  'tests/v3476-claim-guard-bounded-test.ts',
  'tests/v3477-absence-shield-bounded-test.ts',
  'tests/v3478-defection-book-month-bounded-test.ts',
  'tests/v3479-last-spent-month-bounded-test.ts',
  'tests/v3480-warn-month-bounded-test.ts',
  'tests/v3481-scenario-observed-day-bounded-test.ts',
  'tests/v3482-bonus-month-bounded-test.ts',
  'tests/v3483-detail-text-under-12-words-test.ts',
  'tests/v3484-intro-cards-under-12-words-test.ts',
  'tests/v3485-office-lines-under-12-words-test.ts',
  'tests/v3486-investment-lines-under-12-words-test.ts',
  'tests/v3487-build-help-lines-under-12-words-test.ts',
  'tests/v3488-advisor-goals-lines-under-12-words-test.ts',
  'tests/v3489-ledger-lines-under-12-words-test.ts',
  'tests/v3490-prayer-session-window-test.ts',
  'tests/v3491-personal-satisfaction-individual-test.ts',
  'tests/v3492-prayer-agent-walk-test.ts',
  'tests/v3493-prayer-reroute-mood-offices-test.ts',
  'tests/v3494-advisor-bourse-lines-under-12-test.ts',
  'tests/v3495-traits-inheritance-mutation-test.ts',
  'tests/v3496-prayer-under-overlay-mood-test.ts',
  'tests/v3497-face-fully-covered-test.ts',
  'tests/v3498-no-cross-decoration-test.ts',
  'tests/v3499-return-button-wage-lines-test.ts',
  'tests/v3500-dead-project-contract-settlement-test.ts',
  'tests/v3501-prayer-wall-clock-people-test.ts',
  'tests/v3502-investment-silver-eligibility-test.ts',
  'tests/v3503-advisor-lines-under-12-test.ts',
  'tests/v3504-developer-engine-gates-test.ts',
  'tests/v3505-palace-bourse-offices-lines-test.ts',
  'tests/v3506-bourse-no-false-ceiling-test.ts',
  'tests/v3507-clinic-medicine-import-test.ts',
  'tests/v3508-prayer-mood-immediate-test.ts',
  'tests/v3509-goals-referral-lines-test.ts',
  'tests/v3510-settings-entry-lines-test.ts',
  'tests/v3511-illness-jewel-visible-test.ts',
  'tests/v3512-satisfaction-widen-test.ts',
  'tests/v3513-placement-lines-test.ts',
  'tests/v3514-building-info-lines-test.ts',
  'tests/v3515-construction-lines-test.ts',
  'tests/v3516-identity-clothing-lines-test.ts',
  'tests/v3517-hud-lines-test.ts',
  'tests/v3518-chain-lines-test.ts',
  'tests/v3519-strings-lines-test.ts',
  'tests/v3520-fajr-wakes-worshippers-test.ts',
  'tests/v3521-gamestate-lines-test.ts',
  'tests/v3522-needs-lines-test.ts',
  'tests/v3523-alerts-bank-lines-test.ts',
  'tests/v3524-views-lines-test.ts',
  'tests/v3525-world-lines-test.ts',
  'tests/v3526-absence-supply-lines-test.ts',
  'tests/v3527-spending-people-lines-test.ts',
  'tests/v3528-admin-capacity-lines-test.ts',
  'tests/v3529-remaining-player-lines-test.ts',
  'tests/v3530-storage-calibration-lines-test.ts',
  'tests/v3531-jsx-lines-test.ts',
  'tests/v3532-citizen-influence-card-test.ts',
  'tests/v3533-advisor-food-days-pantry-test.ts',
  'tests/v3534-advisor-sick-current-test.ts',
  'tests/v3535-advisor-unburied-current-test.ts',
  'tests/v3536-food-guide-pantry-test.ts',
  'tests/v3537-payroll-available-silver-test.ts',
];

function allLegacy() {
  return readdirSync(join(root, 'tests'))
    .filter((n) => n.endsWith('-test.ts'))
    .sort()
    .map((n) => `tests/${n}`);
}

function tsxCommand() {
  const local = join(root, 'node_modules', '.bin', 'tsx');
  if (existsSync(local)) return { cmd: local, pre: [] };
  return { cmd: 'npx', pre: ['--no-install', 'tsx'] };
}

function main(argv) {
  const args = argv.slice(2);
  const listOnly = args.includes('--list');
  const all = args.includes('--all');
  const reportArg = args.find((a) => a.startsWith('--report='));
  const filters = args.filter((a) => !a.startsWith('--'));
  const timeoutMs = Number(process.env.TEST_TIMEOUT_MS || 180_000);

  let files = all ? allLegacy() : [...CURATED];
  if (filters.length > 0) {
    const pool = all ? files : allLegacy();
    files = pool.filter((f) => filters.some((s) => f.includes(s)));
  }
  if (files.length === 0) {
    console.error('no test files selected');
    process.exit(2);
  }
  if (listOnly) {
    for (const f of files) console.log(f);
    console.log(`${files.length} file(s) selected (${all ? 'legacy --all' : filters.length ? 'filtered' : 'curated'})`);
    return;
  }

  const { cmd, pre } = tsxCommand();
  const results = [];
  for (const file of files) {
    const started = Date.now();
    const run = spawnSync(cmd, [...pre, file], {
      cwd: root,
      encoding: 'utf8',
      timeout: timeoutMs,
      maxBuffer: 64 * 1024 * 1024,
    });
    const ms = Date.now() - started;
    const timedOut = run.error?.code === 'ETIMEDOUT';
    const output = `${run.stdout || ''}\n${run.stderr || ''}`;
    const printedFailure = /^FAIL\b/m.test(output) || /\b[1-9]\d* failed\b/i.test(output);
    const ok = !timedOut && run.status === 0 && !printedFailure;
    results.push({ file, ok, status: run.status, timedOut, printedFailure, ms });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${file} (${(ms / 1000).toFixed(1)}s)${timedOut ? ' TIMEOUT' : ''}`);
    if (!ok) {
      const out = `${run.stdout || ''}${run.stderr || ''}`.trimEnd().split('\n');
      for (const line of out.slice(-40)) console.log(`  | ${line}`);
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} test files passed`);
  if (failed.length > 0) {
    console.log('failing files:');
    for (const r of failed) console.log(`  - ${r.file}${r.timedOut ? ' (timeout)' : ` (exit ${r.status})`}`);
  }
  if (reportArg) {
    writeFileSync(reportArg.slice('--report='.length), JSON.stringify({
      mode: all ? 'legacy' : filters.length ? 'filtered' : 'curated',
      total: results.length,
      passed: results.length - failed.length,
      failed: failed.map((r) => r.file),
      results,
    }, null, 2) + '\n');
  }
  process.exit(failed.length > 0 ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv);
