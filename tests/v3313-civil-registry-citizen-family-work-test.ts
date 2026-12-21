// V3.313 — civil registry citizen / family / work honesty: the one
// player view derives from the living citizen list, family links
// and real work seats, and declares the separate deceased record
// with its retention cap, court staff without a registry record,
// and that no national ID exists. A child or pensioner without a
// seat never reads «بلا عمل». No numbers or citizen logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  citizenRegistryStatusAr,
  civilRegistryView,
  populationDashboard,
} from '../src/game/hudDetails';
import { computeEmploymentCounts } from '../src/game/workerCounts';
import { familiesCountAr, livingCitizensCountAr, workersCountAr, workingVerbAr } from '../src/game/countNounAr';
import { MAX_ETERNAL_RECORD_ENTRIES } from '../src/game/mortality';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.313 (${GAME_VERSION})`);

const NOW = Date.UTC(2026, 11, 15, 12);
const fresh = createFreshGameState(NOW);
const view = civilRegistryView(fresh);
const text = view.linesAr.join(' ');
ok(view.living === fresh.citizens.length && view.living === fresh.population
  && text.includes(`السجل فيه ${livingCitizensCountAr(view.living)}`)
  && text.includes('عدد السكان اللي فوق هو نفس عدد الأحياء دول، مش رقم لوحده'),
  'living count is the citizen list, population agrees');
ok(view.households === new Set(fresh.citizens.map((c) => c.householdId)).size
  && text.includes(familiesCountAr(view.households))
  && text.includes('بطاقة المواطن بتوري الزوج أو الزوجة والأب والأم والأولاد بروابط حقيقية'),
  'households and family links derived, card shows real links');
const employment = computeEmploymentCounts(
  fresh.cubes, fresh.citizens, fresh.totalMonths
);
ok(view.workers === employment.registered
  && view.unemployed === employment.unemployed
  && text.includes(`${workersCountAr(view.workers)} ${workingVerbAr(view.workers)} فعلًا في أماكن عمل حقيقية`)
  && text.includes('عاطل من سن الشغل (١٨ لـ٦٤ سنة)'),
  'work is a real seat, unemployment is working-age only');
ok(text.includes('الأطفال وكبار السن')
  && text.includes('مش بيتحسبوا عاطلين')
  && text.includes('كبير السن اللي لسه قاعد في مكان عمل بيتحسب بيشتغل'),
  'children/pensioners not unemployed, seated pensioner works');
ok(view.deceasedRetained === (fresh.eternalRecord?.length ?? 0)
  && text.includes('المتوفون مش في قائمة الأحياء')
  && text.includes(`بيحتفظ بآخر ${MAX_ETERNAL_RECORD_ENTRIES} قيد بس`),
  'deceased separate retained record with cap declared');
ok(text.includes('مش بطاقة رقم قومي ولا وثيقة حكومية')
  && text.includes('شخصيات طاقم القصر')
  && text.includes('مش داخلة في عدد الأحياء'),
  'no national ID, court staff may hold no registry record');

// Row status: child / pensioner / unemployed / seated pensioner.
const totalMonths = fresh.totalMonths;
const mk = (id: number, age: number) => ({ id, birthMonth: totalMonths - age });
ok(citizenRegistryStatusAr(mk(1, 9), new Set(), totalMonths) === 'طفل',
  'child without seat reads child, never unemployed');
ok(citizenRegistryStatusAr(mk(2, 70), new Set(), totalMonths) === 'كبير سن',
  'pensioner without seat reads pensioner, never unemployed');
ok(citizenRegistryStatusAr(mk(3, 30), new Set(), totalMonths) === 'بلا عمل',
  'working-age without seat reads unemployed');
ok(citizenRegistryStatusAr(mk(4, 70), new Set([4]), totalMonths) === 'يعمل',
  'seated pensioner reads working');

// Forged/stale truths are named, never papered over: a spouse link
// to nobody living is not married, a stale job record is not work,
// and a stored population that disagrees with the living list is
// declared while the registry counts the living themselves.
const forged = structuredClone(fresh);
forged.citizens[0].spouseId = 999999;
forged.citizens[0].jobCubeId = 999999;
forged.citizens[0].jobSlot = 0;
forged.citizens[0].jobThemeId = 'farm';
forged.citizens[0].employerId = null;
forged.population = forged.citizens.length + 5;
const forgedView = civilRegistryView(forged);
const forgedText = forgedView.linesAr.join(' ');
const livingIds = new Set(forged.citizens.map((c) => c.id));
ok(forgedView.married === forged.citizens.filter(
  (c) => c.spouseId !== null && livingIds.has(c.spouseId)
).length, 'dangling spouse link is not counted married');
ok(forgedView.staleJobRecords >= 1
  && forgedText.includes('مش مكان عمل')
  && forgedText.includes('مش بيتحسبوا شغل في السجل'),
  'stale job record named and not counted as work');
ok(forgedView.living === forged.citizens.length
  && forgedText.includes('مش زي عدد الأحياء في السجل')
  && forgedText.includes('السجل بيعد الأحياء نفسهم'),
  'stored population mismatch declared, living counted');

// Dashboard numbers still agree with the registry view.
const dash = populationDashboard(fresh);
const stat = (id: string) => dash.stats.find((s) => s.id === id)?.value;
ok(stat('total') === view.living && stat('workers') === view.workers
  && stat('unemployed') === view.unemployed
  && stat('children') === view.children
  && stat('households') === view.households
  && stat('deceased') === view.deceasedRetained,
  'dashboard and registry view agree on every shared count');

// The panel actually reads the one view and the row-status helper.
const panel = readFileSync(
  new URL('../src/components/HudDetailsPanel.tsx', import.meta.url), 'utf8'
);
ok(panel.includes('السجل المدني — مواطن وعيلة وعمل')
  && panel.includes('civilRegistryView(state)')
  && panel.includes('registry.linesAr.map')
  && panel.includes('citizenRegistryStatusAr(c, registeredIds, state.totalMonths, workingIds)')
  && !panel.includes("registeredIds.has(c.id) ? 'يعمل' : 'بلا عمل'"),
  'panel reads the one view, child/pensioner label fixed');

console.log(`${pass}/${pass + fail} civil registry checks passed`);
if (fail > 0) process.exit(1);
