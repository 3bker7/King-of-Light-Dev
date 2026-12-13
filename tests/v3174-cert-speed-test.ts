// V3.174: loss-law memo keyed by theme pair, no string keys.
import { readFileSync } from 'node:fs';
import { chainCycleLossMaking } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
let pass=0, fail=0;
const check=(n:string,ok:boolean)=>{ if(ok){pass++;console.log('ok -',n);}else{fail++;console.log('FAIL -',n);} };
const src=readFileSync(new URL('../src/game/chains.ts',import.meta.url),'utf8');
check('pair memo, no template key', src.includes('[boolean | undefined, boolean | undefined]') && !src.includes('`${themeId}|${basis}`'));
const state=createFreshGameState(1700000000000);
const prices={...state.prices};
for (const theme of ['mill','bakery','weaver','shop'] as const) {
  const a=chainCycleLossMaking(theme,prices);
  const b=chainCycleLossMaking(theme,prices);
  const c=chainCycleLossMaking(theme,prices,'broker');
  const d=chainCycleLossMaking(theme,prices,'broker');
  check(`${theme} mid/broker verdicts stable`, a===b && c===d && typeof a==='boolean');
}
const dear={...prices, flour:9999};
check('new prices object recomputes', chainCycleLossMaking('bakery',dear)===true);
check('custom brokerPrice bypasses memo', typeof chainCycleLossMaking('bakery',prices,'broker',()=>0)==='boolean');
console.log(`v3174-cert-speed: ${pass} pass, ${fail} fail`);
if(fail) process.exit(1);
