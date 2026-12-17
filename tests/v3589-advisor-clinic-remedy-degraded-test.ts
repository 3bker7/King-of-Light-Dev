// V3.589: the advisor overlay counted a degraded stopped clinic
// as a standing clinic, so the disease-deaths line's «العيادة»
// remedy link was suppressed although the stopped clinic treats
// nobody (advisorClinicState V3.542 already reads standing only).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as remedies from '../src/game/remedies';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.589', parseFloat(GAME_VERSION.slice(1)) >= 3.589, GAME_VERSION);

const hasStandingClinic = (remedies as Record<string, unknown>).hasStandingClinic as
  | ((cubes: unknown[]) => boolean)
  | undefined;
ok('hasStandingClinic exported', typeof hasStandingClinic === 'function');

const cube = (over: Record<string, unknown>) => ({
  owner: 'player', themeId: null, secondThemeId: null, degraded: false, ...over,
});

if (hasStandingClinic) {
  ok('degraded clinic is not standing',
    !hasStandingClinic([cube({ themeId: 'clinic', degraded: true })]));
  ok('degraded second-slot clinic is not standing',
    !hasStandingClinic([cube({ themeId: 'house', secondThemeId: 'clinic', degraded: true })]));
  // Controls: standing clinic either slot counts; none reads none.
  ok('standing clinic counts',
    hasStandingClinic([cube({ themeId: 'clinic' })]));
  ok('standing second-slot clinic counts',
    hasStandingClinic([cube({ themeId: 'house', secondThemeId: 'clinic' })]));
  ok('no clinic reads none',
    !hasStandingClinic([cube({ themeId: 'house' })]));
  ok('neutral clinic does not count',
    !hasStandingClinic([cube({ owner: 'neutral', themeId: 'clinic' })]));

  // The deaths line keeps its clinic remedy when the only clinic
  // is stopped, and loses it only beside a standing clinic.
  const line = {
    severity: 'warning',
    textAr: 'مات مواطنون بالمرض — العيادة بدوائها وطبيبها تنقذ الباقين.',
    action: { type: 'arm_theme', themeId: 'clinic' },
  } as never;
  const stopped = remedies.briefingLineRemedies(line, {
    hasClinic: hasStandingClinic([cube({ themeId: 'clinic', degraded: true })]),
  });
  ok('stopped clinic keeps remedy link',
    stopped.some((r) => r.labelAr === 'العيادة'), JSON.stringify(stopped));
  const standing = remedies.briefingLineRemedies(line, {
    hasClinic: hasStandingClinic([cube({ themeId: 'clinic' })]),
  });
  ok('standing clinic suppresses build remedy',
    !standing.some((r) => r.labelAr === 'العيادة'), JSON.stringify(standing));
}

// The overlay must use the shared standing reading, not its own
// degraded-blind scan.
const overlay = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
ok('overlay uses hasStandingClinic', overlay.includes('hasStandingClinic(state.cubes)'));

console.log(fails ? `${fails} FAIL` : 'v3589 ok');
process.exit(fails ? 1 : 0);
