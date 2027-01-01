// Yönetici iptali: yalnız admin, gerekçe zorunlu; iptal kapalı sayılır ama performansa (+/−) hiç girmez; revizyon zinciri birlikte iptal olur; yeniden açılabilir.
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const src=['_taskCtx','normTask','taskIsClosed','_perfTasks','_erkenBitti','taskDueLimit','taskPerfDate','_closedForPerf','_takenAwayCount','_selfDroppedCount','taskDueLimit','personelTaskStats','personelTaskPunctual','personelTaskDogruluk','taskCancel','taskReopen'].map(fn).join('\n');
(async()=>{
  let answers=[]; const toasts=[];
  const ctx={ today:()=>'2026-12-18', stamp:()=>({}), prompt:()=>answers.shift(), showToast:m=>toasts.push(m), playBeep:()=>{},
    _pYtdInPeriod:()=>true, _pInPeriod:()=>true, _periodYear:()=>2026, recFY:()=>2026, taskPerfYear:()=>2026,
    state:{ currentUser:{displayName:'Yönetici',isAdmin:true}, tasks:[
      {id:'a',title:'İptal olacak',assignedTo:'x',dueDate:'2026-12-01',status:'devam',needsApproval:true,assignmentHistory:[{from:'x',reason:'performans',at:'2026-12-02'}]},
      {id:'b',title:'Gecikmiş açık',assignedTo:'x',dueDate:'2026-12-02',status:'devam'},
      {id:'c',title:'Tamam',assignedTo:'x',dueDate:'2026-12-10',status:'onaylandi',completedAt:'2026-12-09',needsApproval:true},
      {id:'d',title:'Asıl',assignedTo:'y',dueDate:'2026-12-10',status:'revizyon',revOpen:'e'},
      {id:'e',title:'↩ Revizyon 1: Asıl',assignedTo:'y',dueDate:'2026-12-20',status:'yapilacak',revOf:'d'} ] },
    personelSaveDoc:async(c,d)=>{ ctx.state.tasks=ctx.state.tasks.filter(x=>x.id!==d.id).concat([d]); } };
  ctx.PUAN_DUZELTME_YIL=2027; ctx._PAY=null; ctx._QW=null; vm.createContext(ctx); vm.runInContext(src, ctx);
  const T=id=>ctx.state.tasks.find(x=>x.id===id);
  const before={ st:ctx.personelTaskStats('x','p',true), pu:ctx.personelTaskPunctual('x','p',true), dg:ctx.personelTaskDogruluk('x','p') };
  assert.strictEqual(before.st.openOverdue,2); assert.strictEqual(before.st.takenAway,1);
  // Admin değil → reddedilir
  ctx.state.currentUser.isAdmin=false; answers=['x']; await ctx.taskCancel(T('a')); assert.strictEqual(T('a').status,'devam');
  ctx.state.currentUser.isAdmin=true;
  // Gerekçe zorunlu
  answers=['  ']; await ctx.taskCancel(T('a')); assert.strictEqual(T('a').status,'devam');
  // İptal
  answers=['müşteri vazgeçti']; await ctx.taskCancel(T('a'));
  assert.strictEqual(T('a').status,'iptal'); assert.strictEqual(T('a').cancelReason,'müşteri vazgeçti'); assert.strictEqual(T('a').cancelledBy,'Yönetici');
  assert.strictEqual(ctx.taskIsClosed(T('a')),true,'iptal kapalı sayılır');
  assert(!ctx._perfTasks().some(t=>t.id==='a'),'performans dışı');
  const after={ st:ctx.personelTaskStats('x','p',true), pu:ctx.personelTaskPunctual('x','p',true) };
  assert.strictEqual(after.st.openOverdue,1,'geciken sayısı düştü'); assert.strictEqual(after.st.takenAway,0,'performans devri sinyali de düştü');
  assert.strictEqual(after.st.done,1,'iptal "tamamlanan" sayılmaz'); assert.strictEqual(after.st.total,2);
  // Kapalı görev iptal edilemez
  answers=['x']; await ctx.taskCancel(T('c')); assert.strictEqual(T('c').status,'onaylandi');
  // Revizyon görevi iptali asıl görevi de iptal eder
  answers=['vazgeçildi']; await ctx.taskCancel(T('e')); assert.strictEqual(T('e').status,'iptal'); assert.strictEqual(T('d').status,'iptal'); assert(!T('d').revOpen);
  // Yeniden aç
  await ctx.taskReopen(T('a')); assert.strictEqual(T('a').status,'yapilacak'); assert(!T('a').cancelReason);
  console.log('OK iptal');
})().catch(e=>{ console.error(e); process.exit(1); });
