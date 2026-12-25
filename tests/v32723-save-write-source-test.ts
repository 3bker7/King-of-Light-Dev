// V3.2724: SAVE_KEY write-source diagnostics, in-memory only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let checks=0; const ok=(c:boolean,m:string)=>{assert.ok(c,m);checks++;};
// fake storage
const store=new Map<string,string>();
(globalThis as any).localStorage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>{store.set(k,String(v));},removeItem:(k:string)=>{store.delete(k);}};
const diag:any=await import('../src/game/saveWriteDiagnostics').catch(()=>null);
ok(!!diag,'diagnostics module exists');
if(diag){
  diag.recordSaveWrite({source:'autosave-idle',beforeBytes:10,afterBytes:12,beforeChars:10,afterChars:12,ok:true,readBack:'match',writeMs:1,readBackMs:0,day:2,totalMonths:1,population:14});
  diag.recordSaveWrite({source:'identity-swap',beforeBytes:12,afterBytes:5,beforeChars:12,afterChars:5,ok:false,readBack:'mismatch',writeMs:1,readBackMs:0,day:2,totalMonths:1,population:14});
  const rows=diag.getSaveWriteDiagnostics();
  ok(rows.length===2,'two rows recorded');
  ok(rows[0].source==='autosave-idle'&&rows[1].source==='identity-swap','sources named');
  ok(rows[1].ok===false&&rows[1].afterBytes===5,'failure recorded honestly');
  ok(!JSON.stringify(rows).includes('cubes'),'no save payload in diagnostics');
  ok(store.size===0,'diagnostics writes no storage');
  for(let i=0;i<30;i++)diag.recordSaveWrite({source:'autosave-idle',beforeBytes:i,afterBytes:i+1,beforeChars:i,afterChars:i+1,ok:true,readBack:'match',writeMs:0,readBackMs:0});
  ok(diag.getSaveWriteDiagnostics().length<=20,'ring capped at 20');
}
const saveSrc=readFileSync('src/game/save.ts','utf8');
ok(saveSrc.includes('recordSaveWrite'),'save.ts records writes');
ok(saveSrc.includes("'clear'")||saveSrc.includes('"clear"'),'clear recorded as event');
ok(saveSrc.includes('quarantine'),'quarantine recorded');
const goldenSrc=readFileSync('src/game/goldenSave.ts','utf8');
ok(goldenSrc.includes('golden-restore'),'golden restore source named');
const appSrc=readFileSync('src/App.tsx','utf8');
ok(appSrc.includes("'identity-swap'"),'App identity-swap source named');
ok(appSrc.includes("'absence-settle'"),'App absence source named');
const guardSrc=readFileSync('src/game/updateGuard.ts','utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2740'"),'version V3.2740');
console.log(`v32723 save-write-source: ${checks} checks passed`);
