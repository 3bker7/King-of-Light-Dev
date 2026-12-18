// V3.981 — advisor/alert press + visit broadcast claims
// re-verified by execution. An advisor «ابنِ X» press only
// arms the build tool (or opens the build menu with the named
// reason); the next press on land places it, so the button
// itself must say «جهّز بناء», never promise building. Alert
// routes route only, declared. Visit movement is a local
// simulation on published land, never a live broadcast; an
// absent owner is the last published picture. No economy
// numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  advisorDiagnosisRouteFixView, deriveFirstStep,
} from '../src/game/advisor';
import {
  alertRoutes, buildingAlertProblemCauseFixView,
} from '../src/game/buildingAlerts';
import { visitKingdomPublishedSimulationView } from '../src/game/kingdomShape';
import { presenceStatusAr } from '../src/net/worldTypes';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Advisor press: diagnosis + route only, declared.
const adv = advisorDiagnosisRouteFixView(fresh);
check('advisor declares press does not build or pay',
  adv.linesAr.some((l) => l.includes('الضغط ما بيبنيش ولا يدفع')),
  adv.linesAr.join(' | '));
check('advisor declares press does not employ or fix cause',
  adv.linesAr.some((l) => l.includes('ولا يشغّل حد ولا يصلح السبب')));
check('advisor declares no guaranteed all-fix step',
  adv.linesAr.some((l) => l.includes('مفيش ضمان خطوة تحل الكل')));

// Execution: arm_theme press only arms the tool / opens menu.
const app = readFileSync('src/App.tsx', 'utf8');
const fixHint = app.slice(app.indexOf('const handleFixHint'),
  app.indexOf('const handleBuildProducer'));
check('arm press sets active build theme, builds nothing',
  fixHint.includes('setActiveBuildTheme(canArm ? producerTheme : null)')
    && !/dispatch\(/.test(fixHint));
const houseFax = app.slice(app.indexOf('const handleBuildHouseFromFax'),
  app.indexOf('const handleOpenAdvisor'));
check('house press arms tool, builds nothing',
  houseFax.includes("setActiveBuildTheme(canArm ? 'house' : null)")
    && !/dispatch\(/.test(houseFax));

// Face defect: standalone advisor build buttons must say
// «جهّز», because the press arms, it does not build.
const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
check('advisor arm button label says prepare, not build',
  overlay.includes('return `جهّز بناء ${name}`;')
    && !overlay.includes('return `ابنِ ${name}`;'));
const step = deriveFirstStep(fresh, 1);
check('first-step button promises no building on press',
  !step.buttonAr.startsWith('ابنِ'), step.buttonAr);
check('first-step button under 12 words', words(step.buttonAr) < 12,
  step.buttonAr);
const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
check('no first-step buttonAr promises building',
  !/buttonAr: 'ابنِ/.test(advisorSrc));

// Alerts: derived summary, spends nothing; routes route only.
const alerts = buildingAlertProblemCauseFixView({ alerts: [] });
check('alerts declare not stored, spends nothing',
  alerts.linesAr.some((l) => l.includes('مش مخزن ولا وعد، ما بيصرفش')),
  alerts.linesAr.join(' | '));
const routes = (['shortage', 'unstaffed', 'degraded',
  'land_request', 'project_waiting'] as const)
  .flatMap((kind) => alertRoutes({ kind } as any, 2, false));
check('alert build routes declare arming, not instant build',
  routes.filter((r) => r.id === 'build' || r.id === 'house')
    .every((r) => r.hintAr.includes('يجهز')));
check('alert route hints promise no press repair',
  !routes.some((r) => /يصلح بنفسه|إصلاح فوري|يحل الكل/.test(r.hintAr)
    && !r.hintAr.includes('مش بيصلح')),
  routes.map((r) => r.hintAr).join(' | '));

// Visit: simulation + last published picture, no broadcast.
const visit = visitKingdomPublishedSimulationView(null, {});
const visitText = visit.linesAr.join('\n');
check('visit declares movement is visit simulation',
  visitText.includes('حركة السكان للعرض في الزيارة'), visitText);
check('visit declares not owner live coordinates',
  visitText.includes('وليست إحداثياتهم الحية عند صاحبهم'));
check('visit declares absent owner is last published picture',
  visitText.includes('غيابه يعني آخر صورة منشورة')
    && visitText.includes('مش بثًا حيًا من مملكته'));
check('visit lines under 12 words',
  visit.linesAr.every((l) => words(l) < 12),
  visit.linesAr.filter((l) => words(l) >= 12).join(' | '));
const now = Date.UTC(2026, 11, 18, 12);
const present = presenceStatusAr(now - 60_000, now);
check('present label declares movement stays simulation',
  present.live === true
    && present.labelAr.includes('الحركة للعرض في الزيارة')
    && !present.labelAr.includes('زيارة حية'), present.labelAr);
const absent = presenceStatusAr(now - 3 * 3_600_000, now);
check('absent label declares last published picture, no broadcast',
  absent.live === false
    && absent.labelAr.includes('آخر صورة منشورة')
    && absent.labelAr.includes('ليست بثاً حياً'),
  absent.labelAr);

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.981', !!ver && Number(ver[1]) >= 981,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
