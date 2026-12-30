// V3.3281 — acceptance test for src/ui/visitorCitizenPresenceGuard.ts.
//
// عيوب أحمد (بريف 309471699): الظهور/الاختفاء، الدخول من الباب، منع
// التصادم، وملابس حقيقية بلا اختراع — لمواطني اللاعبين التانيين.
// الاختبار بيغطي الأربع حالات + إن كل لون وشكل جاي من الرأس.
import {
  CITIZEN_HAIR_COLORS,
  CITIZEN_SKIN_TONES,
  citizenLook,
  lookFitsIdentity,
  type CitizenLook,
  type CitizenVisualIdentity,
} from '../src/game/citizenLook';
import { WORK_DRESS_PALETTE, WARDROBE_BAND_PALETTES } from '../src/game/wardrobe';
import { CITIZEN_PASSING_CENTRE_DISTANCE } from '../src/world3d/streetPathing';
import {
  DOOR_ARRIVAL_RADIUS,
  HEAD_CLOTHING_COLOURS,
  MIN_SEPARATION,
  guardVisitorCitizens,
  type VisitorGuardInput,
  type VisitorSnapshot,
} from '../src/ui/visitorCitizenPresenceGuard';

let pass = 0,
  fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const throws = (fn: () => unknown, needle: string) => {
  try {
    fn();
    return false;
  } catch (e) {
    return String((e as Error).message).includes(needle);
  }
};

const manIdentity: CitizenVisualIdentity = { gender: 'm', ageBand: 'adult', profession: 'farmer' };
const womanIdentity: CitizenVisualIdentity = { gender: 'f', ageBand: 'adult', profession: null };
const childIdentity: CitizenVisualIdentity = { gender: 'm', ageBand: 'child', profession: null };
const manLook = citizenLook(11, manIdentity);
const womanLook = citizenLook(12, womanIdentity);
const childLook = citizenLook(13, childIdentity);
const dress = WORK_DRESS_PALETTE[0];

const doorstep = { x: 5, z: 5 };
const visitor = (over: Partial<VisitorSnapshot> = {}): VisitorSnapshot => ({
  uid: 'v1',
  sourceId: 'k2',
  identity: manIdentity,
  look: manLook,
  outfitColor: dress,
  x: 5,
  z: 5,
  state: 'spawn',
  ...over,
});
const input = (over: Partial<VisitorGuardInput> = {}): VisitorGuardInput => ({
  visitors: [visitor()],
  doorsteps: [doorstep],
  ownerCitizens: [],
  ...over,
});
const kinds = (v: { failures: { kind: string }[] }) => v.failures.map((f) => f.kind);

// 1. الثوابت من الرأس، ومجموعة الألوان من لوحاته.
ok('the arrival radius is the head passing distance', DOOR_ARRIVAL_RADIUS === CITIZEN_PASSING_CENTRE_DISTANCE);
ok('the head passing distance is 1.05', CITIZEN_PASSING_CENTRE_DISTANCE === 1.05);
ok('separation uses the same head distance', MIN_SEPARATION === CITIZEN_PASSING_CENTRE_DISTANCE);
ok('the palette carries every skin tone', CITIZEN_SKIN_TONES.every((c) => HEAD_CLOTHING_COLOURS.has(c)));
ok('the palette carries every hair colour', CITIZEN_HAIR_COLORS.every((c) => HEAD_CLOTHING_COLOURS.has(c)));
ok('the palette carries the head dress colours', WARDROBE_BAND_PALETTES.flat().every((c) => HEAD_CLOTHING_COLOURS.has(c)));
ok('the palette carries the work dress', WORK_DRESS_PALETTE.every((c) => HEAD_CLOTHING_COLOURS.has(c)));
ok('an invented colour is not in the palette', !HEAD_CLOTHING_COLOURS.has(0x123456));
ok('the head look fits a man identity', lookFitsIdentity(manLook, manIdentity) === true);
ok('the head look fits a woman identity', lookFitsIdentity(womanLook, womanIdentity) === true);
ok('the head look fits a child identity', lookFitsIdentity(childLook, childIdentity) === true);

