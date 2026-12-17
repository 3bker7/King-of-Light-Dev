// Noor Al-Shaab — Mega-audit Tier 1 (VISIBILITY) harness.
// Run: bun tests/visibility-test.ts
//
// Proves, against the REAL modules, the Tier-1 rule: what the data
// says, the world shows —
//  - V1 illness behaviour mapping (healthy / incubating / stage 1/2/3)
//    and pace == the health engine's own sickWorkFactor, clamped
//  - V2 mood is per-citizen: two citizens, different memories,
//    different bands from the one mood function the card + body share
//  - V3 render wardrobe follows the CURRENT class (gold trim for the
//    rich, faded grey for the unemployed), legacy path untouched
//  - V6 the eternal record carries a bounded life summary, frozen,
//    and hydrate sanitizes it field-by-field (malformed -> honest
//    empties, never a crash, never a fabrication)
//  - V8 door geometry by construction audit (the mega-audit's own
//    method — parse the real BoxGeometry arguments in buildings.ts):
//    door top >= 90% of an adult's height in BOTH house variants,
//    house totals keep the ~1:2 citizen:house silhouette
//  - anchor: fresh-kingdom satisfaction EXACTLY 85
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  getIllnessWorldBehaviour,
  sickWorkFactor,
} from '../src/game/health';
import { computeCitizenMood, moodBandAr } from '../src/game/decisions';
import {
  getCitizenRenderWardrobe,
  mixTowardGrey,
  CLASS_TRIM_GREY,
  WARDROBE_ACCENTS,
} from '../src/game/wardrobe';
import {
  processDeaths,
  sanitizeEternalRecordOnHydrate,
} from '../src/game/mortality';
import type { Citizen, CitizenIllness } from '../src/game/types';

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

const TM = 120;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: null,
  wealth: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  illness: null,
  wealthClass: undefined,
  ...over,
});
const mem = (kind: Citizen['memories'][number]['kind'], month: number) => ({
  kind,
  month,
  cubeId: null,
  amount: null,
});
// Active illness: contracted 3 months ago (past flu's 1-month
// incubation), sick for 2 of them.
const illness = (stage: 1 | 2 | 3, over: Partial<CitizenIllness> = {}): CitizenIllness => ({
  diseaseId: 'flu',
  contractedMonth: TM - 3,
  monthsSick: 2,
  stage,
  treatedMonths: 0,
  origin: 'contagion',
  ...over,
});

// ---------------------------------------------------------------- V1
{
  const healthy = getIllnessWorldBehaviour(mkCitizen({}), TM);
  check('V1 healthy citizen: no illness behaviour', healthy.mode === 'none' && healthy.walkPace === 1);
  const incubating = getIllnessWorldBehaviour(
    mkCitizen({
      illness: illness(1, { contractedMonth: TM, monthsSick: 0 }),
    }),
    TM
  );
  check(
    'V1 incubating carrier: routine untouched, jewel stage shows (V3.549)',
    incubating.mode === 'none' && incubating.stage === 1 && incubating.walkPace === 1
  );
  const mild = getIllnessWorldBehaviour(mkCitizen({ illness: illness(1) }), TM);
  check(
    'V1 stage 1: mild mode, slower walk',
    mild.mode === 'mild' && mild.stage === 1 && mild.walkPace < 1
  );
  const severe = getIllnessWorldBehaviour(mkCitizen({ illness: illness(2) }), TM);
  check(
    'V1 stage 2: clinic mode with the disease named',
    severe.mode === 'clinic' && severe.stage === 2 && !!severe.diseaseNameAr
  );
  const critical = getIllnessWorldBehaviour(
    mkCitizen({ illness: illness(3) }),
    TM
  );
  check('V1 stage 3: rest mode', critical.mode === 'rest' && critical.stage === 3);
  // Pace is the health engine's own factor, clamped to [0.5, 1]
  for (const s of [1, 2, 3] as const) {
    const c = mkCitizen({ illness: illness(s) });
    const b = getIllnessWorldBehaviour(c, TM);
    const expected = Math.max(0.5, Math.min(1, sickWorkFactor(c, TM)));
    check(`V1 stage ${s} walkPace == clamped sickWorkFactor`, b.walkPace === expected);
  }
}

// ---------------------------------------------------------------- V2
{
  const joyful = mkCitizen({
    memories: [mem('married', TM), mem('child_born', TM)],
  });
  const grieving = mkCitizen({
    memories: [mem('death_in_family', TM)],
  });
  const mJoy = computeCitizenMood(joyful, TM);
  const mGrief = computeCitizenMood(grieving, TM);
  check(
    'V2 two citizens with different lives have different moods',
    mJoy > 0 && mGrief < 0 && moodBandAr(mJoy) !== moodBandAr(mGrief),
    `joy=${mJoy} grief=${mGrief}`
  );
  check(
    'V2 a memory-less citizen is exactly neutral (no kingdom average smuggled in)',
    computeCitizenMood(mkCitizen({}), TM) === 0
  );
}

