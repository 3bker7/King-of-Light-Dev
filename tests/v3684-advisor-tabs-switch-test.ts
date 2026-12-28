// V3.684: Instinct on V3.679 — advisor tabs «سجل القرارات» /
// «البريد والبرقيات» left the diagnosis content displayed, tab did
// not switch. Code proof: first-step + diagnosis + kingdom-today +
// investment blocks rendered unconditionally BEFORE every tab's
// content, so faxes/decrees content sat below ~260 lines of
// briefing preamble. The preamble is the briefing tab's home
// (investment deep-link already maps to briefing); daily, faxes
// and decrees now show their own content at the top.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.684', Number(GAME_VERSION.replace('V3.','')) >= 2790, GAME_VERSION);

const src = readFileSync(
  new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('{/* Body */}'));
const briefingGate = body.indexOf("{activeTab === 'briefing' && (");
const firstStep = body.indexOf('deriveFirstStep(state');
const diagnosis = body.indexOf('advisorDiagnosisRouteFixView(state');
const investment = body.indexOf('id="advisor-investment-section"');
const daily = body.indexOf("{activeTab === 'daily' && (");
const faxes = body.indexOf("{activeTab === 'faxes' && (");
const decrees = body.indexOf("{activeTab === 'decrees' && (");

ok('briefing gate exists before preamble',
  briefingGate >= 0 && briefingGate < firstStep,
  `${briefingGate} < ${firstStep}`);
ok('diagnosis inside briefing preamble',
  briefingGate < diagnosis && diagnosis < daily);
ok('investment inside briefing preamble',
  briefingGate < investment && investment < daily);
ok('daily/faxes/decrees tabs still render own content',
  daily > investment && faxes > daily && decrees > faxes);
ok('tab buttons still switch state',
  src.includes('onClick={() => setActiveTab(tab.id)}'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3684 advisor tabs switch: all ok');
