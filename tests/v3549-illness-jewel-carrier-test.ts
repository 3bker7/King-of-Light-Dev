// V3.549 — illness jewel unseen again live V3.538 daylight
// (Instinct: ~2650s total observation, 13 stage-1 ill, no jewel).
// Headless probe: marker renders when illness is past incubation.
// Remaining gate: flu/pneumonia (the medicine diseases that persist
// without a clinic) incubate 1 month, so a carrier counted ill on
// his card/advisor showed nothing in the world for a whole month.
// The jewel is an illness-status marker: carrier shows it, routine
// stays untouched (mode none, full pace) until symptoms.
import { getIllnessWorldBehaviour } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.549', parseFloat(GAME_VERSION.slice(1)) >= 3.549, GAME_VERSION);

const sick = (diseaseId: string, contractedMonth: number, stage = 1, monthsSick = 0) =>
  ({ illness: { diseaseId, contractedMonth, stage, monthsSick, treatedMonths: 0 } }) as never;

const fluCarrier = getIllnessWorldBehaviour(sick('flu', 10), 10);
ok('flu carrier jewel stage shows', fluCarrier.stage === 1, JSON.stringify(fluCarrier));
ok('flu carrier routine untouched', fluCarrier.mode === 'none' && fluCarrier.walkPace === 1);
const pneuCarrier = getIllnessWorldBehaviour(sick('pneumonia', 10, 2), 10);
ok('pneumonia carrier jewel stage shows', pneuCarrier.stage === 2, JSON.stringify(pneuCarrier));
ok('pneumonia carrier routine untouched', pneuCarrier.mode === 'none');
const fluActive = getIllnessWorldBehaviour(sick('flu', 10, 1, 1), 11);
ok('flu active still mild', fluActive.stage === 1 && fluActive.mode === 'mild');
const healthy = getIllnessWorldBehaviour({ illness: null } as never, 10);
ok('healthy no jewel', healthy.stage === 0 && healthy.mode === 'none');
console.log(fails ? `${fails} FAIL` : 'v3549 ok');
process.exit(fails ? 1 : 0);
