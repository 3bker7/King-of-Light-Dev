// V3.296 — advisor stale lines + satisfaction cause. Stored
// briefing lines advised yesterday's problem after its cause had
// resolved (only food/water were filtered), and low satisfaction
// got no named cause. Now every stored line is judged against the
// current kingdom at render, and a low-satisfaction line names the
// single biggest real cause from the engine needs breakdown with
// its fix. No satisfaction logic or numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  filterStaleAdvisorLines,
  satisfactionCauseLine,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { BriefLine } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('version stamp at least V3.296', GAME_VERSION >= 'V3.296', GAME_VERSION);
const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);

// Biggest cause named with score, reason and fix.
{
  const line = satisfactionCauseLine({
    satisfaction: 40,
    needs: { food: 100, water: 10, housing: 100, entertainment: 100 },
    cubes: fresh.cubes,
    citizens: fresh.citizens,
    totalMonths: fresh.totalMonths,
    arrears: 0,
    population: fresh.population,
  });
  check('low satisfaction names biggest cause', !!line && line.textAr.includes('أكبر سبب نازل') && line.textAr.includes('الماء (10 من 100)'), line?.textAr);
  check('cause line carries the fix', !!line && line.textAr.includes('الحل:'), line?.textAr);
  check('cause line severity high under 50', line?.severity === 'high');
  check('content satisfaction stays silent', satisfactionCauseLine({
    satisfaction: 80,
    needs: { food: 0, water: 0, housing: 0, entertainment: 0 },
    cubes: fresh.cubes, citizens: fresh.citizens,
    totalMonths: fresh.totalMonths, arrears: 0, population: fresh.population,
  }) === null);
  check('whole components invent no cause', satisfactionCauseLine({
    satisfaction: 40,
    needs: { food: 100, water: 100, housing: 100, entertainment: 100 },
    cubes: fresh.cubes, citizens: fresh.citizens,
    totalMonths: fresh.totalMonths, arrears: 0, population: fresh.population,
  }) === null);
}

// Resolved causes drop their stored lines; live causes keep them;
// an unsupplied condition never guesses a resolution.
{
  const lines: BriefLine[] = [
    { severity: 'critical', textAr: 'متأخرات رواتب 50 ذهب — تخفض رضا الشعب كل شهر حتى تُسدَّد', action: { type: 'none' } },
    { severity: 'medium', textAr: 'طابور الإسكان وصل 9 أسرة', action: { type: 'arm_theme', themeId: 'house' } },
    { severity: 'high', textAr: 'مؤشر الغلاء 150 — الأسعار تلتهم المرتبات', action: { type: 'open_bourse' } },
    { severity: 'positive', textAr: 'الشعب راضٍ (90) — ظروف مثالية للنمو والتوسع', action: { type: 'none' } },
    { severity: 'high', textAr: 'رضا الشعب 40 — أكبر سبب نازل بيه: الماء (10 من 100). الحل: ابنِ بئر', action: { type: 'arm_theme', themeId: 'well' } },
    { severity: 'positive', textAr: 'الخزينة ممتلئة (5000) — التوسع أرخص الآن', action: { type: 'none' } },
    { severity: 'medium', textAr: 'متوسط ثروة المواطن 5 — الشعب فقير', action: { type: 'none' } },
  ];
  const resolved = filterStaleAdvisorLines(
    lines, fresh.cubes, fresh.population, fresh.citizens,
    { arrears: 0, satisfaction: 90, gold: 100, inflationIndex: 100, citizenWealth: 100000, totalMonths: fresh.totalMonths }
  );
  check('resolved arrears/housing/inflation/gold/poverty/cause lines drop',
    resolved.length === 1 && resolved[0].textAr.includes('الشعب راضٍ'),
    JSON.stringify(resolved.map((l) => l.textAr)));
  const live = filterStaleAdvisorLines(
    lines, fresh.cubes, fresh.population, fresh.citizens,
    { arrears: 50, satisfaction: 40, gold: 5000, inflationIndex: 150, citizenWealth: 0, totalMonths: fresh.totalMonths }
  );
  check('live causes keep their lines, stale praise drops',
    live.length === lines.length - 3 && !live.some((l) => l.textAr.includes('الشعب راضٍ')) && !live.some((l) => l.textAr.includes('طابور الإسكان')),
    JSON.stringify(live.map((l) => l.textAr)));
  const unknown = filterStaleAdvisorLines(lines, fresh.cubes, fresh.population, fresh.citizens);
  check('unsupplied conditions keep every line', unknown.length === lines.length);
}

// Wiring: both briefings feed the needs breakdown, and the overlay
// judges stored monthly + daily lines against the current state.
{
  const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
  const gameState = readFileSync('src/game/gameState.ts', 'utf8');
  const overlay = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
  check('monthly briefing receives needs', monthly.includes('needs: boundaryNeeds.needs'));
  check('daily briefing receives needs', gameState.includes('needs: state.needs'));
  check('overlay filters with current state',
    (overlay.match(/currentAdvisorState\(state\)/g) ?? []).length >= 3);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
