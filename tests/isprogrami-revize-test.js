// Düzeltmeye dönen iş programı: "Kaydet" yeniden onaya göndermeyi sorar; yeniden gönderim yöneticiye aynı gün tekrar bildirilir.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
function fn(name){
  const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name);
  return html.slice(i, html.indexOf('\n}\n',i)+3);
}
(async()=>{
  let asked=0, sent=0, saved=0, answer=true; const keys=[];
  const ctx={ state:{currentUser:{displayName:'S'}}, rev:{no:0,st:'iade'},
    ipSavePlan:async()=>{saved++;}, ipSaveRevisionFromPlan:async()=>{sent++;}, _hkCur:()=>({}), ipLastRev:()=>ctx.rev,
    confirm:()=>{asked++; return answer;}, showToast:()=>{},
    ipApplies:()=>true, ipRevSt:r=>r.st||'onay', ipLabel:()=>'İlk program', today:()=>'2026-12-21', showNotification:k=>keys.push(k) };
  vm.createContext(ctx);
  vm.runInContext(fn('ipSaveClick')+fn('ipRemindApproval'), ctx);
  await ctx.ipSaveClick('o1',{}); assert.deepStrictEqual([saved,asked,sent],[1,1,1]);
  answer=false; await ctx.ipSaveClick('o1',{}); assert.deepStrictEqual([saved,asked,sent],[2,2,1],'vazgeçince yalnız kaydeder');
  ctx.rev={no:0,st:'onay'}; await ctx.ipSaveClick('o1',{}); assert.strictEqual(asked,2,'düzeltmede değilse sorulmaz');
  ctx.rev={no:0,st:'iade'}; ctx.state.currentUser.isAdmin=true; await ctx.ipSaveClick('o1',{}); assert.strictEqual(asked,2);
  ctx.state.opportunities=[{id:'o1'}];
  ctx.rev={no:0,st:'onay'}; ctx.ipRemindApproval();
  ctx.rev={no:0,st:'onay',history:[{st:'iade'}]}; ctx.ipRemindApproval();
  assert.notStrictEqual(keys[0],keys[1],'yeniden gönderim yeni bildirim');
  console.log('✅ iş programı revize testleri geçti');
})().catch(e=>{ console.error(e); process.exit(1); });
