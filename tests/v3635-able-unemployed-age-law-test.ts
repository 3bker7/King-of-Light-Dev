// V3.635 — the work mission's able-unemployed count divided the
// game's age by 12: age law is totalMonths - birthMonth
// (birthMonth = totalMonths - age), so a real 30-year-old read
// as 2.5 and NO able unemployed citizen was ever counted — the
// «شغل للجميع» month read clean (and paid its coin) while able
// CV-filers sat jobless. Fixtures use REAL game ages.
import { GAME_VERSION } from '../src/game/updateGuard';
import { countAbleUnemployed } from '../src/game/scenarioMissions';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.635', parseFloat(GAME_VERSION.slice(1)) >= 3.635, GAME_VERSION);

const TM = 200;
const mk = (age: number, over: any = {}): any => ({
  birthMonth: TM - age, cvFiled: true, jobCubeId: null, employerId: null, ...over,
});

ok('real 30-year-old able unemployed counted',
  countAbleUnemployed([mk(30)], TM) === 1, String(countAbleUnemployed([mk(30)], TM)));
ok('age 18 boundary counted', countAbleUnemployed([mk(18)], TM) === 1);
ok('age 55 counted', countAbleUnemployed([mk(55)], TM) === 1);
ok('age 17 excluded', countAbleUnemployed([mk(17)], TM) === 0);
ok('age 56 excluded', countAbleUnemployed([mk(56)], TM) === 0);
ok('employed excluded', countAbleUnemployed([mk(30, { jobCubeId: 3 })], TM) === 0);
ok('private employer excluded', countAbleUnemployed([mk(30, { employerId: 9 })], TM) === 0);
ok('no CV excluded', countAbleUnemployed([mk(30, { cvFiled: false })], TM) === 0);
ok('mixed crew counts only able unemployed',
  countAbleUnemployed([mk(30), mk(40), mk(10), mk(30, { jobCubeId: 3 })], TM) === 2);

console.log(fails ? `${fails} FAIL` : 'v3635 ok');
process.exit(fails ? 1 : 0);
