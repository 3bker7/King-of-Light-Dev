// Noor Al-Shaab — actionable deep-links (owner rulings 22:23 + 22:26, decisions 122).
// Run: bun tests/actionable-deep-links-test.ts
// Law: every remedy mentioned in a warning/panel/advisor line renders as a
// DISTINCTIVELY COLOURED LINK; tapping it jumps straight into that action.
// Objectives are first-class deep-link sources (no objective is a dead label).
// Failing-first: written before src/game/remedies.ts existed.
import { createFreshGameState } from '../src/game/gameState';
import { adviseFax, computeAdvisorBriefing, deriveFirstStep } from '../src/game/advisor';
import {
  BLOCKER_SENTENCES,
  getChainBuildingStatus,
  remediesForBlocker,
} from '../src/game/chains';
import { BASE_BUY_PRICES, THEMES, TRADED_RESOURCES } from '../src/game/constants';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import {
  OBJECTIVE_BUILD_THEME,
  POPULATION_REMEDY,
  REMEDY_LINK_CLASS,
  briefingLineRemedies,
  buildThemeRemedy,
  causeLineRemedies,
  detectorRemedies,
  freeWorkerRemedies,
  remedyLabelForAction,
  remedyLabelInText,
  splitTextByRemedies,
} from '../src/game/remedies';
import { STRINGS } from '../src/game/strings';
import type { GameState, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const linkedSegments = (textAr: string, remedies: any[]) =>
  splitTextByRemedies(textAr, remedies).filter((s) => s.remedy);

// ---------- (1) The splitter: only exact mentions become links ----------
{
  const segs = splitTextByRemedies('المخبز واقف: لا يوجد دقيق — ابنِ طاحونة وانتظر.', [
    buildThemeRemedy('mill'),
  ]);
  check(
    'splitter: one remedy mention splits text into plain + link + plain',
    segs.length === 3 &&
      segs[1].remedy?.action.type === 'arm_theme' &&
      (segs[1].remedy?.action as any).themeId === 'mill' &&
      segs[0].text.includes('المخبز') &&
      segs[2].text.includes('وانتظر'),
    JSON.stringify(segs)
  );
  check(
    'splitter: the link segment carries the exact mention text',
    segs[1].text === 'ابنِ طاحونة',
    JSON.stringify(segs)
  );
  const absent = splitTextByRemedies('المخبز واقف: لا يوجد دقيق.', [
    buildThemeRemedy('mill'),
  ]);
  check(
    'splitter: a remedy NOT named in the text renders no link (honest fallback)',
    absent.length === 1 && absent[0].remedy === undefined,
    JSON.stringify(absent)
  );
  const two = splitTextByRemedies('ابنِ منجم حديد أو اشترِ الحديد من البورصة.', [
    buildThemeRemedy('iron_mine'),
    { labelAr: 'اشترِ الحديد من البورصة', action: { type: 'open_bourse' } },
  ]);
  check(
    'splitter: two remedies in one line both link',
    linkedSegments('ابنِ منجم حديد أو اشترِ الحديد من البورصة.', [
      buildThemeRemedy('iron_mine'),
      { labelAr: 'اشترِ الحديد من البورصة', action: { type: 'open_bourse' } },
    ]).length === 2,
    JSON.stringify(two)
  );
  check(
    'splitter: duplicate candidates collapse to one link',
    linkedSegments('ابنِ بئراً.', [buildThemeRemedy('well'), buildThemeRemedy('well')])
      .length === 1
  );
}

// ---------- (2) Labels: every action has an honest Arabic label ----------
{
  check(
    'label: build remedy reads ابنِ + theme name',
    buildThemeRemedy('mill').labelAr === `ابنِ ${STRINGS.themes.mill.name}` &&
      buildThemeRemedy('mill').labelAr === 'ابنِ طاحونة',
    buildThemeRemedy('mill').labelAr
  );
  check(
    'label: open_bourse names البورصة',
    remedyLabelForAction({ type: 'open_bourse' }) === 'البورصة'
  );
  check(
    'label: open_bank names البنك',
    remedyLabelForAction({ type: 'open_bank' }) === 'البنك'
  );
  check(
    'label: open_office labor names مكتب العمل',
    remedyLabelForAction({ type: 'open_office', tab: 'labor' }) === 'مكتب العمل'
  );
  check(
    'label: open_kingdom names المملكة',
    remedyLabelForAction({ type: 'open_kingdom' }) === 'المملكة'
  );
  check(
    'label: open_build_dock names قائمة البناء',
    remedyLabelForAction({ type: 'open_build_dock' }) === 'قائمة البناء'
  );
  check(
    'label: the distinctive link class is a single shared constant',
    REMEDY_LINK_CLASS === 'remedy-link' && REMEDY_LINK_CLASS.length > 0
  );
}

// ---------- (3) Objectives: no build objective is a dead label ----------
{
  check(
    'objectives: build_cemetery maps to the cemetery theme',
    OBJECTIVE_BUILD_THEME.build_cemetery === 'cemetery'
  );
  check(
    'objectives: build_sea / build_farm still map',
    OBJECTIVE_BUILD_THEME.build_sea === 'sea' &&
      OBJECTIVE_BUILD_THEME.build_farm === 'farm'
  );
  const fresh = createFreshGameState();
  const buildIds = fresh.objectives
    .filter((o) => o.id.startsWith('build_'))
    .map((o) => o.id);
  check(
    'objectives: EVERY build_* objective in the live list has a mapped theme',
    buildIds.length === 3 &&
      buildIds.every((id) => {
        const t = (OBJECTIVE_BUILD_THEME as Record<string, ThemeId>)[id];
        return t !== undefined && THEMES[t] !== undefined;
      }),
    buildIds.join(',')
  );
  check(
    'objectives: mapped cemetery is a welfare build (placement category exists)',
    THEMES[OBJECTIVE_BUILD_THEME.build_cemetery].category === 'welfare'
  );
}

// ---------- (4) Chain blockers: the law's core invariant ----------
// Every remedy a blocker table offers MUST be named verbatim in its sentence.
{
  const keys = Object.keys(BLOCKER_SENTENCES);
  const bad: string[] = [];
  for (const key of keys) {
    for (const r of remediesForBlocker(key)) {
      if (!remedyLabelInText(BLOCKER_SENTENCES[key], r.labelAr)) bad.push(`${key}::${r.labelAr}`);
    }
  }
  check(
    'blockers: every offered remedy label is named in its sentence (wrap-safe)',
    bad.length === 0,
    bad.join(' | ')
  );
  const bakeryMill = remediesForBlocker('bakery_no_input');
  check(
    'blockers: bakery starved of flour links ابنِ طاحونة -> arm mill (owner screenshot case)',
    bakeryMill.length === 1 &&
      bakeryMill[0].labelAr === 'ابنِ طاحونة' &&
      bakeryMill[0].action.type === 'arm_theme' &&
      (bakeryMill[0].action as any).themeId === 'mill',
    JSON.stringify(bakeryMill)
  );
  check(
    'blockers: mill with a full flour store links the bakery',
    remediesForBlocker('mill_storage_full').some(
      (r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'bakery'
    )
  );
  const smith = remediesForBlocker('smith_no_iron');
  check(
    'blockers: smith starved of iron offers TWO remedies (mine + bourse)',
    smith.length === 2 &&
      smith.some((r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'iron_mine') &&
      smith.some((r) => r.action.type === 'open_bourse'),
    JSON.stringify(smith)
  );
  const carpenter = remediesForBlocker('carpenter_no_wood');
  check(
    'blockers: carpenter starved of wood offers forest + bourse',
    carpenter.length === 2 &&
      carpenter.some((r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'forest') &&
      carpenter.some((r) => r.action.type === 'open_bourse'),
    JSON.stringify(carpenter)
  );
  check(
    'blockers: weaver starved of fiber links the cheaper fiber farm (flax by anchor)',
    remediesForBlocker('weaver_no_input').some(
      (r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'flax_farm'
    ),
    JSON.stringify(remediesForBlocker('weaver_no_input'))
  );
  check(
    'blockers: weaver follows LIVE prices (cotton cheaper -> cotton farm)',
    remediesForBlocker('weaver_no_input', {
      flax: BASE_BUY_PRICES.flax + 5,
      cotton: BASE_BUY_PRICES.cotton,
    } as any).some(
      (r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'cotton_farm'
    )
  );
  const noWorkers = remediesForBlocker('mill_no_workers');
  check(
    'blockers: no-workers names BOTH remedies (grow population + free a worker)',
    noWorkers.some((r) => r.labelAr === 'زِد عدد السكان' && r.action.type === 'open_kingdom') &&
      noWorkers.some((r) => r.labelAr === 'حرّر عاملاً' && r.action.type === 'open_office'),
    JSON.stringify(noWorkers)
  );
  check(
    'blockers: population remedy opens the kingdom card (non-building action)',
    POPULATION_REMEDY.action.type === 'open_kingdom'
  );
  check(
    'blockers: free-worker remedy opens the labor office (non-building action)',
    freeWorkerRemedies().some(
      (r) => r.action.type === 'open_office' && (r.action as any).tab === 'labor'
    )
  );
  check(
    'blockers: a full bread store names no remedy (porters drain it — explanation, not action)',
    remediesForBlocker('bakery_storage_full').length === 0
  );
  check(
    'blockers: tannery starved of hide names no remedy (slaughter is automatic, no player action)',
    remediesForBlocker('tannery_no_hide').length === 0
  );
  check(
    'blockers: wheat farm with no hands names no remedy (sentence names none)',
    remediesForBlocker('farm_no_workers').length === 0
  );
}

// ---------- (5) Live chain status: the bakery -> mill case, end to end ----------
function buildKingdom(opts: {
  bakery?: boolean;
  mill?: boolean;
  blacksmith?: boolean;
  water?: number;
  population?: number;
}): { state: GameState; bakery?: any; mill?: any; blacksmith?: any } {
  const state = createFreshGameState(1_000_000);
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  let i = 0;
  const place = (theme: ThemeId): any => {
    const cube = empty[i++];
    cube.themeId = theme;
    cube.builtAt = 1;
    return cube;
  };
  const out: { state: GameState; bakery?: any; mill?: any; blacksmith?: any } = { state };
  if (opts.bakery) out.bakery = place('bakery');
  if (opts.mill) out.mill = place('mill');
  if (opts.blacksmith) out.blacksmith = place('blacksmith');
  state.warehouse.water = opts.water ?? 500;
  state.warehouse.iron = 0;
  state.population = opts.population ?? 30;
  return out;
}
{
  const k = buildKingdom({ bakery: true });
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  const status = getChainBuildingStatus(
    k.state.cubes,
    k.state.chains,
    k.state.warehouse,
    k.bakery.id,
    0,
    staffing.staffedSlots
  );
  check('live: starved bakery reports no_input', status?.state === 'no_input', `state=${status?.state}`);
  check(
    'live: starved bakery blocker names the mill AND carries it as a remedy',
    Boolean(status?.blockerAr && /ابنِ\s+طاحونة/.test(status.blockerAr)) &&
      status?.remedies?.length === 1 &&
      status.remedies[0].labelAr === 'ابنِ طاحونة' &&
      status.remedies[0].action.type === 'arm_theme' &&
      (status.remedies[0].action as any).themeId === 'mill',
    JSON.stringify(status?.remedies)
  );
  check(
    'live: the remedy label is inside the rendered sentence (link renders in-text)',
    Boolean(status?.blockerAr && status.remedies.every((r) => remedyLabelInText(status.blockerAr!, r.labelAr)))
  );
}
{
  const k = buildKingdom({ blacksmith: true });
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  const status = getChainBuildingStatus(
    k.state.cubes,
    k.state.chains,
    k.state.warehouse,
    k.blacksmith.id,
    0,
    staffing.staffedSlots
  );
  check(
    'live: iron-starved smith carries both remedies live',
    status?.state === 'no_input' && (status?.remedies?.length ?? 0) === 2,
    `state=${status?.state} remedies=${JSON.stringify(status?.remedies)}`
  );
}
{
  // A staffed mill with no wheat: the mill_no_input sentence + wheat-farm link.
  const k = buildKingdom({ mill: true });
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  const status = getChainBuildingStatus(
    k.state.cubes,
    k.state.chains,
    k.state.warehouse,
    k.mill.id,
    0,
    staffing.staffedSlots
  );
  check(
    'live: starved mill links the wheat farm',
    status?.state === 'no_input' &&
      status?.remedies?.some(
        (r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'wheat_farm'
      ),
    `state=${status?.state} remedies=${JSON.stringify(status?.remedies)}`
  );
  void makeSlotKey;
}

// ---------- (6) Advisor briefing: remedy mentions become links ----------
function baseBriefingInput(s: GameState): any {
  return {
    month: 1,
    arrears: 0,
    bankLoans: [],
    inflationIndex: 100,
    lastMonthStats: { ...s.lastMonthStats },
    citizens: s.citizens,
    totalMonths: 1,
    peoplesBank: s.peoplesBank,
    cubes: s.cubes,
    prices: s.prices,
    gold: s.gold,
    citizenWealth: s.citizenWealth,
    population: s.population,
    satisfaction: s.satisfaction,
    warehouse: { ...s.warehouse },
  };
}
{
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.lastMonthStats.unburiedGraves = 15;
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('ابنِ مقبرة'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: unburied dead line links ابنِ مقبرة -> arm cemetery',
    Boolean(
      line &&
        rem.some(
          (r) => r.labelAr === 'ابنِ مقبرة' && r.action.type === 'arm_theme' && (r.action as any).themeId === 'cemetery'
        ) &&
        line.textAr.includes('ابنِ مقبرة')
    ),
    JSON.stringify(line)
  );
}
{
  // No food source at all: the founding lesson is the first step now,
  // arming the farm (gather before manufacture before trade).
  const s = createFreshGameState();
  const noFood: any = { ...s, warehouse: { ...s.warehouse, crops: 0, fish: 0, bread: 0, wheat: 0, flour: 0, fruit: 0, lamb: 0, beef: 0 }, cubes: s.cubes.map((c) => ({
    ...c,
    themeId: ['farm','wheat_farm','sea','shop','grand_market'].includes(c.themeId as string) ? null : c.themeId,
    secondThemeId: ['farm','wheat_farm','sea','shop','grand_market'].includes(c.secondThemeId as string) ? null : c.secondThemeId,
  })) };
  const step = deriveFirstStep(noFood);
  check(
    'advisor: founding food first step arms farm',
    step.action.type === 'arm_theme' && (step.action as any).themeId === 'farm',
    JSON.stringify(step)
  );
}
{
  // No well: the water lesson is the first step, arming the well.
  const s = createFreshGameState();
  const noWell: any = { ...s, cubes: s.cubes.map((c) =>
    c.themeId === 'well' || c.secondThemeId === 'well'
      ? { ...c, themeId: c.themeId === 'well' ? null : c.themeId, secondThemeId: c.secondThemeId === 'well' ? null : c.secondThemeId }
      : c) };
  const step = deriveFirstStep(noWell);
  check(
    'advisor: no-well first step arms well',
    step.action.type === 'arm_theme' && (step.action as any).themeId === 'well',
    JSON.stringify(step)
  );
}
{
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.citizens = s.citizens.map((c, i) => i < 5 ? { ...c, illness: { kind: 'light' } } : c);
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('بلا عيادة'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: sick kingdom at level 1 declares clinic level-2 wait, no locked link',
    Boolean(
      line &&
        line.action.type === 'none' &&
        line.textAr.includes('الحل ينتظر فتح المستوى 2') &&
        rem.length === 0
    ),
    JSON.stringify(line)
  );
}
{
  // Unemployment: six jobless adults -> the line links the build dock.
  const s = createFreshGameState();
  const adults = s.citizens.filter((c) => c.jobCubeId !== null || c.id >= 0).slice(0, 2);
  void adults;
  const citizens: any[] = [];
  for (let i = 0; i < 6; i++) {
    const src = s.citizens[i % s.citizens.length];
    citizens.push({ ...src, id: 1000 + i, stage: 2, birthMonth: -30, jobCubeId: null, jobThemeId: null, spouseId: null, familyId: 9000 + i, housingRequestMonth: null });
  }
  const input = baseBriefingInput(s);
  input.citizens = citizens;
  input.population = 6;
  input.citizenWealth = 600;
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('بلا عمل'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: unemployment line arms a real workplace (shop fallback named)',
    Boolean(
      line &&
        line.textAr.includes('محل جديد يفتح مكان عمل') &&
        line.action.type === 'arm_theme' && (line.action as any).themeId === 'shop'
    ),
    JSON.stringify(line)
  );
}
{
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.lastMonthStats.toolRepairsUnmet = 2;
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('الحدادين'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: unmet tool repairs at level 1 declare the level-2 wait, no locked link',
    Boolean(
      line &&
        line.action.type === 'none' &&
        line.textAr.includes('الحل ينتظر فتح المستوى 2') &&
        rem.length === 0
    ),
    JSON.stringify(line)
  );
}
{
  // Bourse advice lines link البورصة -> open_bourse.
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  const flat = (v: number) => Array(7).fill(v);
  const base = BASE_BUY_PRICES.crops;
  input.prices = { ...s.prices, crops: Math.round(base * 0.85) };
  input.priceHistory = Object.fromEntries(TRADED_RESOURCES.map((r) => [r, flat(base)]));
  input.stockHistory = Object.fromEntries(TRADED_RESOURCES.map((r) => [r, flat(100)]));
  input.warehouse = { ...s.warehouse, crops: 100 };
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('نصيحة البورصة'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: bourse advice at level 1 declares the level-2 wait, no locked link',
    Boolean(
      line &&
        line.action.type === 'none' &&
        line.textAr.includes('الحل ينتظر فتح المستوى 2') &&
        rem.length === 0
    ),
    JSON.stringify(line)
  );
}
{
  // A defected village: "راجع رضا" links the kingdom card.
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.provinces = [];
  input.provinceEvents = [
    { id: 'ev1', month: 1, kind: 'village_defected', centerCubeId: s.cubes[0].id, labelAr: '' },
  ];
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('قرية انفصلت'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: defected-village line links راجع رضا -> focus province',
    Boolean(
      line &&
        rem.some((r) => r.labelAr === 'راجع رضا' && r.action.type === 'focus_cube')
    ),
    JSON.stringify(line)
  );
}
{
  // Food-shortage cause lines: the remedy named in the cause sentence links.
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.lastMonthStats.unmetFood = 3;
  input.lastMonthStats.foodShortageCauses = [
    'لا خبز اليوم: المخبز بلا دقيق لأن الطاحونة بلا قمح — ولا مزرعة قمح في المملكة (ابنِ مزرعة قمح).',
  ];
  input.lastMonthStats.foodShortageCauseRoots = ['wheat_farm'];
  const b = computeAdvisorBriefing(input);
  const line = b.lines.find((l) => l.textAr.includes('ابنِ مزرعة قمح'));
  const rem = line ? briefingLineRemedies(line) : [];
  check(
    'advisor: food cause line links ابنِ مزرعة قمح -> arm wheat farm',
    Boolean(
      line &&
        rem.some(
          (r) => r.labelAr === 'ابنِ مزرعة قمح' && r.action.type === 'arm_theme' && (r.action as any).themeId === 'wheat_farm'
        )
    ),
    JSON.stringify(rem)
  );
  // The candidate set is inclusion-checked: only named remedies link.
  const cands = causeLineRemedies('bakery');
  const rendered = linkedSegments(
    'لا خبز: مخزن المملكة فارغ والمخبز واقف لنقص الماء — ابنِ بئرًا.',
    cands
  );
  check(
    'causes: a no-water cause links only the well (root bakery is NOT named)',
    rendered.length === 1 &&
      rendered[0].remedy?.action.type === 'arm_theme' &&
      (rendered[0].remedy?.action as any).themeId === 'well',
    JSON.stringify(rendered)
  );
  const renderedWorkers = linkedSegments(
    'لا لحم: مخزن المملكة فارغ والمرعى واقف بلا عمال — زِد عدد السكان أو حرّر عاملًا.',
    causeLineRemedies('pasture')
  );
  check(
    'causes: a no-workers cause links population + free-a-worker (both non-building)',
    renderedWorkers.length === 2 &&
      renderedWorkers.some((x) => x.remedy?.action.type === 'open_kingdom') &&
      renderedWorkers.some((x) => x.remedy?.action.type === 'open_office'),
    JSON.stringify(renderedWorkers)
  );
}

// ---------- (6b) Stored-shape guard: remedies are presentation, not state ----------
// The OFF soak hashes the whole serialized state (ac04a883), and the monthly
// briefing is part of it. A briefing line must stay exactly
// {severity, textAr, action} — no remedies field — or the hash moves without
// a single simulation number changing. This test guards the hash at unit
// level; the soak gate below proves it end to end.
{
  const s = createFreshGameState();
  const input = baseBriefingInput(s);
  input.lastMonthStats.unburiedGraves = 15;
  input.citizens = s.citizens.map((c, i) => i < 5 ? { ...c, illness: { kind: 'light' } } : c);
  input.lastMonthStats.toolRepairsUnmet = 2;
  const b = computeAdvisorBriefing(input);
  const bad = b.lines.filter(
    (l) => JSON.stringify(Object.keys(l).sort()) !== '["action","severity","textAr"]'
  );
  check(
    'soak-guard: stored briefing lines carry exactly severity/textAr/action (no remedies field)',
    b.lines.length > 0 && bad.length === 0,
    JSON.stringify(b.lines.map((l) => Object.keys(l)))
  );
  // ...while the same lines still render their links from their words.
  const cemeteryLine = b.lines.find((l) => l.textAr.includes('ابنِ مقبرة'));
  const clinicLine = b.lines.find((l) => l.textAr.includes('بلا عيادة'));
  check(
    'soak-guard: cemetery links, level-gated clinic stays plain',
    Boolean(
      cemeteryLine && briefingLineRemedies(cemeteryLine).length === 1 &&
        clinicLine && clinicLine.action.type === 'none' &&
        briefingLineRemedies(clinicLine).length === 0
    ),
    JSON.stringify({ c: cemeteryLine && briefingLineRemedies(cemeteryLine), k: clinicLine && briefingLineRemedies(clinicLine) })
  );
  // Disease-deaths line: «العيادة» links only while no clinic stands.
  const deathsLine = { severity: 'critical', textAr: 'مات 2 من الشعب بمرض هذا الشهر — المرض المهمل يقتل، والعيادة بدوائها وطبيبها هي الجواب', action: { type: 'none' } } as any;
  check(
    'soak-guard: deaths line links العيادة when no clinic stands, plain text when one does',
    briefingLineRemedies(deathsLine, { hasClinic: false }).length === 1 &&
      briefingLineRemedies(deathsLine, { hasClinic: true }).length === 0,
    JSON.stringify(briefingLineRemedies(deathsLine, { hasClinic: false }))
  );
}

// ---------- (7) Fax advice: the recommendation's remedy links ----------
{
  const s = createFreshGameState();
  // Housing fax with a real queue: an unhoused adult who asked for a house.
  const applicant: any = {
    ...s.citizens[0],
    id: 9001,
    familyId: 99001,
    spouseId: null,
    parentIds: [],
    jobCubeId: null,
    jobThemeId: null,
    housingRequestMonth: 0,
  };
  const s2: GameState = { ...s, citizens: [...s.citizens, applicant] };
  const advice = adviseFax(
    { id: 'fx-h', month: 1, office: 'housing', textAr: 'طابور إسكان', status: 'unread' },
    s2
  );
  check(
    'fax: housing recommendation links the house build',
    Boolean(
      !advice.resolved &&
        advice.action.type === 'arm_theme' &&
        (advice.action as any).themeId === 'house' &&
        advice.remedies?.some((r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'house') &&
        advice.remedies?.every((r) => advice.recommendationAr.includes(r.labelAr))
    ),
    JSON.stringify(advice)
  );
}
{
  const s = createFreshGameState();
  const worker: any = {
    ...s.citizens[0],
    id: 9002,
    familyId: 99002,
    spouseId: null,
    parentIds: [],
    jobCubeId: null,
    jobThemeId: null,
    cvFiled: true,
    cvFiledMonth: 0,
    housingRequestMonth: null,
  };
  const s2: GameState = { ...s, citizens: [...s.citizens, worker] };
  const advice = adviseFax(
    { id: 'fx-l', month: 1, office: 'labor', textAr: 'سير ذاتية', status: 'unread' },
    s2
  );
  check(
    'fax: labor recommendation arms a real build or declares its level wait',
    Boolean(
      !advice.resolved &&
        ((advice.action.type === 'arm_theme' &&
          advice.remedies?.length === 1 &&
          advice.remedies?.every((r) => advice.recommendationAr.includes(r.labelAr))) ||
          (advice.action.type === 'none' &&
            advice.recommendationAr.includes('بالمستوى 2')))
    ),
    JSON.stringify(advice)
  );
}
{
  const s = createFreshGameState();
  const bankCube = { ...s.cubes.find((c) => c.owner === 'neutral')!, owner: 'bank' as const };
  const s2: GameState = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === bankCube.id ? bankCube : c)),
  };
  const advice = adviseFax(
    { id: 'fax-seize-1', month: 1, office: 'bank', textAr: 'حجز', status: 'unread' },
    s2
  );
  check(
    'fax: bank seize recommendation links الأراضي المحجوزة -> focus the cheapest cube',
    Boolean(
      !advice.resolved &&
        advice.action.type === 'focus_cube' &&
        advice.remedies?.some(
          (r) => r.labelAr === 'الأراضي المحجوزة' && r.action.type === 'focus_cube'
        ) &&
        advice.remedies?.every((r) => advice.recommendationAr.includes(r.labelAr))
    ),
    JSON.stringify(advice)
  );
}
{
  const s = createFreshGameState();
  const loan: any = {
    id: 'l1', principal: 100, repayable: 120, termMonths: 6, startMonth: 0,
    monthsElapsed: 1, collateralCubeIds: [], missedCount: 1, deferredDue: 0,
    paidSoFar: 20, status: 'active',
  };
  const s2: GameState = {
    ...s,
    level: 2,
    bankLoans: [loan],
    warehouse: { ...s.warehouse, crops: 25 },
    prices: { ...s.prices, crops: BASE_BUY_PRICES.crops },
  };
  const advice = adviseFax(
    { id: 'fax-bank-1', month: 1, office: 'bank', textAr: 'قسط متعثر', status: 'unread' },
    s2
  );
  check(
    'fax: missed installment with sellable surplus links في البورصة -> open bourse',
    Boolean(
      !advice.resolved &&
        advice.action.type === 'open_bourse' &&
        advice.remedies?.some((r) => r.labelAr === 'في البورصة' && r.action.type === 'open_bourse')
    ),
    JSON.stringify(advice)
  );
}
{
  // Registry death fax while the dead lie unburied and no cemetery stands:
  // the advice names the cemetery as the remedy.
  const s = createFreshGameState();
  const s2: GameState = {
    ...s,
    cemetery: { ...s.cemetery, graves: Array.from({ length: 12 }, (_, i) => ({ id: `g${i}`, cubeId: null })) as never },
  };
  const advice = adviseFax(
    { id: 'fax-death-1', month: 1, office: 'registry', textAr: 'وفيات بلا دفن', status: 'unread' },
    s2
  );
  check(
    'fax: unburied dead with no cemetery links ابنِ مقبرة -> arm cemetery',
    Boolean(
      advice.remedies?.some(
        (r) => r.labelAr === 'ابنِ مقبرة' && r.action.type === 'arm_theme' && (r.action as any).themeId === 'cemetery'
      ) &&
        advice.recommendationAr.includes('ابنِ مقبرة')
    ),
    JSON.stringify(advice)
  );
  const clean = adviseFax(
    { id: 'fax-death-2', month: 1, office: 'registry', textAr: 'وفيات', status: 'unread' },
    s
  );
  check(
    'fax: registry death with nothing unburied links السجل الأبدي -> eternal tab',
    Boolean(
      clean.remedies?.some(
        (r) => r.labelAr === 'السجل الأبدي' && r.action.type === 'open_office' && (r.action as any).tab === 'eternal'
      )
    ),
    JSON.stringify(clean)
  );
}

// ---------- (8) Bourse detectors: the "وجهتك" line links its destination ----------
{
  const unemp = detectorRemedies('profession_unemployment', 'wheat_farm');
  check(
    'detectors: profession unemployment links مكتب العمل + the vacant theme build',
    unemp.some((r) => r.labelAr === 'مكتب العمل' && r.action.type === 'open_office') &&
      unemp.some(
        (r) => r.action.type === 'arm_theme' && (r.action as any).themeId === 'wheat_farm'
      ),
    JSON.stringify(unemp)
  );
  check(
    'detectors: profession unemployment without a known vacant theme links only the office',
    detectorRemedies('profession_unemployment', null).length === 1
  );
  const stress = detectorRemedies('treasury_stress');
  check(
    'detectors: treasury stress links مالية القصر -> open kingdom card',
    stress.some((r) => r.labelAr === 'مالية القصر' && r.action.type === 'open_kingdom'),
    JSON.stringify(stress)
  );
  check(
    'detectors: inflation/deflation/class-inflation name no single action (review advice only)',
    detectorRemedies('inflation').length === 0 &&
      detectorRemedies('deflation').length === 0 &&
      detectorRemedies('class_inflation').length === 0
  );
  check(
    'detectors: unreachable access names the offices overlay as a whole, not one tab (no link)',
    detectorRemedies('unreachable_access').length === 0
  );
}

// ---------- (9) Guard: the shared fixtures still anchor at 95 ----------
{
  const fresh = createFreshGameState(123);
  check('anchor: fresh satisfaction === 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

console.log(`\n==== ACTIONABLE DEEP LINKS RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('Failed:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
