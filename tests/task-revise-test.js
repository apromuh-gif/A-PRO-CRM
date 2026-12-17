// Revizyona dönen görev: zamanında teslim, yeniden teslim tarihine göre ölçülür (ilk teslim tarihi kalmaz).
const fs=require('fs'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const fn=name=>{ const i=html.search(new RegExp('(async )?function '+name+'\\(')); assert(i>=0,name); return html.slice(i, html.indexOf('\n}\n',i)+3); };
const src=['_taskCtx','normTask','taskIsClosed','_perfTasks','personelTaskPunctual','taskSetStatus','taskApprove','taskRevise'].map(fn).join('\n');

(async()=>{
  let now='2026-12-09';
  const ctx={ today:()=>now, stamp:()=>({}), prompt:()=>'eksik', showToast:()=>{}, playBeep:()=>{},
    _pYtdInPeriod:()=>true, _pInPeriod:()=>true, _periodYear:()=>2026, recFY:()=>2026,
    _taskFormGate:()=>'', _planTaskGate:()=>'', projUyariOnay:()=>true, _taskParentClosed:()=>false, _taskServiceRelated:()=>false, _triggerTaskChain:()=>{}, TASK_STATUS_META:{},
    state:{ currentUser:{displayName:'Veren'}, tasks:[{id:'1', assignedTo:'x', assignedBy:'Veren', dueDate:'2026-12-10', status:'devam', needsApproval:true}] },
    personelSaveDoc:async(c,d)=>{ ctx.state.tasks=[d]; } };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const t=()=>ctx.state.tasks[0], oran=()=>ctx.personelTaskPunctual('x','p',true);

  await ctx.taskSetStatus(t(),'tamamlandi'); assert.strictEqual(t().completedAt,'2026-12-09');
  await ctx.taskRevise(t()); assert.strictEqual(t().completedAt,null); assert.strictEqual(t().revisionCount,1);
  now='2026-12-20';
  await ctx.taskSetStatus(t(),'tamamlandi'); await ctx.taskApprove(t());
  assert.strictEqual(t().completedAt,'2026-12-20'); assert.strictEqual(oran(),0,'geç yeniden teslim zamanında sayılmaz');
  // Düzeltmeden önce revizyona dönmüş kayıt: eski teslim tarihi duruyor, yeniden teslimde yenilenir
  ctx.state.tasks=[{id:'2', assignedTo:'x', assignedBy:'Veren', dueDate:'2026-12-10', status:'devam', needsApproval:true, revisionCount:1, completedAt:'2026-12-09'}];
  await ctx.taskSetStatus(t(),'tamamlandi'); assert.strictEqual(t().completedAt,'2026-12-20');
  // Zaten teslim edilmiş görevde tekrar 'tamamlandi' tarihi kaydırmaz
  now='2026-12-22'; await ctx.taskSetStatus(t(),'tamamlandi'); assert.strictEqual(t().completedAt,'2026-12-20');
  console.log('OK revizyon');
})().catch(e=>{ console.error(e); process.exit(1); });
