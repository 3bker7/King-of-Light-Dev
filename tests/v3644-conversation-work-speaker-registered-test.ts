// V3.644 — the conversation work topic chose its speaker by raw
// jobThemeId: a citizen whose workplace is degraded/stopped,
// demolished, repurposed, or who is a minor holding a record still
// opened with «أعمل في …» as if he worked there, though no wage,
// shift or production reaches him (workingCitizenIds law
// V3.611/V3.621). The speaker now reads working citizens only;
// everyone else honestly talks about searching for work.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES } from '../src/game/constants';
import type { Citizen, ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.644', parseFloat(GAME_VERSION.slice(1)) >= 3.644, GAME_VERSION);

const TM = 200;
// Pair 1 (record holder) + 2 (jobless) meet at a standing cafe
// whose single seat is filled; the farm is full-crewed or degraded
// so no vacancy/home topic preempts the work topic. Fillers share
// citizen 1's household so crew pairing never consumes the pair.
function openerFor(variant: string): string {
  const state = createFreshGameState(41);
  for (const c of state.cubes) {
    c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null;
  }
  const place = (t: ThemeId, row: number, col: number) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    return c;
  };
  const cafe = place('cafe', 8, 9);
  const farm = place('farm', 9, 9);
  if (variant === 'degraded') farm.degraded = true;
  if (variant === 'second-slot') { cafe.secondThemeId = 'farm'; farm.themeId = null; }
  const template = state.citizens[0];
  const mk = (over: Partial<Citizen>): Citizen => ({
    ...template, spouseId: null, parentIds: null,
    jobCubeId: null, jobSlot: 0, jobThemeId: null, employerId: null,
    homeCubeId: null, wealth: 0, opinionOfKing: 0, memories: [],
    illness: null, skills: undefined, affinities: undefined,
    conversationLog: undefined, preferredVenueCubeId: null,
    birthMonth: TM - 30, householdId: 901, ...over,
  });
  const farmSeat = variant === 'second-slot'
    ? { jobCubeId: cafe.id, jobSlot: 1 as const, jobThemeId: 'farm' as ThemeId }
    : { jobCubeId: farm.id, jobSlot: 0 as const, jobThemeId: 'farm' as ThemeId };
  const holderOver: Partial<Citizen> =
    variant === 'demolished' ? { jobCubeId: 9999, jobSlot: 0, jobThemeId: 'farm' }
    : variant === 'repurposed' ? { jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'workshop' }
    : variant === 'minor' ? { ...farmSeat, birthMonth: TM - 16 }
    : farmSeat;
  const citizens = [
    mk({ id: 3, jobCubeId: cafe.id, jobSlot: 0, jobThemeId: 'cafe' }),
    mk({ id: 4, ...farmSeat }),
    // Stale variants need both farm seats really filled so no
    // vacancy topic preempts; controls leave one seat for citizen 1.
    ...(variant === 'standing' || variant === 'second-slot'
      ? [] : [mk({ id: 5, ...farmSeat })]),
    mk({ id: 1, ...holderOver, preferredVenueCubeId: cafe.id }),
    mk({ id: 2, householdId: 902, preferredVenueCubeId: cafe.id }),
  ];
  const res = generateMonthlyConversations({
    citizens, cubes: state.cubes, warehouse: state.warehouse,
    prices: { ...BASE_BUY_PRICES }, totalMonths: TM, rng: createSeededRng(7),
  });
  const rec = res.conversations.find(
    (r) => r.participantIds.includes(1) && r.participantIds.includes(2)
  );
  return rec ? `${rec.topic}|${rec.lines[0].textAr}` : 'none';
}
const searching = (v: string) => openerFor(v).includes('أبحث عن عمل');
const working = (v: string) => openerFor(v).includes('أعمل في');

ok('degraded workplace holder searches, not works', searching('degraded'), openerFor('degraded'));
ok('demolished workplace holder searches, not works', searching('demolished'), openerFor('demolished'));
ok('repurposed record holder searches, not works', searching('repurposed'), openerFor('repurposed'));
ok('minor record holder searches, not works', searching('minor'), openerFor('minor'));
// Controls: a real standing seat still speaks as a worker,
// first slot and second slot alike.
ok('standing worker still works', working('standing'), openerFor('standing'));
ok('second-slot standing worker still works', working('second-slot'), openerFor('second-slot'));

console.log(fails ? `${fails} FAIL` : 'v3644 ok');
process.exit(fails ? 1 : 0);
