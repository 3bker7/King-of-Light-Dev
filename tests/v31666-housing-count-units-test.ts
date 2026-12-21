// V3.1666 — housing-office counts printed bare with no unit:
// per-house/total capacity, housed/free/largest-free, queue
// requests and waiting people, homeless/hotel/no-roof, over
// capacity and stale records all ended in a naked number, while
// the house count beside them names «بيت» and the queue header
// names «طلب». Name citizens/places/requests/records everywhere.
// Display only, no housing or economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { housingCapacityView } from '../src/game/housingOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1666, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31666-housing-count-units-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const view = housingCapacityView(fresh.citizens, fresh.cubes, fresh.totalMonths);
const text = view.linesAr.join('\n');
ok('founding counts unchanged',
  view.houseUnits === 4 && view.capacity === 20
  && view.housed === fresh.citizens.length && view.homeless === 0
  && view.freePlaces === 10 && view.largestFree === 10,
  JSON.stringify(view));
ok('capacity names citizens',
  text.includes('4 بيوت شغالة، كل بيت يسع 5 مواطنين، السعة 20 مواطنًا'), text);
ok('housed and free name units',
  text.includes('ساكن 10 مواطنين · فاضي 10 أماكن · أكبر فراغ بقطعة 10 أماكن'),
  text);
ok('homeless and hotel name citizens',
  text.includes('بلا بيت دائم 0 مواطن، منهم 0 مواطن في فندق')
  && text.includes('و0 مواطن بلا أي سقف، مش عدد الطلبات.'), text);
ok('housing lines under 12 words',
  view.linesAr.every((s) => words(s) < 12),
  view.linesAr.filter((s) => words(s) >= 12).join(' | '));

// Queue / over-capacity / stale-record wording names units too.
const housingSrc = readFileSync('src/game/housingOffice.ts', 'utf8');
ok('queue names requests and citizens',
  housingSrc.includes(
    "${countedVerbAr(queue.length, 'طلب الدور', 'طلبا الدور', 'طلبات الدور')} ${requestsCountAr(queue.length)} · ${countedVerbAr(waitingPeople, 'المنتقل', 'المنتقلان', 'المنتقلون')} ${citizensCountAr(waitingPeople)}"));
ok('over capacity names citizens',
  housingSrc.includes('فوق السعة ${citizensCountAr(overCapacity)}؛'));
ok('stale records name records',
  housingSrc.includes('قيد سكن قديم: ${recordsCountAr(staleHomeRecords)}،'));

// Office header counts name citizens beside «طلب».
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('header homeless names citizens',
  overlay.includes('بلا بيت دائم: {citizensCountAr(housingView.homeless)}'));
ok('header hotel names citizens',
  overlay.includes('في فندق: {citizensCountAr(housingView.hotelResidents)}'));
ok('header no-roof names citizens',
  overlay.includes('بلا أي سقف: {citizensCountAr(housingView.withoutAnyRoof)}'));

let t = createFreshGameState(21);
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
