// V3.2777 — work clip only at the workplace (dev only):
// owner defect miner digging at the palace. WORKING state alone
// punched/fished/served anywhere; the NoorBrain animation law
// (work only inside or immediately beside the workplace) now
// gates clipForCitizen, and peopleAgents passes the real
// distance to the agent's own work spots. Public untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { clipForCitizen } from '../src/world3d/citizenModel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2777',
  Number(GAME_VERSION.replace('V3.', '')) >= 2777, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32777-work-clip-at-workplace-test.ts'"));

// 60 ticks at the palace: never a work clip.
let palaceWork = 0;
for (let i = 0; i < 60; i++) {
  const clip = clipForCitizen({ speed: 0, state: 'WORKING',
    role: 'miner', themeId: 'mine', atWorkplace: false } as never);
  if (clip === 'punch') palaceWork++;
}
ok('60 ticks miner away never digs', palaceWork === 0, String(palaceWork));
ok('miner at mine digs',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'miner',
    themeId: 'mine', atWorkplace: true } as never) === 'punch');
ok('farmer away never hoes',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'farmer',
    atWorkplace: false } as never) === 'idle');
ok('fisher away never fishes',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'fisher',
    atWorkplace: false } as never) === 'idle');
ok('shopkeeper away never serves',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'shopkeeper',
    themeId: 'shop', atWorkplace: false } as never) === 'idle');
ok('walking still walks',
  clipForCitizen({ speed: 1.7, state: 'WORKING', role: 'miner',
    themeId: 'mine', atWorkplace: false } as never) === 'walk');
const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('peopleAgents passes real atWorkplace',
  agents.includes('atWorkplace:') && agents.includes('workSpotPoint'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
