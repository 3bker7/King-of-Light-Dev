// Playtest world/character/save logic regression gate.
// Run: bun tests/playtest-world-logic-test.ts
import { readFileSync } from 'node:fs';
import {
  buildSeededFoundingSpecs,
  generateInitialCitizens,
  reconcileCitizens,
} from '../src/game/citizens';
import { canMarry, countMarriageEligibleSingles } from '../src/game/marriageOffice';
import { getActiveCVs } from '../src/game/laborOffice';
import { SCHEDULE_CONSTANTS } from '../src/game/schedules';
import { pickVisaApplicants } from '../src/game/visas';
import { normalizeEmbassyDoc } from '../src/net/worldEmbassies';
import { selectNearestKingdoms } from '../src/net/worldMap';
import {
  accruePlayTick,
  createKingsCoinState,
  kingsCoinLines,
  realDayKey,
  signPlayAction,
} from '../src/game/kingsCoin';
import { formatLastSaveAr, LAST_SAVED_AT_KEY } from '../src/game/saveIndicator';
import type { Citizen } from '../src/game/types';
import type { WorldKingdom } from '../src/net/worldTypes';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const TM = 100;
function citizen(partial: Partial<Citizen>): Citizen {
  return {
    id: 1, name: 'مواطن', gender: 'm', birthMonth: TM - 25,
    householdId: 1, homeCubeId: null, spouseId: null, parentIds: null,
    jobCubeId: null, jobSlot: null, jobThemeId: null, wealth: 100,
    attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
    traits: {}, memories: [], opinionOfKing: 0, needHistory7: [],
    preferredVenueCubeId: null, cvFiled: true, cvFiledMonth: TM,
    housingRequestMonth: null, marriedMonth: null,
    ...partial,
  } as Citizen;
}

// Marriage / work-seeking adulthood is 18, not 15/14.
{
  const minor = citizen({ id: 1, gender: 'f', birthMonth: TM - 17 });
  const adult = citizen({ id: 2, gender: 'm', birthMonth: TM - 25 });
  const adultF = citizen({ id: 3, gender: 'f', birthMonth: TM - 18 });
  check('17-year-old cannot marry', !canMarry(minor, adult, [minor, adult], TM).ok);
  check('18-year-old can marry an adult', canMarry(adultF, adult, [adultF, adult], TM).ok);
  check('eligible singles exclude minors', countMarriageEligibleSingles([minor, adult], TM) === 1);
  check('active CVs exclude minors', getActiveCVs([minor, adult], TM).length === 1);
  check('work schedule age is 18', SCHEDULE_CONSTANTS.MIN_WORK_AGE === 18);
}

// Generated families never imply parenthood before 18.
{
  let ok = true;
  for (let seed = 1; seed <= 300; seed++) {
    const specs = buildSeededFoundingSpecs(seed);
    for (const s of specs) {
      if (s.spouseSeedIdx !== undefined && s.age < 18) ok = false;
      if (s.parentSeedIdxs) {
        const [f, m] = s.parentSeedIdxs;
        if (specs[f].age - s.age < 18 || specs[m].age - s.age < 18) ok = false;
      }
      if (s.age < 18 && s.spouseSeedIdx !== undefined) ok = false;
    }
  }
  check('seeded founding parent gaps >= 18 (300 seeds)', ok);

  let n = 0;
  const rng = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  const { citizens } = generateInitialCitizens([], 40, TM, 0, rng);
  const byId = new Map(citizens.map((c) => [c.id, c]));
  check('generated minors have no CV', citizens.every((c) => TM - c.birthMonth >= 18 || !c.cvFiled));
  check('generated parent gaps >= 18', citizens.every((c) => !c.parentIds || c.parentIds.every((pid) => {
    const p = byId.get(pid); return p && c.birthMonth - p.birthMonth >= 18;
  })));
}

// A birth requires both parents to be adults.
for (const [label, fatherAge, motherAge] of [['minor father', 17, 25], ['minor mother', 25, 17]] as const) {
  const father = citizen({ id: 1, gender: 'm', birthMonth: TM - fatherAge, spouseId: 2, homeCubeId: 1, marriedMonth: TM - 6 });
  const mother = citizen({ id: 2, gender: 'f', birthMonth: TM - motherAge, spouseId: 1, homeCubeId: 1, marriedMonth: TM - 6 });
  const r = reconcileCitizens({
    citizens: [father, mother], nextCitizenId: 3, population: 3, totalMonths: TM,
    citizenWealth: 200, policeRecords: [], rng: () => 0.5,
  });
  check(`no birth with ${label}`, r.birthsCount === 0);
}