// ---------------------------------------------------------------- V3
{
  const richNoOutfit = getCitizenRenderWardrobe(
    mkCitizen({ wealthClass: 'rich', wealth: 300 })
  );
  const joblessNoOutfit = getCitizenRenderWardrobe(
    mkCitizen({ wealthClass: 'unemployed', wealth: 0 })
  );
  check(
    'V3 rich without an outfit dresses decently (dressed accent, no finery claim)',
    richNoOutfit.accentColor === WARDROBE_ACCENTS.dressed &&
      richNoOutfit.wearingOwnedOutfit === false
  );
  check(
    'V3 unemployed renders grey-trimmed and faded',
    joblessNoOutfit.accentColor === CLASS_TRIM_GREY &&
      joblessNoOutfit.robeColor !== richNoOutfit.robeColor
  );
  const outfit = { palette: 0, style: 0, band: 1 as const, wear: 0, boughtMonth: 1 };
  const richOwned = getCitizenRenderWardrobe(
    mkCitizen({
      wealthClass: 'rich',
      wealth: 300,
      wardrobe: { outfits: [outfit], current: 0 },
    })
  );
  const fallenOwned = getCitizenRenderWardrobe(
    mkCitizen({
      wealthClass: 'unemployed',
      wealth: 300,
      wardrobe: { outfits: [outfit], current: 0 },
    })
  );
  check(
    'V3 owned outfit + rich class: gold trim appears',
    richOwned.accentColor === WARDROBE_ACCENTS.fine && richOwned.wearingOwnedOutfit
  );
  check(
    'V3 owned outfit + unemployed: same clothes, visibly faded',
    fallenOwned.robeColor !== richOwned.robeColor &&
      fallenOwned.accentColor === CLASS_TRIM_GREY
  );
  check(
    'V3 the fallen robe is exactly the 45% grey mix of the same cloth',
    fallenOwned.robeColor === mixTowardGrey(
      getCitizenRenderWardrobe(
        mkCitizen({ wardrobe: { outfits: [outfit], current: 0 } })
      ).robeColor,
      0.45
    )
  );
  const legacy = getCitizenRenderWardrobe(mkCitizen({ wealth: 0 }));
  check(
    'V3 legacy path (no derived class, no wealth): plain dress unchanged',
    legacy.tier === 'plain' && legacy.accentColor === WARDROBE_ACCENTS.plain
  );
}

// ---------------------------------------------------------------- V6
{
  const state = createFreshGameState(21);
  state.totalMonths = TM;
  const dying = state.citizens[0];
  dying.birthMonth = TM - 45 * 12; // age 45
  dying.traits = {
    ambition: 'high',
    honesty: 'honest',
    generosity: 'generous',
    piety: 'devout',
    sociability: 'social',
  } as Citizen['traits'];
  dying.memories = [
    mem('married', TM - 3),
    mem('death_in_family', TM - 1),
    mem('prayer_attended', TM),
    mem('job_gained', TM - 2),
  ];
  dying.classHistory = [
    { month: 10, classId: 'working' },
    { month: 60, classId: 'middle' },
  ];
  dying.wealthClass = 'middle';
  dying.opinionOfKing = 42;
  const before = state.eternalRecord.length;
  const deathRes = processDeaths(state, () => 0.5, new Map([[dying.id, 'التهاب رئوي']]));
  const afterRecord = deathRes.state.eternalRecord;
  const record = afterRecord.find((r) => r.citizenId === dying.id);
  check('V6 the death was recorded', afterRecord.length === before + 1 && !!record);
  const summary = record?.lifeSummary;
  check('V6 life summary exists on the new record', !!summary);
  check(
    'V6 summary carries traits + final class + opinion',
    !!summary &&
      summary.traits.ambition === 'high' &&
      summary.finalClass === 'middle' &&
      summary.opinionOfKing === 42
  );
  check(
    'V6 top memories are the strongest first, capped at 3, rendered as text',
    !!summary &&
      summary.topMemories.length === 3 &&
      summary.topMemories[0].kind === 'death_in_family' &&
      summary.topMemories.every((m) => m.textAr.length > 0)
  );
  check(
    'V6 class journey copied (working -> middle)',
    !!summary &&
      summary.classHistory.length === 2 &&
      summary.classHistory[1].classId === 'middle'
  );
  check(
    'V6 the frozen record cannot be rewritten',
    !!summary && Object.isFrozen(record) && Object.isFrozen(summary)
  );
  // Hydrate: a good summary survives; a malformed one degrades honestly.
  const roundtrip = sanitizeEternalRecordOnHydrate(
    JSON.parse(JSON.stringify(afterRecord))
  );
  const rt = roundtrip.find((r) => r.citizenId === dying.id);
  check(
    'V6 summary survives a save/load roundtrip',
    !!rt?.lifeSummary && rt.lifeSummary.topMemories.length === 3
  );
  const poisoned = JSON.parse(JSON.stringify(afterRecord));
  poisoned[poisoned.length - 1].lifeSummary = {
    traits: 'not-an-object',
    topMemories: [{ kind: 'nonsense', month: 'x', textAr: 5 }],
    classHistory: 'nope',
    finalClass: 'emperor',
    opinionOfKing: 'lots',
  };
  const cleaned = sanitizeEternalRecordOnHydrate(poisoned);
  const cl = cleaned.find((r) => r.citizenId === dying.id);
  check(
    'V6 malformed summary degrades to honest empties (record kept)',
    !!cl &&
      !!cl.lifeSummary &&
      cl.lifeSummary.topMemories.length === 0 &&
      cl.lifeSummary.classHistory.length === 0 &&
      cl.lifeSummary.finalClass === null &&
      cl.lifeSummary.opinionOfKing === 0
  );
  const legacyOnly = sanitizeEternalRecordOnHydrate(
    afterRecord.filter((r) => r.citizenId !== dying.id)
  );
  check(
    'V6 pre-fix records stay summary-less (never backfilled)',
    legacyOnly.every((r) => r.lifeSummary === undefined)
  );
}