// 2. زائر سليم عند الحدبة بيمرق.
const clean = guardVisitorCitizens(input());
ok('a lawful visitor passes', clean.ok === true, JSON.stringify(clean.reasons));
ok('one visitor checked', clean.checked === 1);
ok('the clean reason says so', clean.reasons[0] === '1 visitor(s) checked, no violation');
ok('accepted on pass', clean.accepted === true);

// 3. الظهور والاختفاء.
const appearedAway = guardVisitorCitizens(input({ visitors: [visitor({ x: 40, z: 40 })] }));
ok('appearing away from a doorstep fails', kinds(appearedAway).includes('appeared-away-from-doorstep'));
ok(
  'the appear reason names the point',
  appearedAway.failures[0].reason === 'visitor appeared away from a doorstep: v1 at 40,40',
  appearedAway.failures[0].reason
);
const vanishedAway = guardVisitorCitizens(input({ visitors: [visitor({ x: 40, z: 40, state: 'leave' })] }));
ok('vanishing away from a doorstep fails', kinds(vanishedAway).includes('vanished-away-from-doorstep'));
const vanishedAtDoor = guardVisitorCitizens(input({ visitors: [visitor({ state: 'leave' })] }));
ok('vanishing at the doorstep is lawful', vanishedAtDoor.ok === true);
const walking = guardVisitorCitizens(input({ visitors: [visitor({ x: 40, z: 40, state: 'walk' })] }));
ok('a walking visitor may be mid-street', walking.ok === true, JSON.stringify(walking.reasons));

// 4. الدخول من الباب.
const building = {
  door: { x: 5, z: 5 },
  footprint: { x: 5, z: 3, half: 2 },
};
const enteredAtDoor = guardVisitorCitizens(
  input({ visitors: [visitor({ x: 5, z: 5, state: 'inside', entering: building })] })
);
ok('entering at the door is lawful', enteredAtDoor.ok === true, JSON.stringify(enteredAtDoor.reasons));
const enteredThroughWall = guardVisitorCitizens(
  input({ visitors: [visitor({ x: 7, z: 1, state: 'inside', entering: building })] })
);
ok('entering away from the door fails', kinds(enteredThroughWall).includes('entered-away-from-door'));
ok(
  'the entry reason names the visitor and point',
  enteredThroughWall.failures[0].reason === 'visitor entered away from the door: v1 at 7,1',
  enteredThroughWall.failures[0].reason
);
const insideWithoutBuilding = () =>
  guardVisitorCitizens(input({ visitors: [visitor({ state: 'inside', entering: null })] }));
ok('being inside without a building throws', throws(insideWithoutBuilding, 'entering building is required when inside'));

// 5. التصادم: زائر مع زائر.
const collide = guardVisitorCitizens(
  input({
    visitors: [visitor({ uid: 'v1', x: 5, z: 5 }), visitor({ uid: 'v2', x: 5.4, z: 5 })],
  })
);
ok('two visitors too close collide', kinds(collide).includes('collision'));
ok(
  'the collision reason quotes the gap and the law',
  collide.failures[0].reason.startsWith('visitors collide: v1 and v2 at 0.40 apart under 1.05'),
  collide.failures[0].reason
);
const exactlyApart = guardVisitorCitizens(
  input({
    visitors: [
      visitor({ uid: 'v1', x: 5, z: 5 }),
      visitor({ uid: 'v2', x: 6.1, z: 5, state: 'walk' }),
    ],
  })
);
ok('a gap above the separation distance passes', exactlyApart.ok === true, JSON.stringify(exactlyApart.reasons));

// 6. التصادم مع مواطني المملكة.
const withOwner = guardVisitorCitizens(
  input({ ownerCitizens: [{ id: 77, x: 5.2, z: 5 }] })
);
ok('a visitor colliding with an owner citizen fails', kinds(withOwner).includes('collision'));
ok(
  'the owner collision names the citizen id',
  withOwner.failures[0].reason.includes('and citizen 77'),
  withOwner.failures[0].reason
);
const ownerFar = guardVisitorCitizens(input({ ownerCitizens: [{ id: 77, x: 20, z: 20 }] }));
ok('a distant owner citizen is fine', ownerFar.ok === true);