// Embassy/travel/map never target self; nearest means nearest others.
{
  check('self-embassy doc is rejected', normalizeEmbassyDoc('x', {
    hostUid: 'me', guestUid: 'me', status: 'active',
  }) === null);
  const kingdom = (uid: string, wx: number, wy: number): WorldKingdom => ({
    uid, nameAr: uid, rulerName: uid, wx, wy, reputation: 90,
    population: 10, provincesCount: 1, goldBand: 'mid', updatedAt: 0,
  } as WorldKingdom);
  const nearest = selectNearestKingdoms(
    [kingdom('me', 0, 0), kingdom('a', 1, 0), kingdom('b', 2, 0)],
    { wx: 0, wy: 0 }, 2, 'me'
  );
  check('nearest two excludes self', nearest.map((k) => k.uid).join(',') === 'a,b');

  const adult = citizen({ id: 1, birthMonth: TM - 25, jobCubeId: 9 });
  const minor = citizen({ id: 2, birthMonth: TM - 17, jobCubeId: 9, householdId: 2 });
  const picks = pickVisaApplicants(
    { citizens: [adult, minor], totalMonths: TM, satisfaction: 10, reputation: 10, borderOpen: true, kingdomPath: undefined } as never,
    [kingdom('me', 0, 0), kingdom('other', 1, 0)],
    { wx: 0, wy: 0 },
    null
  );
  check('travel never targets own cell/self', picks.length === 1 && picks[0].toUid === 'other');
  check('minor does not travel for work', picks.every((p) => p.citizenId !== minor.id));
}

// Play time is real before unlock and never carries yesterday into today.
{
  const t0 = new Date(2026, 11, 9, 10, 0, 0).getTime();
  let coin = createKingsCoinState();
  coin = accruePlayTick(coin, t0);
  coin = accruePlayTick(coin, t0 + 30_000);
  coin = signPlayAction(coin, 'BUILD', t0 + 30_000);
  check('play time accrues before coin unlock (tick-capped)', coin.play.playedMs === 2000);
  check('play action signs before coin unlock', coin.play.kinds.includes('BUILD'));
  const line = kingsCoinLines(coin, t0 + 30_000).find((l) => l.labelAr.includes('لعب اليوم'));
  check('sub-minute play is not shown as 0 minutes', !!line && line.valueAr.includes('أقل من دقيقة'));
  const tomorrow = t0 + 24 * 3600_000;
  const stale = kingsCoinLines(coin, tomorrow).find((l) => l.labelAr.includes('لعب اليوم'));
  check('yesterday play is not labelled today', !!stale && stale.valueAr.startsWith('0 دقيقة'));
  check('day key is local calendar day', coin.play.dayKey === realDayKey(t0));
}

// Police count = guards; save indicator is explicit and marker-backed.
{
  const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
  const offices = readFileSync(new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url), 'utf8');
  const embassy = readFileSync(new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
  const save = readFileSync(new URL('../src/game/save.ts', import.meta.url), 'utf8');
  check('police chip counts palace guards, not records',
    inspector.includes("jobThemeId === 'palace'") && !inspector.includes('policeTotal: state.policeRecords.length'));
  check('police tab separates guards from records',
    offices.includes('حرس القصر:') && offices.includes('القيود:'));
  check('embassy propose uses self-excluding effective target',
    embassy.includes('effectiveTargetHostUid') && embassy.includes('onPropose(effectiveTargetHostUid'));
  check('last-save marker written after real save',
    save.indexOf('localStorage.setItem(SAVE_KEY') < save.indexOf('writeLastSavedAtMarker(payload.lastSavedAt)'));
  check('save indicator names sync state',
    formatLastSaveAr(1000, 'synced', 2000).includes('متزامن') &&
    formatLastSaveAr(null, 'local-only', 2000).includes('حفظ محلي'));
  check('last-save marker key is namespaced', LAST_SAVED_AT_KEY.endsWith(':last-saved-at'));
}

console.log(`\n==== PLAYTEST WORLD LOGIC: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