// ---------------------------------------------------------------- V8
{
  const src = readFileSync(
    new URL('../src/world3d/buildings.ts', import.meta.url),
    'utf8'
  );
  const ADULT = 2.13;
  // Extract a function's BoxGeometry constructions in order.
  const fnBody = (name: string): string => {
    // Exact-name match: 'buildHouse' is a prefix of
    // 'buildHousePharaonic', which is defined FIRST in the file.
    const start = src.indexOf(`function ${name}(`);
    const next = src.indexOf('\nfunction ', start + 10);
    return src.slice(start, next === -1 ? undefined : next);
  };
  const boxes = (body: string): { w: number; h: number; d: number }[] => {
    const out: { w: number; h: number; d: number }[] = [];
    const re = /BoxGeometry\(([\d.]+),\s*([\d.]+),\s*([\d.]+)\)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body)) !== null) {
      out.push({ w: +m[1], h: +m[2], d: +m[3] });
    }
    return out;
  };
  const posYAfter = (body: string, marker: string): number => {
    const i = body.indexOf(marker);
    const seg = body.slice(i, i + 400);
    const m = seg.match(/position\.(?:set\([^,]+,\s*|y = )([\d.]+)/);
    return m ? +m[1] : NaN;
  };
  for (const fn of ['buildHouse', 'buildHousePharaonic']) {
    const body = fnBody(fn);
    const doorIdx = body.indexOf('const door');
    const doorBox = boxes(body.slice(doorIdx, doorIdx + 200))[0];
    const doorY = posYAfter(body.slice(doorIdx), 'door');
    const doorTop = doorY + doorBox.h / 2;
    check(
      `V8 ${fn}: door top >= 90% of an adult (${doorTop.toFixed(2)} vs ${(ADULT * 0.9).toFixed(2)})`,
      doorTop >= ADULT * 0.9
    );
    check(
      `V8 ${fn}: door is adult-width (>= 0.7)`,
      doorBox.w >= 0.7
    );
  }
  const base = fnBody('buildHouse');
  const baseWalls = boxes(base)[1]; // plinth, then walls
  const baseApex = posYAfter(base, 'const roof') + 1.48;
  check(
    `V8 base house: apex/citizen ratio in [1.9, 2.1] (${(baseApex / ADULT).toFixed(2)})`,
    baseApex / ADULT >= 1.9 && baseApex / ADULT <= 2.1 && baseWalls.h >= 2.4
  );
  const phar = fnBody('buildHousePharaonic');
  const pharTotal = posYAfter(phar, 'const shade') + 0.03;
  check(
    `V8 pharaonic house: total/citizen ratio >= 1.75 (${(pharTotal / ADULT).toFixed(2)})`,
    pharTotal / ADULT >= 1.75
  );
}

// ---------------------------------------------------------------- anchor
{
  const s = createFreshGameState(21);
  check(
    'anchor: fresh-kingdom satisfaction is exactly 85',
    s.satisfaction === 85,
    `got ${s.satisfaction}`
  );
}

console.log(`\nvisibility-test: ${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
