// V3.965 — advisor/alert + visit claims re-verified by
// execution. Advisor/alerts diagnose and route only: a press
// never builds, pays, employs, fixes the cause or guarantees
// an all-fix step, declared on the face. The satisfaction
// chip press only opens its detail, so its label must name
// the cause and the place of the fix, not promise repair.
// Visit movement is a local simulation on published land,
// never the owner's live coordinates; a recent presence
// stamp must not call the visit itself live, and an absent
// owner is the last published picture, not a broadcast.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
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

// Advisor: diagnosis + route only, declared.
const adv = advisorDiagnosisRouteFixView(fresh);
check('advisor declares press does not build or pay',
  adv.linesAr.some((l) => l.includes('الضغط ما بيبنيش ولا يدفع')),
  adv.linesAr.join(' | '));
check('advisor declares press does not employ or fix cause',
  adv.linesAr.some((l) => l.includes('ولا يشغّل حد ولا يصلح السبب')));
check('advisor declares no guaranteed all-fix step',
  adv.linesAr.some((l) => l.includes('مفيش ضمان خطوة تحل الكل')));
check('advisor lines under 12 words',
  adv.linesAr.every((l) => words(l) < 12),
  adv.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Alerts: derived summary, spends nothing; route hints route only.
const alerts = buildingAlertProblemCauseFixView({ alerts: [] });
check('alerts declare not stored, spends nothing',
  alerts.linesAr.some((l) => l.includes('مش مخزن ولا وعد، ما بيصرفش')),
  alerts.linesAr.join(' | '));
check('alerts lines under 12 words',
  alerts.linesAr.every((l) => words(l) < 12),
  alerts.linesAr.filter((l) => words(l) >= 12).join(' | '));
const routeHints = (['shortage', 'unstaffed', 'degraded',
  'land_request', 'project_waiting'] as const)
  .flatMap((kind) => alertRoutes({ kind } as any, 2, false))
  .map((r) => r.hintAr);
check('alert route hints promise no press repair',
  !routeHints.some((h) => /يصلح بنفسه|إصلاح فوري|يحل الكل/.test(h)
    && !h.includes('مش بيصلح')),
  routeHints.join(' | '));
check('alert route hint segments under 12 words',
  routeHints.every((h) => h.split('\n').every((s) => words(s) < 12)),
  routeHints.join(' | '));

// Satisfaction chip: press opens detail only, label routes.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
check('satisfaction chip label promises no repair',
  !topBar.includes('اضغط لمعرفة السبب والإصلاح'));
check('satisfaction chip label names cause and route',
  topBar.includes('الرضا — اضغط للسبب وطريقه'));

// Visit: simulation + last published picture declared.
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

// Presence stamp: recent presence is not a live visit broadcast.
const now = Date.UTC(2026, 11, 18, 12);
const present = presenceStatusAr(now - 60_000, now);
check('recent presence still counts present', present.live === true);
check('present label does not call the visit live',
  !present.labelAr.includes('زيارة حية'), present.labelAr);
check('present label declares movement stays simulation',
  present.labelAr.includes('الحركة للعرض في الزيارة'), present.labelAr);
check('present label segments under 12 words',
  present.labelAr.split('\n').every((s) => words(s) < 12),
  present.labelAr);
const absent = presenceStatusAr(now - 3 * 3_600_000, now);
check('absent label declares last published picture, no broadcast',
  absent.live === false
    && absent.labelAr.includes('آخر صورة منشورة')
    && absent.labelAr.includes('ليست بثاً حياً'),
  absent.labelAr);

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.965', !!ver && Number(ver[1]) >= 965,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