// 7. الملابس والشكل من الرأس، مش مخترعين.
const badOutfit = guardVisitorCitizens(input({ visitors: [visitor({ outfitColor: 0x123456 })] }));
ok('an invented outfit colour fails', kinds(badOutfit).includes('colour-not-in-head-palette'));
ok(
  'the colour reason prints the hex',
  badOutfit.failures[0].reason === 'outfit colour is not from the head palette: 0x123456',
  badOutfit.failures[0].reason
);
const inventedLook: CitizenLook = { ...manLook, beard: 2 };
const beardOnWoman = guardVisitorCitizens(
  input({ visitors: [visitor({ identity: womanIdentity, look: { ...inventedLook, hairStyle: 2 } })] })
);
ok('a beard on a woman fails', kinds(beardOnWoman).includes('look-does-not-fit'));
ok(
  'the look reason is named',
  beardOnWoman.failures[0].reason === 'look does not fit the visitor identity: v1',
  beardOnWoman.failures[0].reason
);
const shortWoman = guardVisitorCitizens(
  input({ visitors: [visitor({ identity: womanIdentity, look: { ...womanLook, hairStyle: 0 } })] })
);
ok('short hair on a woman fails', kinds(shortWoman).includes('look-does-not-fit'));
const tallChild = guardVisitorCitizens(
  input({ visitors: [visitor({ identity: childIdentity, look: { ...childLook, heightScale: 1.03 } })] })
);
ok('a grown child fails', kinds(tallChild).includes('look-does-not-fit'));
const bandDress = guardVisitorCitizens(
  input({ visitors: [visitor({ outfitColor: WARDROBE_BAND_PALETTES[2][0] })] })
);
ok('a head wardrobe colour passes', bandDress.ok === true);

// 8. الحتمية والمدخلات الثابتة.
const a = guardVisitorCitizens(input());
const b = guardVisitorCitizens(input());
ok('the verdict is deterministic', JSON.stringify(a) === JSON.stringify(b));
const frozenVisitors = Object.freeze([
  Object.freeze({ ...visitor(), look: Object.freeze({ ...manLook }) as CitizenLook }),
]) as never;
const frozenDoors = Object.freeze([Object.freeze({ x: 5, z: 5 })]) as never;
const snapshot = JSON.stringify([frozenVisitors, frozenDoors]);
const frozenRun = guardVisitorCitizens({ visitors: frozenVisitors, doorsteps: frozenDoors });
ok('frozen input is judged', frozenRun.ok === true);
ok('frozen input is unchanged', JSON.stringify([frozenVisitors, frozenDoors]) === snapshot);

// 9. الأخطاء المسمّاة.
ok('missing input throws', throws(() => guardVisitorCitizens(undefined as never), 'visitor guard input is required'));
ok('non-list visitors throws', throws(() => guardVisitorCitizens(input({ visitors: 'x' as never })), 'visitors must be a list'));
ok('non-list doorsteps throws', throws(() => guardVisitorCitizens(input({ doorsteps: 'x' as never })), 'doorsteps must be a list'));
ok('missing uid throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor({ uid: ' ' })] })), 'visitor uid is required'));
ok('duplicate uid throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor(), visitor()] })), 'duplicate visitor uid: v1'));
ok('missing source throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor({ sourceId: ' ' })] })), 'visitor v1: source id is required'));
ok('unknown state throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor({ state: 'fly' as never })] })), 'unknown visitor state: fly'));
ok('bad look throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor({ look: { skinIdx: 0 } as never })] })), 'visitor v1 look hairIdx must be a number'));
ok('missing identity throws', throws(() => guardVisitorCitizens(input({ visitors: [visitor({ identity: undefined as never })] })), 'visitor v1: identity is required'));
ok('bad doorstep throws', throws(() => guardVisitorCitizens(input({ doorsteps: [{ x: 'a', z: 0 } as never] })), 'doorstep must be two numbers'));
ok('owner without id throws', throws(() => guardVisitorCitizens(input({ ownerCitizens: [{ x: 1, z: 1 } as never] })), 'owner citizen id must be a number'));
ok('no doorsteps makes spawn unlawful', kinds(guardVisitorCitizens(input({ doorsteps: [] }))).includes('appeared-away-from-doorstep'));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
